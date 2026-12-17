# Footpath Link

これはコミュニティによる非公式の連携ツールです。**Stryd との提携はなく、同社の公認やサポートも受けていません**。

**ポッド1台専用です。Stryd Duo は未検証です。**

[English](../README.md) · [日本語](ja.md) · [한국어](ko.md) · [Español](es.md) · [Français](fr.md) · [繁體中文](zh-Hant.md) · [简体中文](zh-Hans.md)

[macOS 版をダウンロード](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/Footpath-Link-macOS-universal.zip) · [SHA-256](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/SHA256SUMS) · [ソースからビルド](../README.md#build-from-source)

Footpath Link は、ランニング後に足の動きを 3D で再生する非公式の Mac アプリです。ローカル解析にはアカウントが不要です。

**1.2** · [接地・疲労分析とシューズ設定](contact.md) · [14モデル・19種類の設定](shoes.md)

バージョン 1.1 では匿名のエリート選手の9周期を重ねて表示できます。実名の4選手のレース計測値は別表です。[出典と方法](comparison.md)。

## 使い方

1. macOS 13 以降の Apple シリコン搭載 Mac と Intel Mac に対応しています。ZIP を展開し、アプリを「アプリケーション」に移動します。アドホック署名のみで、Apple の公証は受けていません。起動がブロックされる場合は、ソースからビルドできます。
2. 右上で「日本語」を選び、**サンプルを試す** で操作を確認できます。サンプルは人工データです。
3. ランニングを終えたら、ほかの Bluetooth 接続を切り、自分のポッドを Mac の近くで動かして起動します。識別用の ANT+ ID を入力して **履歴を取得** を押し、Bluetooth の利用を許可します。転送には Bluetooth Low Energy を使います。ポッドに残っている記録だけが対象で、消去コマンドは送りません。
4. **.footdata を開く** で保存済みのファイルを読み込めます。**保存先** から原本を確認できます。転送が中断された `.partial` ファイルは開けません。
5. 時間帯を選択し、軌跡をドラッグして回転させます。パワーグラフの点を選ぶと、その周期を確認できます。CSV を書き出すか、**レポートを保存** で選択中のデータ、時刻、生成済みのアドバイスを含む HTML を保存できます。共有範囲にご注意ください。

**CSV と照合** では、1 回のランの毎秒の `UTC`（タイムゾーン付き ISO 8601）と `power_W` が必要です。最終行に累積距離 `distance_m` がある場合は 1 km 以上が対象です。時刻のずれは前後 5 分まで照合します。軌跡は単一のポッドから推定したもので、左右差の判定はできません。

## フォームのアドバイス

同じ速度帯の前半と後半に十分なデータがあると利用できます。**統計のプレビュー** で内容を確認し、**アドバイスを生成** を押して送信を承認します。サンプルでは利用できません。

- **[Codex CLI](https://developers.openai.com/codex/noninteractive/)** は、この Mac で ChatGPT にログイン済みの Codex を使います。`codex login status` で確認できます。
- **[OpenAI API](https://developers.openai.com/api/docs/quickstart)** は利用可能なモデルを選び、リクエストごとに Mac の保護された入力欄にご自身の API キーを入力します。キーは保存しません。

外部サービスに渡すのは定型の指示と数値の要約のみです。軌跡の生データ、日時、端末 ID は含みません。利用料金や上限が適用される場合があります。アドバイスはランニング後の参考情報です。

![Footpath Link · Demo](preview.png)
