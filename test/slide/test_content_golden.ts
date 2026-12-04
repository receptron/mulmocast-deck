import test from "node:test";
import assert from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { generateSlideHTML } from "../../src/render.js";
import { generateSlideFragment } from "../../src/fragment.js";
import { resetSlideIdCounter } from "../../src/utils.js";
import { contentMatrix, CONTENT_LAYOUTS, type ContentCase } from "./content_matrix.js";

// Characterization test over content-rich slides: pins the bytes of both entry points for every
// generated case, so a refactor that changes what a layout or block renders fails here even when
// no per-feature assertion notices. To accept an intentional output change:
//   UPDATE_GOLDEN=1 yarn test
// and read the diff of __golden__/content_matrix.txt — it is the change, case by case.

const GOLDEN_PATH = join(dirname(fileURLToPath(import.meta.url)), "__golden__", "content_matrix.txt");
const HASH_LEN = 16;
const FRAGMENT_SCOPE = "sc";

const renderCase = (c: ContentCase): string => {
  try {
    resetSlideIdCounter();
    const html = generateSlideHTML(c.theme, c.slide);
    resetSlideIdCounter();
    const fragment = generateSlideFragment(c.theme, c.slide, { scopeClass: FRAGMENT_SCOPE });
    return `${html}\n${JSON.stringify(fragment)}`;
  } catch (e) {
    return "threw:" + (e instanceof Error ? e.message : String(e));
  }
};

const digest = (s: string): string => createHash("sha256").update(s).digest("hex").slice(0, HASH_LEN);

const rendered = contentMatrix.map((c) => ({ tag: c.tag, output: renderCase(c) }));
const actual = rendered.map(({ tag, output }) => `${tag}\t${digest(output)}`);

if (process.env.UPDATE_GOLDEN === "1") {
  writeFileSync(GOLDEN_PATH, actual.join("\n") + "\n");
}

test("content matrix: both entry points are byte-identical to the recorded golden", () => {
  const expected = readFileSync(GOLDEN_PATH, "utf8").trimEnd().split("\n");
  assert.strictEqual(actual.length, expected.length, `matrix has ${actual.length} cases but golden has ${expected.length}. Regenerate with UPDATE_GOLDEN=1.`);
  const changed = actual.flatMap((line, i) => (line === expected[i] ? [] : [`  ${expected[i] ?? "(missing)"}  →  ${line}`]));
  assert.deepStrictEqual(changed, [], `${changed.length} of ${actual.length} cases changed:\n${changed.slice(0, 10).join("\n")}`);
});

test("content matrix: every layout is generated and none of them throws", () => {
  // A generator that stopped producing a layout, or produced slides the renderer rejects,
  // would leave the golden passing while measuring nothing about that layout.
  CONTENT_LAYOUTS.forEach((layout) => {
    const cases = rendered.filter(({ tag }) => tag.startsWith(`${layout}#`));
    assert.ok(cases.length > 0, `no cases for ${layout}`);
    cases.forEach(({ tag, output }) => assert.ok(!output.startsWith("threw:"), `${tag}: ${output}`));
  });
});

test("content matrix: every content block type is reached", () => {
  const all = rendered.map(({ output }) => output).join("\n");
  // One marker per block renderer — each string is emitted only by that block's markup.
  const markers: Record<string, string> = {
    chart: "data-mulmo-chart",
    mermaid: 'class="mermaid',
    table: "<table",
    code: "<pre",
    image: "data:image/png;base64,AAA",
    imageRef: "[imageRef: logo]",
    bulletsOrdered: "<ol",
    bulletsUnordered: "<ul",
  };
  Object.entries(markers).forEach(([name, marker]) => assert.ok(all.includes(marker), `${name}: "${marker}" never rendered`));
});
