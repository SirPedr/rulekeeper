import { getRedirectUrl, unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { type NextFetchEvent, NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import proxy, { config } from "../../proxy.ts";
import { serveClerkKeys, sessionToken } from "./support/clerk.ts";

/** Opens a page as a browser would. */
async function open(url: string, cookie?: string) {
  const headers = { accept: "text/html", "sec-fetch-dest": "document", ...(cookie && { cookie }) };
  const response = await proxy(new NextRequest(url, { headers }), { waitUntil() {} } as unknown as NextFetchEvent);
  if (!response) throw new Error("The proxy didn't answer.");
  return response as Parameters<typeof getRedirectUrl>[0];
}

it("sends a signed-out visitor to sign in, then back to the page they wanted", async () => {
  const response = await open("https://rules.example.com/chat/abc");

  expect(getRedirectUrl(response)).toBe(
    "https://accounts.example.com/sign-in?redirect_url=https%3A%2F%2Frules.example.com%2Fchat%2Fabc",
  );
});

it("lets a signed-in user through", async () => {
  serveClerkKeys();

  const response = await open("https://rules.example.com/chat/abc", `__session=${sessionToken()}; __client_uat=1`);

  expect(response.status).toBe(200);
  expect(getRedirectUrl(response)).toBeNull();
});

it("finishes signing in at Clerk, even when Vercel knows the project by its vercel.app address", async () => {
  vi.stubEnv("VERCEL_TARGET_ENV", "production");
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "rules.vercel.app");

  // Just back from Clerk's sign-in page: Clerk knows the visitor, but this site has no session yet.
  const response = await open("https://rules.example.com/", "__client_uat=1");

  const { origin, pathname } = new URL(getRedirectUrl(response)!);
  expect(origin + pathname).toBe("https://clerk.example.com/v1/client/handshake");
});

it("guards every page, but not static files or the agent's own routes", () => {
  const guards = (url: string) => unstable_doesMiddlewareMatch({ config, url });

  expect(guards("/")).toBe(true);
  expect(guards("/chat/abc")).toBe(true);
  expect(guards("/_next/static/x.js")).toBe(false);
  expect(guards("/icon.svg")).toBe(false);
  // agent/channels/eve.ts checks the caller itself.
  expect(guards("/eve/v1/session")).toBe(false);
});
