import test from "node:test";
import assert from "node:assert";

import { renderSlideContent } from "../../src/layouts/index.js";
import type { SlideLayout } from "../../src/schema.js";

// Slides reach the renderer from JS callers without schema validation, so the fallback has to
// name whatever `slide.layout` holds — on any value a caller can hand in.
const render = (slide: unknown): string => renderSlideContent(slide as SlideLayout);
const fallback = (name: string): string => `<p class="text-white p-8">Unknown layout: ${name}</p>`;

test("unknown layout: an object's layout is named", () => {
  assert.strictEqual(render({ layout: "bogus", title: "T" }), fallback("bogus"));
});

test("unknown layout: a callable slide's layout is named", () => {
  assert.strictEqual(render(Object.assign(() => "", { layout: "bogus" })), fallback("bogus"));
});

test("unknown layout: a non-string layout is stringified", () => {
  assert.strictEqual(render({ layout: 42 }), fallback("42"));
});

test("unknown layout: a slide without layout says undefined", () => {
  assert.strictEqual(render({ title: "T" }), fallback("undefined"));
  assert.strictEqual(render("a string slide"), fallback("undefined"));
});

test("unknown layout: a proxy is read through its get trap", () => {
  const slide = new Proxy({}, { get: (__, key) => (key === "layout" ? "via-trap" : undefined), has: () => false });
  assert.strictEqual(render(slide), fallback("via-trap"));
});

test("unknown layout: the name is HTML-escaped", () => {
  assert.strictEqual(render({ layout: "<img onerror=x>" }), fallback("&lt;img onerror=x&gt;"));
});
