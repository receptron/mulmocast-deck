# 20 行を超える関数を分け、lint で上限を守る

receptron/mulmocast-deck#54

## 方針

出力は 1 バイトも変えない。分割は本文をそのまま移すだけにし、ついでの整理はしない。

## 手順

1. 先に守りを置く: `test/slide/content_matrix.ts` がシード固定で中身の詰まったスライド
   （全 layout × カード内の全ブロック種別、section の入れ子、表、箇条書きの各種）を生成し、
   `test_content_golden.ts` が `generateSlideHTML` と `generateSlideFragment` の出力の hash を
   `__golden__/content_matrix.txt` と突き合わせる。golden は **分割前のコード** で記録した。
   生成器が layout を作らなくなったり、ブロック種別に届かなくなったりしても golden は緑のままなので、
   その二つも別のテストで確かめる。
2. `eslint.config.mjs` の `src` に `max-lines-per-function`（20 行、空行とコメントは数えない）を入れる。
3. 違反した関数を、名前を付けられる区切りで分ける。

## 上限から外したもの

- `src/layouts/index.ts` の `renderSlideContent` と `src/blocks.ts` の `renderContentBlock`。
  どちらも union の全メンバに一つずつ case を持つ網羅的な switch で、分けても呼べる規則は生まれず、
  恣意的な切れ目が増えるだけ。`blocks.ts` はファイルごと外すと他の関数の上限も消えるので、
  switch の大きさに合わせた上限を残した。

## 順序が意味を持つところ

スライドの id はモジュールの数え上げで振るので、ブロックを描く順番を変えると出力が変わる。
分割では呼び出しの順番を保った。`detectBlockTypes` はブロックを平らに並べてから判定するようにしたが、
並び（外側のブロック、その直後に section の中身）は元のままで、chart プラグインの登録順も変わらない。

## 確かめたこと

- 旧実装（分割前のコミットの `src` をビルドしたもの）と新実装を、内容行列の生成器のシードを変えて、
  および #51 の差分検査用の入力で突き合わせ、全ケースが一致した。
- golden に対してコードを壊して回った: section の中身を落とす、比較・分割スライドの右側を落とす、
  mermaid の判定を落とす、表の head と body を入れ替える、箇条書きの番号をずらす、
  変化量の表示条件を反転する、棒の最小高さを変える、見出しの編集パスを落とす、参照とフッターを入れ替える、
  rule set のつなぎ方を変える。どれも赤になった。何もしない変更は緑のまま。
- 緑のまま残った変更が一つある: `detectBlockTypes` で section とその中身の順番を入れ替えるもの。
  section 自体は chart プラグインを持たないので、どちらの順でも結果は同じになる（同値な変更）。
