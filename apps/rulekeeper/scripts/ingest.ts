import { createHash } from "node:crypto";
import { glob, readFile } from "node:fs/promises";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";
import { chunkMarkdown } from "../src/chunk.ts";
import { embed, RULESET_IDS } from "../src/rules.ts";

const BATCH_SIZE = 50;

const ruleset = RULESET_IDS.find((id) => id === process.argv[2]);
if (!ruleset) {
  console.error(`Usage: pnpm ingest <${RULESET_IDS.join("|")}>`);
  process.exit(1);
}

const dir = join(import.meta.dirname, "../rules", ruleset);
const passages = [];
for await (const file of glob("**/*.md", { cwd: dir })) {
  passages.push(...chunkMarkdown(file, await readFile(join(dir, file), "utf8")));
}
if (passages.length === 0) {
  console.error(`No Markdown text found in ${dir}`);
  process.exit(1);
}

const { env, dispose } = await getPlatformProxy<Env>();
try {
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
    console.log(`${start + batch.length}/${passages.length} passages`);
  }
} finally {
  await dispose();
}
