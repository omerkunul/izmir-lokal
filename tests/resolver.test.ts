import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveProviderLink } from '../src/domain/resolver.ts';

test('redirect resolution never requests a host outside the provider allowlist', async () => {
  const requested: string[] = [];
  const fetcher = (async (url: string | URL | Request, init?: RequestInit) => {
    requested.push(String(url)); assert.equal(init?.redirect, 'manual');
    return new Response('', { status: 302, headers: { Location: 'http://127.0.0.1/private' } });
  }) as typeof fetch;
  await assert.rejects(resolveProviderLink('https://maps.app.goo.gl/example', 'google', undefined, fetcher), /invalidLink/);
  assert.deepEqual(requested, ['https://maps.app.goo.gl/example']);
});
test('supported provider redirects resolve explicit targets, while loops are bounded', async () => {
  let count = 0;
  const redirect = (async () => { count++; return new Response('', { status: 302, headers: { Location: 'https://www.google.com/maps/dir/?api=1&destination=38.42,27.13' } }); }) as typeof fetch;
  assert.equal((await resolveProviderLink('https://maps.app.goo.gl/example', 'google', undefined, redirect)).latitude, 38.42);
  assert.equal(count, 1);
  count = 0;
  const loop = (async () => { count++; return new Response('', { status: 302, headers: { Location: 'https://maps.app.goo.gl/loop' } }); }) as typeof fetch;
  await assert.rejects(resolveProviderLink('https://maps.app.goo.gl/loop', 'google', undefined, loop), /unsupportedLink/);
  assert.equal(count, 6);
});
