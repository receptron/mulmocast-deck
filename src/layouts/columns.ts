import type { ColumnsSlide, Card } from "../schema.js";
import { renderInlineMarkup, c, cardWrap, numBadge, iconSquare, slideHeader, renderOptionalCallout, resolveAccent, renderNumLabel, dp } from "../utils.js";
import { renderCardContentBlocks } from "../blocks.js";

/** An optional label over a large title, the title prefixed with its number label. */
const renderLabeledTitle = (col: Card, accent: string, basePath: string, dpTitle: string): string[] => {
  const label = col.label ? [`<p class="text-sm font-bold text-${c(accent)} font-body"${dp(`${basePath}.label`)}>${renderInlineMarkup(col.label)}</p>`] : [];
  const numPrefix = renderNumLabel(col.numLabel, accent);
  return [...label, `<h3 class="text-2xl font-title font-bold text-d-text mt-1"${dpTitle}>${numPrefix}${renderInlineMarkup(col.title)}</h3>`];
};

/** The card heading: an icon square, a number badge, or a label over a large title — in that order of preference. */
const renderColumnHeading = (col: Card, accent: string, basePath: string): string[] => {
  const dpTitle = dp(`${basePath}.title`);
  if (col.icon) {
    return [
      `<div class="flex flex-col items-center mb-3">`,
      `  ${iconSquare(col.icon, accent)}`,
      `</div>`,
      `<h3 class="text-lg font-bold text-d-text text-center font-body"${dpTitle}>${renderInlineMarkup(col.title)}</h3>`,
    ];
  }
  if (col.num != null) {
    return [
      `<div class="flex items-center gap-3 mb-1">`,
      `  ${numBadge(col.num, accent)}`,
      `  <h3 class="text-lg font-bold text-d-text font-body"${dpTitle}>${renderInlineMarkup(col.title)}</h3>`,
      `</div>`,
    ];
  }
  return renderLabeledTitle(col, accent, basePath, dpTitle);
};

const buildColumnCard = (col: Card, basePath: string): string => {
  const accent = resolveAccent(col.accentColor);
  const inner: string[] = renderColumnHeading(col, accent, basePath);

  if (col.content) {
    const centerCls = col.icon ? "text-center" : "";
    inner.push(`<div class="mt-4 space-y-4 flex-1 min-h-0 overflow-auto flex flex-col ${centerCls}">`);
    inner.push(renderCardContentBlocks(col.content, `${basePath}.content`));
    inner.push(`</div>`);
  }

  if (col.footer) {
    inner.push(`<p class="text-sm text-d-dim font-body mt-auto pt-3"${dp(`${basePath}.footer`)}>${renderInlineMarkup(col.footer)}</p>`);
  }

  return cardWrap(accent, inner.join("\n"), "flex-1", basePath);
};

export const layoutColumns = (data: ColumnsSlide): string => {
  const cols = data.columns || [];
  const parts: string[] = [slideHeader(data)];

  const colElements: string[] = [];
  cols.forEach((col, i) => {
    colElements.push(buildColumnCard(col, `columns[${i}]`));
    if (data.showArrows && i < cols.length - 1) {
      colElements.push(`<div class="flex items-center shrink-0"><span class="text-2xl text-d-dim">▶</span></div>`);
    }
  });

  parts.push(`<div class="flex gap-4 px-12 mt-5 flex-1 min-h-0 items-start">`);
  parts.push(colElements.join("\n"));
  parts.push(`</div>`);

  parts.push(renderOptionalCallout(data.callout));
  if (data.bottomText) {
    parts.push(`<p class="text-center text-sm text-d-dim font-body pb-4"${dp("bottomText")}>${renderInlineMarkup(data.bottomText)}</p>`);
  }

  return parts.join("\n");
};
