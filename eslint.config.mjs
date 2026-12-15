import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const CORE_MESSAGE =
  "The scoring core must not depend on the UI library. Put UI code in src/components/.";

export default defineConfig([
  globalIgnores([
    "out/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ]),

  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
      globals: { ...globals.browser },
    },
    rules: {
      // Numbers in template literals are the norm in this codebase (labels,
      // placeholders); everything else still has to be a string.
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true },
      ],
      // The codebase declares shapes with `type` throughout; keep it uniform.
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      // `onClick={() => close()}` is idiomatic JSX, not a confusing void.
      "@typescript-eslint/no-confusing-void-expression": [
        "error",
        { ignoreArrowShorthand: true },
      ],
    },
  },

  // Preact hooks follow the same rules as React's; the plugin keys on names.
  {
    files: ["src/**/*.{ts,tsx}"],
    ...reactHooks.configs.flat["recommended-latest"],
  },
  {
    files: ["src/**/*.tsx"],
    ...jsxA11y.flatConfigs.recommended,
  },

  // Config files and tests run in node.
  {
    files: ["*.{ts,mjs}", "e2e/**"],
    languageOptions: { globals: { ...globals.node } },
  },
  /*
   * Tests check data the types already describe — a missing translation is
   * exactly the kind of mistake they exist to catch at runtime, so the
   * "unnecessary" optional chain there is the point.
   */
  {
    files: ["**/*.test.{ts,tsx}", "e2e/**"],
    rules: {
      "@typescript-eslint/no-unnecessary-condition": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/no-empty-function": "off",
    },
  },
  {
    files: ["*.mjs"],
    ...tseslint.configs.disableTypeChecked,
  },

  /*
   * The architecture rule from AGENTS.md, enforced instead of merely stated:
   * the scoring core and the game catalogue are plain data and pure functions.
   * They must stay free of the UI library and of the UI layer — that is what
   * keeps the maths testable without a renderer.
   */
  {
    files: ["src/scoring/**", "src/data/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["preact", "preact/*"], message: CORE_MESSAGE },
            { group: ["react", "react-dom", "react/*"], message: CORE_MESSAGE },
            {
              group: ["@/components/*", "@/app/*", "@/i18n/LocaleProvider"],
              message:
                "The scoring core must not import the UI layer. Dependencies point the other way.",
            },
          ],
        },
      ],
    },
  },
]);
