import { expect, it } from "vitest";
import { chunkMarkdown } from "../src/chunk.ts";

it("labels passages with their heading path and drops headings that have closed", () => {
  const passages = chunkMarkdown("core.md", "intro\n# Moves\n## Basic\nroll\n### Detail\nmore\n# Combat\nfight");
  expect(passages.map(({ section, text }) => [section, text])).toEqual([
    ["", "intro"],
    ["Moves > Basic", "roll"],
    ["Moves > Basic > Detail", "more"],
    ["Combat", "fight"],
  ]);
});

it("records the page each passage is on, as a range when it crosses a page break", () => {
  const markdown = "<!-- page 97 -->\n# One\na\n\n<!-- page 98 -->\nb\n# Two\nc\n\n<!-- page 99 -->\n# Three\nd";
  expect(chunkMarkdown("core.md", markdown).map(({ text, page }) => [text, page])).toEqual([
    ["a\n\nb", "97–98"],
    ["c", "98"],
    ["d", "99"],
  ]);
  expect(chunkMarkdown("core.md", "# One\na")[0]).not.toHaveProperty("page");
});

it("splits a long section between paragraphs without losing text", () => {
  const paragraphs = ["a", "b", "c"].map((letter) => letter.repeat(900));
  const passages = chunkMarkdown("core.md", `# Long\n${paragraphs.join("\n\n")}`);
  expect(passages.map(({ text }) => text)).toEqual([`${paragraphs[0]}\n\n${paragraphs[1]}`, paragraphs[2]]);
});
