# Monster Creator 3D

三人称視点で草原を探索し、オリジナルモンスターを仲間にして育てる3Dゲームです。Three.js + Vite で構築し、Cloudflare Workers 経由で D1 にセーブデータを保存できます。

## ローカル起動

Node.js 18 以降を用意して、リポジトリのルートで実行します。

```bash
npm install
npm run dev
```

## Cloudflare D1 のセットアップ

1. Cloudflare アカウントで Wrangler にログインします。

```bash
npx wrangler login
```

2. D1 データベースを作成します。

```bash
npx wrangler d1 create monster-creator-3d
```

3. コマンド結果に表示される database_id を `wrangler.jsonc` の `REPLACE_WITH_YOUR_D1_DATABASE_ID` と置き換えます。
4. テーブルを作成します。

```bash
npx wrangler d1 migrations apply monster-creator-3d --remote
```

5. ビルドして Cloudflare Workers にデプロイします。

```bash
npm run cf:deploy
```

## 操作

- WASD / 矢印キー：移動
- マウスドラッグ：カメラの向きを変更
- E：近くのクリスタルやポータルを調べる
- スマートフォン：画面内の方向ボタンで移動

## ゲーム内容

- 三人称追従カメラによる3Dフィールド探索
- クリスタル収集とゲーム内コイン
- モンスターショップ、チーム編成、育成
- アリーナバトル
- ブラウザ内のローカルセーブと Cloudflare D1 セーブ

## セーブデータについて

現状のクラウドセーブはブラウザごとに生成する匿名プレイヤーIDで管理しています。アカウント認証をまだ実装していないため、IDを失うと別の端末から同じデータを復元できません。公開運用前には認証、アクセス制限、入力検証の強化が必要です。
