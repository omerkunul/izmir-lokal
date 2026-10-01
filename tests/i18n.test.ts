import { test } from 'node:test';
import assert from 'node:assert/strict';
import { messages, translate, formatDistance, errorMessage } from '../src/i18n/messages.ts';
test('both languages include every UI and validation message without missing placeholders', () => {
  for (const [key, pair] of Object.entries(messages)) {
    assert.ok(pair.tr.trim(), `${key}: tr`); assert.ok(pair.de.trim(), `${key}: de`);
    assert.deepEqual(pair.tr.match(/\{\w+\}/g) ?? [], pair.de.match(/\{\w+\}/g) ?? [], key);
  }
  assert.equal(translate('results', 'tr', { count: 2 }), '2 mekan');
  assert.equal(translate('results', 'de', { count: 2 }), '2 Orte');
  assert.equal(formatDistance(1250, 'de'), '1,3 km');
  assert.equal(formatDistance(120, 'tr'), '120 m');
  assert.equal(errorMessage('unrecognized', 'de'), messages.error.de);
});
