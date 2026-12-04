// Seeded generator of content-rich slides: every layout, every optional field it reads, and
// every content block type nested inside the cards and panels that take content. The render
// matrix (render_matrix.ts) sweeps theme / style / branding axes over one minimal slide per
// layout; this sweeps what goes INSIDE the slide, which that matrix leaves at its defaults.
//
// Deterministic by construction: same seed, same slides. Changing the generator changes the
// golden, which is the point — regenerate it with UPDATE_GOLDEN=1 and read the diff.

import type { SlideLayout, SlideTheme } from "../../src/schema.js";
import { renderMatrix } from "./render_matrix.js";
import { elementAt } from "./element_at.js";

const SEED = 20261204;
const SLIDES_PER_LAYOUT = 24;
const MAX_LIST = 5;
const MAX_BLOCKS = 4;
const INCLUDE_RATE = 0.5;

type Rng = () => number;
type Json = Record<string, unknown>;

const makeRng = (seed: number): Rng => {
  const state = { value: seed };
  return () => {
    // mulberry32
    state.value = (state.value + 0x6d2b79f5) | 0;
    const a = Math.imul(state.value ^ (state.value >>> 15), 1 | state.value);
    const b = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return ((b ^ (b >>> 14)) >>> 0) / 4294967296;
  };
};

const pick = <T>(rng: Rng, items: readonly T[]): T => elementAt(items, Math.floor(rng() * items.length));
const count = (rng: Rng, max: number): number => Math.floor(rng() * (max + 1));
const maybe = (rng: Rng, key: string, value: () => unknown): Json => (rng() < INCLUDE_RATE ? { [key]: value() } : {});
const listOf = <T>(rng: Rng, max: number, make: (i: number) => T): T[] => Array.from({ length: count(rng, max) }, (__, i) => make(i));

const ACCENTS = ["primary", "accent", "success", "warning", "danger", "info", "highlight"] as const;
const TEXTS = ["Alpha", "**Bold** lead", "*em* and {danger:red}", "line one\nline two", "<script>x</script> & co", "日本語のテキスト", ""];
const SIZES = ["lead", "big", "sub"] as const;

const text = (rng: Rng): string => pick(rng, TEXTS);
const accent = (rng: Rng): string => pick(rng, ACCENTS);

const leafBlock = (rng: Rng): Json => {
  const kind = pick(rng, ["text", "bullets", "code", "callout", "metric", "divider", "tag", "image", "imageRef", "chart", "mermaid", "table"] as const);
  switch (kind) {
    case "text":
      return {
        type: "text",
        value: text(rng),
        ...maybe(rng, "align", () => pick(rng, ["left", "center", "right"])),
        ...maybe(rng, "bold", () => true),
        ...maybe(rng, "dim", () => true),
        ...maybe(rng, "fontSize", () => pick(rng, [12, 18, 28])),
        ...maybe(rng, "color", () => accent(rng)),
        ...maybe(rng, "size", () => pick(rng, SIZES)),
      };
    case "bullets":
      return {
        type: "bullets",
        items: listOf(rng, MAX_LIST, () => bulletItem(rng)),
        ...maybe(rng, "ordered", () => rng() < INCLUDE_RATE),
        ...maybe(rng, "icon", () => pick(rng, ["→", "★"])),
        ...maybe(rng, "size", () => pick(rng, SIZES)),
      };
    case "code":
      return { type: "code", code: "const a = 1;\n<b>", ...maybe(rng, "language", () => "ts") };
    case "callout":
      return {
        type: "callout",
        text: text(rng),
        ...maybe(rng, "label", () => text(rng)),
        ...maybe(rng, "color", () => accent(rng)),
        ...maybe(rng, "style", () => pick(rng, ["quote", "info", "warning"])),
        ...maybe(rng, "size", () => pick(rng, SIZES)),
      };
    case "metric":
      return {
        type: "metric",
        value: "42%",
        label: text(rng),
        ...maybe(rng, "color", () => accent(rng)),
        ...maybe(rng, "change", () => pick(rng, ["+3%", "-2%", "0"])),
      };
    case "divider":
      return { type: "divider", ...maybe(rng, "color", () => accent(rng)) };
    case "tag":
      return { type: "tag", text: text(rng), ...maybe(rng, "color", () => accent(rng)) };
    case "image":
      return {
        type: "image",
        src: "data:image/png;base64,AAA",
        ...maybe(rng, "alt", () => text(rng)),
        ...maybe(rng, "fit", () => pick(rng, ["contain", "cover"])),
      };
    case "imageRef":
      return { type: "imageRef", ref: "logo", ...maybe(rng, "alt", () => text(rng)) };
    case "chart":
      return {
        type: "chart",
        chartData: { type: pick(rng, ["bar", "sankey", "line"]), data: { labels: ["a"], datasets: [{ data: [1] }] } },
        ...maybe(rng, "title", () => text(rng)),
      };
    case "mermaid":
      return { type: "mermaid", code: "graph TD; A-->B", ...maybe(rng, "title", () => text(rng)) };
    case "table":
      return {
        type: "table",
        rows: tableRows(rng),
        ...maybe(rng, "title", () => text(rng)),
        ...maybe(rng, "headers", () => ["H1", "H2"]),
        ...maybe(rng, "rowHeaders", () => rng() < INCLUDE_RATE),
        ...maybe(rng, "striped", () => rng() < INCLUDE_RATE),
      };
  }
};

