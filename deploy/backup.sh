#!/usr/bin/env bash
# Daily pg_dump, gzip, keep 14 days. Cron (as the deploy user):
#   30 3 * * * /opt/seven23/deploy/backup.sh >> /var/log/seven23-backup.log 2>&1
# Copy BACKUP_DIR off the VPS too (rclone/rsync over Tailscale); a backup on the same disk is not enough.
set -euo pipefail
cd "$(dirname "$0")"
BACKUP_DIR="${BACKUP_DIR:-$HOME/seven23-backups}"
mkdir -p "$BACKUP_DIR"
out="$BACKUP_DIR/seven23-$(date +%F).sql.gz"
docker compose -f docker-compose.yml --env-file .env exec -T db pg_dump -U seven23 seven23 | gzip > "$out.tmp"
mv "$out.tmp" "$out"
find "$BACKUP_DIR" -name 'seven23-*.sql.gz' -mtime +14 -delete
