# 型・lint を厳しくし、CI にカバレッジの下限を入れる

receptron/mulmocast-deck#50

## 方針

守りを足すだけで、出力は変えない（例外は一つ: `theme.colors` に `Object.prototype` のメンバ名のキーがあるとき。下の「挙動が変わる範囲」を参照）。指摘は根本で直し、抑制コメントは使わない。

## コンパイラ設定

`tsconfig.json` に `noUncheckedIndexedAccess` / `exactOptionalPropertyTypes` / `verbatimModuleSyntax` /
`noImplicitOverride` / `noFallthroughCasesInSwitch` を足す（`tsconfig.test.json` は継承するのでテストにも効く）。

- 内部ヘルパーの引数型（`SlideHeaderData` / `renderEyebrow` / `renderCalloutBar` / `resolveCellColor`）は、
  zod 由来の型が渡す `undefined` を受けられるよう `| undefined` を明示する。
- `waterfall`: 位置配列を item と組で返し、添字で引き直さない。
- `manifesto`: 列数の表に無いときの既定クラスを定数にする。
- テストは配列の要素を `elementAt()`（無ければテストを落とす）で取る。`?.` で逃がすと検証が弱まるため。

`noPropertyAccessFromIndexSignature` は書き方の好みでしかないので入れない。

## lint

`typescript-eslint` の `strictTypeChecked` を型情報つきで `src` と `test` に当てる。

- `src` では型アサーション（`as`）と `for` / `for...in` を禁止する。
  - `colorKeyMap[k as ...]` は型ガード `isThemeColorKey`（`Object.hasOwn`）に置き換える。
  - 網羅性チェックの既定分岐は `layoutNameOf(unknown)` で名前を取り出す。オブジェクトだけでなく関数からも
    `Reflect.get` で読む（旧実装の `slide.layout` と同じく、関数・Proxy の `get` トラップ・継承したプロパティを拾う）。
  - stagger の遅延は `Array.from` で作る。
- `src` では `no-unnecessary-condition` / `no-unnecessary-type-conversion` を切る。
  `generateSlideHTML` は入力を検証しないので、型の上では不要に見える `|| []` や `String()` が、
  JS から来る不正な入力で例外を出さないための守りとして効いている。
- `test` では `no-deprecated` を切る。表のセルが `string | { bold?: boolean }` なので、
  セルのリテラルの `bold:` が `String.prototype.bold` に解決されて誤検知になる。
- `node:test` の `test` / `describe` などは浮いた Promise として扱わない。

## 挙動が変わる範囲

旧実装（`origin/main` の `src` をそのままビルドしたもの）と新実装を、描画行列の全ケースに加え、
生成した入力（waterfall の値と合計行の組み合わせ、manifesto の列数の境界と不正値、不明な layout、
intro と staggerMs の組み合わせ、theme の色に余計なキー、不明な layout を持つ関数・Proxy・プリミティブ）で突き合わせた。シードを変えて複数回回した。

違いが出るのは、`theme.colors` に `Object.prototype` のメンバ名（`constructor` / `toString` など）を
キーとして入れた場合だけ:

- 旧: `--d-function toString() { [native code] }:#123456` のような壊れた CSS 変数と Tailwind 色を出す
- 新: 何も出さない

これは #40 で chart の型について直したのと同じ種類の不具合で、`test_theme_color_keys.ts` で両方向を固定した
（本物のキーは引き続き出る / プロトタイプ由来の名前からは何も出ない）。`hasOwn` を `in` に戻すと落ちることを確認済み。

## カバレッジ

`yarn test:coverage` に行・分岐・関数の下限を置き、CI の 1 セル（ubuntu / Node 24）で回す。
下限は package.json の script にある。下限を上げると終了コードが 1 になることを確認済み。
