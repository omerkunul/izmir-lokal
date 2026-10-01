import { createClient } from 'npm:@supabase/supabase-js@2';
import { verifyLinks } from '../../../src/domain/resolver.ts';
import { validateVenue } from '../../../src/domain/validation.ts';

Deno.serve(async (req: Request) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,x-client-info,apikey,content-type', 'Content-Type': 'application/json' };
  const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: cors });
  if (req.method === 'OPTIONS') return new Response('', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'invalidVenue' }, 405);
  const authorization = req.headers.get('Authorization'); if (!authorization) return reply({ error: 'unauthorized' }, 401);
  const scoped = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authorization } } });
  const { data: auth, error: authError } = await scoped.auth.getUser(); if (authError || !auth.user) return reply({ error: 'unauthorized' }, 401);
  const { data: admin } = await scoped.from('admin_users').select('id').eq('id', auth.user.id).maybeSingle(); if (!admin) return reply({ error: 'unauthorized' }, 403);
  try {
    const { id } = await req.json(); if (typeof id !== 'string' || id.length > 128) return reply({ error: 'invalidVenue' }, 422);
    const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: row } = await service.from('venues').select('*').eq('id', id).single(); if (!row) return reply({ error: 'notFound' }, 404);
    const verification = await verifyLinks(row.payload.googleUrl, row.payload.moovitUrl, Deno.env.get('GOOGLE_PLACES_API_KEY'));
    const coordinates = verification.status === 'verified' && verification.google ? { latitude: verification.google.latitude, longitude: verification.google.longitude } : null;
    const candidate = { ...row.payload, id: row.id, status: row.status, verification, coordinates };
    const status = row.status === 'published' && validateVenue(candidate, true).length ? 'draft' : row.status;
    const { data, error } = await service.from('venues').update({ verification, coordinates, status }).eq('id', id).eq('updated_at', row.updated_at).select().single();
    if (error) return reply({ error: 'editConflict' }, 409);
    return reply(data);
  } catch { return reply({ error: 'providerUnavailable' }, 503); }
});
