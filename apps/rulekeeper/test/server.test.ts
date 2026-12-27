import { createMcpHandler } from "@modelcontextprotocol/server";
import { exports } from "cloudflare:workers";
import { expect, it, vi } from "vitest";
import type { SearchEnv } from "../src/rules.ts";
import { createServer } from "../src/server.ts";

const MCP_URL = "https://rulekeeper.example.com/mcp";
const METADATA_URL = "https://rulekeeper.example.com/.well-known/oauth-protected-resource/mcp";

function callSearch(args: Record<string, unknown>) {
  return new Request(MCP_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "search_rules", arguments: args },
    }),
  });
}

it("challenges a tool call without a token and points at Clerk", async () => {
  const refused = await exports.default.fetch(callSearch({ ruleset: "avatar-legends", query: "balance" }));
  expect(refused.status).toBe(401);
  expect(refused.headers.get("WWW-Authenticate")).toContain(`resource_metadata="${METADATA_URL}"`);

  const metadata = await exports.default.fetch(new Request(METADATA_URL));
  expect(await metadata.json()).toMatchObject({
    resource: MCP_URL,
    authorization_servers: ["https://clerk.example.com"],
  });
});

it("returns structured passages from the requested ruleset, each with its reference", async () => {
  const passage = { section: "Conditions", source: "core.md", text: "Mark a condition.", page: "97–98" };
  const query = vi.fn(async () => ({ count: 1, matches: [{ id: "a", score: 0.9, metadata: passage }] }));
  const env = {
    AI: { run: async () => ({ data: [[0.1, 0.2]] }) },
    RULES: { query },
  } as unknown as SearchEnv;

  const handler = createMcpHandler(() => createServer(env));
  const response = await handler.fetch(callSearch({ ruleset: "avatar-legends", query: "conditions" }));

  const [event] = /{.*}/.exec(await response.text())!;
  const { structuredContent, content } = JSON.parse(event).result;
  expect(structuredContent).toEqual({
    results: [
      {
        text: "Mark a condition.",
        score: 0.9,
        reference: { ruleset: "Avatar Legends: The Roleplaying Game", section: "Conditions", page: "97–98" },
      },
    ],
  });
  expect(JSON.parse(content[0].text)).toEqual(structuredContent);
  expect(query).toHaveBeenCalledWith([0.1, 0.2], expect.objectContaining({ namespace: "avatar-legends", topK: 5 }));
});

it("lets the agent in with its token, and nobody with a wrong one", async () => {
  const listTools = (token: string) =>
    exports.default.fetch(
      new Request(MCP_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      }),
    );

  const accepted = await listTools("synthetic-agent-token");
  expect(accepted.status).toBe(200);
  expect(await accepted.text()).toContain('"search_rules"');

  expect((await listTools("synthetic-agent-token-2")).status).toBe(401);
});
