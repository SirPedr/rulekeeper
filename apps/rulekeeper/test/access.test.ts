import { exports } from "cloudflare:workers";
import { http, HttpResponse } from "msw/http";
import { expect, it, vi } from "vitest";
import { chunkMarkdown } from "../src/chunk.ts";
import { indexPassages } from "../src/ingest.ts";
import { fakeCloudflare } from "./support/cloudflare.ts";
import { AGENT_TOKEN, callMcp, MCP_URL, resultOf, searchRules } from "./support/mcp.ts";
import { network } from "./support/network.ts";

const METADATA_URL = "https://rulekeeper.example.com/.well-known/oauth-protected-resource/mcp";
const VERIFY_URL = "https://api.clerk.com/oauth_applications/access_tokens/verify";

/** What Clerk says about a token that a user gave an MCP client for this server. */
const VALID_TOKEN = {
  object: "clerk_idp_oauth_access_token",
  id: "oat_1",
  client_id: "client_1",
  type: "oauth:access_token",
  subject: "user_ana",
  scopes: ["profile"],
  revoked: false,
  revocation_reason: null,
  expired: false,
  expiration: null,
  created_at: 1,
  updated_at: 1,
  aud: [MCP_URL],
};

const SEARCH = { ruleset: "avatar-legends", query: "clear fatigue" };

it("sends a client without a token to sign in with Clerk", async () => {
  const refused = await searchRules(SEARCH);
  expect(refused.status).toBe(401);
  expect(refused.headers.get("WWW-Authenticate")).toContain(`resource_metadata="${METADATA_URL}"`);

  const metadata = await exports.default.fetch(new Request(METADATA_URL));
  expect(await metadata.json()).toMatchObject({
    resource: MCP_URL,
    authorization_servers: ["https://clerk.example.com"],
  });
});

it("lets a signed-in user search", async () => {
  const rulebook = "# Fatigue\nClear fatigue by resting.\n# Balance\nShift your balance towards a principle.";
  await indexPassages(fakeCloudflare(), "avatar-legends", chunkMarkdown("core.md", rulebook));
  network.use(http.post(VERIFY_URL, () => HttpResponse.json(VALID_TOKEN)));

  const response = await searchRules(SEARCH, "oat_ana");

  expect(response.status).toBe(200);
  expect((await resultOf(response)).structuredContent.results[0].text).toBe("Clear fatigue by resting.");
});

it.each([
  {
    token: "for another server",
    answer: { ...VALID_TOKEN, aud: ["https://other.example.com/mcp"] },
    clerkStatus: 200,
    status: 401,
    code: "invalid_token",
  },
  {
    token: "Clerk doesn't know",
    answer: { errors: [{ code: "resource_not_found", message: "not found" }] },
    clerkStatus: 404,
    status: 401,
    code: "invalid_token",
  },
  {
    token: "without the profile scope",
    answer: { ...VALID_TOKEN, scopes: ["email"] },
    clerkStatus: 200,
    status: 403,
    code: "insufficient_scope",
  },
])("turns away a token $token", async ({ answer, clerkStatus, status, code }) => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  network.use(http.post(VERIFY_URL, () => HttpResponse.json(answer, { status: clerkStatus })));

  const response = await searchRules(SEARCH, "oat_ana");

  expect(response.status).toBe(status);
  expect(response.headers.get("WWW-Authenticate")).toContain(code);
});

it("reports an outage, not a bad token, when Clerk is down", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  network.use(http.post(VERIFY_URL, () => HttpResponse.json({ errors: [] }, { status: 503 })));

  const response = await searchRules(SEARCH, "oat_ana");

  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ error: "server_error" });
});

it("lets the web app's agent in with its token, and nobody with a similar one", async () => {
  const accepted = await callMcp("tools/list", {}, AGENT_TOKEN);
  expect(accepted.status).toBe(200);
  expect((await resultOf(accepted)).tools).toEqual([expect.objectContaining({ name: "search_rules" })]);

  expect((await searchRules(SEARCH, `${AGENT_TOKEN}-2`)).status).toBe(401);
});
