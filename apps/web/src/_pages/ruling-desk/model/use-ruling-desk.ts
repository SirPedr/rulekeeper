import { useAuth } from "@clerk/nextjs";
import { activeTurn, failure } from "eve/events";
import { useEveAgent } from "eve/react";
import { useRef, useState } from "react";
import { findRuleset, RULESETS } from "@/entities/ruleset";
import { searchedReferences, searchedRuleset, toTurns } from "@/entities/ruling";
import { type Topic, useHistory } from "@/entities/topic";
import { showSessionInUrl } from "../lib/session-url.ts";

const MAX_LISTED_TOPICS = 6;

/** Everything the ruling desk knows and can do: the agent session, the active game, its topics and the draft. */
export function useRulingDesk(sessionId?: string) {
  const { getToken, userId } = useAuth();
  const { topics, ruleset: pickedRuleset, pickRuleset, addTopic } = useHistory(userId);
  const [draft, setDraft] = useState("");
  const [switching, setSwitching] = useState(false);
  /** Messages that failed to send before the latest question. eve lists them after it, as if they were newer. */
  const [superseded, setSuperseded] = useState<ReadonlySet<string>>(new Set());
  const fieldRef = useRef<HTMLTextAreaElement>(null);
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

  const activeTopicId = agent.session?.sessionId;
  const turns = toTurns(agent.messages.filter(({ id }) => !superseded.has(id)));
  const [current, ...earlier] = turns.toReversed();
  const resuming = agent.status === "resuming";
  const working = activeTurn(agent.view) !== undefined || agent.status === "busy";

  // A topic keeps the game it was asked about, even when it was opened from a link on another device.
  const topicRuleset = activeTopicId
    ? (topics.find((topic) => topic.sessionId === activeTopicId)?.ruleset ?? searchedRuleset(agent.messages))
    : undefined;
  const game = findRuleset(topicRuleset ?? pickedRuleset) ?? RULESETS[0];
  const gameTopics = topics.filter(({ ruleset }) => ruleset === game.id).slice(0, MAX_LISTED_TOPICS);

  const error = agent.error?.message ?? (working ? undefined : failure(agent.view)?.message);

  function ask(question: string) {
    if (!question || resuming || !game.indexed) return;
    setSuperseded(new Set(agent.messages.flatMap(({ id, metadata }) => (metadata?.status === "failed" ? [id] : []))));
    setDraft("");
    setSwitching(false);
    scrollTo({ top: 0 });
    if (!activeTopicId) opening.current = { ruleset: game.id, question };
    // A failed send also sets agent.error, which the desk shows.
    agent
      .send(question, { clientContext: { activeRuleset: game.id, activeRulesetName: game.name } })
      .catch(() => setDraft((typed) => typed || question));
  }

  function startTopic() {
    opening.current = undefined;
    agent.newSession();
    fieldRef.current?.focus();
  }

  function switchGame(id: string) {
    setSwitching(false);
    if (id === game.id) return;
    // Rulings from two games never share a topic.
    if (activeTopicId || turns.length > 0) startTopic();
    pickRuleset(id);
  }

  function openTopic(topic: Topic) {
    if (topic.sessionId === activeTopicId) return;
    opening.current = undefined;
    scrollTo({ top: 0 });
    // A failed load also sets agent.error.
    agent
      .replaceSession({ session: { sessionId: topic.sessionId, streamIndex: 0 }, events: [] }, { resume: true })
      .catch(() => {});
  }

  return {
    game,
    topics: gameTopics,
    activeTopicId,
    current,
    earlier,
    searched: searchedReferences(agent.messages),
    resuming,
    working,
    error,
    draft,
    setDraft,
    switching,
    setSwitching,
    fieldRef,
    ask,
    stop: () => void agent.cancel(),
    startTopic,
    switchGame,
    openTopic,
  };
}
