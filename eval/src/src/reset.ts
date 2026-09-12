// Deletes the eval database file outright. The next ingest recreates and
// re-migrates it from scratch. Run via: npm run eval:reset

import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '..', '.env') });

import { getDbPath } from '../../src/main/db';

function main() {
  if (!process.env.KIVI_DB_PATH) {
    console.error(
      'KIVI_DB_PATH is not set. Copy eval/.env.example to eval/.env and fill it in — ' +
        'refusing to guess which database to delete.'
    );
    process.exit(1);
  }

  const dbPath = getDbPath();
  let removed = 0;
  for (const suffix of ['', '-journal', '-wal', '-shm']) {
    const p = dbPath + suffix;
    if (fs.existsSync(p)) {
      fs.unlinkSync(p);
      removed++;
    }
  }

  console.log(
    removed
      ? `removed ${dbPath} (and any -journal/-wal/-shm siblings). the next ingest recreates and re-migrates it.`
      : `nothing to remove — ${dbPath} didn't exist.`
  );
}

main();
