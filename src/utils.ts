import type { SlideTheme, SlideThemeColors, AccentColorKey, SlideLayout, ContentBlock, CalloutBar } from "./schema.js";

/** Escape HTML special characters */
export const escapeHtml = (s: string): string => {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

/**
 * Emit a `data-mulmo-path="..."` attribute (with leading space) for an editable text node.
 * Consumers like @mulmocast/deck-web use this to map clicks in the rendered HTML back to
 * the source SlideLayout JSON path (e.g. `title`, `stats[0].value`, `columns[0].content[1].text`).
 *
 * Empty path → empty string, so callers can pass `dp(path)` unconditionally.
 */
export const dp = (path: string): string => (path ? ` data-mulmo-path="${escapeHtml(path)}"` : "");

/**
 * Emit a `data-mulmo-item-path="..."` attribute (with leading space) for a drag-reorderable
 * list-item container (e.g. a `<li>` in a bullets block, a stats card, a timeline step, a
 * manifesto line, a columns card, a grid item). The path identifies the item ROOT in the
 * SlideLayout JSON — siblings (items in the same parent array) share the same parent prefix.
 *
 * Distinct from `data-mulmo-path` (which points at a leaf editable text). This attribute is
 * used by editor UIs to wire drag-and-drop reorder.
 */
export const di = (path: string): string => (path ? ` data-mulmo-item-path="${escapeHtml(path)}"` : "");

/** Compose a child path: `dpJoin("columns[0]", "title")` → `columns[0].title`. */
export const dpJoin = (base: string, segment: string): string => (base ? `${base}.${segment}` : segment);

/** Valid accent color keys for inline markup */
const inlineColorKeys = new Set(["primary", "accent", "success", "warning", "danger", "info", "highlight"]);

/**
 * Render inline markup: escape HTML first, then parse **bold**, *emphasis*, and {color:text}.
 * Also converts newlines to <br>.
 * Safe: escapeHtml runs before any markup parsing, so XSS is impossible.
 *
 * **bold**     → <strong>...</strong>       (kept as-is for back-compat)
 * *emphasis*   → <em>...</em>               (rendered in warning color via CSS; mimics reveal.js amber <em>)
 * {color:text} → <span class="text-d-color">...</span>
 *
 * Bold is parsed first; the single-asterisk pass only matches what's left, so "**x**" doesn't double-fire.
 *
 * `**bold**` and `{color:text}` may span a newline (CommonMark lets strong emphasis do the same);
 * the enclosed `\n` still becomes `<br>`. Single-`*` emphasis stays within one line, because a lone
 * `*` is common in prose (list markers, multiplication) and crossing lines would over-match.
 */
export const renderInlineMarkup = (s: string): string => {
  let result = escapeHtml(s);
  // Bold MUST run before emphasis so **x** doesn't get eaten by the single-* pass.
  result = result.replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>");
  // Single-* emphasis. The negative-lookbehind/lookahead keeps it from biting into surviving "**" inside <strong>.
  result = result.replace(/(?<![*\w])\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\w)/g, '<em class="text-d-warning not-italic font-bold">$1</em>');
  // {color:text} → <span class="text-d-color">text</span>
  result = result.replace(/\{([a-z]+):([\s\S]+?)\}/g, (_match, color: string, text: string) => {
    if (inlineColorKeys.has(color)) {
      return `<span class="text-${c(color)}">${text}</span>`;
    }
    return `{${color}:${text}}`;
  });
  // newlines to <br>
  result = result.replace(/\n/g, "<br>");
  return result;
};

/** Sanitize a value for safe use in CSS class names (alphanumeric + hyphens only) */
const sanitizeCssClass = (s: string): string => {
  return s.replace(/[^a-zA-Z0-9-]/g, "");
};

/** Sanitize a hex color value (hex digits only) */
export const sanitizeHex = (s: string): string => {
  return s.replace(/[^0-9A-Fa-f]/g, "");
};

/** Accent color key → Tailwind class segment: "primary" → "d-primary" */
export const c = (key: string): string => {
  return `d-${sanitizeCssClass(key)}`;
};

