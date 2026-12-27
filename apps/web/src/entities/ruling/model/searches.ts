import type { EveMessage } from "eve/react";
import type { Reference } from "./citations.ts";
import type { Turn } from "./turns.ts";

const SEARCH_TOOL = "rulekeeper__search_rules";

// eve types a tool's input and output as unknown, and the input is incomplete while it streams.

function stringField(input: unknown, name: "ruleset" | "query"): string | undefined {
  if (typeof input !== "object" || input === null) return undefined;
  const value: unknown = Reflect.get(input, name);
  return typeof value === "string" ? value : undefined;
}

function isReference(value: unknown): value is Reference {
  if (typeof value !== "object" || value === null) return false;
  const { section, page }: { section?: unknown; page?: unknown } = value;
  return (section === undefined || typeof section === "string") && (page === undefined || typeof page === "string");
}

function referencesIn(output: unknown): Reference[] {
  if (typeof output !== "object" || output === null || !("results" in output) || !Array.isArray(output.results)) return [];
  return output.results.flatMap((result: unknown) =>
    typeof result === "object" && result !== null && "reference" in result && isReference(result.reference)
      ? [result.reference]
      : [],
  );
}

/** Every reference the searches in these messages returned. The passages themselves are never shown. */
export function searchedReferences(messages: readonly EveMessage[]): Reference[] {
  return messages.flatMap((message) =>
    message.parts.flatMap((part) =>
      part.type === "tool" && part.name === SEARCH_TOOL && part.state === "completed" ? referencesIn(part.output) : [],
    ),
  );
}

/** The game the first search in these messages was about. */
export function searchedRuleset(messages: readonly EveMessage[]): string | undefined {
  return messages
    .flatMap(({ parts }) => parts)
    .map((part) => (part.type === "tool" && part.name === SEARCH_TOOL ? stringField(part.input, "ruleset") : undefined))
    .find(Boolean);
}

/** The rulebook searches made for one question, oldest first. */
export function searchesIn(turn: Turn): { id: string; state: string; query?: string }[] {
  return turn.replies.flatMap((message) =>
    message.parts.flatMap((part) =>
      part.type === "tool" && part.name === SEARCH_TOOL
        ? [{ id: part.callId, state: part.state, query: stringField(part.input, "query") }]
        : [],
    ),
  );
}
