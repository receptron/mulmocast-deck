import type { TimelineSlide, TimelineItem } from "../schema.js";
import { renderInlineMarkup, c, resolveItemColor, centeredSlideHeader, dp, di } from "../utils.js";

/** A done item is a filled dot with a check mark; a pending one is a pale dot with a coloured centre. */
const renderTimelineDot = (item: TimelineItem, color: string): string[] => {
  const dotBorder = item.done ? `bg-${c(color)}` : `bg-d-alt`;
  const dotInner = item.done
    ? `<span class="text-d-bg text-lg font-extrabold leading-none">&#10003;</span>`
    : `<div class="w-4 h-4 rounded-full bg-${c(color)}"></div>`;
  const hotRing = item.hot ? ` ring-2 ring-${c(color)} ring-offset-2 ring-offset-d-bg` : "";
  return [`  <div class="w-10 h-10 rounded-full ${dotBorder} flex items-center justify-center shadow-lg${hotRing}">`, `    ${dotInner}`, `  </div>`];
};

const renderTimelineItem = (item: TimelineItem, i: number, slideAccent: TimelineSlide["accentColor"]): string[] => {
  const lines: string[] = [];
  const baseColor = resolveItemColor(item.color, slideAccent);
  // 'hot' items are emphasized — keep the configured color when set, else fall back to warning (amber) for visibility.
  const color = item.hot ? item.color || "warning" : baseColor;
  const base = `items[${i}]`;
  lines.push(`<div class="flex-1 flex flex-col items-center text-center relative z-10"${di(base)}>`);
  lines.push(...renderTimelineDot(item, color));
  lines.push(`  <p class="text-sm font-bold text-${c(color)} font-body mt-4"${dp(`${base}.date`)}>${renderInlineMarkup(item.date)}</p>`);
  lines.push(`  <p class="text-base font-bold text-d-text font-body mt-2"${dp(`${base}.title`)}>${renderInlineMarkup(item.title)}</p>`);
  if (item.description) {
    lines.push(`  <p class="text-sm text-d-muted font-body mt-1 px-3"${dp(`${base}.description`)}>${renderInlineMarkup(item.description)}</p>`);
  }
  lines.push(`</div>`);
  return lines;
};

export const layoutTimeline = (data: TimelineSlide): string => {
  const parts: string[] = [];
  const items = data.items || [];

  parts.push(centeredSlideHeader(data));

  // Timeline items
  parts.push(`<div class="flex items-start mt-10 relative">`);
  parts.push(`<div class="absolute left-4 right-4 top-[19px] h-[3px] rounded-full bg-d-dim/40"></div>`);

  items.forEach((item, i) => {
    parts.push(...renderTimelineItem(item, i, data.accentColor));
  });

  parts.push(`</div>`);
  parts.push(`</div>`);
  return parts.join("\n");
};
