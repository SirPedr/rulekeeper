import { fireEvent, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { startAgent, visit } from "./support/desk.tsx";

const FIELD = { name: "Rules question about Avatar Legends" };

it("answers a question with the page to check, and saves the topic", async () => {
  const agent = startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);
  expect(field).toHaveFocus();

  await user.type(field, "How do players clear fatigue?{Enter}");
  const turn = await agent.nextTurn();
  expect(turn.question).toBe("How do players clear fatigue?");
  expect(turn.context).toEqual({ activeRuleset: "avatar-legends", activeRulesetName: "Avatar Legends" });
  expect(field).toHaveValue("");
  expect(await screen.findByRole("heading", { level: 2, name: "How do players clear fatigue?" })).toBeInTheDocument();

  turn.searches("clear fatigue");
  expect(await screen.findByText("Searching Avatar Legends for “clear fatigue”")).toBeInTheDocument();
  turn.finds({ section: "Playing the game > Fatigue", page: "96–97" });
  expect(await screen.findByText("Reading what the search found")).toBeInTheDocument();

  turn.rules("Resting clears it [Fatigue, p. 97](#cite).");
  const pages = await screen.findByRole("list", { name: "Where to check" });
  expect(within(pages).getByRole("listitem")).toHaveTextContent(/Fatigue.*p\. 97/);
  expect(await screen.findByText("Searched Avatar Legends for “clear fatigue”.")).toBeInTheDocument();
  // The books are copyrighted, so passages never reach the screen.
  expect(screen.queryByText(/Passage text/)).not.toBeInTheDocument();

  const saved = within(screen.getByRole("navigation", { name: "Earlier questions" }));
  expect(saved.getByRole("link", { name: "How do players clear fatigue?", current: "page" })).toBeInTheDocument();
  expect(location.pathname).toBe("/chat/topic-1");
});

it("asks one of the example questions", async () => {
  const agent = startAgent();
  const { user } = await visit();

  await user.click(screen.getByRole("button", { name: "What does each condition do?" }));

  expect((await agent.nextTurn()).question).toBe("What does each condition do?");
});

it("sends with the Ask button, but never sends an empty question", async () => {
  const agent = startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);
  expect(screen.getByRole("button", { name: "Ask" })).toBeDisabled();

  await user.type(field, "   {Enter}");
  expect(screen.getByRole("button", { name: "Ask" })).toBeDisabled();
  expect(screen.getByRole("heading", { name: "What needs a ruling?" })).toBeInTheDocument();

  await user.type(field, "How does balance work?  ");
  await user.click(screen.getByRole("button", { name: "Ask" }));
  expect((await agent.nextTurn()).question).toBe("How does balance work?");
});

it("adds a line with Shift+Enter instead of sending", async () => {
  startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);

  await user.type(field, "one{Shift>}{Enter}{/Shift}two");

  expect(field).toHaveValue("one\ntwo");
  expect(screen.queryByRole("heading", { level: 2, name: /^one/ })).not.toBeInTheDocument();
});

it("doesn't send while an input method is composing", async () => {
  startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);
  await user.type(field, "a");

  // user-event can't compose text.
  fireEvent.keyDown(field, { key: "Enter", isComposing: true });

  expect(field).toHaveValue("a");
});

it("jumps to the question field with /", async () => {
  startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);
  await user.tab();
  expect(field).not.toHaveFocus();

  // With Ctrl it belongs to the browser.
  await user.keyboard("{Control>}/{/Control}");
  expect(field).not.toHaveFocus();

  await user.keyboard("/");
  expect(field).toHaveFocus();
  expect(field).toHaveValue("");

  await user.keyboard("/");
  expect(field).toHaveValue("/");
});

it("keeps earlier rulings folded under a follow-up", async () => {
  const agent = startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);
  await user.type(field, "How do players clear fatigue?{Enter}");
  (await agent.nextTurn()).rules("Resting clears it.");
  expect(await screen.findByText("Resting clears it.")).toBeVisible();

  await user.type(field, "And in combat?{Enter}");
  (await agent.nextTurn()).rules("Not in combat.");

  expect(await screen.findByText("Not in combat.")).toBeVisible();
  expect(screen.getByRole("heading", { level: 2, name: "And in combat?" })).toBeInTheDocument();
  const earlier = within(screen.getByRole("region", { name: "Earlier in this topic" }));
  expect(earlier.getByText("Resting clears it.")).not.toBeVisible();
  await user.click(earlier.getByText("How do players clear fatigue?"));
  expect(earlier.getByText("Resting clears it.")).toBeVisible();

  // A follow-up belongs to the same topic.
  expect(within(screen.getByRole("navigation", { name: "Earlier questions" })).getAllByRole("link")).toHaveLength(1);
});

it("takes in a correction while it works", async () => {
  const agent = startAgent();
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);
  await user.type(field, "What does afraid do?{Enter}");
  const turn = await agent.nextTurn();
  turn.searches("afraid");
  expect(await screen.findByRole("button", { name: "Stop" })).toBeInTheDocument();

  await user.type(field, "I meant angry");
  expect(screen.getByRole("button", { name: "Ask" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Stop" })).not.toBeInTheDocument();
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("heading", { level: 2, name: "I meant angry" })).toBeInTheDocument();
  turn.finds();
  turn.rules("Angry characters strike back.");

  expect(await screen.findByText("Angry characters strike back.")).toBeVisible();
  expect(screen.getByRole("heading", { level: 2, name: "I meant angry" })).toBeInTheDocument();
});

it("stops an answer", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How do players clear fatigue?{Enter}");
  (await agent.nextTurn()).searches("fatigue");
  expect(await screen.findByText("Searching Avatar Legends for “fatigue”")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Stop" }));

  expect(await screen.findByText("No ruling. The answer was stopped before it was written.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Ask" })).toBeInTheDocument();
});
