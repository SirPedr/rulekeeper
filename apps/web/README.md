# web

Web app for asking rules questions, one game at a time. Each ruling cites the section and page to check. It's a Next.js app with an [eve](https://eve.dev) agent in `agent/`, which looks up rules through the MCP server in `apps/rulekeeper`.

Users sign in with Clerk. The agent then calls the MCP server with its own token, `AGENT_TOKEN`, not the user's.

## Set up

Needs Node 24 (`nvm use`).

1. Set up [the MCP server](../rulekeeper/README.md), including its `AGENT_TOKEN`.
2. Copy `.env.example` to `.env.local` and fill it in. Use the same Clerk application and `AGENT_TOKEN` as the MCP server.
3. Run `pnpm dev` from the repository root to start both, then open <http://localhost:3000>. This always uses the local MCP server, whatever `MCP_URL` is in `.env.local`. To use that `MCP_URL`, run `pnpm dev` here instead.

The model is set in `agent/agent.ts`, along with the most tokens one conversation can use. There is no limit per user yet. The agent's behavior is in `agent/instructions.md`.

## Games

`src/entities/ruleset/model/rulesets.ts` lists the games. After [adding a ruleset](../rulekeeper/README.md#add-rules) to the MCP server, set `indexed: true` on the game with the same ID. Games without a rulebook can be picked but not asked about.

Earlier questions are listed per device, from `localStorage`.

## Deploy

Pushing to `main` deploys the web app when CI passes and something it runs has changed. If the MCP server changed too, it goes first. GitHub signs in to Vercel through an OIDC policy, so there is no token to renew. Vercel's own Git deployments are off in `vercel.json`. After changing a variable in Vercel, redeploy from its dashboard.

To set up a new deployment by hand:

Deploy the MCP server first. Then create a Vercel project with `apps/web` as its root directory and set:

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`
- `MCP_URL`: the deployed MCP server's endpoint
- `AGENT_TOKEN`: the same value as the MCP server's
- `ANTHROPIC_API_KEY`
