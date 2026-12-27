import { useCallback, useMemo, useSyncExternalStore } from "react";

export interface Topic {
  sessionId: string;
  ruleset: string;
  question: string;
}

interface Saved {
  /** The game picked last. */
  ruleset?: string;
  /** Newest first. */
  topics: Topic[];
}

const MAX_TOPICS = 30;
const CHANGED = "rulekeeper:changed";

function parse(raw: string): Saved {
  try {
    const saved = JSON.parse(raw) as Saved;
    return Array.isArray(saved.topics) ? saved : { topics: [] };
  } catch {
    return { topics: [] };
  }
}

function subscribe(onChange: () => void) {
  addEventListener("storage", onChange);
  addEventListener(CHANGED, onChange);
  return () => {
    removeEventListener("storage", onChange);
    removeEventListener(CHANGED, onChange);
  };
}

/** Topics asked on this device, kept in localStorage because eve can't list a user's sessions. */
export function useHistory(userId: string | null | undefined) {
  const key = `rulekeeper:${userId ?? "signed-out"}`;
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? "", () => "");
  const saved = useMemo(() => parse(raw), [raw]);

  const update = useCallback(
    (change: (saved: Saved) => Saved) => {
      localStorage.setItem(key, JSON.stringify(change(parse(localStorage.getItem(key) ?? ""))));
      dispatchEvent(new Event(CHANGED));
    },
    [key],
  );
  const pickRuleset = useCallback((ruleset: string) => update((saved) => ({ ...saved, ruleset })), [update]);
  const addTopic = useCallback(
    (topic: Topic) =>
      update((saved) =>
        saved.topics.some(({ sessionId }) => sessionId === topic.sessionId)
          ? saved
          : { ...saved, topics: [topic, ...saved.topics].slice(0, MAX_TOPICS) },
      ),
    [update],
  );

  return { ...saved, pickRuleset, addTopic };
}
