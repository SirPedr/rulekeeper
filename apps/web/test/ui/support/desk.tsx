import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw/http";
import SavedChatPage from "../../../app/chat/[sessionId]/page.tsx";
import NewChatPage from "../../../app/page.tsx";
import { network } from "../../support/network.ts";
import { FakeAgent } from "./agent.ts";
import { viewer } from "./viewer.ts";

/** Starts the agent the app talks to. A handler added later with `network.use` wins over it. */
export function startAgent(): FakeAgent {
  const agent = new FakeAgent(() => viewer.token);
  network.use(http.all("*/eve/v1/*", ({ request }) => agent.respond(request)));
  return agent;
}

/** Opens the app at a path, through its real route files. */
export async function visit(path = "/") {
  history.replaceState(null, "", path);
  const sessionId = /^\/chat\/(.+)$/.exec(path)?.[1];
  const page = sessionId ? (
    await SavedChatPage({ params: Promise.resolve({ sessionId }), searchParams: Promise.resolve({}) })
  ) : (
    <NewChatPage />
  );
  return { user: userEvent.setup(), leave: render(page).unmount };
}
