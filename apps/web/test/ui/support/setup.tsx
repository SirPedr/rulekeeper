import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { signIn } from "./viewer.ts";

// Clerk loads its session and its user menu from its own servers.
vi.mock("@clerk/nextjs", async () => {
  const { viewer } = await import("./viewer.ts");
  return {
    useAuth: () => ({ userId: viewer.userId, getToken: async () => viewer.token }),
    UserButton: () => <button type="button">Account</button>,
  };
});

// jsdom can't lay out a page. Reduced motion also keeps the coast from animating.
Object.assign(globalThis, {
  matchMedia: (query: string) => ({ matches: query === "(prefers-reduced-motion: reduce)" }),
  scrollTo: () => {},
});

signIn("user_ana");

afterEach(() => {
  // Testing Library only does this by itself when Vitest's globals are on.
  cleanup();
  localStorage.clear();
  history.replaceState(null, "", "/");
  signIn("user_ana");
});
