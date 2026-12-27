---
name: Rulekeeper
description: One game is one territory of flat yellow land.
colors:
  land: "#ffd93b"
  land-dark: "#f0c419"
  ink: "#211d0a"
  ground: "#ffffff"
  ground-dark: "#1b1910"
  text-dark: "#f6f1dc"
  muted: "#665e35"
  muted-dark: "#b9b08a"
  field: "#fdf7dc"
  field-dark: "#2a2719"
  field-edge: "#8c8146"
  field-edge-dark: "#857c52"
  line: "#eae3bf"
  line-dark: "#3b3723"
  error: "#a3271f"
  error-dark: "#ffab9e"
  mark-avatar-legends: "#a5dcff"
  mark-dnd-5e: "#ffb5a3"
  mark-pathfinder-2e: "#b7e79f"
  mark-call-of-cthulhu: "#dcc6ff"
typography:
  display:
    fontFamily: "Onest, sans-serif"
    fontSize: "3rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Onest, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Onest, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Onest, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  capsule: "99px"
  field: "1.875rem"
  block: "1.4rem"
components:
  button-solid:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    typography: "{typography.label}"
    rounded: "{rounded.capsule}"
    padding: "0.5625rem 1.125rem"
  button-outline:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.capsule}"
    padding: "0.5625rem 1.125rem"
  question-field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "1rem 4.25rem 1rem 1.625rem"
  page-capsule:
    backgroundColor: "{colors.mark-avatar-legends}"
    textColor: "{colors.ink}"
    rounded: "{rounded.block}"
    padding: "0.5625rem 1.125rem"
---

# Design System: Rulekeeper

## Overview

**Creative North Star: "The Park Map"**

Each game is a territory, drawn like an area on an illustrated park map: one flowing shape of flat yellow with a coastline of its own. The land says whose rules you are in. Everything you read sits on plain ground beside it.

The result is bright, calm and quick to scan. Identity lives in the land. The ruling, the question field and the page capsules stay plain.

## Colors

Yellow owns a third of the screen. Dark mode follows the system: the land stays yellow and the ground goes dark.

- **Land** (`land`): the territory and the Ask button. Text on it is always `ink`, in both modes.
- **Ink** (`ink`): text, and the solid button.
- **Field** (`field`): the question field.
- **Marks** (`mark-*`): one per game, used only for page references.

**The Mark Rule.** A mark colour means "a page to check". Use it for nothing else.

## Typography

**Font:** Onest, self-hosted by `next/font`. One family at three weights: 400 for text, 500 for display and labels, 600 for emphasis.

- **Display:** the game's name. 2.25rem on narrow screens.
- **Headline:** the ruling's opening sentence. 1.625rem on phones. 1.375rem when it runs long or sits in a folded ruling.
- **Body:** at most 41.25rem wide.

## Layout

The land is fixed on the left at `clamp(20rem, 37vw, 34rem)`, and its text keeps to 72% of that so it never meets the coast. The question field sticks to the top of the ground, with the newest ruling below it. Earlier rulings in the topic fold underneath.

Below 60rem the land becomes a band across the top with the coast along its lower edge.

## Elevation & Depth

Flat. No shadows, gradients or grain. Depth comes only from land against ground.

## Shapes

Capsules for controls and references, a large radius for the field, and one organic coast. No sharp boxes or cards. A dashed 1.5px outline means something is missing: a game without a rulebook, a page that no search returned, or a ruling without a page.

## Components

- **Coast** (`src/widgets/land/ui/coast.tsx`): a spline through seven values per game. It redraws when the game changes, moves like a tide while the rulebook is searched, then settles. With reduced motion it changes at once.
- **Buttons:** solid ink for the main action on land, otherwise a 1.5px outline. Focus is a 2.5px outline in the text colour.
- **Question field:** the send button turns yellow once there is text, and becomes Stop while an answer is written.
- **Page capsules:** small and inline after each statement, then larger at the end with the section name.

## Do's and Don'ts

- **Do** give every new game its own coast and mark colour in `src/entities/ruleset/model/rulesets.ts`.
- **Do** keep the ruling's first sentence as the largest text on the ground.
- **Don't** recolour the land per game. Yellow is the brand.
- **Don't** put reading text on the land, or decoration on the ground.
- **Don't** show rulebook passages.
