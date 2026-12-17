#!/usr/bin/env bash
# =====================================================================
# DB の全テーブルのバックアップを取り、暗号化する（05 §0 A4）
#
# 使い方:
#   SUPABASE_DB_URL='postgresql://...'  BACKUP_PASSPHRASE='...'  scripts/db-backup.sh 出力先フォルダ
#
#   - SUPABASE_DB_URL: Supabase の Project Settings → Database → Connection string の
#     「Session pooler」の URI（パスワード入り）。GitHub Actions は IPv6 の直接接続に
#     つながらないため、pooler の URI を使う。
#   - BACKUP_PASSPHRASE: 暗号化のパスワード。復元に必ず要るので、パスワード管理ソフトに保存しておく。
#
# 出力: 出力先フォルダ/card-manager-pro_YYYY-MM-DD_HHMM.dump.gpg
#   中身は pg_dump のカスタム形式（-Fc）。public と maintenance スキーマの
#   表の定義・データ・索引・ポリシー・権限・関数を含む。
#   含まないもの: Supabase Auth のユーザー（auth スキーマ）、Storage の画像ファイル。
#
# 復元の手順は docs/design/04_運用手順書.md §6.1。
# データを書き換えることはない（pg_dump は読み取りだけ）。
# =====================================================================
set -euo pipefail

out_dir="${1:?出力先フォルダを指定してください}"
: "${SUPABASE_DB_URL:?SUPABASE_DB_URL が設定されていません}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE が設定されていません}"

mkdir -p "$out_dir"
stamp="$(TZ=Asia/Tokyo date +%Y-%m-%d_%H%M)"
plain="$(mktemp)"
trap 'rm -f "$plain"' EXIT
out="$out_dir/card-manager-pro_${stamp}.dump.gpg"

# --no-owner: 復元先の所有者に合わせる。権限（GRANT）・ポリシーは残す
pg_dump "$SUPABASE_DB_URL" \
  --format=custom \
  --no-owner \
  --schema=public \
  --schema=maintenance \
  --file="$plain"

# 中身が読めること（目次が取れること）を確かめてから暗号化する
entries="$(pg_restore --list "$plain" | grep -c ' TABLE DATA ' || true)"
if [ "$entries" -eq 0 ]; then
  echo "バックアップに表のデータが1つも入っていません。接続先を確かめてください。" >&2
  exit 1
fi

gpg --batch --yes --quiet --pinentry-mode loopback \
  --symmetric --cipher-algo AES256 \
  --passphrase-fd 3 \
  --output "$out" "$plain" 3<<<"$BACKUP_PASSPHRASE"

echo "表のデータ ${entries} 件を含むバックアップを作りました: $(basename "$out") ($(du -h "$out" | cut -f1))"
