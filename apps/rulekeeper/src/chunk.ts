import type { Passage } from "./rules.ts";

const MAX_CHARS = 2000;

/**
 * Splits Markdown into passages at headings, then at blank lines once a passage would exceed MAX_CHARS.
 * A single longer paragraph or table stays whole.
 */
export function chunkMarkdown(source: string, markdown: string): Passage[] {
  const passages: Passage[] = [];
  const headings: string[] = [];
  let body: string[] = [];

  const flush = () => {
    const section = headings.filter(Boolean).join(" > ");
    let text = "";
    for (const paragraph of body.join("\n").split(/\n\s*\n/)) {
      const next = paragraph.trim();
      if (!next) continue;
      if (text && text.length + next.length + 2 > MAX_CHARS) {
        passages.push({ section, source, text });
        text = "";
      }
      text = text ? `${text}\n\n${next}` : next;
    }
    if (text) passages.push({ section, source, text });
    body = [];
  };

  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line);
    if (!heading) {
      body.push(line);
      continue;
    }
    flush();
    const depth = heading[1]!.length;
    headings.length = Math.min(headings.length, depth - 1);
    headings[depth - 1] = heading[2]!;
  }
  flush();

  return passages;
}
