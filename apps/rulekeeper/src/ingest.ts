import { createHash } from "node:crypto";
import { embed, type Passage, type RulesetId, type SearchEnv } from "./rules.ts";

const BATCH_SIZE = 50;

/** Embeds passages and stores them for search. A passage already stored is replaced, not duplicated. */
export async function indexPassages(
  env: SearchEnv,
  ruleset: RulesetId,
  passages: readonly Passage[],
  onProgress?: (indexed: number) => void,
): Promise<void> {
  for (let start = 0; start < passages.length; start += BATCH_SIZE) {
    const batch = passages.slice(start, start + BATCH_SIZE);
    const vectors = await embed(
      env.AI,
      batch.map(({ section, text }) => `${section}\n\n${text}`),
    );
    await env.RULES.upsert(
      batch.map((passage, i) => ({
        id: createHash("sha256").update(JSON.stringify([ruleset, passage])).digest("hex"),
        namespace: ruleset,
        values: vectors[i]!,
        metadata: passage,
      })),
    );
    onProgress?.(start + batch.length);
  }
}
