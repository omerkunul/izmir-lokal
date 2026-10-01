import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { makeServer } from './app.ts';

if (process.env.NODE_ENV === 'production') throw new Error('The local development API is disabled in production. Use Supabase.');
mkdirSync('.local', { recursive: true });
const passwordPath = '.local/admin-password';
if (!existsSync(passwordPath)) writeFileSync(passwordPath, randomBytes(18).toString('base64url'), { mode: 0o600 });
const password = process.env.LOCAL_ADMIN_PASSWORD ?? readFileSync(passwordPath, 'utf8').trim();
makeServer({ databasePath: '.local/venues.sqlite', password, uploadDir: '.local/uploads' }).listen(Number(process.env.LOCAL_API_PORT ?? 8787), process.env.LOCAL_API_HOST ?? '127.0.0.1', () => {
  console.log('Local development API: http://127.0.0.1:8787');
  console.log('Admin password is stored in .local/admin-password (never in the app bundle).');
});
