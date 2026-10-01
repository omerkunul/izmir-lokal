import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareDestinations, isProviderUrl, navigationUrl, resolveDirectLink } from '../src/domain/links.ts';

const googleUrl = 'https://www.google.com/maps/dir/?api=1&destination=38.42%2C27.13';
const moovitUrl = 'moovit://directions?dest_lat=38.42005&dest_lon=27.13005&dest_name=Test';
test('rejects non-Maps pages and coordinates hidden in unrelated components', () => {
  for (const value of [
    'https://www.google.com/search?q=Different+Shop&note=!3d38.42!4d27.13',
    'https://www.google.com/maps/place/Different+Shop?note=!3d38.42!4d27.13',
    'https://www.google.com/maps/place/Different+Shop#!3d38.42!4d27.13',
  ]) assert.throws(() => resolveDirectLink(value, 'google'), /invalidLink|unsupportedLink/);
  const named = resolveDirectLink('https://www.google.com/maps/search/?api=1&query=Different+Shop&data=!3d38.42!4d27.13', 'google');
  assert.equal(named.name, 'Different Shop');
  assert.equal(compareDestinations(named, resolveDirectLink(moovitUrl, 'moovit')).status, 'conflict');
});
test('extracts destination rather than viewport center', () => {
  const d = resolveDirectLink('https://www.google.com/maps/place/Test/@40.1,30.1,17z/data=!3m1!4b1!4m2!3d38.42!4d27.13', 'google');
  assert.equal(d.latitude, 38.42); assert.equal(d.longitude, 27.13);
  assert.throws(() => resolveDirectLink('https://www.google.com/maps/@38.42,27.13,17z', 'google'), /unsupportedLink/);
});
test('recognizes explicit Google and Moovit targets', () => {
  assert.equal(resolveDirectLink(googleUrl, 'google').latitude, 38.42);
  assert.equal(resolveDirectLink(moovitUrl, 'moovit').longitude, 27.13005);
});
test('validates exact provider hosts, HTTPS and coordinate ranges', () => {
  assert.equal(isProviderUrl('https://maps.app.goo.gl/test', 'google'), true);
  for (const url of ['https://www.google.com.evil.test/maps', 'http://www.google.com/maps', 'https://google.com@localhost/maps', 'file:///etc/passwd']) assert.equal(isProviderUrl(url, 'google'), false);
  assert.throws(() => resolveDirectLink('moovit://directions?dest_lat=91&dest_lon=27', 'moovit'), /invalidCoordinates/);
});
test('nearby targets match but conflicting destination names fail even at the same coordinates', () => {
  const google = { ...resolveDirectLink(googleUrl, 'google'), name: 'Test' };
  const moovit = resolveDirectLink(moovitUrl, 'moovit');
  assert.equal(compareDestinations(google, moovit).status, 'verified');
  assert.equal(compareDestinations(google, { ...moovit, name: 'Other shop' }).status, 'conflict');
  assert.equal(compareDestinations(google, { ...moovit, latitude: 38.43 }).status, 'conflict');
});
test('generates provider directions with precise target, optional origin, transit and native schemes', () => {
  const google = resolveDirectLink(googleUrl, 'google');
  const moovit = resolveDirectLink(moovitUrl, 'moovit');
  const url = new URL(navigationUrl('google', google, { latitude: 38.4, longitude: 27.1 }, 'web'));
  assert.equal(url.searchParams.get('travelmode'), 'transit');
  assert.equal(url.searchParams.get('destination'), '38.42,27.13');
  assert.equal(url.searchParams.get('origin'), '38.4,27.1');
  assert.ok(navigationUrl('google', google, undefined, 'ios').startsWith('comgooglemaps://'));
  const m = new URL(navigationUrl('moovit', moovit, undefined, 'android'));
  assert.equal(m.searchParams.get('auto_run'), 'true');
  assert.equal(m.searchParams.get('dest_lat'), '38.42005');
  assert.equal(m.searchParams.has('orig_lat'), false);
});
