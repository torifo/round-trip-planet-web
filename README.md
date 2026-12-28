# 旅の星 - スクロールで回る、5 つの旅の小さな星

<p align="center">
  <img src="docs/images/logo.svg" alt="旅の星のマーク。小さな星のふちに、山・舟・雪山・ヤシの木・桜が並ぶ" width="96">
</p>

<p align="center">
  <!-- tech-stack:start -->
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white" alt="CSS">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/Canvas-1D2757?style=for-the-badge" alt="Canvas">
  <!-- tech-stack:end -->
</p>

実際に行った 5 つの旅の景色を、小さな星のふちに並べたページです。スクロールすると星がころがり、春の長瀞から、夏の富士山、秋のはじめの北海道、冬の白馬、冬の終わりの与論島まで、季節をひとまわりします。

**開く**: https://torifo.github.io/round-trip-planet-web/

![スクロールすると星に近づき、春から夏へ回っていく様子](docs/images/demo.webp)

| 春の長瀞 | 夏の富士山 | 冬の白馬 |
|:---:|:---:|:---:|
| ![赤れんがの橋脚の鉄橋と、川を下る木の舟](docs/images/spring.webp) | ![岩の山と山小屋、頂上の鳥居](docs/images/summit.webp) | ![雪山とゴンドラと、雪をかぶった家](docs/images/snow.webp) |

## できること

- **ひとまわり**: 星の全体から近づいて、5 つの旅を順に通り、また全体にもどる。最初から最後までで、ちょうど 360 度回る
- **季節の空気**: 旅ごとに空の色が変わり、春は花びら、冬は雪が舞う。スクロールを止めると、花びらも雪も止まる
- **旅の写真へ**: それぞれの札から、ポートフォリオの旅のページを開ける
- **動きを減らす設定**: OS で動きを減らす設定にしていると、回る途中を見せずに、旅から旅へ切り替わる

## 技術

- 横長の景色 5 枚を、角度と半径の対数で円に巻きつけて、1 枚の星の絵にしている。この巻き方だと、木や船の形がゆがまない
- となりの景色とは、草地だけを混ぜてつないでいる。木や雲は、手前の絵をそのまま重ねる
- 星は 1 枚の絵を回して拡大しているだけで、スマホでも軽い
- 花びらと雪の位置は、時間ではなくスクロールの位置から決めている
- ライブラリもビルドも使わない、HTML・CSS・JavaScript の 3 つのファイルと絵だけのページ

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
| `index.html` | 5 つの旅の文章と、絵を入れる枠 |
| `style.css` | 見た目。星が回る版と、JavaScript なしで縦に読む版 |
| `script.js` | スクロールに合わせた星の回転・空の色・花びらと雪 |
| `img/` | 星の絵（大きい画面用と、小さい画面用） |
| `docs/images/` | この README の絵 |

## 絵について

星の景色は、旅先で撮った写真をもとに、画像生成 AI（OpenAI Codex）で描いた絵です。

## ライセンス

© 2026 torifo. All rights reserved.

無断での利用・改変・再配布はできません。
