import { expect, it } from "vitest";
import channel from "../../agent/channels/eve.ts";
import { serveClerkKeys, sessionToken } from "./support/clerk.ts";

/** Calls the agent's info route. It checks who is asking first, then lets only operators in. */
async function askForInfo(headers: Record<string, string>): Promise<Response> {
  const route = channel.routes.find(({ method, path }) => method === "GET" && path === "/eve/v1/info");
  if (!route || !("handler" in route)) throw new Error("The agent has no info route.");
  const request = new Request("https://rules.example.com/eve/v1/info", { headers });
  return (await route.handler(request as never, {} as never)) as Response;
}

it("knows a signed-in user by their session token", async () => {
  serveClerkKeys();

  const response = await askForInfo({ authorization: `Bearer ${sessionToken()}` });

  expect(response.status).toBe(403);
  expect(await response.json()).toMatchObject({ code: "info_forbidden" });
});

it.each<{ caller: string; headers: Record<string, string> }>([
  { caller: "without a token", headers: {} },
  // Another site can make a browser send the cookie, but not the header.
  { caller: "with only a session cookie", headers: { cookie: `__session=${sessionToken()}; __client_uat=1` } },
  {
    caller: "with an expired token",
    headers: { authorization: `Bearer ${sessionToken({ iat: 50, nbf: 50, exp: 100 })}` },
  },
  { caller: "with a made-up token", headers: { authorization: "Bearer nope" } },
])("turns away a caller $caller", async ({ headers }) => {
  serveClerkKeys();

  expect((await askForInfo(headers)).status).toBe(401);
});
