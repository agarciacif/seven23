# Plan: rediseño de Seven23 (frontend) y despliegue en el VPS

## Contexto

Este repo es **solo el frontend** de Seven23, una app de finanzas personales. Es una SPA en React 19, Redux con persistencia y modo sin conexión, MUI 9, D3, Web Workers, cifrado en el cliente con `jose` y PWA con Workbox, todo compilado con Webpack 5. El backend es un proyecto aparte (Django, imagen Docker `sebastienbarbier/seven23`, que ya usa el script `npm run backend`).
Objetivo: un **reskin** visual que no toque la lógica, siguiendo las referencias que pasará el usuario, y desplegar el **frontend y el backend propio** en un VPS con Docker, Tailscale y Cloudflare Tunnel, bajo un solo dominio.

## Fase 0: entrada del usuario (bloquea la Fase 1)

- Referencias visuales (Figma, capturas o app).
- Dominio: un único hostname, por ejemplo `seven23.tudominio.com`, gestionado en Cloudflare.

## Fase 1: reskin (sin tocar actions/, reducers/, workers/, encryption.js ni storage.js)

1. **Tokens/tema**: rehacer [src/app/themes/light.js](src/app/themes/light.js), [src/app/themes/dark.js](src/app/themes/dark.js) y [src/app/theme.js](src/app/theme.js) (paleta, tipografía, radios, overrides de componentes de MUI). Con esto ya cambia la mayor parte de la UI.
2. **Estilos globales**: [src/www/styles/](src/www/styles/) y los `.scss` de cada componente (43). Quitar colores fijos en el código y sustituirlos por variables del tema.
3. **Estructura**: [Layout.js](src/app/components/Layout.js), [Navigation.js](src/app/components/Navigation.js), [layout/](src/app/components/layout/) (DashboardLayout, LayoutDoublePanel, MobileTopBar…).
4. **Pantallas clave** en este orden: Dashboard → Transactions → Categories → Report → Settings → launcher/login.
5. **Gráficos**: los colores de [charts/](src/app/components/charts/) deben salir del tema.
6. Cambiar `API_DEFAULT_URL` en [constants.js:3](src/app/constants.js#L3) por el dominio único (`https://seven23.tudominio.com`).

## Fase 2: despliegue en el VPS (un solo dominio, Cloudflare Tunnel)

El VPS ya tiene **Docker**, **Tailscale** y **cloudflared**. Front y back se sirven desde **el mismo dominio**: el túnel reparte por ruta y, como es el mismo origen, **no hay CORS**. El front ya llama siempre a `/api/...` (ver [src/app/actions/](src/app/actions/)).

```
https://seven23.tudominio.com   (Cloudflare Tunnel; sin puertos abiertos)
   ├── /api/*  ──► api:8000  (Django, imagen sebastienbarbier/seven23) ──► db (Postgres + volumen)
   └── /*      ──► web:80    (nginx + build del front, Dockerfile del repo)
```

1. **Acceso y red**: SSH solo por Tailscale, `ufw` cerrando todo lo entrante, actualizaciones automáticas. No se abren ni el 80 ni el 443.
2. **`docker-compose.yml`** con `web`, `api`, `db` y `cloudflared` (este último sobra si ya corre en el host y alcanza los puertos publicados en `127.0.0.1`).
3. **Ingress del túnel**, en el panel de Cloudflare o en `config.yml`:
   ```yaml
   ingress:
     - hostname: seven23.tudominio.com
       path: ^/api/
       service: http://api:8000
     - hostname: seven23.tudominio.com
       service: http://web:80
     - service: http_status:404
   ```
4. **`.env` del back**: `SECRET_KEY`, base de datos, `ALLOWED_HOSTS=seven23.tudominio.com`, `CSRF_TRUSTED_ORIGINS=https://seven23.tudominio.com`, confiar en `X-Forwarded-Proto` (el túnel termina el HTTPS) y SMTP para recuperar contraseñas. **Hay que comprobar los nombres exactos y si las migraciones se lanzan al arrancar en el repo seven23_server.**
5. **Front**: `API_DEFAULT_URL` en [constants.js:3](src/app/constants.js#L3) pasa a `https://seven23.tudominio.com`.
6. **Cloudflare**: regla _Cache bypass_ para `/api/*` y nada de "Cache Everything" en el resto, para no servir un `index.html` viejo.
7. **Backups**: `pg_dump` diario por cron, guardado fuera del VPS. Probar a restaurarlo una vez.
8. **Despliegue**: `git pull && docker compose up -d --build web`, y para el back, subir el tag de la imagen y hacer `docker compose up -d api`. Más adelante, GitHub Actions: construir, subir al registro y hacer `pull` por SSH a través de Tailscale.

## Verificación

- En local: `npm start`, recorrer todas las pantallas en tema claro y oscuro, en móvil y en escritorio. `npm test`, `npm run lint` y `npm run e2e`.
- Build: `docker build .` y `docker run -p 8080:80`, comprobar que las rutas profundas y el service worker funcionan.
- En el VPS: crear una cuenta en `seven23.tudominio.com`, comprobar en DevTools que las llamadas `/api/` van al mismo origen y responden 200 (sin preflight CORS), que la sincronización y el cifrado funcionan, que no se ve ningún puerto desde fuera (`nmap` a la IP pública) y que el backup de Postgres se restaura.

## Riesgos

- Las cuentas que ya existen en api.seven23.io no se migran solas a la API propia. Hay que hacer export e import desde Settings → Import/Export.
- El service worker puede servir la UI antigua tras desplegar hasta que se recargue la página. El aviso NewVersionAvailable ya lo gestiona.
