import { amenityKeys, categories, diets, emptyFilters, type Filters, type Sort } from './types.ts';

// Discovery state <-> URL query, so web links, reload and back keep search, filters, sort and view.
export type DiscoveryState = { filters: Filters; sort: Sort; mode: 'list' | 'map' };
export type DiscoveryParams = { q?: string; type?: string; price?: string; diet?: string; amenity?: string; sort?: string; view?: string };
export const defaultDiscovery: DiscoveryState = { filters: emptyFilters, sort: 'popular', mode: 'list' };
const sorts: readonly Sort[] = ['popular', 'nearest', 'priceAsc', 'priceDesc', 'oldest', 'newest'];

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}
function pick<T extends string | number>(raw: string | string[] | undefined, allowed: readonly T[], parse: (s: string) => T = s => s as T): T[] {
  const values = first(raw).split(',').map(s => parse(s.trim()));
  return allowed.filter(value => values.includes(value));
}
const list = (values: readonly (string | number)[]) => values.length ? values.join(',') : undefined;

export function encodeDiscovery({ filters, sort, mode }: DiscoveryState): DiscoveryParams {
  return {
    q: filters.query.trim() || undefined, type: list(filters.categories), price: list(filters.prices), diet: list(filters.diets), amenity: list(filters.amenities),
    sort: sort === defaultDiscovery.sort ? undefined : sort, view: mode === 'map' ? 'map' : undefined,
  };
}
export function decodeDiscovery(params: Record<string, string | string[] | undefined>): DiscoveryState {
  const sort = first(params.sort) as Sort;
  return {
    filters: { ...emptyFilters, query: first(params.q).slice(0, 120), categories: pick(params.type, categories), prices: pick(params.price, [1, 2, 3, 4], Number), diets: pick(params.diet, diets), amenities: pick(params.amenity, amenityKeys) },
    sort: sorts.includes(sort) ? sort : defaultDiscovery.sort, mode: first(params.view) === 'map' ? 'map' : 'list',
  };
}
