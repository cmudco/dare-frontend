# Deploy

You build the frontend once into a static `dist/` folder and serve it from any static host; there
is no server runtime. To run it locally instead, see [docs/tutorials/quickstart.md](../tutorials/quickstart.md).

## Prerequisites

- **Node.js 22.12+ and npm 9+** on the build machine. `npm run build` also builds the docs site,
  which needs Node 22. The host that serves `dist/` needs nothing but static file serving.
- **A running [DARE backend](../../../dare-backend/)** that the browser can reach at the URLs you
  configure.

## Production checklist

- Set the `VITE_*` values for this environment before you build. Vite inlines them into the
  bundle, so changing them later means rebuilding.
- Set `VITE_APP_ENVIRONMENT` to a valid tier (`dare-staging`, `dare-production` or
  `gt-production`). Any other value falls back to `local`.
- Use an `https://` backend URL when the page is served over HTTPS; Socket.IO then upgrades to
  `wss://` on the same origin.
- Configure SPA fallback: rewrite every unmatched path to `/index.html`.
- Add the frontend's origin to the backend's `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`.
- Serve `index.html` with `Cache-Control: no-cache`.
- Keep each build's `assets/` files for a while after the next deploy. An open tab still loads
  its own build's hashed files; when they are gone, it shows an error until it is reloaded.
