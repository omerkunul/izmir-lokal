import { amenityKeys, categories, diets, type Venue } from './types.ts';
import { isProviderUrl, validCoordinate } from './links.ts';
export function validateVenue(value: unknown, publish = false): string[] {
  if (!value || typeof value !== 'object') return ['invalidVenue'];
  const v = value as Venue;
  const errors: string[] = [];
  if (!['restaurant', 'sight'].includes(v.kind) || !['draft', 'published', 'archived'].includes(v.status)) errors.push('invalidVenue');
  if (![v.id, v.name, v.address, v.district, v.googleUrl, v.moovitUrl].every(x => typeof x === 'string' && x.length <= 2048)) errors.push('invalidVenue');
  if (!Number.isInteger(v.price) || v.price < 1 || v.price > 4) errors.push('invalidPrice');
  if (v.openingYear !== null && (!Number.isInteger(v.openingYear) || v.openingYear < 1500 || v.openingYear > new Date().getFullYear())) errors.push('invalidYear');
  if (!Number.isFinite(v.popularity) || v.popularity < 0 || v.popularity > 100) errors.push('invalidPopularity');
  if (!categories.includes(v.category) || !Array.isArray(v.diets) || v.diets.some(d => !diets.includes(d))) errors.push('invalidVenue');
  if (!['culture', 'nature', 'history', 'shopping'].includes(v.sightCategory) || typeof v.id !== 'string' || v.id.length > 128) errors.push('invalidVenue');
  if (!v.amenities || amenityKeys.some(key => !['yes', 'no', 'unknown'].includes(v.amenities[key]))) errors.push('invalidVenue');
  if (!['private', 'nearby', 'street', 'none', 'unknown'].includes(v.parking)) errors.push('invalidVenue');
  if (!Array.isArray(v.photos) || v.photos.length > 8 || v.photos.some(url => {
    try { const u = new URL(url); return !['https:', 'http:'].includes(u.protocol) || (u.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(u.hostname)); } catch { return true; }
  })) errors.push('invalidPhoto');
  const fields = ['description', 'specialty', 'hours', 'parkingNotes', 'accessNotes'] as const;
  for (const field of fields) {
    const text = v[field];
    if (!text || typeof text.tr !== 'string' || typeof text.de !== 'string' || text.tr.length > 10000 || text.de.length > 10000) { errors.push('invalidVenue'); continue; }
    const required = publish && (field === 'description' || (v.kind === 'restaurant' && (field === 'specialty' || field === 'hours')));
    if (publish && ((required && (!text.tr.trim() || !text.de.trim())) || Boolean(text.tr.trim()) !== Boolean(text.de.trim()))) errors.push('translationsRequired');
  }
  if (publish) {
    if (!v.name?.trim() || !v.address?.trim() || !v.district?.trim() || !v.id?.trim()) errors.push('requiredFields');
    if (!isProviderUrl(v.googleUrl, 'google') || !isProviderUrl(v.moovitUrl, 'moovit')) errors.push('invalidLink');
    if (v.verification?.status !== 'verified') errors.push('verificationRequired');
    if (!v.coordinates || !validCoordinate(v.coordinates)) errors.push('invalidCoordinates');
    else if (v.coordinates.latitude < 37.8 || v.coordinates.latitude > 39.5 || v.coordinates.longitude < 26 || v.coordinates.longitude > 28.65) errors.push('outsideIzmir');
  }
  return [...new Set(errors)];
}
export function newVenue(): Venue {
  const bilingual = () => ({ tr: '', de: '' });
  return { id: '', kind: 'restaurant', name: '', district: '', address: '', description: bilingual(), specialty: bilingual(), hours: bilingual(), parkingNotes: bilingual(), accessNotes: bilingual(), category: 'lokanta', sightCategory: 'culture', price: 1, openingYear: null, popularity: 50, diets: [], amenities: Object.fromEntries(amenityKeys.map(key => [key, 'unknown'])) as Venue['amenities'], parking: 'unknown', photos: [], googleUrl: '', moovitUrl: '', status: 'draft', verification: { status: 'pending' } };
}
