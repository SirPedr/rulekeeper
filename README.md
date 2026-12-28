# Rulekeeper

Rulekeeper answers tabletop RPG rules questions and tells you where in the book to check. It's made for a game master in the middle of a session: ask in plain language, get a short ruling with its section and page, and keep playing.

Rulings are based only on passages found in the game's rulebook. If those don't settle the question, Rulekeeper says so instead of guessing.

Try it at [rulekeeper.stacksorcery.dev](https://rulekeeper.stacksorcery.dev). You need to sign in. *Avatar Legends: The Roleplaying Game* is the only game with a rulebook so far.

## How it works

```mermaid
flowchart LR
    PDF[Rulebook PDF] -->|convert| MD[Markdown with page markers]
    MD -->|ingest| Index[(Search index)]
    GM([Game master]) -->|question| Web[Web app and agent]
    Web -->|search_rules| MCP[MCP server]
    Client([Other MCP clients]) -->|search_rules| MCP
    MCP -->|query| Index
```

**Preparing a rulebook** happens once per book:

1. **Convert.** The PDF becomes Markdown, with a marker where each page starts.
2. **Ingest.** The Markdown is split into passages at its headings. Each passage is stored with its section, its page and an embedding: a list of numbers that represents its meaning.

**Answering a question** happens every time someone asks:

1. **Search.** The agent calls `search_rules`, which embeds the question and returns the passages closest in meaning. This is how "How do I recover?" can find a section called "Clearing fatigue".
2. **Rule.** The agent writes the ruling in its own words and cites the section and page of each passage it used.
3. **Check.** The web app compares those citations with the search results and marks any that no search returned.

Search is a separate [MCP](https://modelcontextprotocol.io) server, so other AI clients, such as Claude, can use it too.

## What's in the repository

| Folder | What it does | Built with |
| --- | --- | --- |
| [`apps/web`](apps/web/README.md) | The site, and the agent that writes rulings | Next.js, eve, Claude, Clerk |
| [`apps/rulekeeper`](apps/rulekeeper/README.md) | The MCP server, and the script that ingests rulebooks | Cloudflare Workers, Workers AI, Vectorize, Clerk |
| [`packages/pdf-to-markdown`](packages/pdf-to-markdown) | The PDF converter | Python, Marker |

## Run it locally

You need Node 24, pnpm, [uv](https://docs.astral.sh/uv/) to convert PDFs, accounts with Cloudflare and Clerk, an Anthropic API key, and your own copy of a rulebook.

1. Install the dependencies with `pnpm install`.
2. [Set up the MCP server](apps/rulekeeper/README.md#set-up), then [add a rulebook](apps/rulekeeper/README.md#add-rules).
3. [Set up the web app](apps/web/README.md#set-up).
4. Run `pnpm dev` and open <http://localhost:3000>.

Local searches use the real Workers AI and Vectorize, and rulings use the Anthropic API, so both count towards your usage.

## Develop

Run these from the repository root. They need no accounts or keys:

| Command | What it does |
| --- | --- |
| `pnpm lint` | Checks the web app's structure |
| `pnpm typecheck` | Checks types in both apps |
| `pnpm test` | Runs both apps' tests |
| `pnpm build` | Builds both apps |

CI runs all four on every push to `main`. If they pass, it deploys the apps that changed. Rulebooks aren't part of a deploy: ingest them yourself.

Before changing the web app, read [`PRODUCT.md`](apps/web/PRODUCT.md) for what it must do, [`DESIGN.md`](apps/web/DESIGN.md) for how it looks, and the [feature development guide](.agents/skills/feature-development/SKILL.md) for how the code is organized and tested.

## Rulebooks are copyrighted

Keep their text out of git and out of the interface. `apps/rulekeeper/rules/` is ignored for this reason, and the web app shows only rulings, sections and pages.

## License

Copyright © 2026 Pedro Paulo de Aguiar Gama Barbosa. Licensed under the [GNU Affero General Public License, version 3 only](LICENSE.md) (`AGPL-3.0-only`).

You can use, change and sell Rulekeeper. If you distribute it, or let people use a modified version over a network, you must offer those people its source code under the same license. The license doesn't cover rulebooks, which belong to their publishers.
