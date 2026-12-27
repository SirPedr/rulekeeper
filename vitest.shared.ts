/** Test settings both apps share. Each app's vitest.config.ts merges them with its own runtime. */
export default {
  test: {
    dir: "test",
    restoreMocks: true,
    unstubEnvs: true,
    // Istanbul, because V8 coverage doesn't work inside the Workers runtime. No threshold: coverage only hints at
    // use cases without a test.
    coverage: { provider: "istanbul" as const, reporter: ["text", "html"], include: ["src/**/*.{ts,tsx}"] },
  },
};
