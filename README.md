# 旅の星 - 春夏秋冬の旅を選んで回す、小さな星

<p align="center">
  <img src="docs/images/logo.svg" alt="旅の星のマーク。桃・青緑・山吹・水色の四つに分かれた地の上に、小さな星" width="96">
</p>

<p align="center">
  <!-- tech-stack:start -->
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white" alt="CSS">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/Canvas-1D2757?style=for-the-badge" alt="Canvas">
  <!-- tech-stack:end -->
</p>

実際に行った 24 の旅から、春夏秋冬を 1 つずつ選ぶと、その景色が小さな星のふちに立ち上がります。スクロールすると星が回り、季節をひとまわりします。終わりまで回すと、ちがう旅の星でもう 1 周できます。

**開く**: https://torifo.github.io/round-trip-planet-web/

![四つの角で旅を入れかえてから、星に近づいて季節をひとまわりする様子](docs/images/demo.webp)

| 旅を選ぶ | 春の長瀞 | 夏の富士山 |
|:---:|:---:|:---:|
| ![四つの季節の色に分かれた画面と、まん中の小さな星](docs/images/pick.webp) | ![赤れんがの橋脚の鉄橋と、川を下る木の舟](docs/images/spring.webp) | ![雲の帯をまとった富士山と、登山道の鳥居](docs/images/summer.webp) |

## できること

- **旅を入れかえる**: 四つの角が、春夏秋冬。地名を選ぶと、その旅の景色が星の中から立ち上がる。季節は、旅の始まりの月で決まる
- **おまかせ**: まだ出ていない旅から、四つをまとめて選ぶ。組み合わせは 1,296 通り
- **ひとまわり**: 空も四つの色に分かれていて、星と一緒に回る。最初から最後までで、ちょうど 360 度
- **季節の動き**: 桜が散る、雲が山を隠す、紅葉が裏返りながら舞う、雪が積もった斜面を雪煙が流れるなど、24 の旅ごとにちがう。星が止まっている間もゆっくり動き、1 分さわらないと休む
- **旅の言葉**: 題は、ポートフォリオに載せている旅の題のまま。「」の中は、そのときの投稿の言葉
- **同じ星をもう一度**: 選んだ旅は URL に残る。送った相手にも、同じ星が開く
- **動きを減らす設定**: OS で動きを減らす設定にしていると、回る途中を見せずに、旅から旅へ切り替わる

## 技術

- 絵は、桃・青緑・山吹の 3 色だけで刷った形にしている。元の絵の色を 3 つの版に分け、版ごとに角度を変えた網点にして、少しずらして重ねる
- 景色は 1 枚が星の 4 分の 1。角度と半径の対数で円に巻きつけると、木や船の形がゆがまない
- となりの景色とは、地面の網点をまばらにしながら入れ替わる
- 空と季節の字、花びらや雲などは Canvas で描く。星の回転と大きさはスクロールの量で決まり、花びらや雲は時間とともに動く。星を回すと、その向きに風が吹く
- ライブラリもビルドも使わない、HTML・CSS・JavaScript と絵だけのページ

## 手元で動かす

```bash
git clone https://github.com/torifo/round-trip-planet-web.git
cd round-trip-planet-web
python3 -m http.server 8000
```

ブラウザで http://localhost:8000 を開きます。

## 構成

| ファイル | 中身 |
|---|---|
| `index.html` | はじめに出る四つの旅の文章と、絵を入れる枠 |
| `trips.js` | 選べる旅の一覧（題・文章・日付・空気） |
| `style.css` | 見た目。星が回る版と、JavaScript なしで縦に読む版 |
| `script.js` | 旅の入れかえと、スクロールに合わせた星・空の動き |
| `air.js` | 旅ごとの花びら・雲・落ち葉・雪などの動きと、風の計算 |
| `img/` | 24 の旅の景色（大きい画面用と、小さい画面用） |
| `docs/images/` | この README の絵 |

## 絵について

景色の元の絵は、旅先で撮った写真を手本に、画像生成 AI（OpenAI Codex）で描いています。3 色の版に分けて刷る処理と、星への巻きつけは、自作の道具です。

## ライセンス

© 2026 torifo. All rights reserved.

無断での利用・改変・再配布はできません。
