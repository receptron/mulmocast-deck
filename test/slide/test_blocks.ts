import test from "node:test";
import assert from "node:assert";
import { renderContentBlock, renderContentBlocks } from "../../src/blocks.js";
import { resetSlideIdCounter, renderInlineMarkup } from "../../src/utils.js";
import { generateSlideHTML } from "../../src/render.js";
import { renderMatrix } from "./render_matrix.js";
import { elementAt } from "./element_at.js";

// ═══════════════════════════════════════════════════════════
// text block
// ═══════════════════════════════════════════════════════════

test("text: renders plain text in paragraph", () => {
  const html = renderContentBlock({ type: "text", value: "Hello world" });
  assert.ok(html.includes("<p"));
  assert.ok(html.includes("Hello world"));
});

test("text: renders bold text with font-bold class", () => {
  const html = renderContentBlock({ type: "text", value: "Bold", bold: true });
  assert.ok(html.includes("font-bold"));
});

test("text: renders dim text with muted color", () => {
  const html = renderContentBlock({ type: "text", value: "Dim", dim: true });
  assert.ok(html.includes("text-d-dim"));
});

test("text: renders text with accent color", () => {
  const html = renderContentBlock({ type: "text", value: "Colored", color: "success" });
  assert.ok(html.includes("text-d-success"));
  assert.ok(!html.includes("text-d-muted"));
});

test("text: renders centered text with text-center", () => {
  const html = renderContentBlock({ type: "text", value: "Center", align: "center" });
  assert.ok(html.includes("text-center"));
});

test("text: renders right-aligned text", () => {
  const html = renderContentBlock({ type: "text", value: "Right", align: "right" });
  assert.ok(html.includes("text-right"));
});

test("text: preserves newlines as <br>", () => {
  const html = renderContentBlock({ type: "text", value: "Line1\nLine2" });
  assert.ok(html.includes("Line1<br>Line2"));
});

test("text: renders large font size with text-xl", () => {
  const html = renderContentBlock({ type: "text", value: "Big", fontSize: 24 });
  assert.ok(html.includes("text-xl"));
});

test("text: renders normal font size with text-[15px]", () => {
  const html = renderContentBlock({ type: "text", value: "Normal", fontSize: 14 });
  assert.ok(html.includes("text-[15px]"));
});

test("text: escapes HTML entities", () => {
  const html = renderContentBlock({ type: "text", value: "<script>alert('xss')</script>" });
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(!html.includes("<script>"));
});

// ═══════════════════════════════════════════════════════════
// bullets block
// ═══════════════════════════════════════════════════════════

test("bullets: renders unordered list with bullet markers", () => {
  const html = renderContentBlock({ type: "bullets", items: ["A", "B"] });
  assert.ok(html.includes("<ul"));
  assert.ok(html.includes("</ul>"));
  assert.ok(html.includes("\u2022"));
  assert.ok(html.includes("A"));
  assert.ok(html.includes("B"));
});

test("bullets: renders ordered list with numbers", () => {
  const html = renderContentBlock({ type: "bullets", items: ["First", "Second"], ordered: true });
  assert.ok(html.includes("<ol"));
  assert.ok(html.includes("1."));
  assert.ok(html.includes("2."));
});

test("bullets: renders custom icon bullets", () => {
  const html = renderContentBlock({ type: "bullets", items: ["Item"], icon: "→" });
  assert.ok(html.includes("→"));
  assert.ok(!html.includes("\u2022"));
});

test("bullets: renders empty items array as empty list", () => {
  const html = renderContentBlock({ type: "bullets", items: [] });
  assert.ok(html.includes("<ul"));
  assert.ok(!html.includes("<li"));
});

test("bullets: escapes HTML in items", () => {
  const html = renderContentBlock({ type: "bullets", items: ["<b>bold</b>"] });
  assert.ok(html.includes("&lt;b&gt;"));
});

// ═══════════════════════════════════════════════════════════
// code block
// ═══════════════════════════════════════════════════════════

