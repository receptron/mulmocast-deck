import type { MatrixSlide, MatrixCell } from "../schema.js";
import { renderInlineMarkup, c, cardWrap, slideHeader, resolveAccent, dp } from "../utils.js";
import { renderContentBlocks } from "../blocks.js";

const renderYAxis = (yAxis: MatrixSlide["yAxis"]): string[] => {
  if (!yAxis) return [];
  const lines = [
    `<div class="flex flex-col justify-between items-center w-6 shrink-0 py-4">`,
    `  <span class="text-xs text-d-dim font-body [writing-mode:vertical-lr] rotate-180">${renderInlineMarkup(yAxis.high || "")}</span>`,
  ];
  if (yAxis.label) {
    lines.push(`  <span class="text-xs font-bold text-d-muted font-body [writing-mode:vertical-lr] rotate-180">${renderInlineMarkup(yAxis.label)}</span>`);
  }
  lines.push(`  <span class="text-xs text-d-dim font-body [writing-mode:vertical-lr] rotate-180">${renderInlineMarkup(yAxis.low || "")}</span>`);
  lines.push(`</div>`);
  return lines;
};

const renderXAxis = (xAxis: MatrixSlide["xAxis"]): string[] => {
  if (!xAxis) return [];
  const lines = [`<div class="flex justify-between px-2 mt-1">`, `  <span class="text-xs text-d-dim font-body">${renderInlineMarkup(xAxis.low || "")}</span>`];
  if (xAxis.label) {
    lines.push(`  <span class="text-xs font-bold text-d-muted font-body">${renderInlineMarkup(xAxis.label)}</span>`);
  }
  lines.push(`  <span class="text-xs text-d-dim font-body">${renderInlineMarkup(xAxis.high || "")}</span>`);
  lines.push(`</div>`);
  return lines;
};

const renderCellItems = (items: string[], base: string): string[] => [
  `<ul class="mt-2 space-y-1 text-sm text-d-muted font-body">`,
  ...items.map(
    (item, ii) =>
      `  <li class="flex gap-2"><span class="text-d-dim shrink-0">&bull;</span><span${dp(`${base}.items[${ii}]`)}>${renderInlineMarkup(item)}</span></li>`,
  ),
  `</ul>`,
];

const renderMatrixCell = (cell: MatrixCell, idx: number): string => {
  const accent = resolveAccent(cell.accentColor);
  const base = `cells[${idx}]`;
  const inner: string[] = [];
  inner.push(`<h3 class="text-lg font-bold text-${c(accent)} font-body"${dp(`${base}.label`)}>${renderInlineMarkup(cell.label)}</h3>`);
  if (cell.items) {
    inner.push(...renderCellItems(cell.items, base));
  }
  if (cell.content) {
    inner.push(`<div class="mt-2 space-y-2">${renderContentBlocks(cell.content, `${base}.content`)}</div>`);
  }
  return cardWrap(accent, inner.join("\n"), "flex-1");
};

const renderMatrixRow = (r: number, cols: number, cells: MatrixCell[]): string[] => {
  const rowCells = Array.from({ length: cols }).map((_col, ci) => {
    const idx = r * cols + ci;
    return renderMatrixCell(cells[idx] || { label: "" }, idx);
  });
  return [`<div class="flex gap-3 flex-1">`, ...rowCells, `</div>`];
};

export const layoutMatrix = (data: MatrixSlide): string => {
  const parts: string[] = [slideHeader(data)];
  const rows = data.rows || 2;
  const cols = data.cols || 2;
  const cells = data.cells || [];

  parts.push(`<div class="flex flex-1 px-12 mt-4 gap-2">`);
  parts.push(...renderYAxis(data.yAxis));
  parts.push(`<div class="flex-1 flex flex-col gap-3">`);
  Array.from({ length: rows }).forEach((_row, r) => {
    parts.push(...renderMatrixRow(r, cols, cells));
  });
  parts.push(...renderXAxis(data.xAxis));
  parts.push(`</div>`);
  parts.push(`</div>`);
  return parts.join("\n");
};
