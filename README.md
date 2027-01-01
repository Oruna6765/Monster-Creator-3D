# Monster Creator 3D

三人称視点で草原を探索し、オリジナルモンスターを仲間にして育てる3Dゲームです。Three.js + Vite + Cloudflare Workers + D1 を使用します。

## ローカル起動

```bash
npm install
npm run dev
```

## Cloudflare と D1 の設定

1. Cloudflare にログインします。

```bash
npx wrangler login
```

2. D1 データベースを作成します。

```bash
npx wrangler d1 create monster-creator-3d
```

3. 表示された database_id を `wrangler.jsonc` の `database_id` に設定します。
4. D1 のテーブルを作成します。

```bash
npx wrangler d1 migrations apply monster-creator-3d --remote
```

5. ビルドしてデプロイします。

```bash
npm run cf:deploy
```

## アカウント

初回プレイ時にログインIDとパスワードを設定してアカウントを作成します。メールアドレスは登録しません。

- ログインID：半角英数字とアンダースコア、4〜20文字
- パスワード：10〜128文字
- ログインIDは他のユーザーと重複できません（大文字・小文字は区別しません）
- 5回連続でパスワードを間違えると15分間ログインを制限します
- パスワードはPBKDF2-SHA-256でハッシュ化し、平文では保存しません
- ログインセッションはHttpOnly / Secure / SameSite=Lax Cookieで管理し、30日で期限切れになります
- セーブデータはログイン中のユーザーIDに紐づいてD1に保存されます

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
- ユーザーごとのクラウドセーブ

## 公開前に必要なこと

本番公開前にCloudflare Turnstile等のボット対策、登録・ログインAPIのレート制限、パスワード再設定に代わる本人確認・サポート手順、プライバシー案内を追加してください。メールアドレスを収集しない仕様のため、パスワードを忘れた場合の自己復旧は現状ありません。