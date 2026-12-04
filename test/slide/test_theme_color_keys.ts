import test from "node:test";
import assert from "node:assert";

import { buildThemeVars, type SlideTheme } from "../../src/index.js";
import { buildTailwindConfig, isThemeColorKey } from "../../src/utils.js";
import { elementAt } from "./element_at.js";
import { renderMatrix } from "./render_matrix.js";

const baseTheme: SlideTheme = elementAt(renderMatrix, 0).theme;
const PROTOTYPE_NAMES = ["constructor", "toString", "valueOf", "hasOwnProperty", "__proto__", "isPrototypeOf"];
const THEME_COLOR_KEYS = Object.keys(baseTheme.colors);

/** A theme whose colors also carry one extra key, as an unvalidated JS caller could pass. */
const withExtraColor = (key: string): SlideTheme => {
  const colors: Record<string, string> = { ...baseTheme.colors };
  Object.defineProperty(colors, key, { value: "123456", enumerable: true });
  return { ...baseTheme, colors: { ...baseTheme.colors, ...colors } };
};

test("isThemeColorKey: every real theme color key is accepted", () => {
  THEME_COLOR_KEYS.forEach((key) => assert.ok(isThemeColorKey(key), key));
});

test("isThemeColorKey: prototype names and unknown keys are rejected", () => {
  [...PROTOTYPE_NAMES, "", "bogus", "BG", "bg "].forEach((key) => assert.ok(!isThemeColorKey(key), key));
});

test("buildThemeVars: a prototype-named color key emits no custom property", () => {
  PROTOTYPE_NAMES.forEach((key) => {
    const vars = buildThemeVars(withExtraColor(key));
    assert.ok(!vars.includes("function"), `${key}: ${vars}`);
    assert.strictEqual(vars, buildThemeVars(baseTheme), key);
  });
});

test("buildTailwindConfig: a prototype-named color key adds no color", () => {
  PROTOTYPE_NAMES.forEach((key) => {
    assert.strictEqual(buildTailwindConfig(withExtraColor(key)), buildTailwindConfig(baseTheme), key);
  });
});

test("buildThemeVars: every real color key still emits its --d-* property", () => {
  const vars = buildThemeVars(baseTheme);
  ["bg", "card", "alt", "text", "muted", "dim", "primary", "accent", "success", "warning", "danger", "info", "highlight"].forEach((seg) =>
    assert.match(vars, new RegExp(`--d-${seg}:#[0-9A-Fa-f]{6}`), seg),
  );
});
