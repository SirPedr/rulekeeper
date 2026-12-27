import { screen, within } from "@testing-library/react";
import { http } from "msw/http";
import { delay } from "msw/utils/delay";
import { expect, it } from "vitest";
import { network } from "../support/network.ts";
import { startAgent, visit } from "./support/desk.tsx";
import { signIn } from "./support/viewer.ts";

const FIELD = { name: "Rules question about Avatar Legends" };
const EARLIER = { name: "Earlier questions" };

it("starts a new topic and keeps the last one", async () => {
  const agent = startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);
  expect(screen.queryByRole("button", { name: "New topic" })).not.toBeInTheDocument();
  await user.type(field, "How do players clear fatigue?{Enter}");
  (await agent.nextTurn()).rules("Rest.");
  await screen.findByText("Rest.");

  await user.click(screen.getByRole("button", { name: "New topic" }));

  expect(screen.getByRole("heading", { name: "What needs a ruling?" })).toBeInTheDocument();
  expect(location.pathname).toBe("/");
  expect(field).toHaveFocus();
  const saved = within(screen.getByRole("navigation", EARLIER));
  expect(saved.getByRole("link", { name: "How do players clear fatigue?", current: false })).toBeInTheDocument();
});

it("reopens an earlier topic", async () => {
  const agent = startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);
  await user.type(field, "First?{Enter}");
  (await agent.nextTurn()).rules("The first ruling.");
  await screen.findByText("The first ruling.");
  await user.click(screen.getByRole("button", { name: "New topic" }));
  await user.type(field, "Second?{Enter}");
  (await agent.nextTurn()).rules("The second ruling.");
  await screen.findByText("The second ruling.");

  await user.click(screen.getByRole("link", { name: "First?" }));

  expect(await screen.findByText("The first ruling.")).toBeVisible();
  expect(screen.getByRole("heading", { level: 2, name: "First?" })).toBeInTheDocument();
  expect(location.pathname).toBe("/chat/topic-1");
  const link = screen.getByRole("link", { name: "First?", current: "page" });

  // Clicking the open topic doesn't load it again, even on a slow connection.
  network.use(
    http.get("*/eve/v1/session/:id/stream", async () => {
      await delay("infinite");
    }),
  );
  await user.click(link);
  expect(screen.getByText("The first ruling.")).toBeVisible();
});

it("leaves a modified click to the browser", async () => {
  const agent = startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);
  await user.type(field, "First?{Enter}");
  (await agent.nextTurn()).rules("The first ruling.");
  await screen.findByText("The first ruling.");
  await user.click(screen.getByRole("button", { name: "New topic" }));
  await user.type(field, "Second?{Enter}");
  (await agent.nextTurn()).rules("The second ruling.");
  await screen.findByText("The second ruling.");

  let leftToBrowser = false;
  const browser = (click: MouseEvent) => {
    leftToBrowser = !click.defaultPrevented;
    // jsdom can't open a new tab.
    click.preventDefault();
  };
  addEventListener("click", browser, { once: true });
  await user.keyboard("{Control>}");
  await user.click(screen.getByRole("link", { name: "First?" }));
  await user.keyboard("{/Control}");

  expect(leftToBrowser).toBe(true);
  expect(screen.getByRole("heading", { level: 2, name: "Second?" })).toBeInTheDocument();
  expect(location.pathname).toBe("/chat/topic-2");
});

it("opens a topic from its link, with the game it was about", async () => {
  const agent = startAgent();
  agent.remembers("shared", {
    question: "How does flanking work?",
    ruling: "It gives a bonus.",
    ruleset: "pathfinder-2e",
  });
  await visit("/chat/shared");

  expect(await screen.findByRole("heading", { level: 1, name: "Pathfinder 2e" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 2, name: "How does flanking work?" })).toBeInTheDocument();
  expect(await screen.findByText("It gives a bonus.")).toBeVisible();
});

it("waits for a topic to load", async () => {
  startAgent();
  network.use(
    http.get("*/eve/v1/session/:id/stream", async () => {
      await delay("infinite");
    }),
  );
  await visit("/chat/slow");

  expect(await screen.findByRole("status")).toHaveTextContent("Opening the topic");
  expect(screen.getByRole("textbox", FIELD)).toBeDisabled();
});

it("lists the six newest questions", async () => {
  const agent = startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);
  for (let n = 1; n <= 7; n++) {
    await user.type(field, `Question ${n}?{Enter}`);
    (await agent.nextTurn()).rules(`Ruling ${n}.`);
    await screen.findByText(`Ruling ${n}.`);
    if (n < 7) await user.click(screen.getByRole("button", { name: "New topic" }));
  }

  const links = within(screen.getByRole("navigation", EARLIER)).getAllByRole("link");
  expect(links.map((link) => link.textContent)).toEqual([7, 6, 5, 4, 3, 2].map((n) => `Question ${n}?`));
});

it("keeps each user's questions apart", async () => {
  const agent = startAgent();
  const ana = await visit();
  await ana.user.type(screen.getByRole("textbox", FIELD), "How do players clear fatigue?{Enter}");
  (await agent.nextTurn()).rules("Rest.");
  await screen.findByText("Rest.");
  ana.leave();

  signIn("user_ben");
  const ben = await visit();
  expect(screen.queryByRole("navigation", EARLIER)).not.toBeInTheDocument();
  ben.leave();

  signIn("user_ana");
  await visit();
  expect(screen.getByRole("link", { name: "How do players clear fatigue?" })).toBeInTheDocument();
});

it("starts clean when saved questions can't be read", async () => {
  const agent = startAgent();
  const { user, leave } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How do players clear fatigue?{Enter}");
  (await agent.nextTurn()).rules("Rest.");
  await screen.findByText("Rest.");
  leave();

  for (const key of Object.keys(localStorage)) localStorage.setItem(key, "{");
  await visit();

  expect(screen.getByRole("heading", { name: "What needs a ruling?" })).toBeInTheDocument();
  expect(screen.queryByRole("navigation", EARLIER)).not.toBeInTheDocument();
});
