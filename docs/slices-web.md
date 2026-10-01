# Web slices — lokal İzmir

Owner: web thread. Mobile work (android/, native map `src/map/CuratedMap.tsx`, native-only modules) belongs to the mobile thread.
Shared code (`src/domain`, `src/data`, `server/`, `src/components`, `src/app`) is touched only in small, noted steps (see "Shared changes" below).

Verification per slice: `npm run typecheck`, `npm test`, and the browser at desktop (1280×820) and mobile (375×812) widths.
Local run: `npm run server` (API on :8787) and `expo start --web --port 8082` (the API CORS allowlist accepts :8081 and :8082; the web thread uses :8082 so Metro on :8081 stays free for mobile).

## Baseline (2026-10-01)
- tsc clean, 24/24 tests pass.
- Web renders: empty production catalog, `?demo=1` fixtures, map split view with OpenFreeMap tiles and numbered markers, detail page, admin login.
- Found: on desktop the list view cannot scroll (the list column has no bounded height, so items past the first screen are unreachable and the toolbar overlaps the title).

## Slices

| # | Slice | Scope | Status |
|---|-------|-------|--------|
| W1 | Desktop list scroll fix | Desktop list mode scrolls as one page; map mode keeps a fixed split with its own scrolling list. `src/screens/Discovery.tsx` | done |
| W2 | Shareable URL state | Search, category, filters, sort and list/map view live in the URL query on web, so reload, back and shared links keep them; `?demo=1` survives navigation. Pure encode/decode in `src/domain/query.ts` with tests. | done |
| W3 | Map and list in sync (desktop) | Hovering a row highlights its marker, clicking a marker scrolls its row into view, the map frames the current results. `src/map/CuratedMap.web.tsx` (+ optional prop in `src/map/types.ts`). | done |
| W3b | Sights on the map | Web map has a "Sehenswürdigkeiten / Ziyaret noktaları" toggle that adds published sights as outlined square markers; selecting one shows it under the map and opens its detail. | done |
| W4 | Page titles, meta and 404 | Per-route document title and description in both languages, `+not-found` route with a way back. `src/web/usePageMeta.ts`, `src/app/+not-found.tsx` | done |
| W5 | Admin on web | Unsaved-changes guard (beforeunload + in-app back asks first), search in the admin list (Turkish-insensitive). Enter already submitted login. `src/app/admin.tsx` | done |
| W6 | Static export and hosting | `npm run export:web` builds, the `dist/` bundle serves with SPA fallback so `/venue/:id` and `/admin` deep links work; hosting notes in `docs/web-hosting.md`, `public/_redirects` for Netlify/Cloudflare Pages. | done |
| W8 | Bundle diet | The web bundle was 4.7 MB minified (0.94 MB gzip) because every lucide icon was included. `export:web` now enables Expo's (still experimental) Metro tree shaking: 2.6 MB minified, 0.71 MB gzip, rendered and checked without console errors. Remaining weight is mostly maplibre-gl, react-native-web and supabase-js. | done |
| W7 | Accessibility pass | Checked: Escape closes sheets, focus moves into the dialog and returns to the trigger, map markers are named buttons. Fixed: muted text was 4.49:1 on pale red (now 4.9:1), page and sheet titles are now headings. | done |

## Testing admin locally
The web thread tests admin flows against a throwaway API on :8788 with a generated test password (its own SQLite file outside the repo) and starts web with `EXPO_PUBLIC_API_URL=http://localhost:8788`, so the shared `.local/` dev data is never touched.

## Shared changes log
- W1: `src/screens/Discovery.tsx` desktop branch (width ≥ 900, also native tablets) — list mode is one page ScrollView, map mode bounds the list column. Phone layout unchanged.
- W2: new `src/domain/query.ts` (+ `tests/query.test.ts`); `src/screens/Discovery.tsx` reads initial state from route params and writes it back with `router.setParams` (also runs on native, harmless); `src/state.tsx` web-only `?demo=1` opt-in kept in sessionStorage for the tab (`?demo=0` clears); `src/app/admin.tsx` real-catalog link uses `?demo=0`.
- W3: `src/map/types.ts` optional `highlightedId` (native map may ignore it); `src/components/VenueRow.tsx` optional `onHover` + `nativeID` `venue-<id>` on the row; `src/screens/Discovery.tsx` hover state and web-only scroll-into-view.
- W4: `src/i18n/messages.ts` adds `pageNotFound`, `pageNotFoundText`, `toStart` (tr+de); new route `src/app/+not-found.tsx` (all platforms); `usePageMeta` calls in Discovery, venue detail and admin (no-op on native).
- W5: `src/app/admin.tsx` (shared screen): snapshot-based dirty tracking, leave-confirmation sheet, list search; `src/i18n/messages.ts` adds `adminSearch`, `unsavedTitle`, `unsavedText`, `discardChanges`, `keepEditing`.
- W8: `package.json` `export:web` script sets `EXPO_UNSTABLE_TREE_SHAKING=1 EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH=1` (web export only; native builds unaffected). If a future Expo upgrade breaks the export, drop the two variables.
- W7: `src/theme.ts` `muted` #92636D → #8C5D67 (all platforms); `accessibilityRole="header"` on Sheet title (`src/components/ui.tsx`), Discovery title, venue name and admin title.
- W3b: `src/map/types.ts` optional `sights`; `src/i18n/messages.ts` `showSights`; Discovery shows the toggle only on web (`Platform.OS === 'web'`) — the mobile thread can enable it once the native map renders `sights`.
