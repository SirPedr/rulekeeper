import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { startAgent, visit } from "./support/desk.tsx";

const FIELD = { name: "Rules question about Avatar Legends" };
const EARLIER = { name: "Earlier questions" };

it("switches to a game without a rulebook, and remembers it", async () => {
  startAgent();
  const { user, leave } = await visit();
  const switchGame = screen.getByRole("button", { name: "Switch game", expanded: false });
  expect(screen.queryByRole("button", { name: /^D&D 5e/ })).not.toBeInTheDocument();

  await user.click(switchGame);
  expect(switchGame).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("button", { name: "Avatar Legends", current: true })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /^D&D 5e/ }));
  expect(screen.getByRole("heading", { level: 1, name: "D&D 5e" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "D&D 5e has no rulebook yet" })).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Rules question about D&D 5e" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Switch game", expanded: false })).toBeInTheDocument();
  leave();

  await visit();
  expect(screen.getByRole("heading", { level: 1, name: "D&D 5e" })).toBeInTheDocument();
});

it("never mixes two games in one topic", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How do players clear fatigue?{Enter}");
  (await agent.nextTurn()).rules("Rest.");
  await screen.findByText("Rest.");

  await user.click(screen.getByRole("button", { name: "Switch game" }));
  await user.click(screen.getByRole("button", { name: /^D&D 5e/ }));
  expect(screen.queryByText("Rest.")).not.toBeInTheDocument();
  expect(location.pathname).toBe("/");
  expect(screen.queryByRole("navigation", EARLIER)).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Switch game" }));
  await user.click(screen.getByRole("button", { name: "Avatar Legends" }));
  const saved = within(screen.getByRole("navigation", EARLIER));
  expect(saved.getByRole("link", { name: "How do players clear fatigue?" })).toBeInTheDocument();
});

it("stays on the topic when the same game is picked", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How do players clear fatigue?{Enter}");
  (await agent.nextTurn()).rules("Rest.");
  await screen.findByText("Rest.");

  await user.click(screen.getByRole("button", { name: "Switch game" }));
  await user.click(screen.getByRole("button", { name: "Avatar Legends" }));

  expect(screen.getByText("Rest.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Switch game", expanded: false })).toBeInTheDocument();
});

it("closes the game list with Escape and returns focus", async () => {
  startAgent();
  const { user } = await visit();
  const switchGame = screen.getByRole("button", { name: "Switch game" });
  await user.click(switchGame);
  await user.tab();
  expect(screen.getByRole("button", { name: "Avatar Legends" })).toHaveFocus();

  await user.keyboard("{Escape}");
  expect(switchGame).toHaveFocus();
  expect(screen.queryByRole("button", { name: "Avatar Legends" })).not.toBeInTheDocument();

  // Focus is still on the button when the list opens.
  await user.keyboard("{Enter}");
  expect(screen.getByRole("button", { name: "Avatar Legends" })).toBeInTheDocument();
  await user.keyboard("{Escape}");
  expect(switchGame).toHaveFocus();
  expect(screen.queryByRole("button", { name: "Avatar Legends" })).not.toBeInTheDocument();
});
