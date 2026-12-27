import type { RefObject } from "react";
import type { Ruleset } from "@/entities/ruleset";
import { type Reference, Ruling, type Turn } from "@/entities/ruling";
import { StatusMessage } from "@/shared/ui";
import { AskForm } from "./ask-form.tsx";
import { DeskError } from "./desk-error.tsx";
import { EarlierRulings } from "./earlier-rulings.tsx";
import { StartPrompt } from "./start-prompt.tsx";
import "./desk.css";

/** The ground: asking, reading the newest ruling, and checking earlier ones. */
export function Desk({
  game,
  fieldRef,
  draft,
  onDraftChange,
  resuming,
  working,
  error,
  current,
  earlier,
  searched,
  onAsk,
  onStop,
  onStartTopic,
}: {
  game: Ruleset;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  draft: string;
  onDraftChange: (value: string) => void;
  /** A saved topic is still loading. */
  resuming: boolean;
  working: boolean;
  error?: string;
  /** The newest question in the topic. */
  current?: Turn;
  /** The questions before it, newest first. */
  earlier: readonly Turn[];
  searched: readonly Reference[];
  onAsk: (question: string) => void;
  onStop: () => void;
  onStartTopic: () => void;
}) {
  return (
    <main className="desk">
      <AskForm
        ref={fieldRef}
        gameName={game.name}
        indexed={game.indexed}
        followUp={current !== undefined}
        resuming={resuming}
        working={working}
        draft={draft}
        onDraftChange={onDraftChange}
        onAsk={onAsk}
        onStop={onStop}
      />

      {error && (
        <DeskError
          message={error}
          onAskAgain={current ? () => onAsk(current.question) : undefined}
          onStartTopic={onStartTopic}
        />
      )}

      {resuming && !current && <StatusMessage live>Opening the topic</StatusMessage>}

      {!current && !resuming && <StartPrompt game={game} onAsk={onAsk} />}

      {current && (
        <article className="desk__current" key={current.id} aria-busy={working}>
          <h2 className="desk__question">{current.question}</h2>
          {(!error || current.replies.length > 0) && (
            <Ruling turn={current} searched={searched} game={game.name} working={working} />
          )}
        </article>
      )}

      <EarlierRulings turns={earlier} searched={searched} game={game.name} />
    </main>
  );
}
