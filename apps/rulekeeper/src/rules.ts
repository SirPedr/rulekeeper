import { z } from "zod";

/** Ruleset ID (also its Vectorize namespace and its folder under rules/) to display name. */
export const RULESETS = {
  "avatar-legends": "Avatar Legends: The Roleplaying Game",
} as const;

export type RulesetId = keyof typeof RULESETS;
export const RULESET_IDS = Object.keys(RULESETS) as [RulesetId, ...RulesetId[]];

export type SearchEnv = Pick<Env, "AI" | "RULES">;

/** Stored as Vectorize metadata, which is limited to 10 KiB per vector. */
const passageSchema = z.object({ section: z.string(), source: z.string(), text: z.string() });
export type Passage = z.infer<typeof passageSchema>;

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
): Promise<(Passage & { score: number })[]> {
  const [vector] = await embed(env.AI, [query]);
  const { matches } = await env.RULES.query(vector!, {
    namespace: ruleset,
    topK: limit,
    returnMetadata: "all",
  });
  return matches.map(({ score, metadata }) => ({ score, ...passageSchema.parse(metadata) }));
}
