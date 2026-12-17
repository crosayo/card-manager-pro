# Card Manager Pro

遊戯王カードの在庫管理ツール。オーナー（管理者）が在庫を管理し、招待リンクを受け取った友人が在庫を見てカードをリクエストできる。

- 画面: Next.js 16（App Router）・React 19・Tailwind CSS
- DB・認証・画像: Supabase（PostgreSQL・Row Level Security）
- ホスティング: Vercel（`main` への push で本番に自動デプロイ）

## 資料

保守・改修の前に [docs/design/README.md](docs/design/README.md) を読む。初めてなら 01 → 04 の順。

| 文書 | 内容 |
|---|---|
| [01 基本設計書](docs/design/01_基本設計書.md) | 目的・利用者と権限・構成・機能一覧 |
| [02 詳細設計書](docs/design/02_詳細設計書.md) | ディレクトリ構成・API・テーブルと DB 関数・権限 |
| [03 改修ログ](docs/design/03_改修ログ.md) | 改修の履歴（DB に実行した SQL と反映の順番） |
| [04 運用手順書](docs/design/04_運用手順書.md) | 環境構築・SQL の反映・バックアップ・トラブル対応 |
| [05 改善提案とロードマップ](docs/design/05_改善提案とロードマップ.md) | 残っている問題の一覧（§0） |
| [supabase/README.md](supabase/README.md) | DB 構成 SQL（`schema.sql`）と差分（`migrations/`）の置き方 |

## 開発

Node.js 24（`.nvmrc`）を使う。

```bash
npm ci
# .env.local を 04 §2 のとおり作る（Supabase の URL と anon キー）
npm run dev      # http://localhost:3000
```

コミット前に次の4つを通す（GitHub Actions の CI でも同じものを実行する）。

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

`.env.local` には Supabase の URL と anon キーだけを書く。`service_role` キーやパスワードはリポジトリに置かない（このリポジトリは公開）。

## DB を変えるとき

アプリは SQL を自動では実行しない。SQL は「確認・変更・戻し」の3本をそろえて `docs/design/` か `supabase/migrations/` に置き、管理者が Supabase の SQL Editor で実行する。手順と順番は 04 §4、記録は 03 に残す。
