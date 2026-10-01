# İzmir Lokal — application specification

The user explicitly requested implementation on 2026-10-01 after refining the design. Execute inline; this supersedes further process approval pauses.

## Product
Expo/React Native application for discovering manually curated restaurants and nearby sights in İzmir. Every screen, control, permission explanation and editorial field supports German and Turkish. No visitor accounts. Favorites, language and radius persist on the device. Later account synchronization can adopt stable venue IDs.

## Discovery
Shared search/type/price/diet/amenity filters for list and map. Sort by nearest (only with a known origin), price ascending/descending, editorial popularity, establishment year ascending/descending. Unknown years sort last. Nearby sights are assigned dynamically by great-circle distance from the restaurant, within the visitor's selected radius, sorted by distance. Show straight-line distance explicitly.

## Map
MapLibre Native on iOS/Android and MapLibre GL JS on web. A controlled vector style contains only base land/water/roads/buildings, never third-party POI/label layers. Only published admin-entered records render as selectable locations. Provider attribution remains visible. Development map uses OpenFreeMap; a deployment can change the tile URL. Expo development builds required for native MapLibre.

## Content administration
Admin-only authentication and CRUD, images, draft/publish/archive, bilingual descriptions, dishes, opening hours, directions/parking/access notes. Structured tri-state amenities: smoke-free area, air conditioning, German-speaking staff, wheelchair access, outdoor seating, child chair, cards, Wi-Fi, reservations. Parking is structured with a bilingual explanatory note; no live availability claim. Restaurant category, price 1–4, dietary tags, opening year and editorial popularity 0–100. Sight category and bilingual description.

## Coordinates and navigation
Admin supplies Google Maps and Moovit links for each record. Server follows supported provider redirects, extracts destination coordinates (never viewport center), compares targets within 30 m plus normalized destination identity when supplied, rejects name conflicts, and records resolution evidence. Resolve unknown place IDs via Google Places API when a server key is configured. Unsupported/ambiguous formats fail closed with a localized actionable message. Unverified locations cannot be published. Matching links establish consistency, not absolute real-world truth. Revalidate on link change. Avoid routine human confirmations.

The visitor taps Route -> Google Maps/Moovit. Preserve each provider's resolved destination. Add current/chosen origin and transit mode to Google Maps URL / Moovit direction deep link with auto_run. Native launch uses provider schemes; browser preview uses supported URLs. Google/Moovit apps assumed installed by the user; still report launch failure rather than silently succeed.

## Storage and security
Production Supabase database/Auth/Storage/Edge Function; anonymous reads of published records only, admin writes enforced by RLS and server checks, no public registration. No service key in client. Provide an isolated local development API with password-protected admin and persistent data, so all flows can be exercised without cloud credentials; this is not the production database. No seeded production locations. Explicit development-only demonstration fixtures are read-only and labeled fictional.

## Design and validation
White, rich red #C8102E, dark red #590C19, pale red #FFF0F2. Manrope, strong editorial headers and clean color blocks. All cards, inputs, photographs, controls and buttons have square corners (border radius 0). A button that is alone in its row fills the entire available row width. Responsive mobile-first list and spacious map split view on desktop. Test selection/sorting/distance, localization completeness, unsafe/ambiguous URLs, verification mismatch, unauthorized writes and persistence. Verify exported web bundle and rendered interactions, and disclose native/cloud checks not actually run.
