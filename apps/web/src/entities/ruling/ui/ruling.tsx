import { cx } from "@/shared/lib";
import { StatusMessage } from "@/shared/ui";
import { citationsIn, type Reference } from "../model/citations.ts";
import { searchesIn } from "../model/searches.ts";
import { textOf, type Turn } from "../model/turns.ts";
import { PageList } from "./page-list.tsx";
import { RulingBody } from "./ruling-body.tsx";
import "./ruling.css";

/** An opening paragraph longer than this is set smaller, so it doesn't fill the screen. */
const MAX_HEADLINE = 170;

/** The answer to one question. `compact` sets the opening sentence smaller, for rulings that aren't the newest. */
export function Ruling({
  turn,
  searched,
  game,
  working,
  compact,
}: {
  turn: Turn;
  searched: readonly Reference[];
  game: string;
  working: boolean;
  compact?: boolean;
}) {
  const searches = searchesIn(turn);
  const markdown = turn.replies.map(textOf).filter(Boolean).join("\n\n");
  // Holds back a citation until all of it has arrived.
  const shown = working ? markdown.replace(/\[[^\]]*(\]\([^)]*)?$/, "") : markdown;
  const citations = citationsIn(markdown, searched);
  const completed = searches.filter(({ state }) => state === "completed");
  const pending = searches.findLast(({ state }) => state === "streaming" || state === "requested" || state === "running");
  const longOpening = shown.split("\n\n", 1)[0]!.length > MAX_HEADLINE;

  return (
    <div className={cx("ruling", (compact || longOpening) && "ruling--compact")}>
      <RulingBody markdown={shown} />

      {working && !shown && (
        <StatusMessage live>
          {pending || completed.length === 0
            ? `Searching ${game}${pending?.query ? ` for “${pending.query}”` : ""}`
            : "Reading what the search found"}
        </StatusMessage>
      )}

      {!working && !markdown && <StatusMessage>No ruling. The answer was stopped before it was written.</StatusMessage>}

      <PageList citations={citations} working={working} />

      {!working && markdown && completed.length > 0 && citations.length === 0 && (
        <p className="ruling__unsettled">No page backs this up. Treat it as a suggestion, not a rule.</p>
      )}

      {!working && searches.length > 0 && (
        <p className="ruling__searched">
          {completed.length > 0
            ? `Searched ${game} for ${completed.map(({ query }) => `“${query}”`).join(", ")}.`
            : "The rulebook couldn’t be searched."}
        </p>
      )}
    </div>
  );
}
