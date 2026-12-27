# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A game master in the middle of a tabletop RPG session, on a laptop or tablet at the table, who needs a ruling in seconds while the players wait. Players and people preparing between sessions can use it too, but they don't drive decisions.

## Product Purpose

Rulekeeper answers rules questions for tabletop RPG systems and says where in the book the rule is. It succeeds when the GM gets a ruling they can apply, and a section and page to check, without stopping the game.

## Positioning

Rulings come only from passages found in the active game's rulebook, each cited by section and page. When the passages don't settle a question, Rulekeeper says so instead of guessing.

## Operating Context

- One game is active at a time. Everything is scoped to it, with a quick switch to another.
- Questions arrive mid-scene, often as fragments, and often lead to a follow-up.
- The GM usually has the book at hand, so a page number is directly useful.

## Capabilities and Constraints

- An eve agent searches one ruleset by meaning through the `search_rules` MCP tool and writes the ruling.
- Search results carry the ruleset name, section and page. Section and page can be missing.
- **Never show rulebook text in the interface**, because the books are copyrighted. Show the ruling in our own words, with section and page.
- Avatar Legends: The Roleplaying Game is the only indexed ruleset. Its text is a Portuguese translation, so section names are in Portuguese.
- Planned rulesets: D&D 5e, Pathfinder 2e and Call of Cthulhu. They have no indexed text yet, and the interface must not suggest otherwise.
- The agent answers in the language of the question. The interface is in English; whether to add Portuguese is undecided.
- Users sign in with Clerk.
- eve keeps each conversation at its own URL. It has no endpoint that lists a user's conversations.

## Brand Commitments

The name is Rulekeeper. No other brand asset exists.

## Evidence on Hand

- `apps/rulekeeper/rules/avatar-legends/avatar-legends.md`: the converted rulebook, ignored by git and not for display.
- No testimonials, usage numbers, publisher endorsements or licences exist. Don't imply any.

## Product Principles

1. The ruling comes first. Detail, evidence and controls come after it.
2. Every ruling shows where to check it, or says that it can't.
3. The active game is always obvious. A ruling from the wrong game is worse than none.
4. Be honest about coverage: what is indexed, what was found and what wasn't.
5. Asking the next question never takes more than typing it.
