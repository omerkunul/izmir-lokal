import { createServer, type IncomingMessage } from 'node:http';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openStore } from './store.ts';
import { validateVenue } from '../src/domain/validation.ts';
import { verifyLinks } from '../src/domain/resolver.ts';
import type { Venue } from '../src/domain/types.ts';

async function readBody(req: IncomingMessage, limit = 128 * 1024): Promise<Buffer> {
  const chunks: Buffer[] = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > limit) throw new Error('bodyTooLarge'); chunks.push(Buffer.from(chunk)); }
  return Buffer.concat(chunks);
}
function nextTimestamp(previous?: string): string {
  return new Date(Math.max(Date.now(), (Date.parse(previous ?? '') || 0) + 1)).toISOString();
}
export function makeServer(options: { databasePath: string; password: string; uploadDir?: string; verify?: typeof verifyLinks }) {
  const store = openStore(options.databasePath);
  const salt = randomBytes(16); const passwordHash = scryptSync(options.password, salt, 64);
  const sessions = new Map<string, number>();
  const attempts = new Map<string, { count: number; since: number }>();
  const uploadDir = options.uploadDir ?? join(options.databasePath, '..', 'uploads'); mkdirSync(uploadDir, { recursive: true });
  const server = createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff');
    const origin = req.headers.origin;
    const allowedOrigins = (process.env.LOCAL_WEB_ORIGINS ?? 'http://localhost:8081,http://127.0.0.1:8081,http://localhost:8082,http://127.0.0.1:8082').split(',');
    const send = (status: number, data: unknown) => { res.writeHead(status); res.end(JSON.stringify(data)); };
    if (origin && !allowedOrigins.includes(origin)) return send(403, { error: 'unauthorized' });
    if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Access-Control-Allow-Credentials', 'true'); res.setHeader('Vary', 'Origin'); }
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    const token = req.headers.authorization?.replace(/^Bearer /, '') ?? req.headers.cookie?.match(/(?:^|; )lokal_session=([^;]+)/)?.[1];
    const authorized = Boolean(token && (sessions.get(token) ?? 0) > Date.now());
    try {
      if (path === '/api/auth/login' && req.method === 'POST') {
        const ip = req.socket.remoteAddress ?? 'unknown';
        let count = attempts.get(ip);
        if (!count || Date.now() - count.since > 60000) { count = { count: 0, since: Date.now() }; attempts.set(ip, count); }
        if (++count.count > 10) return send(429, { error: 'tooManyAttempts' });
        const body = JSON.parse((await readBody(req)).toString()) as { password?: string };
        const provided = typeof body.password === 'string' && body.password.length < 256 ? scryptSync(body.password, salt, 64) : Buffer.alloc(64);
        if (!timingSafeEqual(passwordHash, provided)) return send(401, { error: 'invalidCredentials' });
        const session = randomBytes(32).toString('hex'); sessions.set(session, Date.now() + 8 * 3600000);
        res.setHeader('Set-Cookie', `lokal_session=${session}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);
        return send(200, { token: session });
      }
      if (path === '/api/auth/session') return send(200, { admin: authorized });
      if (path === '/api/auth/logout' && req.method === 'POST') { if (token) sessions.delete(token); res.setHeader('Set-Cookie', 'lokal_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'); return send(200, {}); }
      if (path === '/api/venues' && req.method === 'GET') return send(200, store.all().filter(v => v.status === 'published'));
      if (path.startsWith('/uploads/') && req.method === 'GET') {
        const filename = path.slice('/uploads/'.length);
        if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(filename)) return send(404, { error: 'notFound' });
        try { const file = readFileSync(join(uploadDir, filename)); res.setHeader('Content-Type', filename.endsWith('png') ? 'image/png' : filename.endsWith('webp') ? 'image/webp' : 'image/jpeg'); res.writeHead(200); return res.end(file); } catch { return send(404, { error: 'notFound' }); }
      }
      if (path.startsWith('/api/admin/')) {
        if (!authorized) return send(401, { error: 'unauthorized' });
        if (path === '/api/admin/venues' && req.method === 'GET') return send(200, store.all());
        if (path === '/api/admin/upload' && req.method === 'POST') {
          const file = await readBody(req, 10 * 1024 * 1024);
          const ext = file.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'png' : file[0] === 255 && file[1] === 216 && file[2] === 255 ? 'jpg' : file.subarray(0, 4).toString() === 'RIFF' && file.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null;
          if (!ext) return send(422, { error: 'invalidPhoto' });
          const filename = `${randomUUID()}.${ext}`; writeFileSync(join(uploadDir, filename), file);
          return send(200, { url: `/uploads/${filename}` });
        }
        if (path === '/api/admin/venues' && req.method === 'POST') {
          const input = JSON.parse((await readBody(req)).toString()) as Venue;
          const previous = typeof input.id === 'string' ? store.get(input.id) : undefined;
          const unchanged = previous?.googleUrl === input.googleUrl && previous?.moovitUrl === input.moovitUrl;
          const v: Venue = { ...input, verification: unchanged ? previous!.verification : { status: 'pending' }, coordinates: unchanged ? previous?.coordinates : undefined, updatedAt: nextTimestamp(previous?.updatedAt) };
          const errors = validateVenue(v, v.status === 'published');
          if (errors.length) return send(422, { error: errors[0], errors });
          store.save(v); return send(200, v);
        }
        const verify = path.match(/^\/api\/admin\/venues\/([^/]+)\/verify$/);
        if (verify && req.method === 'POST') {
          const v = store.get(decodeURIComponent(verify[1])); if (!v) return send(404, { error: 'notFound' });
          const result = await (options.verify ?? verifyLinks)(v.googleUrl, v.moovitUrl, process.env.GOOGLE_PLACES_API_KEY);
          const current = store.get(v.id);
          if (!current || current.updatedAt !== v.updatedAt) return send(409, { error: 'editConflict' });
          const next: Venue = { ...v, updatedAt: nextTimestamp(v.updatedAt), verification: result, coordinates: result.status === 'verified' && result.google ? { latitude: result.google.latitude, longitude: result.google.longitude } : undefined };
          if (next.status === 'published' && validateVenue(next, true).length) next.status = 'draft';
          store.save(next); return send(200, next);
        }
        const item = path.match(/^\/api\/admin\/venues\/([^/]+)$/);
        if (item && req.method === 'DELETE') { store.delete(decodeURIComponent(item[1])); return send(200, {}); }
      }
      return send(404, { error: 'notFound' });
    } catch (error) { const code = (error as Error).message; return send(code === 'bodyTooLarge' ? 413 : 400, { error: code === 'bodyTooLarge' ? code : 'invalidVenue' }); }
  });
  server.on('close', () => store.close());
  return server;
}
