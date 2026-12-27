import { defineConfig, mergeConfig } from "vitest/config";
import shared from "../../vitest.shared.ts";

export default mergeConfig(
  shared,
  defineConfig({
    resolve: { tsconfigPaths: true },
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: "ui",
            dir: "test/ui",
            environment: "jsdom",
            setupFiles: ["./test/support/setup.ts", "./test/ui/support/setup.tsx"],
          },
        },
        {
          extends: true,
          test: {
            name: "server",
            dir: "test/server",
            environment: "node",
            setupFiles: ["./test/server/support/setup.ts", "./test/support/setup.ts"],
            // Clerk's Next.js package uses import paths that Node can't resolve by itself.
            server: { deps: { inline: [/@clerk\/nextjs/] } },
            env: {
              NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: `pk_live_${btoa("clerk.example.com$")}`,
              CLERK_SECRET_KEY: "sk_live_synthetic",
            },
          },
        },
      ],
    },
  }),
);
