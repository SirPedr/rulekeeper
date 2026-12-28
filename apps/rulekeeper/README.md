# rulekeeper

HTTP MCP server for tabletop RPG rules, on Cloudflare Workers. Users sign in with Clerk, and the agent in `apps/web` signs in with a shared token. Its one tool, `search_rules`, finds passages by meaning and returns each with its section and page. The calling model writes the answer and cites them.

Run the commands below from `apps/rulekeeper`.

## Set up

1. Create the search index. The size must match the embedding model, `@cf/baai/bge-m3`:

   ```sh
   pnpm wrangler login
   pnpm wrangler vectorize create rulekeeper-rules --dimensions=1024 --metric=cosine --update-config=false
   ```

2. Copy `.dev.vars.example` to `.dev.vars` and add your Clerk development keys. For the web app, set `AGENT_TOKEN` to a random value, such as the output of `openssl rand -hex 32`.
3. In the Clerk Dashboard, go to **Agents > MCP servers** and add `http://localhost:8787/mcp`.
4. Run `pnpm dev`. Search calls the real Workers AI and Vectorize, so they incur usage.

## Add rules

`rules/` is ignored by git. Name the PDF after its ruleset ID and convert it to Markdown. This needs [uv](https://docs.astral.sh/uv/), and the first run downloads Marker and its models:

```sh
pnpm convert rules/avatar-legends.pdf
```

The result is `rules/avatar-legends/avatar-legends.md`. Converting again overwrites it, including your edits. Extra arguments go to Marker, such as `--page_range "0-20"` to try a few pages or `--force_ocr` if the text comes out garbled.

Check the Markdown before indexing it. References come from two things, so keep both when you edit:

- **Sections:** headings, which need to be real `#` lines.
- **Pages:** lines such as `<!-- page 97 -->`. They use the book's printed page numbers if the PDF has page labels, or the position in the PDF if it doesn't.

Then index every Markdown file in `rules/avatar-legends/`:

```sh
pnpm ingest avatar-legends
```

Ingesting again adds changed passages but doesn't remove the old versions. To remove them, delete and recreate the index, then ingest again.

To add a ruleset, add it to `RULESETS` in `src/rules.ts`.

## Deploy

Pushing to `main` deploys the server when CI passes and something it runs has changed. The token for that is `CLOUDFLARE_API_TOKEN` in the repository's `mcp` environment on GitHub. Rules aren't part of a deploy: [index them](#add-rules) yourself.

To set up a new deployment by hand:

`MCP_URL` is the exact public endpoint, `https://mcp.rulekeeper.stacksorcery.dev/mcp`. Its domain is set under `routes` in `wrangler.jsonc`. Clerk issues tokens for that URL only.

```sh
pnpm wrangler secret put CLERK_PUBLISHABLE_KEY
pnpm wrangler secret put CLERK_SECRET_KEY
pnpm wrangler secret put MCP_URL
pnpm wrangler secret put AGENT_TOKEN
pnpm run deploy
clerk agents mcp configure <MCP_URL> --instance prod
clerk agents mcp check <MCP_URL> --instance prod
```

To use it in Claude, add `MCP_URL` as a custom connector.
