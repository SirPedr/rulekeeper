import { createStreamChecker, type ErrorInfo, type Fact, type JsonObject, type StoredLine } from "eve/events";
import type { Reference } from "@/entities/ruling";

const SEARCH_TOOL = "rulekeeper__search_rules";
const encoder = new TextEncoder();
const encode = (line: StoredLine) => encoder.encode(`${JSON.stringify(line)}\n`);

/** A question answered before the test starts. */
export interface PastTurn {
  question: string;
  ruling: string;
  ruleset?: string;
  query?: string;
  found?: Reference[];
}

/** One eve session: its recorded stream, and the readers following it. */
class Session {
  readonly id: string;
  readonly #lines: StoredLine[] = [];
  readonly #readers = new Set<ReadableStreamDefaultController<Uint8Array>>();
  readonly #checker = createStreamChecker();
  turnCount = 0;
  deliveryCount = 0;
  latest?: Turn;

  constructor(id: string) {
    this.id = id;
  }

  /** Records one line and sends it to every reader. Throws when the line breaks eve's protocol. */
  record(line: StoredLine) {
    const violations = this.#checker.check(line, this.#lines.length);
    if (violations.length > 0) throw new Error(violations.map(({ rule, message }) => `${rule}: ${message}`).join("\n"));
    this.#lines.push(line);
    for (const reader of this.#readers) reader.enqueue(encode(line));
  }

  commit(...facts: Fact[]) {
    this.record({ at: "2026-01-01T12:00:00.000Z", facts });
  }

  stream(startIndex: number): Response {
    let reader: ReadableStreamDefaultController<Uint8Array>;
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => {
        reader = controller;
        for (const line of this.#lines.slice(startIndex)) controller.enqueue(encode(line));
        this.#readers.add(controller);
      },
      cancel: () => void this.#readers.delete(reader),
    });
    return new Response(body, {
      headers: {
        "content-type": "application/x-ndjson; charset=utf-8",
        "x-eve-stream-version": "27",
        // Lines up to this one are replayed history. Later ones are live.
        "x-eve-stream-tail-index": String(this.#lines.length - 1),
      },
    });
  }
}

/** One turn of the agent. A test plays the agent's side of it. */
export class Turn {
  readonly question: string;
  /** What the app told the agent besides the question. */
  readonly context: unknown;
  readonly #session: Session;
  readonly #id: string;
  readonly #deliveries: string[] = [];
  #running = true;
  #runs = 0;
  #run?: string;
  #calls = 0;
  #call?: string;
  #parts = 0;
  #part?: string;

  constructor(session: Session, question: string, context: unknown) {
    this.#session = session;
    this.question = question;
    this.context = context;
    this.#id = `turn_${session.turnCount++}`;
    const deliveryId = this.#admit();
    const follows = session.turnCount > 1 ? `turn_${session.turnCount - 2}` : null;
    session.commit(
      ...(follows === null ? [{ type: "session.started", data: {} } as const] : []),
      { type: "delivery.admitted", data: { deliveryId } },
      { type: "turn.started", scope: { turnId: this.#id }, data: { turnId: this.#id, cause: { deliveryId }, follows } },
      this.#consumed(deliveryId, question),
    );
    session.latest = this;
  }

  get running() {
    return this.#running;
  }

  get deliveryId() {
    return this.#deliveries.at(-1)!;
  }

  /** Takes in a message sent while the turn runs. */
  steer(message: string) {
    const deliveryId = this.#admit();
    this.#session.commit({ type: "delivery.admitted", data: { deliveryId } }, this.#consumed(deliveryId, message));
  }

  searches(query: string, ruleset = "avatar-legends") {
    const runId = this.#startRun();
    const callId = (this.#call = `${this.#id}_call_${this.#calls++}`);
    const scope = this.#scope(runId);
    this.#run = undefined;
    this.#session.commit(
      { type: "model.settled", scope, data: { runId, outcome: "completed", finishReason: "tool-calls" } },
      {
        type: "call.requested",
        scope,
        data: { callId, owner: { runId }, capability: { kind: "tool", name: SEARCH_TOOL }, input: { ruleset, query } },
      },
      { type: "call.started", scope, data: { callId } },
    );
  }

  finds(...references: Reference[]) {
    const results = references.map((reference) => ({
      text: "Passage text the app must never show.",
      score: 0.9,
      reference: { ruleset: "Avatar Legends: The Roleplaying Game", ...reference },
    }));
    this.#settleCall({ outcome: "completed", output: { results } as JsonObject });
  }

  cannotSearch() {
    this.#settleCall({ outcome: "failed", error: { code: "TOOL_FAILED", message: "The rulebook server is down." } });
  }

  /** Streams part of the ruling. */
  writes(delta: string) {
    const runId = this.#startRun();
    const announce = this.#part === undefined;
    const partId = (this.#part ??= `${this.#id}_part_${this.#parts++}`);
    this.#session.record({
      progress: { type: "content.delta", scope: this.#scope(runId), data: { partId, ...(announce && { kind: "text" }), delta } },
    });
  }

  /** Finishes the ruling. `markdown` is all of it, including what was streamed. */
  rules(markdown: string) {
    const runId = this.#startRun();
    const partId = (this.#part ??= `${this.#id}_part_${this.#parts++}`);
    const scope = this.#scope(runId);
    this.#end(
      [
        { type: "content.completed", scope, data: { partId, runId, kind: "text", phase: "reply", value: markdown } },
        { type: "model.settled", scope, data: { runId, outcome: "completed", finishReason: "stop" } },
      ],
      { outcome: "completed", reply: [partId] },
    );
  }

  fails(message: string) {
    const error: ErrorInfo = { code: "MODEL_CALL_FAILED", message };
    const runId = this.#startRun();
    this.#end([{ type: "model.settled", scope: this.#scope(runId), data: { runId, outcome: "failed", error } }], {
      outcome: "failed",
      error,
    });
  }