test("code: renders code in monospace pre block", () => {
  const html = renderContentBlock({ type: "code", code: "const x = 1;" });
  assert.ok(html.includes("<pre"));
  assert.ok(html.includes("font-mono"));
  assert.ok(html.includes("const x = 1;"));
});

test("code: escapes HTML entities in code", () => {
  const html = renderContentBlock({ type: "code", code: "<div>test</div>" });
  assert.ok(html.includes("&lt;div&gt;"));
});

test("code: preserves whitespace with whitespace-pre-wrap", () => {
  const html = renderContentBlock({ type: "code", code: "  indented" });
  assert.ok(html.includes("whitespace-pre-wrap"));
});

// ═══════════════════════════════════════════════════════════
// callout block
// ═══════════════════════════════════════════════════════════

test("callout: renders default callout with background", () => {
  const html = renderContentBlock({ type: "callout", text: "Note here" });
  assert.ok(html.includes("Note here"));
  assert.ok(html.includes("bg-d-card"));
});

test("callout: renders quote style with italic", () => {
  const html = renderContentBlock({ type: "callout", text: "A wise quote", style: "quote" });
  assert.ok(html.includes("italic"));
  assert.ok(html.includes("bg-d-alt"));
});

test("callout: renders info style with blue border", () => {
  const html = renderContentBlock({ type: "callout", text: "Info", style: "info" });
  assert.ok(html.includes("border-l-2"));
  assert.ok(html.includes("border-d-info"));
});

test("callout: renders warning style with border", () => {
  const html = renderContentBlock({ type: "callout", text: "Warn", style: "warning" });
  assert.ok(html.includes("border-l-2"));
  assert.ok(html.includes("border-d-warning"));
});

test("callout: renders callout with label", () => {
  const html = renderContentBlock({ type: "callout", text: "Details", label: "Tip", color: "info" });
  assert.ok(html.includes("Tip:"));
  assert.ok(html.includes("font-bold"));
  assert.ok(html.includes("text-d-info"));
});

// ═══════════════════════════════════════════════════════════
// metric block
// ═══════════════════════════════════════════════════════════

test("metric: renders large value and small label", () => {
  const html = renderContentBlock({ type: "metric", value: "42%", label: "Conversion" });
  assert.ok(html.includes("text-4xl"));
  assert.ok(html.includes("42%"));
  assert.ok(html.includes("text-sm"));
  assert.ok(html.includes("Conversion"));
});

test("metric: renders colored value", () => {
  const html = renderContentBlock({ type: "metric", value: "99%", label: "Score", color: "success" });
  assert.ok(html.includes("text-d-success"));
});

test("metric: renders positive change with green", () => {
  const html = renderContentBlock({ type: "metric", value: "50", label: "Users", change: "+12%" });
  assert.ok(html.includes("text-d-success"));
  assert.ok(html.includes("+12%"));
});

test("metric: renders negative change with red", () => {
  const html = renderContentBlock({ type: "metric", value: "3.2", label: "Rating", change: "-0.5" });
  assert.ok(html.includes("text-d-danger"));
  assert.ok(html.includes("-0.5"));
});

test("metric: omits change element when not provided", () => {
  const html = renderContentBlock({ type: "metric", value: "100", label: "Count" });
  assert.ok(!html.includes("text-d-success"));
  assert.ok(!html.includes("text-d-danger"));
});

// ═══════════════════════════════════════════════════════════
// divider block
// ═══════════════════════════════════════════════════════════

test("divider: renders horizontal line", () => {
  const html = renderContentBlock({ type: "divider" });
  assert.ok(html.includes("h-[2px]"));
  assert.ok(html.includes("bg-d-alt"));
});

test("divider: renders colored divider", () => {
  const html = renderContentBlock({ type: "divider", color: "primary" });
  assert.ok(html.includes("bg-d-primary"));
  assert.ok(!html.includes("bg-d-alt"));
});

