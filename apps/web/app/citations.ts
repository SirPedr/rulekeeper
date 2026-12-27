import type { EveMessage } from "eve/react";

export interface Reference {
  section?: string;
  page?: string;
}

export interface Citation extends Reference {
  /** Whether a search in this topic returned a passage from there. */
  found: boolean;
}

export const SEARCH_TOOL = "rulekeeper__search_rules";
/** The agent cites as `[Section, p. 97](#cite)`. See agent/instructions.md. */
export const CITE_HREF = "#cite";

export function parseReference(label: string): Reference {
  const match = /^(?:(.*),\s*)?pp?\.\s*(\S.*)$/.exec(label.trim());
  if (!match) return { section: label.trim() };
  return { ...(match[1] && { section: match[1] }), page: match[2]! };
}

/** Every reference the searches in these messages returned. The passages themselves are never shown. */
export function searchedReferences(messages: readonly EveMessage[]): Reference[] {
  return messages.flatMap((message) =>
    message.parts.flatMap((part) => {
      if (part.type !== "tool" || part.name !== SEARCH_TOOL || part.state !== "completed") return [];
      const { results } = (part.output ?? {}) as { results?: { reference: Reference }[] };
      return results?.map(({ reference }) => reference) ?? [];
    }),
  );
}

function coversPage(range: string, page: string): boolean {
  if (range === page) return true;
  const [first, last = first] = range.split(/[–-]/).map(Number);
  const [from, to = from] = page.split(/[–-]/).map(Number);
  return from! >= first! && to! <= last!;
}

export function citationsIn(markdown: string, searched: readonly Reference[]): Citation[] {
  const labels = new Set([...markdown.matchAll(/\[([^\]]+)\]\(#cite\)/g)].map((match) => match[1]!));
  return [...labels].map((label) => {
    const reference = parseReference(label);
    const found = searched.some(({ section, page }) =>
      reference.page ? page !== undefined && coversPage(page, reference.page) : section?.includes(reference.section!),
    );
    return { ...reference, found };
  });
}
