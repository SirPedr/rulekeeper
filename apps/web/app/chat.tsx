"use client";

import { useAuth, UserButton } from "@clerk/nextjs";
import { activeTurn, failure } from "eve/events";
import { useEveAgent } from "eve/react";
import { type FormEvent, type KeyboardEvent, type MouseEvent, useEffect, useRef, useState } from "react";
import { SEARCH_TOOL, searchedReferences } from "./citations.ts";
import { Coast } from "./coast.tsx";
import { type Topic, useHistory } from "./history.ts";
import { Ruling, toTurns } from "./ruling.tsx";
import { findRuleset, RULESETS } from "./rulesets.ts";

const MAX_LISTED_TOPICS = 6;

const topicPath = (sessionId: string) => `/chat/${encodeURIComponent(sessionId)}`;

/** Next.js patches `history.replaceState`. Going through its router would remount the chat and cut off the reply. */
function showSessionInUrl(sessionId: string | undefined) {
  const path = sessionId ? topicPath(sessionId) : "/";
  if (location.pathname !== path) History.prototype.replaceState.call(history, history.state, "", path);
}

export function Chat({ sessionId }: { sessionId?: string }) {
  const { getToken, userId } = useAuth();
  const { topics, ruleset: pickedRuleset, pickRuleset, addTopic } = useHistory(userId);
  const [draft, setDraft] = useState("");
  const [switching, setSwitching] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  /** The question that starts a topic, until eve gives the topic its ID. */
  const opening = useRef<Omit<Topic, "sessionId">>(undefined);

  const agent = useEveAgent({
    auth: { bearer: async () => (await getToken()) ?? "" },
    initialSession: sessionId ? { sessionId, streamIndex: 0 } : undefined,
    resume: sessionId !== undefined,
    onSessionChange: (session) => {
      showSessionInUrl(session?.sessionId);
      if (!session || !opening.current) return;
      addTopic({ ...opening.current, sessionId: session.sessionId });
      opening.current = undefined;
    },
  });

  const activeId = agent.session?.sessionId;
  const turns = toTurns(agent.messages);
  const [current, ...earlier] = turns.toReversed();
  const resuming = agent.status === "resuming";
  const working = activeTurn(agent.view) !== undefined || agent.status === "busy";

  // A topic keeps the game it was asked about, even when it was opened from a link on another device.
  const searchedRuleset = agent.messages
    .flatMap(({ parts }) => parts)
    .map((part) => (part.type === "tool" && part.name === SEARCH_TOOL ? (part.input as { ruleset?: string })?.ruleset : undefined))
    .find(Boolean);
  const topicRuleset = activeId ? (topics.find((topic) => topic.sessionId === activeId)?.ruleset ?? searchedRuleset) : undefined;
  const game = findRuleset(topicRuleset ?? pickedRuleset) ?? RULESETS[0];
  const gameTopics = topics.filter(({ ruleset }) => ruleset === game.id).slice(0, MAX_LISTED_TOPICS);

  const error = agent.error?.message ?? (working ? undefined : failure(agent.view)?.message);

  useEffect(() => {
    function focusOnSlash(event: globalThis.KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      event.preventDefault();
      field.current?.focus();
    }
    addEventListener("keydown", focusOnSlash);
    return () => removeEventListener("keydown", focusOnSlash);
  }, []);

  function ask(question: string) {
    if (!question || resuming || !game.indexed) return;
    setDraft("");
    setSwitching(false);
    scrollTo({ top: 0 });
    if (!activeId) opening.current = { ruleset: game.id, question };
    // A failed send also sets agent.error, which is shown below.
    agent
      .send(question, { clientContext: { activeRuleset: game.id, activeRulesetName: game.name } })
      .catch(() => setDraft((typed) => typed || question));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    ask(draft.trim());
  }

  function submitOnEnter(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    ask(draft.trim());
  }

  function startTopic() {
    opening.current = undefined;
    agent.newSession();
    field.current?.focus();
  }

  function switchGame(id: string) {
    setSwitching(false);
    if (id === game.id) return;
    // Rulings from two games never share a topic.
    if (activeId || turns.length > 0) startTopic();
    pickRuleset(id);
  }

  function openTopic(event: MouseEvent, topic: Topic) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (topic.sessionId === activeId) return;
    opening.current = undefined;
    scrollTo({ top: 0 });
    // A failed load also sets agent.error.
    agent
      .replaceSession({ session: { sessionId: topic.sessionId, streamIndex: 0 }, events: [] }, { resume: true })
      .catch(() => {});
  }

  return (
    <div className="desk" data-game={game.id}>
      <aside onKeyDown={(event) => event.key === "Escape" && setSwitching(false)}>
        <Coast reach={game.coast} searching={working} />
        <div className="land">
          <div className="brand">
            <strong>Rulekeeper</strong>
            <UserButton />
          </div>

          <h1>{game.name}</h1>
          <div className="actions">
            <button type="button" className="solid" aria-expanded={switching} aria-controls="games" onClick={() => setSwitching(!switching)}>
              Switch game
            </button>
            {turns.length > 0 && (
              <button type="button" onClick={startTopic}>
                New topic
              </button>
            )}
          </div>

          <ul id="games" className="games" hidden={!switching}>
            {RULESETS.map(({ id, name, indexed }) => (
              <li key={id}>
                <button type="button" aria-current={id === game.id || undefined} onClick={() => switchGame(id)}>
                  {name}
                  {!indexed && <span>No rulebook yet</span>}
                </button>
              </li>
            ))}
          </ul>

          {gameTopics.length > 0 && !switching && (
            <nav aria-labelledby="earlier">
              <h2 id="earlier">Earlier questions</h2>
              <ul>
                {gameTopics.map((topic) => (
                  <li key={topic.sessionId}>
                    <a
                      href={topicPath(topic.sessionId)}
                      aria-current={topic.sessionId === activeId ? "page" : undefined}
                      onClick={(event) => openTopic(event, topic)}
                    >
                      {topic.question}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <div className="lake" aria-hidden="true" />
        </div>
      </aside>

      <main>
        <form onSubmit={submit}>
          <textarea
            ref={field}
            aria-label={`Rules question about ${game.name}`}
            placeholder={!game.indexed ? "Nothing to search yet" : turns.length > 0 ? "Ask a follow-up" : `Ask about ${game.name}`}
            rows={1}
            autoFocus
            value={draft}
            disabled={resuming || !game.indexed}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={submitOnEnter}
          />
          {working && !draft.trim() ? (
            <button type="button" className="send" aria-label="Stop" onClick={() => void agent.cancel()}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <rect x="5.5" y="5.5" width="9" height="9" rx="1.5" fill="currentColor" />
              </svg>
            </button>
          ) : (
            <button type="submit" className="send" aria-label="Ask" disabled={resuming || !draft.trim()}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M10 16V4M5 9l5-5 5 5" />
              </svg>
            </button>
          )}
        </form>

        {error && (
          <div className="error" role="alert">
            <p>That didn’t work: {error}</p>
            {current && (
              <button type="button" onClick={() => ask(current.question)}>
                Ask again
              </button>
            )}
            <button type="button" onClick={startTopic}>
              New topic
            </button>
          </div>
        )}

        {resuming && !current && <p className="progress" role="status">Opening the topic</p>}

        {!current && !resuming && (
          <section className="start">
            {game.indexed ? (
              <>
                <h2>What needs a ruling?</h2>
                <p>You get an answer from the {game.name} rulebook, with the section and page to check.</p>
                <ul>
                  {game.examples.map((question) => (
                    <li key={question}>
                      <button type="button" onClick={() => ask(question)}>
                        {question}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <h2>{game.name} has no rulebook yet</h2>
                <p>You can ask about it once its rulebook has been added. Until then, switch to another game.</p>
              </>
            )}
          </section>
        )}

        {current && (
          <article key={current.id} aria-busy={working}>
            <h2 className="question">{current.question}</h2>
            {(!error || current.replies.length > 0) && <Ruling turn={current} searched={searchedReferences(agent.messages)} game={game.name} working={working} />}
          </article>
        )}

        {earlier.length > 0 && (
          <section className="previous" aria-label="Earlier in this topic">
            {earlier.map((turn) => (
              <details key={turn.id}>
                <summary>{turn.question}</summary>
                <Ruling turn={turn} searched={searchedReferences(agent.messages)} game={game.name} working={false} />
              </details>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
