import { copyFileSync, mkdirSync } from 'node:fs';

const directory = new URL('../public/maplibre/', import.meta.url);
mkdirSync(directory, { recursive: true });
for (const filename of ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs']) {
  copyFileSync(new URL(`../node_modules/maplibre-gl/dist/${filename}`, import.meta.url), new URL(filename, directory));
}
copyFileSync(new URL('../node_modules/maplibre-gl/LICENSE.txt', import.meta.url), new URL('LICENSE.txt', directory));
console.log('MapLibre web worker prepared.');
