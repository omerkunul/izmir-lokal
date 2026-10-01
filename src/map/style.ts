import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import { colors } from '../theme';
// Explicit allowlist of geographic layers. No third-party symbol, place or POI layers.
export const mapStyle: StyleSpecification = {
  version: 8,
  sources: { base: { type: 'vector', url: process.env.EXPO_PUBLIC_MAP_TILEJSON_URL ?? 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org/">OpenFreeMap</a> © <a href="https://openmaptiles.org/">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' } },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#FFF8F9' } },
    { id: 'land', type: 'fill', source: 'base', 'source-layer': 'landcover', paint: { 'fill-color': '#F8F1F0', 'fill-opacity': 0.45 } },
    { id: 'water', type: 'fill', source: 'base', 'source-layer': 'water', paint: { 'fill-color': colors.water } },
    { id: 'waterways', type: 'line', source: 'base', 'source-layer': 'waterway', paint: { 'line-color': colors.water, 'line-width': 2 } },
    { id: 'buildings', type: 'fill', source: 'base', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': '#F5DDE2', 'fill-opacity': 0.65 } },
    { id: 'roads-casing', type: 'line', source: 'base', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['motorway','trunk','primary','secondary','tertiary','minor','service','residential']]], paint: { 'line-color': '#FFFFFF', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 16, 12] } },
    { id: 'roads', type: 'line', source: 'base', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['motorway','trunk','primary','secondary','tertiary','minor','service','residential']]], paint: { 'line-color': '#E9B3BF', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.4, 16, 2.5] } },
  ],
};