  /** What eve records when the user stops the turn. */
  stop(): string {
    const deliveryId = `delivery_${this.#session.deliveryCount++}`;
    this.#session.commit({ type: "delivery.admitted", data: { deliveryId, source: { control: "cancel" } } });
    if (!this.#running) {
      this.#session.commit({ type: "delivery.settled", data: { deliveryId, outcome: "ignored" } });
      return deliveryId;
    }
    this.#end(
      [
        ...(this.#call ? [{ type: "call.settled", data: { callId: this.#call, outcome: "interrupted" } } as const] : []),
        ...(this.#run ? [{ type: "model.settled", data: { runId: this.#run, outcome: "interrupted" } } as const] : []),
      ],
      { outcome: "cancelled", cause: { deliveryId } },
      [{ type: "delivery.settled", data: { deliveryId, outcome: "applied" } }],
    );
    return deliveryId;
  }

  #scope(runId?: string) {
    return { turnId: this.#id, ...(runId && { runId }) };
  }

  #admit() {
    const deliveryId = `delivery_${this.#session.deliveryCount++}`;
    this.#deliveries.push(deliveryId);
    return deliveryId;
  }

  #consumed(deliveryId: string, text: string): Fact {
    return {
      type: "delivery.consumed",
      scope: this.#scope(),
      data: { deliveryId, turnId: this.#id, parts: [{ kind: "text", text }] },
    };
  }

  #startRun(): string {
    if (this.#run) return this.#run;
    const runId = (this.#run = `${this.#id}_run_${this.#runs++}`);
    const scope = this.#scope(runId);
    this.#session.commit(
      { type: "model.requested", scope, data: { runId, owner: { turnId: this.#id } } },
      { type: "model.started", scope, data: { runId, modelId: "test-model", attempt: 0 } },
    );
    return runId;
  }

  #settleCall(result: { outcome: "completed"; output: JsonObject } | { outcome: "failed"; error: ErrorInfo }) {
    const callId = this.#call;
    if (!callId) throw new Error("Call searches() first.");
    this.#call = undefined;
    this.#session.commit({ type: "call.settled", scope: this.#scope(), data: { callId, ...result } });
  }

  #end(
    before: Fact[],
    result:
      | { outcome: "completed"; reply: string[] }
      | { outcome: "failed"; error: ErrorInfo }
      | { outcome: "cancelled"; cause: { deliveryId: string } },
    after: Fact[] = [],
  ) {
    this.#running = false;
    this.#session.commit(
      ...before,
      { type: "turn.settled", scope: this.#scope(), data: { turnId: this.#id, ...result } },
      ...this.#deliveries.map(
        (deliveryId): Fact => ({ type: "delivery.settled", data: { deliveryId, outcome: "handled", turnId: this.#id } }),
      ),
      ...after,
    );
  }
}

/** Stands in for the eve server behind /eve/v1, speaking its real stream protocol. */
export class FakeAgent {
  readonly #token: () => string;
  readonly #sessions = new Map<string, Session>();
  readonly #arrived: Turn[] = [];
  readonly #waiting: ((turn: Turn) => void)[] = [];

  constructor(token: () => string) {
    this.#token = token;
  }

  /** The next question the app sends, once it arrives. */
  nextTurn(): Promise<Turn> {
    const turn = this.#arrived.shift();
    return turn ? Promise.resolve(turn) : new Promise((resolve) => this.#waiting.push(resolve));
  }

  /** Records a topic asked about earlier, perhaps on another device. */
  remembers(sessionId: string, ...past: PastTurn[]) {
    const session = this.#open(sessionId);
    for (const { question, ruling, ruleset, query = question, found = [] } of past) {
      const turn = new Turn(session, question, undefined);
      turn.searches(query, ruleset);
      turn.finds(...found);
      turn.rules(ruling);
    }
  }

  async respond(request: Request): Promise<Response> {
    if (request.headers.get("authorization") !== `Bearer ${this.#token()}`) {
      return Response.json({ code: "unauthorized", error: "Authorization is required for this route.", ok: false }, { status: 401 });
    }
    const { pathname, searchParams } = new URL(request.url);
    const [, id, action] = /^\/eve\/v1\/session(?:\/([^/]+))?(?:\/([^/]+))?$/.exec(pathname) ?? [];
    const session = id ? this.#sessions.get(decodeURIComponent(id)) : this.#open(`topic-${this.#sessions.size + 1}`);
    if (!session) return Response.json({ code: "session_expired", error: "This topic has expired.", ok: false }, { status: 410 });

    if (action === "stream") return session.stream(Number(searchParams.get("startIndex") ?? 0));
    if (action === "cancel") return this.#accept(session, session.latest!.stop());

    const { message, clientContext } = (await request.json()) as { message: string; clientContext?: unknown };
    if (session.latest?.running) {
      session.latest.steer(message);
    } else {
      const turn = new Turn(session, message, clientContext);
      const waiting = this.#waiting.shift();
      if (waiting) waiting(turn);
      else this.#arrived.push(turn);
    }
    return this.#accept(session, session.latest!.deliveryId);
  }

  #open(id: string): Session {
    const session = new Session(id);
    this.#sessions.set(id, session);
    return session;
  }

  #accept(session: Session, deliveryId: string) {
    return Response.json({ ok: true, sessionId: session.id, deliveryId }, { status: 202 });
  }
}
