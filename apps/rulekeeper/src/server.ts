import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { RULESET_IDS, RULESETS, searchRules, type SearchEnv } from "./rules.ts";

const rulesetNames = RULESET_IDS.map((id) => `${id} (${RULESETS[id]})`).join(", ");

export function createServer(env: SearchEnv): McpServer {
  const server = new McpServer({ name: "rulekeeper", version: "0.0.0" });

  server.registerTool(
    "search_rules",
    {
      title: "Search rules",
      description:
        "Search the text of a tabletop RPG ruleset by meaning. Returns the closest passages, best match first, each with its section, source file and similarity score.",
      inputSchema: z.object({
        ruleset: z.enum(RULESET_IDS).describe(`Ruleset to search: ${rulesetNames}`),
        query: z.string().trim().min(1).max(1000).describe("Rules question or topic, in plain language"),
        limit: z.number().int().min(1).max(20).default(5).describe("Maximum passages to return"),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ ruleset, query, limit }) => {
      const passages = await searchRules(env, ruleset, query, limit);
      const text = passages.length > 0 ? JSON.stringify(passages) : `No passages are indexed for ${RULESETS[ruleset]}.`;
      return { content: [{ type: "text", text }] };
    },
  );

  return server;
}
