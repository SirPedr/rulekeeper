import { defineAgent } from "eve";

export default defineAgent({
  model: "anthropic/claude-sonnet-5",
  // The agent only looks up rules. It needs no shell, files or web access.
  defaultTools: false,
  limits: {
    // Caps what one conversation can spend on the model, in US dollars.
    sessionUsage: { limit: ({ total }) => (total.costUsd ?? 0) >= 1, onExceed: "fail" },
  },
});
