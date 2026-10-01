import type { Coordinate, Filters, Sort, Venue } from './types.ts';
export function normalize(text: string): string {
  return text.replace(/ı/g, 'i').replace(/İ/g, 'I').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}
export function distanceMeters(a: Coordinate, b: Coordinate): number {
  const rad = Math.PI / 180;
  const deltaLat = (b.latitude - a.latitude) * rad;
  const deltaLon = (b.longitude - a.longitude) * rad;
  const h = Math.sin(deltaLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(deltaLon / 2) ** 2;
  return 6371008.8 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}
export function selectRestaurants(places: Venue[], filters: Filters, sort: Sort, origin?: Coordinate): Venue[] {
  const query = normalize(filters.query);
  const restaurantFilters = filters.categories.length + filters.prices.length + filters.diets.length + filters.amenities.length > 0;
  const results = places.filter(v => (v.kind === 'restaurant' || (filters.favoritesOnly && !restaurantFilters)) && v.status === 'published'
    && (!query || normalize([v.name, v.district, v.address, v.description.tr, v.description.de, v.specialty.tr, v.specialty.de].join(' ')).includes(query))
    && (!filters.categories.length || filters.categories.includes(v.category))
    && (!filters.prices.length || filters.prices.includes(v.price))
    && filters.diets.every(diet => v.diets.includes(diet))
    && filters.amenities.every(key => v.amenities[key] === 'yes')
    && (!filters.favoritesOnly || (filters.favoriteIds ?? []).includes(v.id)));
  return results.sort((a, b) => {
    let delta = 0;
    if (sort === 'nearest' && origin) delta = (a.coordinates ? distanceMeters(origin, a.coordinates) : Infinity) - (b.coordinates ? distanceMeters(origin, b.coordinates) : Infinity);
    else if (sort === 'priceAsc') delta = a.price - b.price;
    else if (sort === 'priceDesc') delta = b.price - a.price;
    else if (sort === 'oldest' || sort === 'newest') {
      if (a.openingYear === null) return b.openingYear === null ? a.name.localeCompare(b.name) : 1;
      if (b.openingYear === null) return -1;
      delta = sort === 'oldest' ? a.openingYear - b.openingYear : b.openingYear - a.openingYear;
    } else delta = b.popularity - a.popularity;
    return (Number.isNaN(delta) ? 0 : delta) || a.name.localeCompare(b.name);
  });
}
export function nearbySights(restaurant: Venue, places: Venue[], radius: number): (Venue & { distance: number })[] {
  if (!restaurant.coordinates || !Number.isFinite(radius) || radius < 0) return [];
  return places.filter(v => v.kind === 'sight' && v.status === 'published' && v.coordinates)
    .map(v => ({ ...v, distance: distanceMeters(restaurant.coordinates!, v.coordinates!) }))
    .filter(v => v.distance <= radius).sort((a, b) => a.distance - b.distance);
}