const bulletItem = (rng: Rng): unknown =>
  rng() < INCLUDE_RATE
    ? text(rng)
    : {
        text: text(rng),
        ...maybe(rng, "items", () => listOf(rng, MAX_LIST, () => (rng() < INCLUDE_RATE ? text(rng) : { text: text(rng) }))),
        ...maybe(rng, "icon", () => pick(rng, ["ok", "no", "warn"])),
        ...maybe(rng, "size", () => pick(rng, SIZES)),
      };

const tableCell = (rng: Rng): unknown =>
  rng() < INCLUDE_RATE
    ? text(rng)
    : { text: text(rng), ...maybe(rng, "color", () => accent(rng)), ...maybe(rng, "bold", () => true), ...maybe(rng, "badge", () => true) };

const tableRows = (rng: Rng): unknown[][] => listOf(rng, MAX_LIST, () => listOf(rng, MAX_LIST, () => tableCell(rng)));

const block = (rng: Rng): Json =>
  rng() < INCLUDE_RATE / MAX_BLOCKS
    ? {
        type: "section",
        label: text(rng),
        ...maybe(rng, "color", () => accent(rng)),
        ...maybe(rng, "content", () => listOf(rng, MAX_BLOCKS, () => leafBlock(rng))),
        ...maybe(rng, "text", () => text(rng)),
        ...maybe(rng, "sidebar", () => true),
      }
    : leafBlock(rng);

const blocks = (rng: Rng): Json[] => listOf(rng, MAX_BLOCKS, () => block(rng));

const callout = (rng: Rng): Json => ({
  text: text(rng),
  ...maybe(rng, "label", () => text(rng)),
  ...maybe(rng, "color", () => accent(rng)),
  ...maybe(rng, "align", () => pick(rng, ["left", "center"])),
  ...maybe(rng, "leftBar", () => true),
});

const card = (rng: Rng): Json => ({
  title: text(rng),
  ...maybe(rng, "accentColor", () => accent(rng)),
  ...maybe(rng, "content", () => blocks(rng)),
  ...maybe(rng, "footer", () => text(rng)),
  ...maybe(rng, "label", () => text(rng)),
  ...maybe(rng, "num", () => pick(rng, [0, 1, 12])),
  ...maybe(rng, "numLabel", () => "01"),
  ...maybe(rng, "icon", () => pick(rng, ["🚀", "★"])),
});

const panel = (rng: Rng): Json => ({
  title: text(rng),
  ...maybe(rng, "accentColor", () => accent(rng)),
  ...maybe(rng, "content", () => blocks(rng)),
  ...maybe(rng, "footer", () => text(rng)),
  ...maybe(rng, "ratio", () => pick(rng, [1, 2, 0.5])),
  ...maybe(rng, "cardless", () => true),
});

const splitPanel = (rng: Rng): Json => ({
  ...maybe(rng, "title", () => text(rng)),
  ...maybe(rng, "subtitle", () => text(rng)),
  ...maybe(rng, "label", () => text(rng)),
  ...maybe(rng, "labelBadge", () => true),
  ...maybe(rng, "accentColor", () => accent(rng)),
  ...maybe(rng, "content", () => blocks(rng)),
  ...maybe(rng, "dark", () => true),
  ...maybe(rng, "ratio", () => pick(rng, [40, 60])),
  ...maybe(rng, "valign", () => pick(rng, ["top", "center", "bottom"])),
});

/** Header fields every layout shares (SlideHeaderData), each included at random. */
const header = (rng: Rng): Json => ({
  title: text(rng),
  ...maybe(rng, "stepLabel", () => text(rng)),
  ...maybe(rng, "subtitle", () => text(rng)),
  ...maybe(rng, "accentColor", () => accent(rng)),
  ...maybe(rng, "eyebrow", () => ({ label: text(rng), ...maybe(rng, "color", () => accent(rng)) })),
  ...maybe(rng, "titleSize", () => pick(rng, ["small", "default", "large", "hero"])),
  ...maybe(rng, "subtitleSize", () => pick(rng, ["default", "big", "lead"])),
  ...maybe(rng, "callout", () => callout(rng)),
});

const axis = (rng: Rng): Json => ({ ...maybe(rng, "low", () => text(rng)), ...maybe(rng, "high", () => text(rng)), ...maybe(rng, "label", () => text(rng)) });

