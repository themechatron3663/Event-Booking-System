import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const databasePath = resolve(
  process.env.DATABASE_PATH || 'data/ticketing.db'
);

mkdirSync(dirname(databasePath), { recursive: true });

export const db = new DatabaseSync(databasePath);

db.exec('PRAGMA foreign_keys = ON;');

const schemaPath = new URL('./schema.sql', import.meta.url);
const schema = readFileSync(schemaPath, 'utf8');

db.exec(schema);

export function closeDatabase() {
  db.close();
}
