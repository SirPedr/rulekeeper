import type { EveMessage } from "eve/react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CITE_HREF, citationsIn, parseReference, type Reference, SEARCH_TOOL } from "./citations.ts";

/** An opening paragraph longer than this is set smaller, so it doesn't fill the screen. */
const MAX_HEADLINE = 170;

export interface Turn {
  id: string;
  question: string;
  replies: EveMessage[];
}

/** A question and everything the agent did about it, oldest first. */
export function toTurns(messages: readonly EveMessage[]): Turn[] {
  const turns: Turn[] = [];
  for (const message of messages) {
    if (message.role === "user") turns.push({ id: message.id, question: textOf(message), replies: [] });
    else turns.at(-1)?.replies.push(message);
  }
  return turns;
}

const textOf = (message: EveMessage) =>
  message.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");

const components: Components = {
  a({ href, children }) {
    if (href !== CITE_HREF) return <a href={href}>{children}</a>;
    const { section, page } = parseReference(String(children));
    return (
      <span className="cite" title={section}>
        {page ? `p. ${page}` : section}
      </span>
    );
  },
  table: ({ children }) => (
    <div className="table">
      <table>{children}</table>
    </div>
  ),
};

export function Ruling({ turn, searched, game, working }: { turn: Turn; searched: Reference[]; game: string; working: boolean }) {
  const searches = turn.replies.flatMap((message) =>
    message.parts.flatMap((part) =>
      part.type === "tool" && part.name === SEARCH_TOOL
        ? [{ id: part.callId, state: part.state, query: (part.input as { query?: string } | undefined)?.query }]
        : [],
    ),
  );
  const markdown = turn.replies.map(textOf).filter(Boolean).join("\n\n");
  // Holds back a citation until all of it has arrived.
  const shown = working ? markdown.replace(/\[[^\]]*(\]\([^)]*)?$/, "") : markdown;
  const citations = citationsIn(markdown, searched);
  const completed = searches.filter(({ state }) => state === "completed");
  const pending = searches.findLast(({ state }) => state === "streaming" || state === "requested" || state === "running");

  return (
    <>
      <div className={shown.split("\n\n", 1)[0]!.length > MAX_HEADLINE ? "ruling long" : "ruling"}>
        <Markdown remarkPlugins={[remarkGfm]} components={components}>
          {shown}
        </Markdown>
      </div>

      {working && !shown && (
        <p className="progress" role="status">
          {pending || completed.length === 0
            ? `Searching ${game}${pending?.query ? ` for “${pending.query}”` : ""}`
            : "Reading what the search found"}
        </p>
      )}

      {!working && !markdown && <p className="progress">No ruling. The answer was stopped before it was written.</p>}

      {citations.length > 0 && (
        <ul className="pages" aria-label="Where to check">
          {citations.map(({ section, page, found }) => (
            <li key={`${section} ${page}`} className={found || working ? undefined : "unfound"}>
              {section}
              {page && <strong>p. {page}</strong>}
              {!found && !working && <span>not in the search results</span>}
            </li>
          ))}
        </ul>
      )}

      {!working && markdown && completed.length > 0 && citations.length === 0 && (
        <p className="unsettled">No page backs this up. Treat it as a suggestion, not a rule.</p>
      )}

      {!working && searches.length > 0 && (
        <p className="searched">
          {completed.length > 0
            ? `Searched ${game} for ${completed.map(({ query }) => `“${query}”`).join(", ")}.`
            : "The rulebook couldn’t be searched."}
        </p>
      )}
    </>
  );
}
