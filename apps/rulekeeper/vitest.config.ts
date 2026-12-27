import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig, mergeConfig } from "vitest/config";
import shared from "../../vitest.shared.ts";

// Bindings are declared here instead of read from wrangler.jsonc, so tests need no Cloudflare login or .dev.vars.
export default mergeConfig(
  shared,
  defineConfig({
    plugins: [
      cloudflareTest({
        main: "./src/index.ts",
        miniflare: {
          compatibilityDate: "2026-12-17",
          compatibilityFlags: ["nodejs_compat"],
          bindings: {
            // Clerk sends telemetry for `pk_test_` keys.
            CLERK_PUBLISHABLE_KEY: `pk_live_${btoa("clerk.example.com$")}`,
            CLERK_SECRET_KEY: "sk_live_synthetic",
            MCP_URL: "https://rulekeeper.example.com/mcp",
            AGENT_TOKEN: "synthetic-agent-token",
          },
        },
      }),
    ],
    test: { setupFiles: ["./test/support/setup.ts"] },
  }),
);
