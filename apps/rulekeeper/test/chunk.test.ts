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

it("splits a long section between paragraphs without losing text", () => {
  const paragraphs = ["a", "b", "c"].map((letter) => letter.repeat(900));
  const passages = chunkMarkdown("core.md", `# Long\n${paragraphs.join("\n\n")}`);
  expect(passages.map(({ text }) => text)).toEqual([`${paragraphs[0]}\n\n${paragraphs[1]}`, paragraphs[2]]);
});
