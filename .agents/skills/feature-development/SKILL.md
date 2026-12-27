---
name: feature-development
description: Where code goes and how it is structured, marked up and styled in the Rulekeeper web app, with dos and don'ts for Feature-Sliced Design layers, imports, components, semantic HTML, accessibility and CSS. Use whenever a feature, component, hook, style or route is added or changed in apps/web, even for a small change.
---

# Feature development for Rulekeeper

This skill is about structure: which folder code belongs in, what may import what, how a component is written, marked up and styled.

It has partners:

- The **ui-development** skill, **DESIGN.md** and **PRODUCT.md** decide how things look and read. Follow them for anything visual.
- **apps/web/AGENTS.md** tells you to read the bundled Next.js docs before writing code. This Next.js differs from the one you know.

The web app follows [Feature-Sliced Design](https://feature-sliced.design). The `steiger` linter checks it.

## Map

```
apps/web/
  app/                      Next.js routes. Nothing else.
    layout.tsx
    page.tsx
    chat/[sessionId]/page.tsx
  src/
    _app/styles/            Global CSS: layer order, reset, tokens, base, Clerk fixes.
    _pages/
      ruling-desk/          The only screen. Its hook holds the screen's state; its component wires the widgets.
    widgets/
      land/                 The yellow land: game name, switching games, topics, the coast.
      desk/                 The ground: question field, newest ruling, earlier rulings, errors, start prompt.
    entities/
      ruleset/              The games and what is known about each.
      topic/                Saved topics, their URL, and the list that links to them.
      ruling/               Turns, citations, searches, and how a ruling is shown.
    shared/
      ui/                   Button, StatusMessage.
      lib/                  cx, for joining class names.
```

`_app` and `_pages` carry an underscore so Next.js doesn't mistake them for its own `app` and `pages` folders.

Inside a slice, code is grouped by purpose into segments: `ui` (components and their CSS), `model` (state, data, types), `lib` (helpers), `api` (requests), `config`.

## Where does new code go

Go down the list and stop at the first match:

1. **A route file** goes in `app/`. It only renders a page from `_pages`. No logic.
2. **Wiring and state of one screen** go in `_pages/<page>/model`.
3. **A large block of one screen** is a widget.
4. **A user action reused by two or more slices** becomes `features/<verb-noun>`. No feature exists yet. When you create the first one, add `features` to the `@layer` list in `_app/styles/index.css`, between `entities` and `widgets`.
5. **A domain thing with data and its own display**, like a game, a topic or a ruling, is an entity.
6. **Code that knows nothing about games, topics or rulings** goes in `shared`.

Do:
- Start in the page or widget that needs the code. Move it down a layer on its second use.
- Keep everything about one game in `entities/ruleset`, so adding a game means editing one file.

Don't:
- Create a slice for something used once.
- Create a `features` slice for an interaction only one widget has.

## Imports

Layers, highest first: `_app`, `_pages`, `widgets`, `entities`, `shared`.

Do:
- Import only from layers below yours.
- Import another slice through its `index.ts`, with the alias: `import { Ruling } from "@/entities/ruling"`.
- Import inside a slice with a relative path that keeps the extension: `import { shoreline } from "../lib/shoreline.ts"`.
- List each export by name in `index.ts`. Export only what another slice uses.

Don't:
- Import a slice from another slice on the same layer. Entities never import each other. Lift the shared part to the layer above, or pass it in as a prop. `@x` cross-imports are a last resort.
- Reach into a slice's files from outside (`@/entities/ruling/model/turns.ts`).
- Write `export *`.
- Name a segment after what the code is: `components`, `hooks`, `utils`, `types`. Name it after what it's for.

## Components

Do:
- Write one component per file. Name the file in kebab-case after the component: `GameMenu` lives in `game-menu.tsx`.
- Type props inline in the signature, and name callbacks `onX`.
- Keep state in the component that uses it. When two widgets need it, lift it to the page's hook.
- Use `Button` and `StatusMessage` from `@/shared/ui`.
- Take `ref` as a normal prop. This is React 19.

Don't:
- Add `"use client"` anywhere but the page component. Everything below it is already client code.
- Write a raw `<button>` with its own styles.
- Put a game's name, colour or examples in a component. Read them from the `Ruleset`.
- Check or cast the shape of agent data in a component. Do it once in the entity's `model`.

## Markup and accessibility

Do:
- Keep one `header`, one `main` and one `h1` per page.
- Keep headings in order without skipping a level. Headings the agent writes start at `h3`.
- Use native `button`, `a`, `form`, `details` and lists. A link has a real `href`, so it can open in a new tab.
- Give an icon button an `aria-label` and its SVG `aria-hidden="true"`.
- Create ids with `useId()`.
- Put `aria-expanded` and `aria-controls` on a button that shows or hides something.
- Mark the active item with `aria-current`.
- Announce progress with `role="status"` and failures with `role="alert"`.
- Return focus to the control that opened something when it closes.
- Give every keyboard shortcut a visible control that does the same.
- Respect `prefers-reduced-motion`.

Don't:
- Use a `div` or `span` with a click handler.
- Show a state with colour alone.
- Hard-code an `id`.

## CSS

Plain CSS, in a file beside the component.

1. **Layers follow the folders.** `_app/styles/index.css` declares `@layer reset, tokens, base, shared, entities, widgets, pages`. Wrap each component stylesheet in the layer its folder is on. A widget can then restyle a shared `Button` with one extra class and no specificity tricks.
2. **One block per component.** `land.tsx` imports `land.css`, which styles `.land`. A small component that only renders elements of its parent's block (`coast.tsx`, `page-list.tsx`) has no stylesheet of its own.
3. **BEM names.** `block`, `block__element`, `block--modifier`, in kebab-case. The block is named after the file.
4. **Single-class selectors.** You may add a pseudo-class, a pseudo-element, or a native state such as `[aria-current]`, `[open]` or `:disabled` in place of a state modifier.
5. **Nest** states, pseudo-elements and media queries inside the block's rule, after its declarations. Elements stay at the top level, because `&__element` isn't valid CSS.
6. **Tokens.** Take colours, sizes and radii from `tokens.css`. A variant sets a custom property private to the block instead of repeating declarations.
7. **Logical properties.** `margin-block-start`, `padding-inline`, `inset-inline-end`, `text-align: start`.
8. **Two breakpoints.** `@media (width < 60rem)`, where the land becomes a band, and `@media (width < 36rem)`, where phone type sizes apply. Nest them in the block they change.

```css
@layer widgets {
  .game-menu__option {
    --game-menu-edge: transparent;

    border-color: var(--game-menu-edge);
    font-size: var(--text-body);
    text-align: start;

    &[aria-current] {
      --game-menu-edge: var(--ink);
    }

    @media (width < 60rem) {
      font-size: var(--text-label);
    }
  }
}
```

In use: `@layer`, nesting, custom properties, `light-dark()`, `:where()`, logical properties, range media queries, `text-wrap`, `field-sizing`.

Don't:
- Style an element by tag. The exceptions are `reset.css`, `base.css`, and inside `.ruling__body`, whose content the agent writes.
- Write a stylesheet outside a layer. The exception is `clerk.css`, because Clerk's own styles aren't layered.
- Raise specificity or use `!important` to win. Move the rule to the right layer.
- Use `@scope`, CSS Modules, a preprocessor or a utility framework.
- Write inline styles. The exception is setting a custom property, as the page does with `--mark`.
- Change a value while moving a rule. Change values on purpose, with the design documents open.

## Before you finish

Run these from the repository root. All three must pass:

```sh
pnpm --filter @rulekeeper/web typecheck
pnpm --filter @rulekeeper/web lint
pnpm --filter @rulekeeper/web build
```

If the linter reports a problem, fix the structure. Don't turn the rule off.

Then do the browser checks in the ui-development skill.
