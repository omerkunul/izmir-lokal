import { DatabaseSync } from 'node:sqlite';
import type { Venue } from '../src/domain/types.ts';
export function openStore(path: string) {
  const database = new DatabaseSync(path);
  database.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS venues (id TEXT PRIMARY KEY, payload TEXT NOT NULL)');
  return {
    all: (): Venue[] => database.prepare('SELECT payload FROM venues').all().map(row => JSON.parse(row.payload as string)),
    get: (id: string): Venue | undefined => { const row = database.prepare('SELECT payload FROM venues WHERE id=?').get(id); return row ? JSON.parse(row.payload as string) : undefined; },
    save: (v: Venue) => database.prepare('INSERT INTO venues(id,payload) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload').run(v.id, JSON.stringify(v)),
    delete: (id: string) => database.prepare('DELETE FROM venues WHERE id=?').run(id),
    close: () => database.close(),
  };
}
