# İzmir Lokal Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan inline, task by task.

**Goal:** Build a bilingual Expo restaurant discovery app with a curated map, persistent favorites, admin-only content and external transit directions.

**Architecture:** Shared TypeScript domain and bilingual content model; platform-specific MapLibre renderers; repository adapters for Supabase and isolated local development. Server-side link resolution and validation gates publishing.

**Tech Stack:** Expo, React Native, TypeScript, MapLibre, Supabase, Node local development API, Vitest.

**Spec:** `docs/superpowers/specs/2026-10-01-izmir-lokal-design.md`

## Global Constraints
- Every visitor/admin UI string and required editorial field supports Turkish and German.
- No visitor authentication; local favorites keyed by stable IDs.
- Show only published manually added locations; demonstration fixtures require explicit development opt-in.
- Native map requires an Expo development build.
- Anonymous writes denied; unverified or partially translated records cannot publish.

## Review Focus
- Nearby but different shops must not be accepted when destination names conflict.
- Missing origin must never display fabricated distance or nearest sorting.
- Bad links and short-link redirects must never make arbitrary server network requests.
- Missing translations/invalid price/year/coordinates block publish.
- A second browser/device cannot modify local content without admin authentication.

## Task 1: Domain and navigation
Files: `src/domain/{types,discovery,links,validation}.ts`, `tests/domain.test.ts`, `tests/links.test.ts`.
Interfaces: `selectRestaurants(places,filters,sort,origin)`, `nearbySights(restaurant,places,radius)`, `resolveDirectLink(url,provider)`, `compareDestinations(google,moovit)`, `navigationUrl(provider,target,origin,platform)`, `validateVenue(venue,publish)`.
- [ ] Write and run failing tests for combined filters, unknown years/origin, radius boundaries, coordinate validity, URL confusion and destination conflict.
- [ ] Implement domain functions and run `npm test` to green.

## Task 2: Persistence and protected admin
Files: `server/{index,store,resolver}.ts`, `src/data/repository.ts`, `supabase/migrations/*.sql`, `supabase/functions/verify-links/index.ts`, `tests/server.test.ts`.
- [ ] Write failing integration tests for unauthenticated rejection, login, CRUD, publish guard and persistence; run to red.
- [ ] Implement real local server and Supabase adapter with matching contracts. Implement bounded/allowlisted redirect resolution and provider key lookup.
- [ ] Run integration suite. Add migration RLS/storage policies and bootstrap-admin instructions.

## Task 3: Bilingual discovery application
Files: `App.tsx`, `src/{i18n,state,theme}.tsx`, `src/components/*`, `src/screens/*`, `src/map/*`.
- [ ] Add localization parity/formatting tests and run red.
- [ ] Implement language persistence, favorites, filters, sorting, map/list, details, radius and navigation choice; implement responsive design from concept.
- [ ] Add localized admin login/editor, manual photo URLs/upload, tri-state amenities, automatic link status, publishing and archive/delete.
- [ ] Run typecheck and all tests.

## Task 4: Packaging and real verification
Files: `app.json`, `eas.json`, `.env.example`, `README.md`, `docs/verification.md`.
- [ ] Run Expo dependency checks and export web/iOS/Android JS bundles.
- [ ] Run development server and browser: empty production catalog, explicit demo map/list, filters, language, favorites/reload, details/radius, login/create/verify/publish.
- [ ] Inspect desktop/mobile screenshots against concept; fix actionable mismatches.
- [ ] Review security and production setup; record actual evidence and limitations, then deliver running preview and files.