const LAYOUTS: Record<string, (rng: Rng) => Json> = {
  title: (rng) => ({
    ...header(rng),
    ...maybe(rng, "author", () => text(rng)),
    ...maybe(rng, "note", () => text(rng)),
    ...maybe(rng, "chips", () => listOf(rng, MAX_LIST, () => text(rng))),
  }),
  columns: (rng) => ({
    ...header(rng),
    columns: listOf(rng, MAX_LIST, () => card(rng)),
    ...maybe(rng, "showArrows", () => true),
    ...maybe(rng, "bottomText", () => text(rng)),
  }),
  comparison: (rng) => ({ ...header(rng), left: panel(rng), right: panel(rng) }),
  grid: (rng) => ({
    ...header(rng),
    items: listOf(rng, MAX_LIST, () => ({ ...card(rng), ...maybe(rng, "description", () => text(rng)), ...maybe(rng, "span", () => pick(rng, [1, 2, 3, 4])) })),
    ...maybe(rng, "gridColumns", () => pick(rng, [2, 3, 4])),
    ...maybe(rng, "footer", () => text(rng)),
  }),
  bigQuote: (rng) => ({ ...header(rng), quote: text(rng), ...maybe(rng, "author", () => text(rng)), ...maybe(rng, "role", () => text(rng)) }),
  stats: (rng) => ({
    ...header(rng),
    stats: listOf(rng, MAX_LIST, () => ({
      value: "1.8M",
      label: text(rng),
      ...maybe(rng, "color", () => accent(rng)),
      ...maybe(rng, "change", () => pick(rng, ["+4%", "-1%"])),
      ...maybe(rng, "numLabel", () => "02"),
    })),
  }),
  timeline: (rng) => ({
    ...header(rng),
    items: listOf(rng, MAX_LIST, () => ({
      date: "Q1",
      title: text(rng),
      ...maybe(rng, "description", () => text(rng)),
      ...maybe(rng, "color", () => accent(rng)),
      ...maybe(rng, "done", () => rng() < INCLUDE_RATE),
      ...maybe(rng, "hot", () => true),
    })),
  }),
  split: (rng) => ({ ...header(rng), ...maybe(rng, "left", () => splitPanel(rng)), ...maybe(rng, "right", () => splitPanel(rng)) }),
  matrix: (rng) => ({
    ...header(rng),
    cells: listOf(rng, MAX_LIST, () => ({
      label: text(rng),
      ...maybe(rng, "items", () => listOf(rng, MAX_LIST, () => text(rng))),
      ...maybe(rng, "content", () => blocks(rng)),
      ...maybe(rng, "accentColor", () => accent(rng)),
    })),
    ...maybe(rng, "rows", () => pick(rng, [1, 2, 3])),
    ...maybe(rng, "cols", () => pick(rng, [1, 2, 3])),
    ...maybe(rng, "xAxis", () => axis(rng)),
    ...maybe(rng, "yAxis", () => axis(rng)),
  }),
  table: (rng) => ({
    ...header(rng),
    headers: ["A", "B", "C"],
    rows: tableRows(rng),
    ...maybe(rng, "rowHeaders", () => rng() < INCLUDE_RATE),
    ...maybe(rng, "striped", () => rng() < INCLUDE_RATE),
  }),
  funnel: (rng) => ({
    ...header(rng),
    stages: listOf(rng, MAX_LIST, () => ({
      label: text(rng),
      ...maybe(rng, "value", () => "120"),
      ...maybe(rng, "description", () => text(rng)),
      ...maybe(rng, "color", () => accent(rng)),
    })),
  }),
  waterfall: (rng) => ({
    ...header(rng),
    items: listOf(rng, MAX_LIST, () => ({
      label: text(rng),
      value: pick(rng, [10, -3, 0, 2.5, 100]),
      ...maybe(rng, "isTotal", () => rng() < INCLUDE_RATE),
      ...maybe(rng, "color", () => accent(rng)),
    })),
    ...maybe(rng, "unit", () => pick(rng, ["%", "$"])),
  }),
  manifesto: (rng) => ({
    ...header(rng),
    items: listOf(rng, MAX_LIST, () => ({ title: text(rng), ...maybe(rng, "description", () => text(rng)), ...maybe(rng, "accentColor", () => accent(rng)) })),
    ...maybe(rng, "columns", () => pick(rng, [1, 2, 3, 4])),
  }),
  figure: (rng) => ({
    ...header(rng),
    figure:
      rng() < INCLUDE_RATE
        ? { type: "chart", chartData: { type: "bar", data: {} }, ...maybe(rng, "title", () => text(rng)) }
        : { type: "mermaid", code: "graph LR; X-->Y", ...maybe(rng, "title", () => text(rng)) },
  }),
};

export type ContentCase = { tag: string; theme: SlideTheme; slide: SlideLayout };

const buildContentMatrix = (): ContentCase[] => {
  const rng = makeRng(SEED);
  const themes = renderMatrix.map((c) => c.theme);
  return Object.entries(LAYOUTS).flatMap(([layout, make]) =>
    Array.from({ length: SLIDES_PER_LAYOUT }, (__, i) => ({
      tag: `${layout}#${i}`,
      theme: pick(rng, themes),
      // Generated JSON stands in for what an unvalidated caller hands the renderer.
      slide: { layout, ...make(rng) } as unknown as SlideLayout,
    })),
  );
};

export const contentMatrix: ContentCase[] = buildContentMatrix();
export const CONTENT_LAYOUTS: string[] = Object.keys(LAYOUTS);
