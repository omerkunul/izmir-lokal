import { newVenue } from '../domain/validation';
import { compareDestinations, resolveDirectLink } from '../domain/links';
import type { Venue } from '../domain/types';

// Fixtures are allowed in development and in sideloaded preview builds (EXPO_PUBLIC_PREVIEW_BUILD=1),
// never in a production build.
export const demoAllowed = __DEV__ || process.env.EXPO_PUBLIC_PREVIEW_BUILD === '1';

// Fictional, explicitly opted-in, read-only development fixtures. Never persisted or published.
function example(id: string, latitude: number, longitude: number, patch: Partial<Venue>): Venue {
  const googleUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
  const moovitUrl = `moovit://directions?dest_lat=${latitude}&dest_lon=${longitude}`;
  return { ...newVenue(), id, name: 'Örnek Lokanta', district: 'Konak', address: 'Kurgusal örnek adres / Fiktive Beispieladresse', description: { tr: 'Ege mutfağından ilham alan bir örnek mekan. Bu kayıt yalnızca arayüzü denemek için hazırlanmıştır.', de: 'Ein fiktives Beispiel mit Inspiration aus der Ägäis. Dieser Eintrag dient ausschließlich der Designvorschau.' }, specialty: { tr: 'Izgara balık ve mevsim yeşillikleri.', de: 'Gegrillter Fisch und saisonales Gemüse.' }, hours: { tr: 'Örnek saatler: 12.00–22.00', de: 'Beispielzeiten: 12–22 Uhr' }, price: 2, openingYear: 1985, popularity: 70, googleUrl, moovitUrl, coordinates: { latitude, longitude }, status: 'published', verification: compareDestinations(resolveDirectLink(googleUrl, 'google'), resolveDirectLink(moovitUrl, 'moovit')), amenities: { ...newVenue().amenities, smokeFree: 'yes', airConditioning: 'yes', germanSpeaking: 'yes', cardPayment: 'yes', outdoor: 'yes' }, diets: ['glutenFree'], ...patch };
}
export const demoVenues: Venue[] = [
  example('demo-lokanta', 38.426, 27.134, {}),
  example('demo-buffet', 38.433, 27.141, { name: 'Örnek Büfe', category: 'buffet', price: 1, openingYear: 2007, popularity: 65, diets: ['vegetarian'], specialty: { tr: 'Mevsim sebzeleriyle hazırlanan sandviç.', de: 'Sandwich mit saisonalem Gemüse.' } }),
  example('demo-fish', 38.423, 27.126, { name: 'Örnek Balık Sofrası', category: 'seafood', price: 3, popularity: 55, openingYear: 2022 }),
  example('demo-sight', 38.428, 27.131, { name: 'Örnek Sahil', kind: 'sight', sightCategory: 'nature', description: { tr: 'Yemekten sonra kısa bir yürüyüş için kurgusal bir örnek ziyaret noktası.', de: 'Ein fiktiver Beispielort für einen kurzen Spaziergang nach dem Essen.' } }),
  example('demo-culture', 38.418, 27.127, { name: 'Örnek Kültür Noktası', kind: 'sight', sightCategory: 'culture' }),
];
