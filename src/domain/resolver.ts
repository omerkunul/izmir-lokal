import { compareDestinations, isProviderUrl, resolveDirectLink } from './links.ts';
import type { Destination, Provider, Verification } from './types.ts';

/** Server only. Network requests never accept client-controlled hosts outside provider allowlists. */
export async function resolveProviderLink(original: string, provider: Provider, googleKey?: string, fetcher: typeof fetch = fetch): Promise<Destination> {
  let current = original;
  for (let redirects = 0; redirects < 6; redirects++) {
    if (!isProviderUrl(current, provider)) throw new Error('invalidLink');
    try { return { ...resolveDirectLink(current, provider), originalUrl: original }; } catch (error) {
      if ((error as Error).message !== 'unsupportedLink') throw error;
    }
    const url = new URL(current);
    const placeId = url.searchParams.get('destination_place_id') ?? url.searchParams.get('query_place_id');
    if (provider === 'google' && placeId && googleKey) {
      const response = await fetcher(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, { headers: { 'X-Goog-Api-Key': googleKey, 'X-Goog-FieldMask': 'id,location,displayName' }, signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('providerUnavailable');
      const data = await response.json() as { id: string; location: { latitude: number; longitude: number }; displayName?: { text: string } };
      if (!data.location) throw new Error('unsupportedLink');
      return { ...data.location, name: data.displayName?.text, placeId: data.id, originalUrl: original };
    }
    if (url.protocol !== 'https:') throw new Error('unsupportedLink');
    const response = await fetcher(current, { redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'IzmirLokal-LinkValidator/1.0' } });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) throw new Error('unsupportedLink');
      current = new URL(location, current).toString();
      continue;
    }
    if (!response.ok) throw new Error('providerUnavailable');
    // No page-scraping guesses: ambiguous shares require a destination-bearing provider link.
    throw new Error('unsupportedLink');
  }
  throw new Error('unsupportedLink');
}
export async function verifyLinks(googleUrl: string, moovitUrl: string, googleKey?: string): Promise<Verification> {
  try {
    const [google, moovit] = await Promise.all([resolveProviderLink(googleUrl, 'google', googleKey), resolveProviderLink(moovitUrl, 'moovit')]);
    return compareDestinations(google, moovit);
  } catch (error) {
    const code = (error as Error).message;
    return { status: 'unresolved', error: ['invalidLink', 'unsupportedLink', 'invalidCoordinates', 'providerUnavailable'].includes(code) ? code : 'providerUnavailable', checkedAt: new Date().toISOString() };
  }
}
