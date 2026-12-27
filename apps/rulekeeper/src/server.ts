import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { RULESET_IDS, RULESETS, searchResultSchema, searchRules, type SearchEnv } from "./rules.ts";

const rulesetNames = RULESET_IDS.map((id) => `${id} (${RULESETS[id]})`).join(", ");

export function createServer(env: SearchEnv): McpServer {
  const server = new McpServer(
    { name: "rulekeeper", version: "0.0.0" },
    { instructions: "When answering from search_rules, cite the reference of each passage the answer relies on." },
  );

  server.registerTool(
    "search_rules",
    {
      title: "Search rules",
      description:
        "Search the text of a tabletop RPG ruleset by meaning. Returns the closest passages, best match first, each with a similarity score and a reference to its ruleset, section and page. Returns no results if the ruleset has no indexed text.",
      inputSchema: z.object({
        ruleset: z.enum(RULESET_IDS).describe(`Ruleset to search: ${rulesetNames}`),
        query: z.string().trim().min(1).max(1000).describe("Rules question or topic, in plain language"),
        limit: z.number().int().min(1).max(20).default(5).describe("Maximum passages to return"),
      }),
      outputSchema: z.object({ results: z.array(searchResultSchema) }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ ruleset, query, limit }) => {
      const output = { results: await searchRules(env, ruleset, query, limit) };
      // The text copy is for clients that don't read structuredContent.
      return { structuredContent: output, content: [{ type: "text", text: JSON.stringify(output) }] };
    },
  );

  return server;
}
