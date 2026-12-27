---
version: 1
slug: "app-chat-tsx"
primary_target: "src/_pages/ruling-desk/ui/ruling-desk-page.tsx"
related_targets: ["app/page.tsx", "src/widgets/land/ui/land.tsx", "src/widgets/desk/ui/desk.tsx"]
---

# Ruling desk

Scope: the whole web app, `/` and `/chat/[sessionId]`. Mode: Operate.
Audience and job: a game master mid-session who needs a ruling in seconds on a laptop or tablet.
Constraints: one active game, no rulebook text shown, only Avatar Legends is indexed.

## Direction contract

THESIS: One game is one territory. You always know whose rules you are standing on. Refuses the chat thread with a bottom composer.
OWN-WORLD: Flat yellow land on a white ground, near-black ink, no grain or gradients. Onest, medium weight, tight display tracking. Capsule controls. One reference colour per game: sky, coral, green or lilac, used only on page capsules.
STORY: The visitor sees the active game, asks, reads the ruling first, then goes to the page in the book.
FIRST VIEWPORT: Yellow land fills the left third with a swelling coast and carries the game's name at 3rem, Switch game and earlier questions. On white: the question field on top, the newest ruling below it at 2.2rem, page capsules inline and collected at its end. Earlier rulings in the topic fold under it.
FORM: Zoo and gardens guide map, a dealt challenger the user chose, with yellow made predominant at their request. Signature: every game has its own coast. Switching redraws it, and it moves like a tide while the rulebook is searched, then settles. seed:825c45d20ecc776f7f9b230b2fcb9743
RISK: The land costs width, so below 60rem it becomes a band across the top with the coast along its lower edge.
