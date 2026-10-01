import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeDiscovery, encodeDiscovery, defaultDiscovery } from '../src/domain/query.ts';
import { emptyFilters } from '../src/domain/types.ts';

test('default discovery state encodes to no parameters', () => {
  assert.deepEqual(encodeDiscovery(defaultDiscovery), { q: undefined, type: undefined, price: undefined, diet: undefined, amenity: undefined, sort: undefined, view: undefined });
  assert.deepEqual(decodeDiscovery({}), defaultDiscovery);
});
test('filters, sort and view survive an encode/decode round trip', () => {
  const state = { filters: { ...emptyFilters, query: 'balık çorbası', categories: ['lokanta', 'seafood'] as const, prices: [1, 3], diets: ['vegan'] as const, amenities: ['smokeFree', 'wifi'] as const }, sort: 'priceAsc' as const, mode: 'map' as const };
  const encoded = encodeDiscovery({ ...state, filters: { ...state.filters, categories: [...state.filters.categories], diets: [...state.filters.diets], amenities: [...state.filters.amenities] } });
  assert.deepEqual(encoded, { q: 'balık çorbası', type: 'lokanta,seafood', price: '1,3', diet: 'vegan', amenity: 'smokeFree,wifi', sort: 'priceAsc', view: 'map' });
  const decoded = decodeDiscovery(encoded);
  assert.deepEqual(decoded.filters.categories, ['lokanta', 'seafood']);
  assert.deepEqual(decoded.filters.prices, [1, 3]);
  assert.equal(decoded.filters.query, 'balık çorbası');
  assert.equal(decoded.sort, 'priceAsc');
  assert.equal(decoded.mode, 'map');
});
test('unknown, duplicate or malformed values from a shared link are dropped', () => {
  const decoded = decodeDiscovery({ type: 'lokanta,<script>,lokanta', price: '0,2,9,x,2', diet: 'vegan,meat', amenity: 'wifi,__proto__', sort: 'random', view: 'satellite', q: ['a', 'b'] });
  assert.deepEqual(decoded.filters.categories, ['lokanta']);
  assert.deepEqual(decoded.filters.prices, [2]);
  assert.deepEqual(decoded.filters.diets, ['vegan']);
  assert.deepEqual(decoded.filters.amenities, ['wifi']);
  assert.equal(decoded.sort, 'popular');
  assert.equal(decoded.mode, 'list');
  assert.equal(decoded.filters.query, 'a');
});
test('very long search text is truncated', () => {
  assert.equal(decodeDiscovery({ q: 'x'.repeat(500) }).filters.query.length, 120);
});
