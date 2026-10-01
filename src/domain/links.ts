import type { Coordinate, Destination, Provider, Verification } from './types.ts';
import { distanceMeters, normalize } from './discovery.ts';
const googleHosts = new Set(['google.com', 'www.google.com', 'maps.google.com', 'maps.app.goo.gl', 'goo.gl', 'www.google.de', 'www.google.com.tr']);
const moovitHosts = new Set(['moovitapp.com', 'www.moovitapp.com', 'moovit.com', 'www.moovit.com', 'moovit.onelink.me', 'moovitapp.page.link', 'maps.moovitapp.com']);
export function isProviderUrl(value: string, provider: Provider): boolean {
  try {
    const url = new URL(value);
    if (url.username || url.password || url.port) return false;
    if (provider === 'moovit' && url.protocol === 'moovit:') return url.hostname === 'directions';
    if (url.protocol !== 'https:' || !(provider === 'google' ? googleHosts : moovitHosts).has(url.hostname)) return false;
    if (provider === 'google') {
      if (url.hostname === 'maps.app.goo.gl') return url.pathname.length > 1;
      if (url.hostname === 'goo.gl') return url.pathname.startsWith('/maps/');
      return /^\/maps(?:\/|$)/.test(url.pathname) || (url.hostname === 'maps.google.com' && url.pathname === '/');
    }
    return true;
  } catch { return false; }
}
export function validCoordinate(c: Coordinate): boolean {
  return Number.isFinite(c.latitude) && Number.isFinite(c.longitude) && Math.abs(c.latitude) <= 90 && Math.abs(c.longitude) <= 180;
}
export function resolveDirectLink(value: string, provider: Provider): Destination {
  if (!isProviderUrl(value, provider)) throw new Error('invalidLink');
  const url = new URL(value);
  let name: string | undefined;
  let latitude: number | undefined, longitude: number | undefined;
  let placeId: string | undefined;
  if (provider === 'moovit') {
    const lat = url.searchParams.get('dest_lat'), lon = url.searchParams.get('dest_lon');
    if (lat && lon) { latitude = Number(lat); longitude = Number(lon); }
    name = url.searchParams.get('dest_name') ?? undefined;
  } else {
    const target = url.searchParams.get('destination') ?? url.searchParams.get('query') ?? url.searchParams.get('q');
    const pair = target?.match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/);
    if (pair) { latitude = Number(pair[1]); longitude = Number(pair[2]); }
    else {
      const dataPath = url.pathname.match(/\/data=(.*)$/)?.[1];
      const data = dataPath ? decodeURIComponent(dataPath) : url.searchParams.get('data') ?? '';
      const pairs = [...data.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)];
      if (pairs.length === 1) { latitude = Number(pairs[0][1]); longitude = Number(pairs[0][2]); }
    }
    const pathName = url.pathname.match(/\/place\/([^/]+)/)?.[1];
    name = pathName ? decodeURIComponent(pathName).replace(/\+/g, ' ') : !pair && target ? target : undefined;
    placeId = url.searchParams.get('destination_place_id') ?? url.searchParams.get('query_place_id') ?? undefined;
  }
  if (latitude === undefined || longitude === undefined) throw new Error('unsupportedLink');
  if (!validCoordinate({ latitude, longitude })) throw new Error('invalidCoordinates');
  return { latitude, longitude, name, placeId, originalUrl: value };
}
export function compareDestinations(google: Destination, moovit: Destination): Verification {
  if (!validCoordinate(google) || !validCoordinate(moovit)) return { status: 'unresolved', error: 'invalidCoordinates' };
  const distance = distanceMeters(google, moovit);
  const namesConflict = google.name && moovit.name && normalize(google.name).replace(/[^a-z0-9]/g, '') !== normalize(moovit.name).replace(/[^a-z0-9]/g, '');
  const status = distance <= 30 && !namesConflict ? 'verified' : 'conflict';
  return { status, google, moovit, distance, checkedAt: new Date().toISOString(), ...(status === 'conflict' ? { error: namesConflict ? 'nameConflict' : 'coordinateConflict' } : {}) };
}
export function navigationUrl(provider: Provider, target: Destination, origin?: Coordinate, platform: 'ios' | 'android' | 'web' = 'web'): string {
  if (!validCoordinate(target)) throw new Error('invalidCoordinates');
  const params = new URLSearchParams();
  if (provider === 'google') {
    if (platform === 'ios') {
      params.set('daddr', `${target.latitude},${target.longitude}`);
      params.set('directionsmode', 'transit');
      if (origin) params.set('saddr', `${origin.latitude},${origin.longitude}`);
      return `comgooglemaps://?${params}`;
    }
    params.set('api', '1'); params.set('destination', `${target.latitude},${target.longitude}`); params.set('travelmode', 'transit');
    if (target.placeId) params.set('destination_place_id', target.placeId);
    if (origin) params.set('origin', `${origin.latitude},${origin.longitude}`);
    return `https://www.google.com/maps/dir/?${params}`;
  }
  params.set('dest_lat', String(target.latitude)); params.set('dest_lon', String(target.longitude));
  if (target.name) params.set('dest_name', target.name);
  if (origin) { params.set('orig_lat', String(origin.latitude)); params.set('orig_lon', String(origin.longitude)); }
  params.set('auto_run', 'true'); params.set('partner_id', 'izmir_lokal');
  return `moovit://directions?${params}`;
}