// ═══════════════════════════════════════════════════════════
// image block
// ═══════════════════════════════════════════════════════════

test("image: renders img tag with src and alt", () => {
  const html = renderContentBlock({ type: "image", src: "photo.jpg", alt: "A photo" });
  assert.ok(html.includes('<img src="photo.jpg"'));
  assert.ok(html.includes('alt="A photo"'));
});

test("image: defaults to object-contain fit", () => {
  const html = renderContentBlock({ type: "image", src: "img.png" });
  assert.ok(html.includes("object-contain"));
});

test("image: renders cover fit", () => {
  const html = renderContentBlock({ type: "image", src: "img.png", fit: "cover" });
  assert.ok(html.includes("object-cover"));
  assert.ok(!html.includes("object-contain"));
});

test("image: escapes src to prevent XSS", () => {
  const html = renderContentBlock({ type: "image", src: '" onload="alert(1)' });
  assert.ok(html.includes("&quot;"));
});

// ═══════════════════════════════════════════════════════════
// renderContentBlocks (multiple)
// ═══════════════════════════════════════════════════════════

test("renderContentBlocks: renders multiple blocks concatenated", () => {
  const html = renderContentBlocks([{ type: "text", value: "Hello" }, { type: "divider" }, { type: "text", value: "World" }]);
  assert.ok(html.includes("Hello"));
  assert.ok(html.includes("h-[2px]"));
  assert.ok(html.includes("World"));
});

test("renderContentBlocks: returns empty string for empty array", () => {
  const html = renderContentBlocks([]);
  assert.strictEqual(html, "");
});

// ═══════════════════════════════════════════════════════════
// chart block
// ═══════════════════════════════════════════════════════════

test("chart: renders canvas element with unique ID", () => {
  resetSlideIdCounter();
  const html = renderContentBlock({
    type: "chart",
    chartData: { type: "bar", data: { labels: ["A"], datasets: [{ data: [1] }] } },
  });
  assert.ok(html.includes('<canvas id="chart-0"'));
  assert.ok(html.includes("data-chart-ready"));
});

test("chart: carries its config on the canvas, and nothing draws it", () => {
  resetSlideIdCounter();
  const chartData = { type: "pie", data: { labels: ["X", "Y"], datasets: [{ data: [10, 20] }] } };
  const html = renderContentBlock({ type: "chart", chartData });
  const attribute = html.match(/data-mulmo-chart="([^"]*)"/)?.[1];
  assert.ok(attribute, "the config must be on the canvas");
  assert.deepStrictEqual(
    JSON.parse(
      attribute
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&"),
    ),
    chartData,
  );
  assert.ok(!html.includes("new Chart"), "the block does not draw it — generateSlideHTML's driver does");
});

// A block that emitted its own script would put one inside generateSlideFragment's markup
// too, where it cannot run and cannot be removed safely: the config it carries is arbitrary
// user data, so a `</script>` inside it ends the block early.
test("chart: emits no script at all", () => {
  resetSlideIdCounter();
  const html = renderContentBlock({ type: "chart", chartData: { label: "</script><p>injected</p>" } });
  assert.strictEqual(html.toLowerCase().split("<script").length - 1, 0);
  assert.ok(!html.includes("<p>injected</p>"), "and the hostile config stays inside the attribute");
});

test("chart: renders optional title", () => {
  resetSlideIdCounter();
  const html = renderContentBlock({
    type: "chart",
    chartData: { type: "bar", data: {} },
    title: "Sales Report",
  });
  assert.ok(html.includes("Sales Report"));
  assert.ok(html.includes("font-bold"));
});

test("chart: omits title element when not provided", () => {
  resetSlideIdCounter();
  const html = renderContentBlock({ type: "chart", chartData: { type: "bar", data: {} } });
  assert.ok(!html.includes("font-bold text-d-text"));
});

