import { generateKeyPairSync, sign } from "node:crypto";
import { http, HttpResponse } from "msw/http";
import { network } from "../../support/network.ts";

const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** A session token like the ones Clerk gives a signed-in user. */
export function sessionToken(overrides: Record<string, unknown> = {}): string {
  const now = Math.floor(Date.now() / 1000);
  // `cat` is how Clerk tells session tokens from its other tokens.
  const header = { alg: "RS256", typ: "JWT", kid: "ins_test", cat: "cl_B7d4PD111AAA" };
  const claims = {
    iss: "https://clerk.example.com",
    sub: "user_ana",
    sid: "sess_1",
    iat: now - 5,
    nbf: now - 5,
    exp: now + 60,
    azp: "https://rules.example.com",
    v: 2,
    sts: "active",
    ...overrides,
  };
  const content = `${encode(header)}.${encode(claims)}`;
  return `${content}.${sign("sha256", Buffer.from(content), privateKey).toString("base64url")}`;
}

/** Lets the app fetch the public key that `sessionToken` signs against. */
export function serveClerkKeys() {
  const key = { ...publicKey.export({ format: "jwk" }), kid: "ins_test", alg: "RS256", use: "sig" };
  network.use(http.get("https://api.clerk.com/v1/jwks", () => HttpResponse.json({ keys: [key] })));
}
