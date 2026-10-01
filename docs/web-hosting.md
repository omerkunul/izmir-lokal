# Web hosting

`npm run export:web` writes a single-page app to `dist/` (`app.json` → `web.output: "single"`).
Every route (`/`, `/favorites`, `/venue/<id>`, `/admin`, unknown paths for the 404 page) is rendered by `dist/index.html`,
so the host must answer unknown paths with `index.html` and status 200 (an SPA rewrite). Real files (`/_expo/…`, `/maplibre/…`, `/assets/…`) are served as-is.

## Required build environment
- `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — without them a production build shows an empty catalog and the admin page asks for setup (the local development API is disabled outside development).
- Optional `EXPO_PUBLIC_MAP_TILEJSON_URL` for a different vector tile source.

## Rewrites per host
- Netlify / Cloudflare Pages: `public/_redirects` (copied into `dist/`) already contains `/*  /index.html  200`.
- Vercel: `vercel.json` with `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`.
- nginx: `location / { try_files $uri /index.html; }`.

## Checked on 2026-10-01
Production export served with an SPA fallback: `/venue/<id>` and unknown paths load the app, the 404 and "not found" screens render with page titles, the map loads its worker from `/maplibre/` and tiles from OpenFreeMap, no console errors. Bundle with tree shaking (W8): 2.6 MB minified JS, ≈0.71 MB gzip.
