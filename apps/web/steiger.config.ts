import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

export default defineConfig([
  ...fsd.configs.recommended,
  {
    // Both widgets serve the app's only page. They stay widgets so the page file holds wiring, not markup.
    // Off everywhere, not only for `src/widgets/**`: a rule that is off for some files no longer sees their imports,
    // so every entity used by a widget would be reported as used by the page alone.
    rules: { "fsd/insignificant-slice": "off" },
  },
]);
