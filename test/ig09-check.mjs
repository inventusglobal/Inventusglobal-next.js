// Run from an isolated directory containing @electric-sql/pglite@0.6.4.
// No connection string or network database is used.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(resolve('package.json'));
const { PGlite } = require('@electric-sql/pglite');
const db = new PGlite();
try {
  for (const file of [
    '../db/ig09-reader.sql',
    './ig09-reader.sql',
    '../db/ig09-reader.disposable-rollback.sql',
  ]) {
    await db.exec(readFileSync(new URL(file, import.meta.url), 'utf8'));
    console.log('PASS', file);
  }
} finally {
  await db.close();
}

