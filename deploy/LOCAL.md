# Local run without Docker (macOS)

Same topology as production: one origin on http://127.0.0.1:8088, `/api/*` to gunicorn on 8000, everything else to `build/` with SPA fallback.
Used because docker/nginx are not installed. Scratch dir below holds the helpers (not in the repo).

```sh
S=/private/tmp/claude-501/s/361383550574/scratchpad
# one-time backend setup (server checkout + venv; Python 3.14 works despite pyproject pinning 3.12)
git clone --depth 1 https://github.com/sebastienbarbier/seven23_server $S/seven23_server
python3 -m venv $S/venv && $S/venv/bin/pip install django==6.0.7 djangorestframework==3.17.1 django-filter==26.1 django-cors-headers==4.9.0 django-allauth==65.18.0 dj-rest-auth==7.2.0 drf-spectacular==0.30.0 drf-writable-nested==0.7.2 django-mptt==0.18.0 django-colorfield==0.14.0 django-sass-processor==1.4.2 django-sass-processor-dart-sass==0.1.0 django-compressor==4.6.0 django-storages==1.14.6 boto3 dj-database-url==3.1.2 gunicorn "psycopg[binary]" python-dotenv sentry-sdk stripe whitenoise markdown2
export SECRET_KEY=localdevsecret ALLOW_ACCOUNT_CREATION=true DATABASE_URL=sqlite:///$S/db.sqlite3
cd $S/seven23_server && $S/venv/bin/python manage.py collectstatic --noinput && $S/venv/bin/python manage.py migrate && $S/venv/bin/python manage.py loaddata seven23/models/currency/fixtures/initial_data.json

# frontend build (re-run after any UI change; the proxy serves build/ live)
cd /Users/agus/seven23 && SAME_ORIGIN_API=1 npm run build:no-progress

# start: gunicorn :8000 + node proxy :8088 ($S/proxy.js uses express + http-proxy-middleware + connect-history-api-fallback from node_modules)
$S/up.sh
# stop
pkill -f "gunicorn seven23.wsgi"; pkill -f "scratchpad/proxy.js"
```

Verify: `curl -i http://127.0.0.1:8088/api/init`, `curl http://127.0.0.1:8088/changes` (index.html).
E2E spec (temporary, copy into cypress/e2e/ then delete): $S/zz_local_e2e.js, run with
`npx cypress run --spec cypress/e2e/zz_local_e2e.js --config baseUrl=http://127.0.0.1:8088,video=false`.

## Docker (colima)

`brew install colima docker docker-compose && colima start --cpu 4 --memory 6` (add `cliPluginsExtraDirs` for `/opt/homebrew/lib/docker/cli-plugins` to `~/.docker/config.json` if `docker compose` is missing).
Locally there is no Cloudflare tunnel, so `docker-compose.local.yml` adds an nginx `proxy` on http://127.0.0.1:8090 (`/api/` to api:8000, `/` to web:80), mirroring the tunnel ingress.
Stop the native stack first if it uses 8000 (`pkill -f "gunicorn seven23.wsgi"`).

```sh
cd /Users/agus/seven23
cp deploy/.env.example deploy/.env   # set SECRET_KEY, POSTGRES_PASSWORD, ALLOW_ACCOUNT_CREATION=true
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.local.yml --env-file deploy/.env up -d --build
curl -i http://127.0.0.1:8090/api/init
```