test("chart: the document's driver disables animation for Puppeteer rendering", () => {
  resetSlideIdCounter();
  // Any theme will do; borrow the matrix's rather than inventing a second fixture.
  const html = generateSlideHTML(elementAt(renderMatrix, 0).theme, {
    layout: "split",
    left: { content: [{ type: "chart", chartData: { type: "bar", data: {} } }] },
    right: { content: [] },
  });
  assert.ok(html.includes("d.options.animation=false"), "the driver is what Puppeteer runs");
  assert.strictEqual(html.split("d.options.animation=false").length - 1, 1, "one driver for the page, not one per chart");
});

// ═══════════════════════════════════════════════════════════
// mermaid block
// ═══════════════════════════════════════════════════════════

test("mermaid: renders div with mermaid class", () => {
  resetSlideIdCounter();
  const html = renderContentBlock({ type: "mermaid", code: "graph TD\n  A-->B" });
  assert.ok(html.includes('class="mermaid"'));
  assert.ok(html.includes('id="mermaid-0"'));
});

test("mermaid: escapes HTML in code", () => {
  resetSlideIdCounter();
  const html = renderContentBlock({ type: "mermaid", code: '<script>alert("xss")</script>' });
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(!html.includes("<script>alert"));
});

test("mermaid: renders optional title", () => {
  resetSlideIdCounter();
  const html = renderContentBlock({ type: "mermaid", code: "graph LR\n  A-->B", title: "Flow Diagram" });
  assert.ok(html.includes("Flow Diagram"));
  assert.ok(html.includes("font-bold"));
});

test("mermaid: omits title element when not provided", () => {
  resetSlideIdCounter();
  const html = renderContentBlock({ type: "mermaid", code: "graph LR\n  A-->B" });
  assert.ok(!html.includes("font-bold text-d-text"));
});

// ═══════════════════════════════════════════════════════════
// renderInlineMarkup
// ═══════════════════════════════════════════════════════════

test("renderInlineMarkup: escapes HTML before parsing markup", () => {
  const result = renderInlineMarkup('<script>alert("xss")</script>');
  assert.ok(result.includes("&lt;script&gt;"));
  assert.ok(!result.includes("<script>"));
});

test("renderInlineMarkup: renders **bold** as <strong>", () => {
  const result = renderInlineMarkup("This is **bold** text");
  assert.ok(result.includes("<strong>bold</strong>"));
  assert.ok(result.includes("This is "));
});

test("renderInlineMarkup: renders {color:text} with accent color", () => {
  const result = renderInlineMarkup("{danger:red text}");
  assert.ok(result.includes('class="text-d-danger"'));
  assert.ok(result.includes("red text"));
});

test("renderInlineMarkup: ignores invalid color keys", () => {
  const result = renderInlineMarkup("{invalid:text}");
  assert.ok(result.includes("{invalid:text}"));
  assert.ok(!result.includes("text-d-invalid"));
});

test("renderInlineMarkup: supports all accent color keys", () => {
  const keys = ["primary", "accent", "success", "warning", "danger", "info", "highlight"];
  keys.forEach((key) => {
    const result = renderInlineMarkup(`{${key}:test}`);
    assert.ok(result.includes(`text-d-${key}`), `Expected text-d-${key} in result`);
  });
});

test("renderInlineMarkup: converts newlines to <br>", () => {
  const result = renderInlineMarkup("Line1\nLine2");
  assert.ok(result.includes("Line1<br>Line2"));
});

test("renderInlineMarkup: combines bold and color", () => {
  const result = renderInlineMarkup("**{success:+5.2%}**");
  assert.ok(result.includes("<strong>"));
  assert.ok(result.includes("text-d-success"));
});

test("renderInlineMarkup: returns empty string for empty input", () => {
  const result = renderInlineMarkup("");
  assert.strictEqual(result, "");
});

// A newline is a legitimate input (it renders as <br>), so decorations must survive one. (#36)

test("renderInlineMarkup: **bold** spans a newline", () => {
  assert.strictEqual(renderInlineMarkup("**プリンシパル\nシステムアーキテクト**"), "<strong>プリンシパル<br>システムアーキテクト</strong>");
});

