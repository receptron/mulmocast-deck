import type { StatsSlide, StatItem } from "../schema.js";
import { renderInlineMarkup, c, resolveItemColor, resolveChangeColor, centeredSlideHeader, renderOptionalCallout, dp, di } from "../utils.js";

const renderStatChange = (change: string | undefined, base: string): string[] =>
  change
    ? [`  <p class="text-base font-bold text-${c(resolveChangeColor(change))} font-body mt-3"${dp(`${base}.change`)}>${renderInlineMarkup(change)}</p>`]
    : [];

const renderStatCard = (stat: StatItem, i: number, slideAccent: StatsSlide["accentColor"]): string[] => {
  const lines: string[] = [];
  const color = resolveItemColor(stat.color, slideAccent);
  const base = `stats[${i}]`;
  lines.push(`<div class="flex-1 bg-d-card rounded-lg shadow-lg p-10 text-center"${di(base)}>`);
  lines.push(`  <div class="h-[3px] bg-${c(color)} rounded-full w-12 mx-auto mb-6"></div>`);
  if (stat.numLabel) {
    lines.push(
      `  <p class="font-accent font-extrabold text-${c(color)} text-sm tracking-wider mb-2"${dp(`${base}.numLabel`)}>${renderInlineMarkup(stat.numLabel)}</p>`,
    );
  }
  lines.push(`  <p class="text-[52px] font-bold text-${c(color)} font-body leading-none"${dp(`${base}.value`)}>${renderInlineMarkup(stat.value)}</p>`);
  lines.push(`  <p class="text-lg text-d-muted font-body mt-4"${dp(`${base}.label`)}>${renderInlineMarkup(stat.label)}</p>`);
  lines.push(...renderStatChange(stat.change, base));
  lines.push(`</div>`);
  return lines;
};

export const layoutStats = (data: StatsSlide): string => {
  const stats = data.stats || [];
  const parts: string[] = [];

  parts.push(centeredSlideHeader(data));

  // Stats cards
  parts.push(`<div class="flex gap-6 mt-10">`);

  stats.forEach((stat, i) => {
    parts.push(...renderStatCard(stat, i, data.accentColor));
  });

  parts.push(`</div>`);
  parts.push(`</div>`);

  parts.push(renderOptionalCallout(data.callout));

  return parts.join("\n");
};
