import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw/http";
import { expect, it } from "vitest";
import { network } from "../support/network.ts";
import { startAgent, visit } from "./support/desk.tsx";

const FIELD = { name: "Rules question about Avatar Legends" };

const unavailable = () =>
  HttpResponse.json({ ok: false, error: "The agent is unavailable." }, { status: 503 });

it("gives the question back when it can't be sent, and shows the ruling once it can", async () => {
  const agent = startAgent();
  network.use(http.post("*/eve/v1/session", unavailable, { once: true }));
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);

  await user.type(field, "How do players clear fatigue?{Enter}");
  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("That didn’t work: The agent is unavailable.");
  await waitFor(() => expect(field).toHaveValue("How do players clear fatigue?"));

  await user.click(within(alert).getByRole("button", { name: "Ask again" }));
  const turn = await agent.nextTurn();
  expect(turn.question).toBe("How do players clear fatigue?");
  turn.rules("Rest.");

  expect(await screen.findByText("Rest.")).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.queryByText(/No ruling/)).not.toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Earlier in this topic" })).not.toBeInTheDocument();
});

it("keeps what was typed while a question failed to send", async () => {
  startAgent();
  const failure = Promise.withResolvers<void>();
  network.use(
    http.post("*/eve/v1/session", async () => {
      await failure.promise;
      return unavailable();
    }),
  );
  const { user } = await visit();
  const field = screen.getByRole("textbox", FIELD);

  await user.type(field, "How do players clear fatigue?{Enter}");
  await user.type(field, "something else");
  failure.resolve();

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(field).toHaveValue("something else");
});

it("offers to ask again when the answer fails", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How do players clear fatigue?{Enter}");
  (await agent.nextTurn()).fails("The model is overloaded.");
  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("The model is overloaded.");

  await user.click(within(alert).getByRole("button", { name: "Ask again" }));
  const retry = await agent.nextTurn();
  expect(retry.question).toBe("How do players clear fatigue?");
  retry.rules("Rest.");

  expect(await screen.findByText("Rest.")).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("says when an earlier question has expired", async () => {
  const agent = startAgent();
  const { user } = await visit();
  await user.type(screen.getByRole("textbox", FIELD), "How do players clear fatigue?{Enter}");
  (await agent.nextTurn()).rules("Rest.");
  await screen.findByText("Rest.");
  await user.click(screen.getByRole("button", { name: "New topic" }));
  network.use(
    http.get("*/eve/v1/session/:id/stream", () =>
      HttpResponse.json({ code: "session_expired", error: "This topic has expired.", ok: false }, { status: 410 }),
    ),
  );

  await user.click(screen.getByRole("link", { name: "How do players clear fatigue?" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("This topic has expired.");
});

it("offers a new topic when a saved one has expired", async () => {
  startAgent();
  const { user } = await visit("/chat/gone");
  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("This topic has expired.");
  expect(within(alert).queryByRole("button", { name: "Ask again" })).not.toBeInTheDocument();

  await user.click(within(alert).getByRole("button", { name: "New topic" }));

  expect(await screen.findByRole("heading", { name: "What needs a ruling?" })).toBeInTheDocument();
  expect(location.pathname).toBe("/");
});
