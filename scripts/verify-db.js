import { db } from '../src/db/database.js';

console.log('DATABASE CONNECTION: SUCCESS');

const tables = db.prepare(
  "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name"
).all();

console.log('\nDATABASE TABLES:');
console.log(tables);

const foreignKeys = db.prepare('PRAGMA foreign_keys').get();

console.log('\nFOREIGN KEYS:');
console.log(foreignKeys);

db.close();
