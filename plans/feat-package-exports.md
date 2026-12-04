# package.json に exports と sideEffects を宣言し、配布物を CI で検査する

receptron/mulmocast-deck#52

## 方針

壊さずに現代化する。`exports` を足すと、そこに無いパスは import できなくなる。
mulmocast-cli は `@mulmocast/deck/lib/utils.js` と `@mulmocast/deck/lib/fragment.js` を直接 import しているので、
入口だけの `exports` にすると更新した時点で壊れる。

## 変更

- `exports`
  - `.` → `lib/index.js`（型は `lib/index.d.ts`）
  - `./lib/*.js` → `lib/*.js`（型は `lib/*.d.ts`）。既存の深い import のための通り道。新しいコードは入口を使う。
  - `./package.json`
- `main` / `types` は残す（`exports` を読まない古い解決方式のため）。
- `sideEffects: false`。`src` に import 時の副作用は無い（モジュール変数はカウンタだけで、読み込みでは何もしない）。
- `lint:package`: pack した tarball に `publint --strict` と `attw --profile esm-only` をかける。CI では ubuntu で回す。
  `publint` は `--pack npm` を使う（yarn v1 の pack だとファイルの有無を誤判定し、tgz を作業ツリーに残した）。

## 塞がるもの

`lib/*.js` 以外のパス。拡張子なしの `lib/utils`（バンドラーでは以前は通っていた）と、`lib` の外のファイル。
関連リポ（mulmocast-cli / mulmocast-beat-editor / mulmoclaude / mulmoterminal / MulmoChat）を検索し、
深い import はすべて `lib/<file>.js` の形だった。

## 確かめたこと

pack した tarball を別プロジェクトに入れ、

- Node ESM で入口・`lib/utils.js`・`lib/fragment.js`・`package.json` が解決でき、深い import と入口が同じ関数を返す
- TypeScript の `NodeNext` と `Bundler` の両方で、入口と深い import の型が解決できる
- 公開していないパスは型（TS2307）でも実行時（`ERR_PACKAGE_PATH_NOT_EXPORTED`）でも拒否される
