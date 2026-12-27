import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { startAgent, visit } from "./support/desk.tsx";

const FIELD = { name: "Rules question about Avatar Legends" };
const NOT_FOUND = /not in the search results/;

it("marks a page no search returned, once the ruling is complete", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How do players clear fatigue?{Enter}");
  const turn = await agent.nextTurn();
  turn.searches("clear fatigue");
  turn.finds({ section: "Playing the game > Fatigue", page: "96–97" });

  const opening = "Rest [Fatigue, p. 97](#cite) or eat [p. 12](#cite)";
  turn.writes(opening);
  const pages = await screen.findByRole("list", { name: "Where to check" });
  expect(within(pages).getAllByRole("listitem")).toHaveLength(2);
  expect(screen.queryByText(NOT_FOUND)).not.toBeInTheDocument();

  turn.rules(`${opening} [Fatigue](#cite) [Conditions](#cite).`);
  expect(await screen.findAllByText(NOT_FOUND)).toHaveLength(2);
  const items = within(pages).getAllByRole("listitem");
  expect(items).toHaveLength(4);
  expect(items[0]).toHaveTextContent(/^Fatigue\s*p\. 97$/);
  expect(items[1]).toHaveTextContent(/^p\. 12\s*not in the search results$/);
  expect(items[2]).toHaveTextContent(/^Fatigue$/);
  expect(items[3]).toHaveTextContent(/^Conditions\s*not in the search results$/);
});

it("checks every page of a cited range against what was found", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How does combat work?{Enter}");
  const turn = await agent.nextTurn();
  turn.searches("combat");
  turn.finds({ section: "Combat", page: "96–99" }, { section: "Stances", page: "120" });

  turn.rules("In turns [Combat, pp. 97–98](#cite), with a stance [p. 120](#cite), then rest [Combat, pp. 99–100](#cite).");

  const items = within(await screen.findByRole("list", { name: "Where to check" })).getAllByRole("listitem");
  expect(items).toHaveLength(3);
  expect(items[0]).toHaveTextContent(/^Combat\s*p\. 97–98$/);
  expect(items[1]).toHaveTextContent(/^p\. 120$/);
  expect(items[2]).toHaveTextContent(/^Combat\s*p\. 99–100\s*not in the search results$/);
});

it("holds back a citation until all of it has arrived", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How do players clear fatigue?{Enter}");
  const turn = await agent.nextTurn();

  turn.writes("Rest clears it [Fatigue, p. 9");

  expect(await screen.findByText("Rest clears it")).toBeInTheDocument();
  expect(screen.queryByText(/\[Fatigue/)).not.toBeInTheDocument();
});

it("warns when a ruling cites nothing", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "Can I ride a dragon?{Enter}");
  const turn = await agent.nextTurn();
  turn.searches("ride dragon");
  turn.finds();
  turn.rules("The rulebook doesn’t say.");

  expect(
    await screen.findByText("No page backs this up. Treat it as a suggestion, not a rule."),
  ).toBeInTheDocument();
});

it("says when the rulebook couldn't be searched", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How do players clear fatigue?{Enter}");
  const turn = await agent.nextTurn();
  turn.searches("clear fatigue");
  turn.cannotSearch();
  turn.rules("I can’t check that.");

  expect(await screen.findByText("The rulebook couldn’t be searched.")).toBeInTheDocument();
  expect(screen.getByText("I can’t check that.")).toBeInTheDocument();
  expect(screen.queryByText(/No page backs this up/)).not.toBeInTheDocument();
});

it("formats headings, tables and links", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How do moves work?{Enter}");
  (await agent.nextTurn()).rules(
    "# Steps\n\n[SRD](https://example.com/srd)\n\n| Roll | Result |\n|---|---|\n| 10+ | Hit |\n\n## Costs\n\n### Fatigue\n\n#### Limits",
  );

  // The question is the level 2 heading above them.
  expect(await screen.findByRole("heading", { level: 3, name: "Steps" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 3, name: "Costs" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 3, name: "Fatigue" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 4, name: "Limits" })).toBeInTheDocument();
  expect(within(screen.getByRole("table")).getByRole("cell", { name: "Hit" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "SRD" })).toHaveAttribute("href", "https://example.com/srd");
});
