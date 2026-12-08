# Deploy (VPS, Docker, one domain, Cloudflare Tunnel)

```
https://$DOMAIN ──(tunnel)──► ^/api/ → api:8000 (Django) → db (Postgres)
                              everything else → web:80 (nginx + front build)
```

No public ports. `web` and `api` are published on 127.0.0.1 only (8080 and 8000) for a host-level cloudflared. All commands run from the repo root.

## First deploy

1. VPS: SSH only through Tailscale, `ufw default deny incoming`, unattended upgrades.
2. `cp deploy/.env.example deploy/.env` and edit: `SECRET_KEY`, `POSTGRES_PASSWORD`, SMTP (needed for password recovery; without `EMAIL_HOST` mails go to the container log), keep `ALLOW_ACCOUNT_CREATION=false` unless you need to register.
3. `docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build`
   The api entrypoint runs `compilescss`, `collectstatic`, `migrate` and loads the currency fixtures on every start, so no manual migrate.
4. Tunnel, pick one:
   - cloudflared already on the host: use `deploy/cloudflared/config.yml` (replace tunnel id and hostname), `cloudflared tunnel route dns <tunnel> $DOMAIN`, restart the service.
   - in compose: create a tunnel in Zero Trust, put the token in `TUNNEL_TOKEN`, add the public hostname rules in the dashboard (path `^/api/` → `http://api:8000`, then catch-all → `http://web:80`; order matters), then `docker compose ... --profile tunnel up -d`.
5. Account: set `ALLOW_ACCOUNT_CREATION=true`, `up -d api`, sign up at `https://$DOMAIN`, then set it back to `false`. Superuser (admin is not routed through the tunnel; use it via `ssh -L 8000:127.0.0.1:8000` over Tailscale and open http://localhost:8000/admin/):
   `docker compose -f deploy/docker-compose.yml --env-file deploy/.env exec api python manage.py createsuperuser`

## Cloudflare

- Cache Rules: rule "Bypass cache" when URI Path starts with `/api/`. Do not use "Cache Everything" elsewhere (stale `index.html`). nginx already sends `no-cache` for index.html and service-worker.js.
- SSL/TLS mode: Full is irrelevant to the tunnel; just keep "Always use HTTPS" on.

## Update

- Front: `git pull && docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build web`
- Back: change `API_TAG` in `deploy/.env`, then `docker compose ... pull api && docker compose ... up -d api` (migrations run on start). Take a backup first.

## Backups

`deploy/backup.sh` (pg_dump, gzip, 14 days retention in `~/seven23-backups`). Cron: `30 3 * * * /opt/seven23/deploy/backup.sh >> /var/log/seven23-backup.log 2>&1`. Also copy the folder off the VPS.

Restore (test it once on a scratch DB):

```
docker compose -f deploy/docker-compose.yml --env-file deploy/.env stop api
docker compose ... exec -T db psql -U seven23 postgres -c "DROP DATABASE seven23" -c "CREATE DATABASE seven23 OWNER seven23"
gunzip -c ~/seven23-backups/seven23-YYYY-MM-DD.sql.gz | docker compose ... exec -T db psql -U seven23 seven23
docker compose ... start api
```

## Verification checklist

- [ ] `docker compose -f deploy/docker-compose.yml --env-file deploy/.env ps`: db healthy, api/web up
- [ ] `curl -I https://$DOMAIN/` 200 and `Cache-Control: no-cache`; `/some/deep/route` also returns the app
- [ ] `curl -s https://$DOMAIN/api/init` answers JSON from Django (api routed)
- [ ] DevTools: `/api/` calls go to the same origin, no CORS preflight, 200
- [ ] Sign up/login, create a transaction, sync from a second browser
- [ ] `nmap <public IP>`: no open ports
- [ ] Backup file exists and a restore works
- [ ] Reload after a front update: NewVersionAvailable appears (service worker)

## Notes

- The front is built with `SAME_ORIGIN_API=1` (compose build arg) so its default server is `window.location.origin`. Without it the build points to https://api.seven23.io.
- Backend quirks: `ALLOWED_HOSTS` is hard-coded `['*']` and `CSRF_TRUSTED_ORIGINS` is hard-coded to seven23.io in the server's settings.py (no env var); the API uses token auth, so only the Django admin is affected by the CSRF list.
