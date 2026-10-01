import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { venue } from './fixtures.ts';

async function database() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.auth_uid', true),'')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id text,bucket_id text);
    alter table storage.objects enable row level security;
    insert into auth.users values ('00000000-0000-0000-0000-000000000001');
  `);
  await db.exec(readFileSync(new URL('../supabase/migrations/202610010001_catalog.sql', import.meta.url), 'utf8'));
  await db.exec(`insert into public.admin_users values ('00000000-0000-0000-0000-000000000001')`);
  return db;
}
function payload() { const { id, status, verification, coordinates, updatedAt, ...data } = venue(); return data; }

test('Postgres rejects malformed numeric and structured catalog fields before they can publish', async () => {
  const db = await database();
  try {
    const invalid: Record<string, unknown>[] = [
      { price: 1.5 }, { price: null }, { popularity: null }, { openingYear: 1499 }, { openingYear: new Date().getFullYear() + 1 },
      { openingYear: 2000.5 }, { category: 'invalid' }, { sightCategory: 'invalid' }, { diets: 'vegan' },
      { diets: ['invalid'] }, { amenities: {} }, { photos: ['javascript:alert(1)'] }, { photos: null },
    ];
    for (const [index, change] of invalid.entries()) {
      await assert.rejects(db.query(`insert into venues(id,payload,status,verification,coordinates) values ($1,$2,'published','{"status":"verified"}','{"latitude":38.42,"longitude":27.13}')`, [`invalid-${index}`, JSON.stringify({ ...payload(), ...change })]), JSON.stringify(change));
    }
    const missing = payload() as Record<string, unknown>; delete missing.price;
    await assert.rejects(db.query(`insert into venues(id,payload) values ('missing',$1)`, [JSON.stringify(missing)]));
    await db.query(`insert into venues(id,payload,status,verification,coordinates) values ('valid',$1,'published','{"status":"verified"}','{"latitude":38.42,"longitude":27.13}')`, [JSON.stringify(payload())]);
    await assert.rejects(db.query(`update venues set payload=$1 where id='valid'`, [JSON.stringify({ ...payload(), description: { tr: 'Metin', de: '' } })]), /translationsRequired/);
  } finally { await db.close(); }
});

test('Postgres RLS allows published reads and only verified admin membership to write', async () => {
  const db = await database();
  try {
    await db.query(`insert into venues(id,payload,status,verification,coordinates) values ('public',$1,'published','{"status":"verified"}','{"latitude":38.42,"longitude":27.13}'),('draft',$1,'draft','{"status":"pending"}',null)`, [JSON.stringify(payload())]);
    await db.exec('set role anon');
    assert.deepEqual((await db.query<{ id: string }>('select id from venues')).rows.map(v => v.id), ['public']);
    await assert.rejects(db.query(`insert into venues(id,payload) values ('denied',$1)`, [JSON.stringify(payload())]), /permission denied/);
    await db.exec('reset role; set role authenticated');
    await assert.rejects(db.query(`insert into venues(id,payload) values ('denied',$1)`, [JSON.stringify(payload())]), /row-level security/);
    await db.exec(`select set_config('test.auth_uid','00000000-0000-0000-0000-000000000001',false)`);
    await db.query(`insert into venues(id,payload) values ('admin',$1)`, [JSON.stringify(payload())]);
    assert.equal((await db.query('select id from venues')).rows.length, 3);
    await assert.rejects(db.exec(`update venues set verification='{"status":"verified"}' where id='admin'`), /permission denied/);
    await assert.rejects(db.exec(`update venues set status='published' where id='admin'`), /verificationRequired/);
  } finally { await db.close(); }
});
