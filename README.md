# Warframe Portal Tool(タブレット版)

非公式のファンツールです / Unofficial fan tool. Digital Extremes Ltd. とは関係ありません。

このリポジトリは **公開専用** です。中身は GitHub Actions が自動で更新します(直接の変更・Pull Request は受け付けていません)。

## 開く

**https://gabbaaimgaming.github.io/WarframePortalTool-tablets/**

タブレット・スマートフォンのブラウザで開くだけで使えます(インストール・アカウントは要りません)。画面の中で Python が動くので、はじめて開くときは 7 MB ほど読み込みます(2回目からは端末の控えから読み込みます)。

はじめに「データ更新」のページで公式データを取得してください。取得のあいだはアプリを前面のままにしてください(裏に回すと、端末が通信を止めて取得に失敗することがあります)。

## ホーム画面に追加する(おすすめ)

ホーム画面に追加すると、アプリのように単体の画面で開けて、電波が無いときも取得済みのデータで起動できます。ブラウザにデータを消されにくくもなります。

- **Android(Chrome)**: 右上のメニュー(︙)→「ホーム画面に追加」
- **iPhone・iPad(Safari)**: 共有ボタン →「ホーム画面に追加」

## PC 版との違い

PC 版(フル機能)は [WarframePortalTool-release](https://github.com/GabbaAimGaming/WarframePortalTool-release) で配布しています。タブレット版には次の機能がありません。

- ゲーム画面・ビルドの画像・Riven グレードの画像の読み取り(文字認識)
- Tips のページ
- ツールの更新(開き直すと新しい版になります)
- ロゴ素材の取得

## データの保存について

- 取得したデータと、所持・マスター済み・ビルドなどのチェック(利用者データ)は、**このブラウザ(端末)の中**に保存します。外部に送ることはありません
- ブラウザの「サイトのデータ」を消すと、どちらも消えます。ブラウザが空き容量の不足などで消すこともあります。**データ更新のページの「書き出す」で、利用者データの控えを取っておいてください**(PC 版との行き来にも使えます。ビルドの画像は入りません)
- **iPhone・iPad では、Safari とホーム画面に追加したアプリで保存先が別です**。Safari で使っていたデータは引き継がれないので、先に Safari で書き出して、アプリで取り込んでください(取得したデータはアプリでデータ更新すれば戻ります)

## 取得元とクレジット

データ更新のときに、端末から次の公開サイトに直接つなぎます。

| 用途 | 取得元 |
|---|---|
| ドロップ表・敵やバウンティなどの入手先 | [WFCD/warframe-drop-data](https://github.com/WFCD/warframe-drop-data)(drops.warframestat.us。失敗時は GitHub) |
| Riven 相場 | 公式の weeklyRivensPC.json。取得できなければ WFCD の api.warframestat.us |
| 日本語名・MOD 情報 | [calamity-inc/warframe-public-export](https://github.com/calamity-inc/warframe-public-export)。取得できなければ公式 Public Export(content.warframe.com) |
| シンジケート・クエスト報酬・商人の入手先(オプション) | [calamity-inc/warframe-public-export-plus](https://github.com/calamity-inc/warframe-public-export-plus) |
| 仲裁のスケジュール | [browse.wf](https://browse.wf/about) の arbys.txt |
| サイクルの時刻合わせ・バロの今回の品物・侵略の一覧 | WFCD の [api.warframestat.us](https://api.warframestat.us/pc)(非公式。ブラウザからは公式の World State を読めないため) |
| 画面の中で動く Python | [Pyodide](https://pyodide.org/)(MPL-2.0)を jsDelivr の CDN から読み込みます(このリポジトリからは配布していません) |

取得したデータの権利は各提供元にあります。

## 不具合・要望

このリポジトリの [Issues](https://github.com/GabbaAimGaming/WarframePortalTool-tablets/issues) へお願いします(日本語で大丈夫です)。端末とブラウザの種類・バージョン(画面のロゴの横)・何をしたらどうなったかを書いてもらえると助かります。

## ライセンス・免責事項

`LICENSE` を見てください。Warframe および関連する名称・画像・ゲーム内のデータは Digital Extremes Ltd. の商標または著作物です。