test("renderInlineMarkup: {color:text} spans a newline", () => {
  assert.strictEqual(renderInlineMarkup("{primary:継続すること\nが大切}"), '<span class="text-d-primary">継続すること<br>が大切</span>');
});

test("renderInlineMarkup: a bare newline is still just <br>", () => {
  assert.strictEqual(renderInlineMarkup("ふつうの\n改行"), "ふつうの<br>改行");
});

test("renderInlineMarkup: bold and color nest across a newline", () => {
  assert.strictEqual(renderInlineMarkup("**{success:up\n5%}**"), '<strong><span class="text-d-success">up<br>5%</span></strong>');
});

test("renderInlineMarkup: an unknown color key across a newline stays literal", () => {
  assert.strictEqual(renderInlineMarkup("{invalid:a\nb}"), "{invalid:a<br>b}");
});

test("renderInlineMarkup: adjacent bold runs pair line-by-line, not across the gap", () => {
  assert.strictEqual(renderInlineMarkup("**a**\n**b**"), "<strong>a</strong><br><strong>b</strong>");
});

test("renderInlineMarkup: single-* emphasis stays within one line", () => {
  assert.strictEqual(renderInlineMarkup("*a\nb*"), "*a<br>b*");
  assert.strictEqual(
    renderInlineMarkup("*a* and *b*"),
    '<em class="text-d-warning not-italic font-bold">a</em> and <em class="text-d-warning not-italic font-bold">b</em>',
  );
});

// ═══════════════════════════════════════════════════════════
// nested bullets
// ═══════════════════════════════════════════════════════════

test("bullets: backward compatible with string-only items", () => {
  const html = renderContentBlock({ type: "bullets", items: ["A", "B"] });
  assert.ok(html.includes("A"));
  assert.ok(html.includes("B"));
  assert.ok(html.includes("\u2022"));
});

test("bullets: renders nested sub-items with hollow bullet", () => {
  const html = renderContentBlock({
    type: "bullets",
    items: [{ text: "Parent", items: ["Child A", "Child B"] }, "Simple"],
  });
  assert.ok(html.includes("Parent"));
  assert.ok(html.includes("Child A"));
  assert.ok(html.includes("Child B"));
  assert.ok(html.includes("Simple"));
  assert.ok(html.includes("\u25E6"));
  assert.ok(html.includes("ml-6"));
});

test("bullets: renders nested object sub-items", () => {
  const html = renderContentBlock({
    type: "bullets",
    items: [{ text: "Top", items: [{ text: "Sub" }] }],
  });
  assert.ok(html.includes("Top"));
  assert.ok(html.includes("Sub"));
});

test("bullets: no sub-bullets when items is empty", () => {
  const html = renderContentBlock({
    type: "bullets",
    items: [{ text: "No children", items: [] }],
  });
  assert.ok(html.includes("No children"));
  assert.ok(!html.includes("\u25E6"));
});

test("bullets: inline markup works in nested bullets", () => {
  const html = renderContentBlock({
    type: "bullets",
    items: [{ text: "**Bold parent**", items: ["{success:green child}"] }],
  });
  assert.ok(html.includes("<strong>Bold parent</strong>"));
  assert.ok(html.includes("text-d-success"));
});

// ═══════════════════════════════════════════════════════════
// section block
// ═══════════════════════════════════════════════════════════

test("section: renders label badge and text", () => {
  const html = renderContentBlock({ type: "section", label: "Overview", text: "Some description" });
  assert.ok(html.includes("Overview"));
  assert.ok(html.includes("Some description"));
  assert.ok(html.includes("bg-d-primary"));
  assert.ok(html.includes("text-white"));
});

test("section: renders with custom color", () => {
  const html = renderContentBlock({ type: "section", label: "Alert", color: "danger", text: "Warning text" });
  assert.ok(html.includes("bg-d-danger"));
});

