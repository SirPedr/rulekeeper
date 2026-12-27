import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Bindings are declared here instead of read from wrangler.jsonc, so tests need no Cloudflare login or .dev.vars.
export default defineConfig({
  plugins: [
    cloudflareTest({
      main: "./src/index.ts",
      miniflare: {
        compatibilityDate: "2026-12-17",
        compatibilityFlags: ["nodejs_compat"],
        bindings: {
          CLERK_PUBLISHABLE_KEY: `pk_test_${btoa("clerk.example.com$")}`,
          CLERK_SECRET_KEY: "sk_test_synthetic",
          MCP_URL: "https://rulekeeper.example.com/mcp",
          AGENT_TOKEN: "synthetic-agent-token",
        },
      },
    }),
  ],
});
