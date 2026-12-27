import { createClerkMcpWorker } from "@clerk/mcp-tools/fetch";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { env } from "cloudflare:workers";
import { createHash, timingSafeEqual } from "node:crypto";
import { createServer } from "./server.ts";

const userWorker = createClerkMcpWorker<Env>({
  resourceUrl: env.MCP_URL,
  requiredScopes: ["profile"],
  reporting: false,
  server: ({ env }) => createServer(env),
});

const agentHandler = createMcpHandler(() => createServer(env));

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/** The web app's agent signs in as itself, with a shared token. Everyone else signs in through Clerk. */
function isAgent(request: Request): boolean {
  const authorization = request.headers.get("Authorization");
  if (!authorization || !env.AGENT_TOKEN) return false;
  // Hashing gives timingSafeEqual the equal lengths it needs.
  return timingSafeEqual(sha256(authorization), sha256(`Bearer ${env.AGENT_TOKEN}`));
}

export default {
  fetch: (request, env, ctx) =>
    isAgent(request) ? agentHandler.fetch(request) : userWorker.fetch(request, env, ctx),
} satisfies ExportedHandler<Env>;
