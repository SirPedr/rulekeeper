---
name: ui-development
description: How to build UI for the Rulekeeper web app, with dos and don'ts for its layout, color, type, controls, rulings, page references, states, motion and copy. Use when adding, changing, restyling or reviewing any screen, component, state or interface text in the web app, even for small tweaks.
---

# UI development for Rulekeeper

Rulekeeper gives a game master a ruling in seconds, in the middle of a session, on a laptop or tablet. Judge every element by that moment: people are waiting, and the rulebook is on the table.

Read the web app's two design documents before you start:

- **PRODUCT.md** says who it's for, what it can do and what it must never do.
- **DESIGN.md** has the colors, type sizes, radii and component specs. Take values from there; this skill doesn't repeat them.

If this skill disagrees with them, they win. If your change makes them wrong, update them too.

## The idea to protect

Each game is a territory on a park map: a flat shape of yellow **land** with its own coastline. The land says whose rules you are in. Everything you read sits on the plain **ground** beside it.

The user chose this after rejecting a first set of designs as clunky. They asked for something modern, with an identity, and mostly yellow.

When you add an element, first decide where it belongs:

- **Land:** which game is active, switching games, and moving between topics.
- **Ground:** asking, reading and checking.

## Look

Do:
- Keep yellow the dominant color, in light and dark mode. Text on it is always the dark ink.
- Give each game its own coastline and reference color.
- Use capsules for controls and references, and spacing or a thin line to separate content.
- Create hierarchy with size and space. Medium weight is enough for headings.
- Check both color modes. Dark mode changes the ground, not the idea.

Don't:
- Recolor the land for each game.
- Use a game's reference color for anything but page references. It means "a page to check".
- Add shadows, gradients, grain, glass, cards or sharp boxes.
- Use fantasy decoration: parchment, dragons, dice emblems, medieval lettering.
- Make it heavy with thick bars, huge numerals or large blocks of extra color.
- Use emoji or text symbols as icons. Draw SVGs in the same rounded stroke as the existing ones.

## Asking

Do:
- Keep the question field at the top and in reach while the user scrolls.
- Name the active game in the field, so the scope is clear before asking.
- Put a question back in the field if it couldn't be sent.
- Keep Enter to send, Shift+Enter for a new line, and `/` to jump to the field.

Don't:
- Turn it back into a chat, with message bubbles or a field at the bottom.
- Mix two games in one topic. Switching games starts a new one.
- Put a step between the user and their question, such as a dialog or a required setting.

## Rulings

Do:
- Show the newest ruling first, with its opening sentence as the largest text on the ground.
- Fold earlier rulings in the topic below it.
- Allow for a long opening. The agent doesn't always keep it short, so long ones are set smaller.
- Style everything the agent can write: lists, tables, headings, bold text and long words. Let wide tables scroll on their own.
- Handle a half-written answer. Don't show a citation until all of it has arrived.

Don't:
- Put badges, metadata or controls above the ruling.
- Label it "AI answer" or add a general disclaimer. Say what is uncertain about this ruling.
- Write text that depends on an earlier ruling being visible.

## Page references

The page number is what sends the user to the book, so it's the most important thing after the ruling.

Do:
- Show the page right after the statement it supports, then collect section and page at the end.
- Write "p. 100", not a bare number that could be read as a quantity or a footnote.
- Handle a missing section or page. Either can be absent.
- Keep section names in the rulebook's language. They have to match the printed book.
- Mark a page that no search returned.

Don't:
- **Show rulebook text**, even in a tooltip, preview, "show source" control or error. The books are copyrighted. Many citation patterns recommend quoting the source; that advice doesn't apply here.
- Make a reference look like a link unless it opens something.

## States

Design these along with the normal state:

| State | What to show |
| --- | --- |
| Nothing asked yet | What you get, plus example questions that work |
| Searching | The game, and the search terms once known |
| Writing | The answer as it arrives, and a way to stop |
| Stopped | That there is no ruling |
| Not settled by the book | That it isn't, in the opening sentence |
| No page behind it | That it's a suggestion, not a rule |
| Failed | What went wrong, and a way to ask again |
| Game without a rulebook | That it can't be asked about yet |

Do:
- Use the dashed outline when something is missing, always with words that say what.
- Say what was searched, so the user can judge a miss.

Don't:
- Show a spinner alone, or leave the page blank.
- Report a failed search if a retry succeeded.
- Suggest that a game is supported before its rulebook has been added.

## Motion

Do:
- Let the coastline be the one expressive movement. It redraws on a game switch, moves while searching, then settles.
- Keep other transitions to short color changes.
- Respect reduced motion, and stop animating once things settle.

Don't:
- Animate content in on page load, or make the user wait for an animation.
- Add a second attention-grabbing movement.

## Small screens and access

Do:
- Turn the land into a band across the top on narrow screens, with the coast along its lower edge.
- Keep text clear of the coast at every point of its curve, including while it moves.
- Check a wide screen, a tablet and a phone, using long game names, long questions and long rulings.
- Use native buttons, links, lists, forms and disclosure elements. Give icon buttons a label.
- Keep focus visible on both land and ground, and announce progress and errors to screen readers.

Don't:
- Hide something behind hover. Tablets are a main device.
- Rely on color alone.

## Words

- Use the same words everywhere: **game**, **topic**, **ruling**, **rulebook**, **page**.
- Name buttons after what they do: "Switch game", "New topic", "Ask again".
- Write short, plain sentences. The reader is glancing.
- Keep the interface in English. Rulings follow the language of the question, so leave room for longer text and accented letters.

## Before you finish

Look at the result in a browser rather than trusting the code:

1. Ask a real question, a follow-up, and one the rulebook can't answer.
2. Go through each state your change affects.
3. Check light and dark mode at phone, tablet and laptop widths.
4. Ask yourself: is the active game obvious, is the ruling the first thing you read, and can you find the page at a glance?

## Where this comes from

Use these for reasoning, not as designs to copy.

- [Archives of Nethys](https://2e.aonprd.com/Conditions.aspx), [COMP/CON](https://compcon.app) and [Demiplane](https://www.demiplane.com): tools this audience knows. When reviewed, all three were dark, and the first two were dense with heavy bars. Rulekeeper is deliberately bright and calm.
- [Perplexity](https://www.perplexity.ai) and [Raycast](https://www.raycast.com): clean and quick, but without a look of their own. Match the clarity, keep the identity.
- [Study of 253 search results screens](https://screenrove.com/blog/search-results-ui-design): show the scope, let the AI admit a miss, and offer a next step.
- [AI answers with citations](https://envydesign.jp/patterns/en/ai-answer-citations/): cite each statement and mark what has no source. Ignore its advice to quote the source.
- [Demiplane case study](https://billysweetman.com/case-study-demiplane): one system themed for many games, with key information always visible.

If the `impeccable` skill is available, use it for larger design work. This skill and the two design documents set the direction.
