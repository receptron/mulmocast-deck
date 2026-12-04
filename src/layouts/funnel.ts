import type { FunnelSlide, FunnelStage } from "../schema.js";
import { renderInlineMarkup, c, slideHeader, renderOptionalCallout, resolveItemColor, dp } from "../utils.js";

const renderFunnelStage = (stage: FunnelStage, i: number, total: number, slideAccent: FunnelSlide["accentColor"]): string[] => {
  const color = resolveItemColor(stage.color, slideAccent);
  const widthPct = 100 - (i / Math.max(total - 1, 1)) * 55;
  const base = `stages[${i}]`;
  const lines: string[] = [];
  lines.push(`<div class="bg-${c(color)} rounded-lg flex items-center justify-between px-6 py-4" style="width: ${widthPct}%">`);
  lines.push(`  <div class="flex items-center gap-3">`);
  lines.push(`    <span class="text-base font-bold text-white font-body"${dp(`${base}.label`)}>${renderInlineMarkup(stage.label)}</span>`);
  if (stage.description) {
    lines.push(`    <span class="text-sm text-white/70 font-body"${dp(`${base}.description`)}>${renderInlineMarkup(stage.description)}</span>`);
  }
  lines.push(`  </div>`);
  if (stage.value) {
    lines.push(`  <span class="text-lg font-bold text-white font-body"${dp(`${base}.value`)}>${renderInlineMarkup(stage.value)}</span>`);
  }
  lines.push(`</div>`);
  return lines;
};

export const layoutFunnel = (data: FunnelSlide): string => {
  const parts: string[] = [slideHeader(data)];
  const stages = data.stages || [];
  const total = stages.length;

  parts.push(`<div class="flex flex-col items-center gap-2 px-12 mt-6 flex-1">`);

  stages.forEach((stage, i) => {
    parts.push(...renderFunnelStage(stage, i, total, data.accentColor));
  });

  parts.push(`</div>`);

  parts.push(renderOptionalCallout(data.callout));

  return parts.join("\n");
};
