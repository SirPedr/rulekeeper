import { defineAgent } from "eve";
import { anthropic } from "eve/models/anthropic";

export default defineAgent({
  model: anthropic("claude-sonnet-5"),
  // The agent only looks up rules. It needs no shell, files or web access.
  defaultTools: false,
  limits: {
    // Caps one conversation by tokens, because only AI Gateway reports cost.
    sessionUsage: {
      limit: ({ total }) => total.inputTokens - total.cacheReadTokens >= 200_000 || total.outputTokens >= 20_000,
      onExceed: "fail",
    },
  },
});
