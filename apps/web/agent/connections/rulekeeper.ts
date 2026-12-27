import { defineMcpClientConnection } from "eve/connections";

export default defineMcpClientConnection({
  url: process.env.MCP_URL!,
  description: "Tabletop RPG rulebooks: search a ruleset by meaning and get passages with section and page.",
  auth: { getToken: async () => ({ token: process.env.AGENT_TOKEN! }) },
  tools: { allow: ["search_rules"] },
});
