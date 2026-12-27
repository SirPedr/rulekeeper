import { exports } from "cloudflare:workers";

export const MCP_URL = "https://rulekeeper.example.com/mcp";
export const AGENT_TOKEN = "synthetic-agent-token";

/** Sends one MCP request to the deployed entry point, as any MCP client would. */
export function callMcp(method: string, params: Record<string, unknown>, token?: string): Promise<Response> {
  return exports.default.fetch(
    new Request(MCP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
}

export const searchRules = (args: Record<string, unknown>, token?: string) =>
  callMcp("tools/call", { name: "search_rules", arguments: args }, token);

/** The JSON-RPC result inside the event stream an MCP server answers with. */
export async function resultOf(response: Response) {
  const data = /^data: (.+)$/m.exec(await response.text())?.[1];
  if (!data) throw new Error(`No MCP result in a ${response.status} response`);
  return JSON.parse(data).result;
}