- Do the same for `frame/`, and send the headers that [visuals and files](#visuals-and-files) need.
- Apply the [hardening notes](../../.github/SECURITY.md#hardening-notes) in the security policy.

## Static host

1. Copy the env template and set the production values.
   [docs/reference/configuration.md](../reference/configuration.md) lists every variable.

   ```bash
   cp .env.example .env
   ```

   The minimum for a production build:

   ```
   VITE_APP_ENVIRONMENT=dare-production
   VITE_DJANGO_BACKEND_URL=https://api.example.com
   ```

2. Build. `dist/` gets the hashed JS/CSS assets, `index.html`, and the docs site in `dist/docs`
   and `dist/_next`.

   ```bash
   npm ci
   npm run build
   ```

3. Serve `dist/`. Every option works the same for the app:
   - **Managed static hosting.** Upload `dist/` to Netlify, Vercel, Cloudflare Pages, S3 +
     CloudFront or Cloud Storage, and turn on the rewrite of unmatched paths to `/index.html` so
     React Router handles deep links.
   - **Nginx, Apache or Caddy.** Copy `dist/` to the web root and add the same SPA fallback. A
     minimal Nginx config is under [Docker and Nginx](#docker-and-nginx).
   - **A quick check on a box.** `npx serve -s dist -l 5173` (`-s` turns on the SPA fallback). Fine
     for staging; use a real web server or CDN in production.

## Docker and Nginx

The frontend does not need a container. Use one only if the rest of your stack ships that way.

Save this as `nginx.conf` at the repo root. It also works on its own, without Docker:

```nginx
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;

    # Content-hashed assets can be cached for a year
    location ~ ^/(assets|frame)/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # SPA fallback: React Router handles the path
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

A minimal multi-stage `Dockerfile`:

```dockerfile
# build stage
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_APP_ENVIRONMENT=dare-production
ARG VITE_DJANGO_BACKEND_URL
ENV VITE_APP_ENVIRONMENT=$VITE_APP_ENVIRONMENT
ENV VITE_DJANGO_BACKEND_URL=$VITE_DJANGO_BACKEND_URL
RUN npm run build

# serve stage
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

Pass the per-environment values as build args; changing them on a running container has no
effect.

```bash
docker build \
    --build-arg VITE_DJANGO_BACKEND_URL=https://api.example.com \
    -t dare-frontend .

docker run -d -p 80:80 --name dare-frontend dare-frontend
```

## Visuals and files

`dist/frame/<hash>/` holds the scripts that draw visuals, pages, slides and documents. The folder's
name changes whenever its content does, so cache it for a year like `assets/`. A build also ships the
older folders it finds in `public/frame/`, for tabs that were open before the deploy; remove them from
the build machine when they pile up.

The scripts run in a sandboxed frame that has no origin of its own and inherits the page's content
policy. If you set these headers, they have to leave it room:

- **`Content-Security-Policy`** on the page: `script-src` with the site's own address and
  `'unsafe-inline'` (a nonce or a hash beside it switches it off again), `style-src 'unsafe-inline'`,
  `font-src data:` and `img-src data: blob:`.
- **`Cross-Origin-Resource-Policy`** on `/frame/`: not `same-origin`.
- **`Cross-Origin-Embedder-Policy`** on the page: not `require-corp`.

The frame adds a stricter policy of its own. PDF files that connected tools make need `blob:` in
`frame-src` and `data:` in `connect-src`.

## Socket.IO

Socket.IO connects to the `VITE_DJANGO_BACKEND_URL` origin (a trailing `/api` is stripped) at
path `/socket.io/`, on the `/chat`, `/workflow` and `/assistant` namespaces. It sends the same JWT as
REST and tries WebSocket first, then long polling. A reverse proxy in front of the backend must
pass WebSocket upgrades on `/socket.io/`. Backend settings are in the
[backend configuration reference](../../../dare-backend/docs/reference/configuration.md).

## Verify

1. Visit the deployed URL. The login screen loads.
2. Open dev tools, go to Network, sign in, and check that:
   - REST requests go to `VITE_DJANGO_BACKEND_URL`
   - the Socket.IO upgrade succeeds (a `wss://` request with status `101`)
3. Send a chat message. Streamed tokens arrive.
4. Upload a file. It moves from `processing` to `completed`.
5. Open `/docs`. The docs site loads.

If a step fails, check the browser console for CORS or auth errors and confirm the backend's
`CORS_ALLOWED_ORIGINS` includes your origin.

## Upgrade

```bash
git pull
npm ci
npm run build
# redeploy dist/ the usual way
```

DARE's own servers deploy over SSH from GitHub Actions. Staging deploys on every push to `dev`
(`.github/workflows/deploy-staging.yml`, which runs the server's `deploy_fe.sh`, a copy of
`devops/deploy.sh`). Production is a manual run of `.github/workflows/deploy.yml`: it pulls `main`
on the server, runs `npm run build` with Node 22, copies `dist/` into `/var/www/dare-frontend`
next to the previous builds, removes files no build has shipped for two weeks, and restarts Nginx.

Both workflows connect only to a server whose host key is pinned in the `SSH_KNOWN_HOSTS` repository
secret, and stop when it is empty. The secret holds `known_hosts` lines for the staging and
production servers, each starting with the exact host name or address in `STAGING_SSH_HOST` or
`SSH_HOST`. Read the keys on the server itself (`/etc/ssh/ssh_host_*_key.pub`), and update the secret
when a server's keys change.

## Troubleshooting

- **White screen, or deep links return 404.** The server has no SPA fallback. Add
  `try_files $uri $uri/ /index.html` or the host's rewrite-to-`index.html` setting.
- **`Network Error` on every request.** `VITE_DJANGO_BACKEND_URL` is wrong, or the backend's CORS
  settings do not allow your origin. Check the URL and add the origin to `CORS_ALLOWED_ORIGINS`.
- **Chat connects but no tokens stream.** Check that the `/socket.io/` request to the backend
  origin upgrades (status `101`) and inspect the WebSocket frames in dev tools.
- **The build fails with type errors.** The types drifted from a backend API change. Update
  `src/redux/types/` and rerun `npm run app:build` for the full report.
- **An open tab shows "An error has occurred" after a deploy.** The deploy
  deleted the hashed files that tab's build still loads. Copy the new build over the web root
  instead of clearing it first, as `devops/deploy.sh` does.
- **Old code is served after a deploy.** A CDN or browser cache holds the old `index.html`. Serve
  `index.html` with `Cache-Control: no-cache`; Vite fingerprints the assets.
- **A `VITE_*` value is ignored.** Vite inlines it at build time. Rebuild with the new value.
- **The console warns `Invalid or missing VITE_APP_ENVIRONMENT`.** The value is not one of the
  valid tiers, so the app runs as `local`. Set a valid tier and rebuild.

For contributing, see [.github/CONTRIBUTING.md](../../.github/CONTRIBUTING.md).
