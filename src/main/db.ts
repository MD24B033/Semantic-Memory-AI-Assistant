import path from 'node:path';
import fs from 'node:fs';
import { app } from 'electron';
import Database from 'better-sqlite3';

// `electron`'s `app` is only a real object inside an actual Electron
// process. The eval harness (src/main/pipeline.ts and friends, imported
// directly — see README.md) runs under plain Node, where requiring
// 'electron' resolves to a string (the path to the binary) instead, and
// destructuring `app` from it silently yields `undefined`. The `?.` below
// is what keeps that context from crashing here; `SEMANTIC_MEMORY_DB_PATH` is required
// for the eval harness specifically so the `app?.getPath(...)` branch is
// never actually reached there.
let db: Database.Database | null = null;

export function getDbPath(): string {
  return (
    process.env.SEMANTIC_MEMORY_DB_PATH ?? path.join(app?.getPath('userData') ?? process.cwd(), 'semantic-memory.db')
  );
}

function migrationsDir(): string {
  return app?.isPackaged
    ? path.join(process.resourcesPath, 'migrations')
    : path.join(process.cwd(), 'migrations');
}

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = getDbPath();
    console.log('[db] file:', dbPath);
    db = new Database(dbPath);
    db.pragma('foreign_keys = ON');
    runMigrations(db);
  }
  return db;
}

function runMigrations(conn: Database.Database) {
  conn.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      filename   TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const dir = migrationsDir();
  if (!fs.existsSync(dir)) {
    console.error('[db] migrations folder not found:', dir);
    return;
  }

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  console.log('[db] migrations dir:', dir, '| found:', files.join(', ') || 'none');

  const applied = new Set(
    (conn.prepare('SELECT filename FROM _migrations').all() as Array<{
      filename: string;
    }>).map((r) => r.filename)
  );

  for (const file of files) {
    if (applied.has(file)) {
      console.log('[db] skip (already applied):', file);
      continue;
    }

    const sql = fs.readFileSync(path.join(dir, file), 'utf8');

    // Not wrapped in conn.transaction() — better-sqlite3's transaction helper
    // does not play well with multi-statement exec, and swallows the DDL.
    try {
      conn.exec(sql);
      conn
        .prepare('INSERT INTO _migrations (filename, applied_at) VALUES (?, ?)')
        .run(file, new Date().toISOString());
      console.log('[db] applied:', file);
    } catch (e) {
      console.error('[db] migration failed:', file, e);
      throw e;
    }
  }

  const tables = (
    conn
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`)
      .all() as Array<{ name: string }>
  ).map((t) => t.name);
  console.log('[db] tables:', tables.join(', '));

  if (!tables.includes('interactions')) {
    console.error(
      '[db] schema incomplete. Delete the database file and restart:',
      getDbPath()
    );
  }
}

/** Close the connection — used by the eval harness between runs. */
export function closeDb(): void {
  db?.close();
  db = null;
}