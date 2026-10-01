import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeServer } from '../server/app.ts';
import { venue } from './fixtures.ts';
import type { Verification } from '../src/domain/types.ts';
test('verification never overwrites concurrent edits or resurrects deleted records', { timeout: 3000 }, async () => {
  const folder = mkdtempSync(join(tmpdir(), 'lokal-concurrency-'));
  let started!: () => void, finish!: (value: Verification) => void;
  let waiting = new Promise<void>(resolve => { started = resolve; });
  let pending = new Promise<Verification>(resolve => { finish = resolve; });
  const server = makeServer({ databasePath: join(folder, 'test.sqlite'), password: 'test-password', verify: async () => { started(); return pending; } });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  let token = '';
  const request = (path: string, method = 'GET', body?: unknown) => fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Connection: 'close', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
  try {
    token = ((await (await request('/api/auth/login', 'POST', { password: 'test-password' })).json()) as { token: string }).token;
    const input = venue({ status: 'draft' });
    await request('/api/admin/venues', 'POST', input);
    const verification = request('/api/admin/venues/a/verify', 'POST', {});
    await waiting;
    await request('/api/admin/venues', 'POST', { ...input, name: 'New edit' });
    finish({ status: 'unresolved' });
    assert.equal((await verification).status, 409);
    assert.equal(((await (await request('/api/admin/venues')).json()) as { name: string }[])[0].name, 'New edit');
    waiting = new Promise<void>(resolve => { started = resolve; });
    pending = new Promise<Verification>(resolve => { finish = resolve; });
    const secondVerification = request('/api/admin/venues/a/verify', 'POST', {});
    await waiting;
    await request('/api/admin/venues/a', 'DELETE');
    finish({ status: 'unresolved' });
    assert.equal((await secondVerification).status, 409);
    assert.deepEqual(await (await request('/api/admin/venues')).json(), []);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    rmSync(folder, { recursive: true, force: true });
  }
});
test('real API enforces admin authentication, automatic verification, persistence and publish rules', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'lokal-test-'));
  const databasePath = join(folder, 'test.sqlite');
  const password = 'test-only-long-password';
  let server = makeServer({ databasePath, password });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as { port: number }).port;
  const base = `http://127.0.0.1:${port}`;
  const request = (path: string, method = 'GET', body?: unknown, token?: string) => fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Connection: 'close', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  try {
    assert.equal((await request('/api/admin/venues', 'POST', venue())).status, 401);
    assert.equal((await request('/api/auth/login', 'POST', { password: 'wrong' })).status, 401);
    const login = await request('/api/auth/login', 'POST', { password });
    assert.equal(login.status, 200);
    const { token } = await login.json() as { token: string };
    const forged = venue({ verification: { status: 'verified' }, status: 'published' });
    assert.equal((await request('/api/admin/venues', 'POST', forged, token)).status, 422);
    assert.equal((await request('/api/admin/venues', 'POST', { ...forged, status: 'draft' }, token)).status, 200);
    assert.deepEqual(await (await request('/api/venues')).json(), []);
    assert.equal((await request('/api/admin/venues/a/verify', 'POST', {}, token)).status, 200);
    assert.equal((await request('/api/admin/venues', 'POST', { ...forged, status: 'published' }, token)).status, 200);
    const publicPlaces = await (await request('/api/venues')).json() as { id: string }[];
    assert.deepEqual(publicPlaces.map(v => v.id), ['a']);
    assert.equal((await request('/api/admin/venues', 'POST', { ...forged, description: { tr: 'Metin', de: '' } }, token)).status, 422);
    await new Promise<void>(resolve => server.close(() => resolve()));
    server = makeServer({ databasePath, password });
    await new Promise<void>(resolve => server.listen(port, '127.0.0.1', resolve));
    assert.equal((await (await request('/api/venues')).json() as unknown[]).length, 1);
    assert.equal((await request('/api/admin/venues/a', 'DELETE', undefined, token)).status, 401);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    rmSync(folder, { recursive: true, force: true });
  }
});
