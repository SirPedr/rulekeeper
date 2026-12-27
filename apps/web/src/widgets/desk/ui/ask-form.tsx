import type { FormEvent, KeyboardEvent, RefObject } from "react";
import { Button } from "@/shared/ui";
import { useSlashFocus } from "../lib/use-slash-focus.ts";
import "./ask-form.css";

/** The question field. Enter sends, Shift+Enter adds a line, and `/` anywhere on the page moves focus here. */
export function AskForm({
  ref,
  gameName,
  indexed,
  followUp,
  resuming,
  working,
  draft,
  onDraftChange,
  onAsk,
  onStop,
}: {
  ref: RefObject<HTMLTextAreaElement | null>;
  gameName: string;
  /** Whether the game has a rulebook to search. */
  indexed: boolean;
  followUp: boolean;
  resuming: boolean;
  working: boolean;
  draft: string;
  onDraftChange: (value: string) => void;
  onAsk: (question: string) => void;
  onStop: () => void;
}) {
  useSlashFocus(ref);

  function submit(event: FormEvent) {
    event.preventDefault();
    onAsk(draft.trim());
  }

  function submitOnEnter(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onAsk(draft.trim());
  }

  return (
    <form className="ask-form" role="search" onSubmit={submit}>
      <textarea
        ref={ref}
        className="ask-form__field"
        aria-label={`Rules question about ${gameName}`}
        aria-keyshortcuts="/"
        placeholder={!indexed ? "Nothing to search yet" : followUp ? "Ask a follow-up" : `Ask about ${gameName}`}
        rows={1}
        autoFocus
        value={draft}
        disabled={resuming || !indexed}
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={submitOnEnter}
      />
      {working && !draft.trim() ? (
        <Button className="ask-form__send" aria-label="Stop" onClick={onStop}>
          <svg className="ask-form__icon" viewBox="0 0 20 20" aria-hidden="true">
            <rect x="5.5" y="5.5" width="9" height="9" rx="1.5" fill="currentColor" />
          </svg>
        </Button>
      ) : (
        <Button type="submit" className="ask-form__send" aria-label="Ask" disabled={resuming || !draft.trim()}>
          <svg className="ask-form__icon" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 16V4M5 9l5-5 5 5" />
          </svg>
        </Button>
      )}
    </form>
  );
}
