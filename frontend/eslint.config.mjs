import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// game/ is pure rules, so the same code can run on the server; see docs/arquitetura.md. Only relative imports
// (vitest in tests): no package, alias or presentation layer can creep in.
const GAME_FORBIDDEN = [
  {
    regex: "^(?!\\.)(?!vitest$)",
    message: "game/ is pure TypeScript: only relative imports (and vitest in tests).",
  },
];

const noGameImports = (patterns) => ["error", { patterns }];

// A replayable engine draws only from state.rng and never reads the clock or the browser.
const IMPURE = "game/ must stay deterministic: take randomness from state.rng and time from the caller.";
const GAME_IMPURE_RULES = {
  "no-restricted-globals": [
    "error",
    { name: "window", message: IMPURE },
    { name: "document", message: IMPURE },
    { name: "performance", message: IMPURE },
  ],
  "no-restricted-properties": [
    "error",
    { object: "Math", property: "random", message: IMPURE },
    { object: "Date", property: "now", message: IMPURE },
    { object: "performance", property: "now", message: IMPURE },
  ],
  "no-restricted-syntax": [
    "error",
    { selector: "NewExpression[callee.name='Date']", message: IMPURE },
    { selector: "CallExpression[callee.name='Date']", message: IMPURE },
  ],
};

/** Which features each folder may never import (docs/arquitetura.md); tests may reach for anything. */
const LAYERS = {
  shared: ["account", "characters", "codex", "match", "menu", "online", "party", "settings", "unlocks"],
  characters: ["account", "codex", "match", "menu", "online", "party", "settings", "unlocks"],
  match: ["codex", "menu", "online", "party"],
  menu: ["codex", "match", "online", "party"],
  settings: ["codex", "match", "menu", "online", "party"],
  account: ["characters", "codex", "match", "menu", "online", "party", "settings", "unlocks"],
  unlocks: ["codex", "match", "menu", "online", "party"],
  party: ["codex", "online"],
  codex: ["online", "party"],
  online: ["codex", "party"],
};

const layerRules = Object.entries(LAYERS).map(([feature, forbidden]) => ({
  files: [`src/features/${feature}/**`],
  ignores: ["**/*.test.*"],
  rules: {
    "no-restricted-imports": noGameImports([
      {
        regex: `^(@/features|(\\.\\./)+)/?(${forbidden.join("|")})(/|$)`,
        message: `${feature}/ can't import these features: see docs/arquitetura.md.`,
      },
    ]),
  },
}));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/game/**"],
    rules: { "no-restricted-imports": noGameImports(GAME_FORBIDDEN), ...GAME_IMPURE_RULES },
  },
  {
    files: ["src/game/domain/**"],
    rules: {
      "no-restricted-imports": noGameImports([
        ...GAME_FORBIDDEN,
        { group: ["**/application", "**/application/**"], message: "The domain can't depend on game/application." },
      ]),
    },
  },
  ...layerRules,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    // three's prebuilt KTX2 transcoder, copied as is.
    "public/basis/**",
  ]),
]);

export default eslintConfig;
