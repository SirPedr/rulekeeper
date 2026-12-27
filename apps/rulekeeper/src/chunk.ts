import type { Passage } from "./rules.ts";

const MAX_CHARS = 2000;

/**
 * Splits Markdown into passages at headings, then at blank lines once a passage would exceed MAX_CHARS.
 * A single longer paragraph or table stays whole. Lines like <!-- page 97 --> set the page of the text after them.
 */
export function chunkMarkdown(source: string, markdown: string): Passage[] {
  const passages: Passage[] = [];
  const headings: string[] = [];
  let page: string | undefined;
  let paragraph: string[] = [];
  let passage: { text: string; firstPage?: string; lastPage?: string } | undefined;

  const endPassage = () => {
    if (!passage) return;
    const { text, firstPage, lastPage } = passage;
    passages.push({
      section: headings.filter(Boolean).join(" > "),
      source,
      text,
      ...(firstPage && lastPage && { page: firstPage === lastPage ? firstPage : `${firstPage}–${lastPage}` }),
    });
    passage = undefined;
  };

  const endParagraph = () => {
    const text = paragraph.join("\n").trim();
    paragraph = [];
    if (!text) return;
    if (passage && passage.text.length + text.length + 2 > MAX_CHARS) endPassage();
    if (passage) {
      passage.text += `\n\n${text}`;
      passage.lastPage = page;
    } else {
      passage = { text, firstPage: page, lastPage: page };
    }
  };

  for (const line of markdown.split(/\r?\n/)) {
    const pageMarker = /^<!-- page (.+) -->$/.exec(line);
    const heading = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line);
    if (pageMarker) {
      endParagraph();
      page = pageMarker[1];
    } else if (heading) {
      endParagraph();
      endPassage();
      const depth = heading[1]!.length;
      headings.length = Math.min(headings.length, depth - 1);
      headings[depth - 1] = heading[2]!;
    } else if (line.trim()) {
      paragraph.push(line);
    } else {
      endParagraph();
    }
  }
  endParagraph();
  endPassage();

  return passages;
}