test("section: renders nested content blocks", () => {
  const html = renderContentBlock({
    type: "section",
    label: "Details",
    content: [{ type: "bullets", items: ["Point A", "Point B"] }],
  });
  assert.ok(html.includes("Details"));
  assert.ok(html.includes("Point A"));
  assert.ok(html.includes("Point B"));
});

test("section: renders both text and content", () => {
  const html = renderContentBlock({
    type: "section",
    label: "Info",
    text: "Intro text",
    content: [{ type: "text", value: "More details" }],
  });
  assert.ok(html.includes("Intro text"));
  assert.ok(html.includes("More details"));
});

test("section: inline markup works in label and text", () => {
  const html = renderContentBlock({
    type: "section",
    label: "**Important**",
    text: "{danger:critical issue}",
  });
  assert.ok(html.includes("<strong>Important</strong>"));
  assert.ok(html.includes("text-d-danger"));
});

test("section: sidebar mode renders vertical label with card background", () => {
  const html = renderContentBlock({
    type: "section",
    label: "影響",
    color: "warning",
    sidebar: true,
    content: [{ type: "bullets", items: ["Item A"] }],
  });
  assert.ok(html.includes("bg-d-warning"), "sidebar badge uses bg-d-{color}");
  assert.ok(html.includes("bg-d-card"), "sidebar section has card background");
  assert.ok(html.includes("影<br>響"), "label chars are split vertically");
  assert.ok(html.includes("Item A"));
});

// ═══════════════════════════════════════════════════════════
// table block
// ═══════════════════════════════════════════════════════════

test("table block: renders headers and rows", () => {
  const html = renderContentBlock({
    type: "table",
    headers: ["Name", "Score"],
    rows: [
      ["Alice", "95"],
      ["Bob", "87"],
    ],
  });
  assert.ok(html.includes("<table"));
  assert.ok(html.includes("<th"));
  assert.ok(html.includes("Name"));
  assert.ok(html.includes("Score"));
  assert.ok(html.includes("Alice"));
  assert.ok(html.includes("87"));
});

test("table block: renders badge cell with rounded-full pill", () => {
  const html = renderContentBlock({
    type: "table",
    headers: ["Metric", "Change"],
    rows: [["S&P 500", { text: "+0.69%", color: "success", badge: true }]],
  });
  assert.ok(html.includes("rounded-full"));
  assert.ok(html.includes("bg-d-success"));
  assert.ok(html.includes("text-white"));
  assert.ok(html.includes("+0.69%"));
});

test("table block: renders striped rows by default", () => {
  const html = renderContentBlock({
    type: "table",
    rows: [["1"], ["2"], ["3"]],
  });
  assert.ok(html.includes("bg-d-alt/30"));
});

test("table block: renders title when provided", () => {
  const html = renderContentBlock({
    type: "table",
    title: "Market Data",
    headers: ["Index", "Value"],
    rows: [["DJIA", "44,500"]],
  });
  assert.ok(html.includes("Market Data"));
  assert.ok(html.includes("font-bold"));
});

test("table block: works inside section block", () => {
  const html = renderContentBlock({
    type: "section",
    label: "Markets",
    color: "info",
    content: [
      {
        type: "table",
        headers: ["Index", "Change"],
        rows: [["DJIA", { text: "+0.5%", color: "success", bold: true }]],
      },
    ],
  });
  assert.ok(html.includes("Markets"));
  assert.ok(html.includes("<table"));
  assert.ok(html.includes("DJIA"));
  assert.ok(html.includes("text-d-success"));
});

test("table block: renders rows without headers", () => {
  const html = renderContentBlock({
    type: "table",
    rows: [
      ["Key", "Value"],
      ["Name", "Alice"],
    ],
  });
  assert.ok(html.includes("<table"));
  assert.ok(!html.includes("<th"));
  assert.ok(html.includes("Key"));
  assert.ok(html.includes("Alice"));
});
