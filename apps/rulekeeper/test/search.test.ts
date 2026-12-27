import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import { chunkMarkdown } from "../src/chunk.ts";
import { indexPassages } from "../src/ingest.ts";
import { fakeCloudflare } from "./support/cloudflare.ts";
import { AGENT_TOKEN, resultOf, searchRules } from "./support/mcp.ts";

const RULEBOOK = `<!-- page 96 -->
# Playing the game
## Fatigue
Mark fatigue when a blow lands. Clear fatigue by resting.

<!-- page 97 -->
A full night of sleep clears all of it.

## Conditions
Afraid, angry, guilty, insecure and troubled are conditions.

<!-- page 98 -->
# Balance
Shift your balance towards a principle.`;

it("finds the passage that answers a question, with the section and page to check", async () => {
  await indexPassages(fakeCloudflare(), "avatar-legends", chunkMarkdown("core.md", RULEBOOK));

  const response = await searchRules({ ruleset: "avatar-legends", query: "How do I clear fatigue?" }, AGENT_TOKEN);

  const { structuredContent, content } = await resultOf(response);
  expect(structuredContent.results[0]).toEqual({
    text: "Mark fatigue when a blow lands. Clear fatigue by resting.\n\nA full night of sleep clears all of it.",
    score: expect.any(Number),
    reference: {
      ruleset: "Avatar Legends: The Roleplaying Game",
      section: "Playing the game > Fatigue",
      page: "96–97",
    },
  });
  // The text copy is for clients that don't read structured content.
  expect(JSON.parse(content[0].text)).toEqual(structuredContent);
});

it("returns the closest passages first, and no more than asked for", async () => {
  await indexPassages(fakeCloudflare(), "avatar-legends", chunkMarkdown("core.md", RULEBOOK));
  const search = { ruleset: "avatar-legends", query: "afraid angry conditions" };

  const all = (await resultOf(await searchRules(search, AGENT_TOKEN))).structuredContent.results;
  expect(all).toHaveLength(3);
  const scores = all.map(({ score }: { score: number }) => score);
  expect(scores).toEqual(scores.toSorted((a: number, b: number) => b - a));

  const closest = (await resultOf(await searchRules({ ...search, limit: 1 }, AGENT_TOKEN))).structuredContent.results;
  expect(closest).toEqual([
    expect.objectContaining({ text: "Afraid, angry, guilty, insecure and troubled are conditions." }),
  ]);
});

it("leaves out a section or page the rulebook doesn't have", async () => {
  await indexPassages(fakeCloudflare(), "avatar-legends", chunkMarkdown("notes.md", "Clear fatigue by resting."));

  const response = await searchRules({ ruleset: "avatar-legends", query: "clear fatigue" }, AGENT_TOKEN);

  const { structuredContent } = await resultOf(response);
  expect(structuredContent.results[0].reference).toEqual({ ruleset: "Avatar Legends: The Roleplaying Game" });
});

it("returns nothing when no rulebook has been indexed", async () => {
  fakeCloudflare();

  const response = await searchRules({ ruleset: "avatar-legends", query: "clear fatigue" }, AGENT_TOKEN);

  expect((await resultOf(response)).structuredContent).toEqual({ results: [] });
});

it("replaces a rulebook that is indexed again instead of duplicating it", async () => {
  const cloudflare = fakeCloudflare();
  await indexPassages(cloudflare, "avatar-legends", chunkMarkdown("core.md", RULEBOOK));
  await indexPassages(cloudflare, "avatar-legends", chunkMarkdown("core.md", RULEBOOK));

  const response = await searchRules({ ruleset: "avatar-legends", query: "clear fatigue" }, AGENT_TOKEN);

  expect((await resultOf(response)).structuredContent.results).toHaveLength(3);
});

it("indexes a rulebook longer than one batch", async () => {
  const filler = Array.from({ length: 60 }, (_, n) => `# Filler ${n}\nNothing to see.`);
  const rulebook = [...filler, "# Dragons\nDragons breathe fire."].join("\n");
  const progress: number[] = [];
  await indexPassages(fakeCloudflare(), "avatar-legends", chunkMarkdown("core.md", rulebook), (indexed) =>
    progress.push(indexed),
  );
  expect(progress).toEqual([50, 61]);

  const response = await searchRules(
    { ruleset: "avatar-legends", query: "dragons breathe fire", limit: 1 },
    AGENT_TOKEN,
  );

  expect((await resultOf(response)).structuredContent.results[0].reference.section).toBe("Dragons");
});

it.each([
  { part: /ruleset/, args: { ruleset: "dnd-5e", query: "x" } },
  { part: /query/, args: { ruleset: "avatar-legends", query: "  " } },
  { part: /limit/, args: { ruleset: "avatar-legends", query: "x", limit: 21 } },
])("turns down a search it can't run, and says which part is wrong: $part", async ({ part, args }) => {
  fakeCloudflare();

  const { isError, content } = await resultOf(await searchRules(args, AGENT_TOKEN));

  expect(isError).toBe(true);
  expect(content[0].text).toMatch(part);
});

it("tells the client when the search itself fails", async () => {
  fakeCloudflare();
  const search = { ruleset: "avatar-legends", query: "clear fatigue" };

  const down = async () => {
    throw new Error("Workers AI is down");
  };
  Object.assign(env, { AI: { run: down } });
  expect(await resultOf(await searchRules(search, AGENT_TOKEN))).toMatchObject({
    isError: true,
    content: [{ text: "Workers AI is down" }],
  });

  Object.assign(env, { AI: { run: async () => ({ data: [] }) } });
  expect(await resultOf(await searchRules(search, AGENT_TOKEN))).toMatchObject({
    isError: true,
    content: [{ text: "Workers AI did not return one embedding per text" }],
  });
});
