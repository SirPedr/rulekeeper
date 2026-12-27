import { z } from "zod";

/** Ruleset ID (also its Vectorize namespace and its folder under rules/) to display name. */
export const RULESETS = {
  "avatar-legends": "Avatar Legends: The Roleplaying Game",
} as const;

export type RulesetId = keyof typeof RULESETS;
export const RULESET_IDS = Object.keys(RULESETS) as [RulesetId, ...RulesetId[]];

export type SearchEnv = Pick<Env, "AI" | "RULES">;

/** Stored as Vectorize metadata, which is limited to 10 KiB per vector. */
const passageSchema = z.object({
  section: z.string(),
  source: z.string(),
  text: z.string(),
  /** Page or page range, such as "97" or "97–98". Missing when the Markdown has no page markers. */
  page: z.string().optional(),
});
export type Passage = z.infer<typeof passageSchema>;

export const searchResultSchema = z.object({
  text: z.string().describe("Passage text"),
  score: z.number().describe("Similarity to the query. Higher is closer."),
  reference: z
    .object({
      ruleset: z.string().describe("Name of the ruleset"),
      section: z.string().optional().describe("Section heading the passage is under"),
      page: z.string().optional().describe('Page or page range, such as "97" or "97–98"'),
    })
    .describe("Where to find the passage"),
});
export type SearchResult = z.infer<typeof searchResultSchema>;

/** Queries and indexed passages must use the same model. The index has its 1024 dimensions. */
export async function embed(ai: Ai, texts: string[]): Promise<number[][]> {
  const result = await ai.run("@cf/baai/bge-m3", { text: texts });
  if (!("data" in result) || result.data?.length !== texts.length) {
    throw new Error("Workers AI did not return one embedding per text");
  }
  return result.data;
}

export async function searchRules(
  env: SearchEnv,
  ruleset: RulesetId,
  query: string,
  limit: number,
): Promise<SearchResult[]> {
  const [vector] = await embed(env.AI, [query]);
  const { matches } = await env.RULES.query(vector!, {
    namespace: ruleset,
    topK: limit,
    returnMetadata: "all",
  });
  return matches.map(({ score, metadata }) => {
    const { text, section, page } = passageSchema.parse(metadata);
    return { text, score, reference: { ruleset: RULESETS[ruleset], ...(section && { section }), ...(page && { page }) } };
  });
}
