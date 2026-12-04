# Changelog

## 3.0.0 — 2026-12-05

### Changed — default look (breaking for anyone pinning rendered output)

- **Card rows in `columns` and `comparison` are equal-height and centred vertically** (#56).
  Rows used `items-start`, so cards of different lengths had ragged heights and sat directly under
  the header with the lower half of the slide empty. Cards now share the tallest card's height and
  the row is centred in the space below the header, as `grid` already does.
- **Larger content-block type scale** (#56). Text, bullets and callouts: default `15px → 17px`,
  `lead 17 → 19`, `big 19 → 22`, `sub 13 → 14`; card headings in `columns` (`text-lg → text-xl`)
  and `comparison` (`text-xl → text-2xl`) step up with them. `density: "compact"` still forces
  its smaller sizes, and is the remedy for a slide that no longer fits: a slide whose content is
  taller than the frame overflows past its bottom edge, as it did before, but now with less content.
- **Timeline axis is visible, and done items show a check mark** (#56). The axis sat below the
  dots, behind the date labels; it now runs through the dot centres (`bg-d-dim/40`). A done item's
  centre was painted with the text color; it is now a check mark in the background color.
- `slideUtilityCss` gains `.bg-d-dim\/40`, used by the timeline axis in fragments.

Migration: no API changes. Snapshot or golden tests of rendered HTML will need re-recording.

### Changed — packaging

- **`package.json` declares an `exports` map and `sideEffects: false`.** The root
  (`@mulmocast/deck`) and `@mulmocast/deck/lib/*.js` (with types) resolve as before, so
  existing deep imports such as `@mulmocast/deck/lib/fragment.js` keep working. Paths outside
  them — an extensionless `lib/utils`, or any non-`lib` file other than `package.json` — are no
  longer importable; nothing in the package was meant to be reached that way. CI now runs `publint` and
  `arethetypeswrong` on the packed tarball.

### Fixed

- **A theme color key named after an `Object.prototype` member emitted a broken CSS variable**
  (#50, #51). `theme.colors` keys were looked up in an object literal, so `constructor` or
  `toString` resolved through the prototype chain and `generateSlideFragment` / `buildThemeVars`
  emitted `--d-function toString() { [native code] }:#123456` (and a matching Tailwind color in
  `generateSlideHTML`). Keys are now matched with `Object.hasOwn`; real keys render as before.

## 2.1.0 — 2026-10-13

### Added

- **`figure` layout — one chart or mermaid diagram filling the slide** (#39, #44).
  `{ layout: "figure", title, figure: { type: "chart" | "mermaid", … } }` gives a single block
  everything below the header. The existing layouts nest blocks in boxes that do not grow
  vertically, so a lone chart fell back to Chart.js' 150px height and a diagram stayed at its
  natural size. The diagram is scaled to fit with its aspect ratio kept, by a rule that ships in
  the slide's own CSS (the `<style>` of `generateSlideHTML`, `css` of `generateSlideFragment`).
  A block's own `title` is drawn above the box so the scaled diagram cannot cover it.
  `FigureSlide` is exported. Other layouts render byte-identically.

### Fixed

- **A chart type named after an `Object.prototype` member put a function into `chartPlugins`**
  (#40, #42). The plugin table was an object literal keyed by user data, so `constructor`,
  `toString` or `__proto__` resolved through the prototype chain — `chartPlugins: string[]` held
  a function and `generateSlideHTML` emitted `<script src="function Object() { [native code] }">`.
  The table is now a `Map`, read only for string types. Real chart types resolve as before;
  non-string types (arrays, objects) now resolve no plugin.
- **`generateSlideFragment` ids changed on every render even with a fixed `scopeClass`**
  (#41, #43). Chart and mermaid ids came off a module-wide counter, so re-rendering the same
  slide produced different markup and a host diffing fragments re-injected it every time. With a
  caller-chosen `scopeClass`, ids are now `${scopeClass}-chart-0`, counted from zero per render.
  `generateSlideHTML`, and fragments without a `scopeClass`, keep the shared counter.

### Changed

- Dependency updates (#38).

## 2.0.2 — 2026-08-27

### Fixed

- **`**bold**` and `{color:text}` silently lost their decoration across a newline** (#36).
  `renderInlineMarkup` officially supports `\n` (it renders as `<br>`), but both patterns used
  `.` — which does not match `\n` without the `s` flag — so `"**Principal\nSystem Architect**"`
  rendered with the asterisks visible on the slide. No error, no warning: the only way to notice
  was to look at the rendered deck.

  Both now use `[\s\S]`, matching CommonMark, where strong emphasis may span a line break inside
  a paragraph. Single-`*` emphasis is unchanged and still stays within one line — a lone `*` is
  common in prose, so crossing lines would over-match.

  Inputs that contain no `\n` render byte-identically: the old and new implementations were run
  side by side over 205,018 newline-free inputs (150,778 random + an exhaustive sweep of every
  combination of up to 4 markup tokens) with zero differences.

## 2.0.1 — 2026-08-24

### Fixed

- **Editing a `bigQuote` slide multiplied its quotation marks** (#32, #33).
  The `data-mulmo-path` marker sat on the `<blockquote>`, which also holds the decorative
  `&ldquo;`/`&rdquo;`. An editor reads the marked element's `innerHTML` back into the value, so
  every inline edit absorbed the decoration and the next render added another pair — one edit
  showed `“Design is not just what it looks like”`, two showed `“    “Design is …”  ”`.

  The marker now sits on an inner `<span>` and the decoration stays outside it. `<span>` is
  inline, so the rendered slide is unchanged.

### Added

- **A marker contract test across all 13 layouts.** The pre-existing tests asserted only that a
  `data-mulmo-path` was *present*, which cannot see decoration sitting next to it — that is what
  let the bug above ship. Each marker's content must now be exactly `renderInlineMarkup(value)`.

  All 13 layouts × 33 markers were round-tripped through "marker content → stored value": 32
  already matched, `bigQuote.quote` was the only one that did not.

### Changed

- `test/` is type-checked in CI as well (#31).

### Output

`generateSlideHTML` emits different bytes for `bigQuote` only. Of the 1636 golden cases, exactly
the 126 containing a `<blockquote>` changed; everything else is byte-identical.

## 2.0.0 — 2026-08-22

### Changed (breaking)

- **Charts are drawn by one document-level driver, not by a script inside each block** (#28).
  `renderChart` emitted an inline `<script>` so the standalone document Puppeteer opens would
  draw itself. `generateSlideFragment` returned that same markup, which put a `<script>` into
  markup a host embeds — where it cannot run, and does not survive sanitising.

  Removing it downstream turned out to be unsafe: a chart's config is arbitrary user data, so
  a `</script>` inside a chart label ends the block early and leaves its tail behind as markup.
  A chart label of `"</script><p>injected</p>"` is schema-valid and reproduced exactly that.

  So a block emits no `<script>` at all, and `generateSlideHTML` adds one driver for the page
  that reads the `data-mulmo-chart` attribute each canvas already carries — the same attribute
  an embedding host drives. The config is emitted once instead of twice, and the difference
  between the two APIs is what each returns rather than a flag a caller has to pass.

  **What breaks:** `renderContentBlock` / `renderContentBlocks` return different HTML for a
  chart block — the canvas and its `data-mulmo-chart` attribute, with no script. A caller
  relying on that script to draw must either use `generateSlideHTML`, which now supplies the
  driver, or drive `canvas[data-mulmo-chart]` itself:

  ```js
  document.querySelectorAll("canvas[data-mulmo-chart]").forEach((canvas) => {
    new Chart(canvas.getContext("2d"), JSON.parse(canvas.dataset.mulmoChart));
  });
  ```

  `generateSlideHTML`'s rendered result is unchanged: verified in a browser that both canvases
  draw, `data-chart-ready` still goes true, and animation is still disabled for Puppeteer. The
  golden matrix moved for exactly the 126 chart-bearing cases of 1636, and for nothing else.

## 1.2.0 — 2026-08-21

### Added

- **`generateSlideFragment()`** (#27) — renders a slide as embeddable markup instead of a
  standalone document. Returns `{ html, css, scopeClass, requires, chartPlugins, mermaidTheme }`:
  body markup with no `<html>` / `<head>` / `<style>` / `<script>`, and every rule confined to the
  fragment's own scope class.

  Scoping is the point. `.mulmo-intro`, `.density-compact` and `.card-glass` are written globally
  today, which is fine when a document holds one slide and wrong the moment two share a page — the
  second slide's intro preset would win for both.

  Nothing shared between slides is emitted per slide; `requires` names what the host must load once
  for the page. The host supplies `slideUtilityCss`, points its Tailwind build at this package
  (`@source "../node_modules/@mulmocast/deck/lib/**/*.js"`), loads the runtimes, sanitizes the
  markup, and sizes the container.

- **`slideUtilityCss`** (#27) — a static, theme-independent stylesheet backing every `d-*` and
  `font-*` class the deck emits, reading CSS custom properties. Replaces the runtime
  `tailwind.config` a standalone document builds.

- **`buildThemeVars()`** (#27) — a theme as CSS custom property declarations. Because the theme is
  now variables, restyling a rendered slide is a variable write rather than a re-render.

- **`slide.intro` + `slide.staggerMs`** (#17) — opt-in, pure-CSS entrance presets
  (`fade` · `fade-up` · `fade-down` · `slide-left` · `slide-right` · `zoom-in`). With `staggerMs`,
  items in list-based layouts animate sequentially via `.mulmo-stagger` + `nth-child` delays.
  Static renderers are unaffected: `animation-fill-mode: both` lands the final state.
  Shipped in 1.1.0, which was published to npm without a tag or release, so it is recorded here.

### Fixed

- **Chip and eyebrow borders named a colour that does not exist** (#27). Both used
  `border-d-textDim/30`, but `colorKeyMap` maps the theme field `textDim` to the class segment
  `dim`, so the Tailwind config only ever defined `d.dim`. The border fell through to
  `currentColor` — confirmed in a browser, where the chip border computed to the theme's _text_
  colour instead of `textDim` at 30%. Existing decks will see these borders render correctly for
  the first time.

### Changed

- **A chart's config now also rides on its canvas as `data-mulmo-chart`** (#27). The inline
  `<script>` still drives the standalone document, but an injected `<script>` neither executes via
  `innerHTML` nor survives sanitizing, so a host embedding the markup had no way to draw the chart.
  The document is otherwise byte-identical.

### Internal

- **Extracted the four optional `<style>` builders** (#26) — `titleGradient` / `density` /
  `cardGlass` / `intro` moved out of `generateSlideHTML` into named functions returning raw CSS,
  wrapped by a shared `styleTag()`. Byte-identical output, verified against 1636 generated cases.
- **Characterization tests** (#26) — `render_matrix.ts` records the input matrix that matters;
  `test_render_golden.ts` pins every case's output by hash; `test_style_blocks.ts` states each rule
  set's exact CSS and which selectors are anchored to a marker class.
- **`slideUtilityCss` coverage is machine-checked** (#27) — the test scans `src/` for every `d-*`
  and `font-*` class the deck can emit, including dynamic ones built through `c()` and those
  carrying an alpha suffix, and fails if a rule is missing. A missing rule renders unstyled, which
  nothing else would notice.
- **Static analysis** (#24) — jscpd (copy/paste) and knip (dead code) workflows, both report-only.

### Maintenance

- Dev dependencies: eslint `^10.8.1`, globals `^17.11.0`, knip `^6.32.2`, tsx `^4.23.12`,
  typescript-eslint `^8.67.0`. Verified from a clean `yarn install --frozen-lockfile`.
- Dependency maintenance (#23), safe dev-dependency bumps (#20), GitHub Actions to latest +
  Node 24 matrix (#19) (#21).
- Dependabot: esbuild 0.28.0 → 0.28.1 (#18), brace-expansion 5.0.6 → 5.0.7 (#22).
