import { glob, readFile } from "node:fs/promises";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";
import { chunkMarkdown } from "../src/chunk.ts";
import { indexPassages } from "../src/ingest.ts";
import { RULESET_IDS } from "../src/rules.ts";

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
  await indexPassages(env, ruleset, passages, (indexed) => console.log(`${indexed}/${passages.length} passages`));
} finally {
  await dispose();
}