// ═══════════════════════════════════════════════════════════
// Shared micro-helpers for HTML generation
// ═══════════════════════════════════════════════════════════

/** Default accent color used when none is specified */
const DEFAULT_ACCENT = "primary";

/** Resolve accent color key with "primary" as fallback */
export const resolveAccent = (color: string | undefined): string => color || DEFAULT_ACCENT;

/** Resolve item-level color with slide-level fallback then "primary" */
export const resolveItemColor = (itemColor: string | undefined, slideAccent: string | undefined): string => itemColor || slideAccent || DEFAULT_ACCENT;

/** Render a horizontal accent bar (3px full-width). Pass extraClass for width/margin variants. */
export const accentBar = (colorKey: string, extraClass?: string): string => `<div class="h-[3px] bg-${c(colorKey)} shrink-0 ${extraClass || ""}"></div>`;

/** Render an optional block title (chart, mermaid, table) */
export const blockTitle = (title: string | undefined): string =>
  title ? `<p class="text-sm font-bold text-d-text font-body mb-2">${renderInlineMarkup(title)}</p>` : "";

/** Resolve change indicator color: "success" for positive (+), "danger" for negative */
export const resolveChangeColor = (change: string): string => (/\+/.test(change) ? "success" : "danger");

/** Render the optional callout bar at the bottom of a slide, or empty string */
export const renderOptionalCallout = (callout: CalloutBar | undefined): string => {
  if (!callout) return "";
  return `<div class="mt-auto pb-4">${renderCalloutBar(callout)}</div>`;
};

export type TailwindColorKey = "bg" | "card" | "alt" | "text" | "muted" | "dim" | AccentColorKey;

/**
 * Theme colour field → the `d-*` class segment it backs (`bgCard` → `bg-d-card`).
 * Exported because the CSS-variable output has to name exactly the same set; two
 * hand-maintained lists would drift the moment a colour is added.
 */
export const colorKeyMap: { [K in keyof SlideThemeColors]: TailwindColorKey } = {
  bg: "bg",
  bgCard: "card",
  bgCardAlt: "alt",
  text: "text",
  textMuted: "muted",
  textDim: "dim",
  primary: "primary",
  accent: "accent",
  success: "success",
  warning: "warning",
  danger: "danger",
  info: "info",
  highlight: "highlight",
};

/** Narrows an arbitrary `theme.colors` key to one the renderer maps; own keys only, so `constructor` and friends match nothing. */
export const isThemeColorKey = (key: string): key is keyof SlideThemeColors => Object.hasOwn(colorKeyMap, key);

/**
 * Font stacks keyed by their `font-*` class segment. `accent` is absent unless the
 * theme sets it, which is what makes `font-accent` fall through to the inherited font.
 */
export const buildFontStacks = (theme: SlideTheme): Record<string, string[]> => {
  const stacks: Record<string, string[]> = {
    title: [theme.fonts.title, "serif"],
    body: [theme.fonts.body, "Arial", "sans-serif"],
    mono: [theme.fonts.mono, "monospace"],
  };
  if (theme.fonts.accent) {
    stacks.accent = [theme.fonts.accent, "ui-sans-serif", "system-ui", "sans-serif"];
  }
  return stacks;
};

/** Build the Tailwind config JSON string for theme colors and fonts */
export const buildTailwindConfig = (theme: SlideTheme): string => {
  const colorMap: { [K in TailwindColorKey]?: string } = {};
  Object.entries(theme.colors).forEach(([k, v]) => {
    if (isThemeColorKey(k)) {
      colorMap[colorKeyMap[k]] = `#${v}`;
    }
  });
  const fontFamily = buildFontStacks(theme);
  return JSON.stringify({
    theme: {
      extend: {
        colors: { d: colorMap },
        fontFamily,
      },
    },
  });
};

/**
 * Validate a user-supplied CSS background value before injecting it into an HTML attribute or `<style>` block.
 * Accepts gradient / color syntax; rejects anything that could break out of the attribute context, inject script,
 * or pull external resources. Returns true only when the string is safe to embed verbatim.
 */
