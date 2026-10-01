import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceMeters, nearbySights, selectRestaurants } from '../src/domain/discovery.ts';
import { emptyFilters } from '../src/domain/types.ts';
import { venue } from './fixtures.ts';

test('combines price, diet, category and positive amenities without treating unknown as yes', () => {
  const places = [venue(), venue({ id: 'b', price: 3 }), venue({ id: 'c', diets: [] }), venue({ id: 'd', category: 'buffet' }), venue({ id: 'e', amenities: { ...venue().amenities, smokeFree: 'unknown' } })];
  assert.deepEqual(selectRestaurants(places, { ...emptyFilters, categories: ['lokanta'], prices: [2], diets: ['vegetarian'], amenities: ['smokeFree'] }, 'popular').map(v => v.id), ['a']);
});
test('never exposes drafts or sights in restaurant discovery', () => {
  assert.deepEqual(selectRestaurants([venue(), venue({ id: 'b', status: 'draft' }), venue({ id: 'c', kind: 'sight' })], emptyFilters, 'popular').map(v => v.id), ['a']);
});
test('search handles Turkish I and searches both translated descriptions', () => {
  assert.equal(selectRestaurants([venue({ name: 'İZMİR', description: { tr: 'Ege lezzeti', de: 'Hausmannskost' } })], { ...emptyFilters, query: 'izmir' }, 'popular').length, 1);
  assert.equal(selectRestaurants([venue({ description: { tr: 'Ege lezzeti', de: 'Hausmannskost' } })], { ...emptyFilters, query: 'hausmann' }, 'popular').length, 1);
});
test('oldest and newest put unknown opening dates last', () => {
  const places = [venue({ id: 'unknown', openingYear: null }), venue({ id: 'old', openingYear: 1920 }), venue({ id: 'new', openingYear: 2020 })];
  assert.deepEqual(selectRestaurants(places, emptyFilters, 'oldest').map(v => v.id), ['old', 'new', 'unknown']);
  assert.deepEqual(selectRestaurants(places, emptyFilters, 'newest').map(v => v.id), ['new', 'old', 'unknown']);
});
test('nearest without an origin falls back to editorial popularity', () => {
  assert.deepEqual(selectRestaurants([venue({ id: 'low', popularity: 10 }), venue({ id: 'high', popularity: 90 })], emptyFilters, 'nearest').map(v => v.id), ['high', 'low']);
});
test('great-circle calculation and nearby radius exclude out-of-range and unpublished sights', () => {
  const restaurant = venue();
  const close = venue({ id: 'near', kind: 'sight', coordinates: { latitude: 38.421, longitude: 27.13 } });
  assert.ok(distanceMeters(restaurant.coordinates!, close.coordinates!) > 111 && distanceMeters(restaurant.coordinates!, close.coordinates!) < 112);
  assert.deepEqual(nearbySights(restaurant, [close, venue({ id: 'far', kind: 'sight', coordinates: { latitude: 38.44, longitude: 27.13 } }), venue({ id: 'draft', kind: 'sight', status: 'draft' })], 250).map(v => v.id), ['near']);
});
test('favorites only excludes all records when the favorite set is empty', () => {
  assert.deepEqual(selectRestaurants([venue()], { ...emptyFilters, favoritesOnly: true, favoriteIds: [] }, 'popular'), []);
});
test('favorites include published sights and restaurants, and restaurant filters exclude sights', () => {
  const places = [venue(), venue({ id: 's', kind: 'sight' }), venue({ id: 'd', kind: 'sight', status: 'draft' })];
  const filters = { ...emptyFilters, favoritesOnly: true, favoriteIds: ['a', 's', 'd'] };
  assert.deepEqual(selectRestaurants(places, filters, 'popular').map(v => v.id).sort(), ['a', 's']);
  assert.deepEqual(selectRestaurants(places, { ...filters, prices: [2] }, 'popular').map(v => v.id), ['a']);
});
