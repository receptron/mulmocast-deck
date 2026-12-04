import eslint from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier";
import prettierPlugin from "eslint-plugin-prettier";

export default [
  {
    files: ["{src,test}/**/*.{js,ts}"],
  },
  {
    ignores: ["lib"],
  },
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: {
        ...globals.es2022,
        ...globals.node,
      },
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: {
        // test/ is outside tsconfig.json's include, so name both projects instead of using projectService.
        project: ["./tsconfig.json", "./tsconfig.test.json"],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^__",
          varsIgnorePattern: "^__",
        },
      ],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
      "@typescript-eslint/no-floating-promises": [
        "error",
        { allowForKnownSafeCalls: [{ from: "package", package: "node:test", name: ["test", "describe", "it", "suite"] }] },
      ],
    },
  },
  {
    files: ["src/**/*.ts"],
    rules: {
      // Slides reach the renderer from JS callers without schema validation, so the `|| []` and
      // `String()` defaults these rules call unnecessary are what keep malformed input from throwing.
      "@typescript-eslint/no-unnecessary-condition": "off",
      "@typescript-eslint/no-unnecessary-type-conversion": "off",
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "max-lines-per-function": ["error", { max: 20, skipBlankLines: true, skipComments: true }],
      "no-restricted-syntax": [
        "error",
        { selector: "ForStatement", message: "Use forEach / map / filter / reduce instead of a for loop." },
        { selector: "ForInStatement", message: "Use Object.keys / Object.entries instead of for...in." },
      ],
    },
  },
  {
    // These hold the exhaustive switches over every layout / every content block type: one case per
    // member of the union, so splitting them buys no rule anyone can call, only an arbitrary seam.
    // blocks.ts keeps a bound sized to its switch instead of none, so its other functions stay checked.
    files: ["src/layouts/index.ts"],
    rules: { "max-lines-per-function": "off" },
  },
  {
    files: ["src/blocks.ts"],
    rules: { "max-lines-per-function": ["error", { max: 32, skipBlankLines: true, skipComments: true }] },
  },
  {
    files: ["test/**/*.ts"],
    rules: {
      // A table cell is `string | { bold?: boolean }`, so `bold:` in a cell literal resolves to the deprecated String.prototype.bold.
      "@typescript-eslint/no-deprecated": "off",
    },
  },
  {
    plugins: { prettier: prettierPlugin },
    rules: { "prettier/prettier": "error" },
  },
  eslintConfigPrettier,
];
