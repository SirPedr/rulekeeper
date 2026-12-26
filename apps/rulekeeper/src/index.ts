import { createClerkMcpWorker } from "@clerk/mcp-tools/fetch";
import { env } from "cloudflare:workers";
import { createServer } from "./server.ts";

export default createClerkMcpWorker<Env>({
  resourceUrl: env.MCP_URL,
  requiredScopes: ["profile"],
  reporting: false,
  server: ({ env }) => createServer(env),
});