export const isSafeCssBackground = (s: string): boolean => {
  if (!s || typeof s !== "string" || s.length > 2000) return false;
  if (/[<>"'`{};:\\\r\n]/.test(s)) return false;
  if (/(javascript|vbscript|data\s+|expression\s*\(|behavior|@import|url\s*\(|attr\s*\(|content\s*\()/i.test(s)) return false;
  return true;
};

/** Render a numbered circle badge */
export const numBadge = (num: number, colorKey: string): string => {
  return `<div class="w-10 h-10 rounded-full bg-${c(colorKey)} flex items-center justify-center shrink-0">
  <span class="text-white font-bold text-sm">${num}</span>
</div>`;
};

/** Render an icon in a square container */
export const iconSquare = (icon: string, colorKey: string): string => {
  return `<div class="w-16 h-16 bg-d-alt flex items-center justify-center rounded">
  <span class="text-2xl font-mono font-bold text-${c(colorKey)}">${escapeHtml(icon)}</span>
</div>`;
};

/** Render a card wrapper with accent top bar. Pass `itemPath` to emit a drag-reorder anchor. */
export const cardWrap = (accentColor: string, innerHtml: string, extraClass?: string, itemPath?: string): string => {
  return `<div class="bg-d-card rounded-lg shadow-lg overflow-hidden flex flex-col min-h-0 ${sanitizeCssClass(extraClass || "")}"${itemPath ? ` data-mulmo-item-path="${escapeHtml(itemPath)}"` : ""}>
  ${accentBar(accentColor)}
  <div class="p-5 flex flex-col flex-1 min-h-0 overflow-hidden">
${innerHtml}
  </div>
</div>`;
};

/** A row of equal-height cards, centred vertically in the space under the slide header. */
export const centeredCardRow = (gapCls: "gap-4" | "gap-5", cardsHtml: string): string =>
  [
    `<div class="flex flex-col justify-center px-12 mt-5 pb-8 flex-1 min-h-0">`,
    `<div class="flex ${gapCls} items-stretch min-h-0">`,
    cardsHtml,
    `</div>`,
    `</div>`,
  ].join("\n");

/** Render a callout bar at the bottom of a slide */
export const renderCalloutBar = (obj: {
  text: string;
  label?: string | undefined;
  color?: string | undefined;
  align?: string | undefined;
  leftBar?: boolean | undefined;
}): string => {
  const color = obj.color || "warning";
  const leftBar = obj.leftBar ? `<div class="w-1 bg-${c(color)} shrink-0"></div>` : "";
  const align = obj.align === "center" ? "text-center" : "";
  const inner = obj.label
    ? `<span class="font-bold text-${c(color)}">${renderInlineMarkup(obj.label)}:</span> <span class="text-d-muted">${renderInlineMarkup(obj.text)}</span>`
    : `<span class="text-d-muted">${renderInlineMarkup(obj.text)}</span>`;
  return `<div class="mx-12 bg-d-card rounded flex overflow-hidden ${align}">
  ${leftBar}
  <div class="px-4 py-3 text-sm font-body flex-1">${inner}</div>
</div>`;
};

/**
 * Render an eyebrow pill (small uppercase letter-spaced category label).
 * Renders nothing when `eyebrow` is undefined, so callers can pass through unconditionally.
 */
export const renderEyebrow = (eyebrow: { label: string; color?: string | undefined } | undefined, defaultColor?: string, basePath = ""): string => {
  if (!eyebrow) return "";
  const color = c(eyebrow.color ?? defaultColor ?? "primary");
  return `<span class="inline-flex items-center gap-2 font-accent font-extrabold uppercase tracking-[0.16em] text-[12px] px-3 py-1 rounded-full border border-d-dim/30 bg-${color}/10 text-${color}"${dp(dpJoin(basePath, "eyebrow.label"))}>${renderInlineMarkup(eyebrow.label)}</span>`;
};

/** Render a chip-row (small bordered pill badges, e.g. tags below a title). Empty / undefined input renders nothing. */
export const renderChipRow = (chips: string[] | undefined, basePath = ""): string => {
  if (!chips || chips.length === 0) return "";
  const items = chips
    .map(
      (label, i) =>
        `<span class="text-sm px-3 py-1.5 rounded-full border border-d-dim/30 bg-d-card/40 text-d-text"${dp(dpJoin(basePath, `chips[${i}]`))}>${renderInlineMarkup(label)}</span>`,
    )
    .join("");
  return `<div class="flex gap-2 flex-wrap mt-4">${items}</div>`;
};

/** Render an accent-colored typographic prefix (e.g. "01") to be placed before a card / stat title. */
export const renderNumLabel = (label: string | undefined, colorKey?: string): string => {
  if (!label) return "";
  const color = c(colorKey ?? "primary");
  return `<span class="font-accent font-extrabold text-${color} mr-2">${renderInlineMarkup(label)}</span>`;
};

/** h2 font-size by titleSize variant — kept in one place so it's easy to keep proportional to subtitle / body. */
const TITLE_SIZE_CLS: Record<"small" | "default" | "large" | "hero", string> = {
  small: "text-[34px]",
  default: "text-[42px]",
  large: "text-[52px]",
  hero: "text-[64px]",
};

/** Subtitle font-size by variant. Default keeps the original 15px; bigger variants align with the reveal.js .big/.lead helpers. */
const SUBTITLE_SIZE_CLS: Record<"default" | "big" | "lead", string> = {
  default: "text-[15px]",
  lead: "text-[17px]",
  big: "text-[22px]",
};

type SlideHeaderData = {
  accentColor?: string | undefined;
  stepLabel?: string | undefined;
  title: string;
  subtitle?: string | undefined;
  eyebrow?: { label: string; color?: string | undefined } | undefined;
  titleSize?: "small" | "default" | "large" | "hero" | undefined;
  subtitleSize?: "default" | "big" | "lead" | undefined;
};

/** Render header text elements (stepLabel + title + subtitle) without wrapping div */
export const renderHeaderText = (data: SlideHeaderData, basePath = ""): string => {
  const accent = resolveAccent(data.accentColor);
  const lines: string[] = [];
  const eyebrowHtml = renderEyebrow(data.eyebrow, accent, basePath);
  if (eyebrowHtml) lines.push(`<div class="mb-3">${eyebrowHtml}</div>`);
  if (data.stepLabel) {
    lines.push(`<p class="text-sm font-bold text-${c(accent)} font-body"${dp(dpJoin(basePath, "stepLabel"))}>${renderInlineMarkup(data.stepLabel)}</p>`);
  }
  const titleCls = TITLE_SIZE_CLS[data.titleSize ?? "default"];
  lines.push(`<h2 class="${titleCls} leading-tight font-title font-bold text-d-text"${dp(dpJoin(basePath, "title"))}>${renderInlineMarkup(data.title)}</h2>`);
  if (data.subtitle) {
    const subtitleCls = SUBTITLE_SIZE_CLS[data.subtitleSize ?? "default"];
    lines.push(`<p class="${subtitleCls} text-d-dim mt-2 font-body"${dp(dpJoin(basePath, "subtitle"))}>${renderInlineMarkup(data.subtitle)}</p>`);
  }
  return lines.join("\n");
};

/** Render the common slide header (accent bar + title + subtitle, plus optional eyebrow pill) */
export const slideHeader = (data: SlideHeaderData): string => {
  const accent = resolveAccent(data.accentColor);
  return [accentBar(accent), `<div class="px-12 pt-8 shrink-0">`, renderHeaderText(data), `</div>`].join("\n");
};

/** Render accent bar + vertically-centered wrapper with header text (used by stats, timeline) */
export const centeredSlideHeader = (data: SlideHeaderData): string => {
  const accent = resolveAccent(data.accentColor);
  return [accentBar(accent), `<div class="flex-1 flex flex-col justify-center px-12 min-h-0">`, renderHeaderText(data)].join("\n");
};

// ═══════════════════════════════════════════════════════════
// Counter-based ID generation (unique within a single slide)
// ═══════════════════════════════════════════════════════════

let slideIdCounter = 0;
let scopedIds: { scope: string; next: number } | undefined;

/** Generate a unique ID with the given prefix (e.g. "chart-0", "mermaid-1") */
export const generateSlideId = (prefix: string): string => (scopedIds ? `${scopedIds.scope}-${prefix}-${scopedIds.next++}` : `${prefix}-${slideIdCounter++}`);

/**
 * Run `render` with ids taken from `scope` and a counter starting at zero, so the same slide
 * under the same scope renders the same ids. The shared counter is left untouched; ids drawn
 * from it differ on every render, which is what this exists to avoid.
 */
export const withSlideIdScope = <T>(scope: string, render: () => T): T => {
  const outer = scopedIds;
  scopedIds = { scope, next: 0 };
  try {
    return render();
  } finally {
    scopedIds = outer;
  }
};

/** Reset the ID counter (for testing) */
export const resetSlideIdCounter = (): void => {
  slideIdCounter = 0;
};

// ═══════════════════════════════════════════════════════════
// Content block type detection
// ═══════════════════════════════════════════════════════════

/**
 * Chart.js plugin CDN URLs keyed by chart type. A Map rather than an object literal: the chart
 * type comes from user data, and an object lookup resolves `constructor` or `__proto__` through
 * the prototype chain and hands back a function.
 */
const CHART_PLUGIN_CDNS = new Map([
  ["sankey", "https://cdn.jsdelivr.net/npm/chartjs-chart-sankey"],
  ["treemap", "https://cdn.jsdelivr.net/npm/chartjs-chart-treemap@3"],
]);

type BlockTypeFlags = { hasChart: boolean; hasMermaid: boolean; chartPlugins: string[] };

/** The present `content` arrays of a slide's cards / panels / cells, in document order. */
const ownContents = (owners: { content?: ContentBlock[] | undefined }[]): ContentBlock[][] => {
  const arrays: ContentBlock[][] = [];
  owners.forEach((owner) => {
    if (owner.content) arrays.push(owner.content);
  });
  return arrays;
};

const presentContents = (contents: (ContentBlock[] | undefined)[]): ContentBlock[][] => contents.flatMap((content) => (content ? [content] : []));

/** Collect all content block arrays from a slide layout */
const collectContentArrays = (slide: SlideLayout): ContentBlock[][] => {
  switch (slide.layout) {
    case "columns":
      return ownContents(slide.columns);
    case "comparison":
      return ownContents([slide.left, slide.right]);
    case "grid":
      return ownContents(slide.items);
    case "split":
      return presentContents([slide.left?.content, slide.right?.content]);
    case "matrix":
      return ownContents(slide.cells);
    case "figure":
      return [[slide.figure]];
    default:
      return [];
  }
};

/** Collect chart type from a chart block */
const collectChartPlugin = (block: ContentBlock, plugins: Set<string>): void => {
  if (block.type === "chart") {
    const chartType = block.chartData?.type;
    const cdn = typeof chartType === "string" ? CHART_PLUGIN_CDNS.get(chartType) : undefined;
    if (cdn) plugins.add(cdn);
  }
};

/** Every block a slide carries, a section's inner blocks right after the section itself. */
const flattenBlocks = (arrays: ContentBlock[][]): ContentBlock[] =>
  arrays.flatMap((blocks) => blocks.flatMap((block) => (block.type === "section" && block.content ? [block, ...block.content] : [block])));

/** Detect whether chart or mermaid content blocks exist in a slide */
export const detectBlockTypes = (slide: SlideLayout): BlockTypeFlags => {
  const blocks = flattenBlocks(collectContentArrays(slide));
  const plugins = new Set<string>();
  blocks.forEach((block) => {
    collectChartPlugin(block, plugins);
  });
  return {
    hasChart: blocks.some((block) => block.type === "chart"),
    hasMermaid: blocks.some((block) => block.type === "mermaid"),
    chartPlugins: [...plugins],
  };
};
