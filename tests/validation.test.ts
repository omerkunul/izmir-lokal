import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateVenue } from '../src/domain/validation.ts';
import { venue } from './fixtures.ts';
test('publishing blocks missing translations, unverified or out-of-Izmir coordinates', () => {
  assert.deepEqual(validateVenue(venue(), true), []);
  assert.ok(validateVenue(venue({ description: { tr: 'Metin', de: '' } }), true).includes('translationsRequired'));
  assert.ok(validateVenue(venue({ verification: { status: 'pending' } }), true).includes('verificationRequired'));
  assert.ok(validateVenue(venue({ coordinates: { latitude: 41, longitude: 29 } }), true).includes('outsideIzmir'));
});
test('drafts allow incomplete content but reject malformed numbers, tags and asset URLs', () => {
  assert.ok(validateVenue(venue({ price: 5 })).includes('invalidPrice'));
  assert.ok(validateVenue(venue({ openingYear: 3000 })).includes('invalidYear'));
  assert.ok(validateVenue(venue({ photos: ['javascript:alert(1)'] })).includes('invalidPhoto'));
  assert.ok(validateVenue(null).includes('invalidVenue'));
});
test('optional editorial notes must support both languages when supplied', () => {
  assert.ok(validateVenue(venue({ parkingNotes: { tr: 'Ücretli', de: '' } }), true).includes('translationsRequired'));
});
