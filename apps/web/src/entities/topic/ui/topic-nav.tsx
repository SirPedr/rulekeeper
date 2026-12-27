import { type MouseEvent, useId } from "react";
import { topicPath } from "../lib/topic-path.ts";
import type { Topic } from "../model/history.ts";
import "./topic-nav.css";

/** Links to earlier topics. A plain click calls `onOpen`; a modified click is left to the browser. */
export function TopicNav({
  topics,
  activeId,
  onOpen,
}: {
  topics: readonly Topic[];
  activeId?: string;
  onOpen: (topic: Topic) => void;
}) {
  const titleId = useId();

  function open(event: MouseEvent, topic: Topic) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onOpen(topic);
  }

  return (
    <nav className="topic-nav" aria-labelledby={titleId}>
      <h2 id={titleId} className="topic-nav__title">
        Earlier questions
      </h2>
      <ul>
        {topics.map((topic) => (
          <li key={topic.sessionId} className="topic-nav__item">
            <a
              className="topic-nav__link"
              href={topicPath(topic.sessionId)}
              aria-current={topic.sessionId === activeId ? "page" : undefined}
              onClick={(event) => open(event, topic)}
            >
              {topic.question}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
