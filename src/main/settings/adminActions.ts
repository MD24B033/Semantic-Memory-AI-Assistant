// The destructive/whole-database operations the settings view exposes.
// Nothing here is reachable except through the IPC handlers in ipc.ts —
// the renderer never touches the database or filesystem directly.

import fs from 'node:fs';
import { app, dialog } from 'electron';
import { closeDb, getDb, getDbPath } from '../db';
import type { ExportResult } from '../../shared/types';

const EXPORTABLE_TABLES = [
  'interactions',
  'memories',
  'memory_provenance',
  'pending_resolutions',
  'styles',
  'dictionary',
  'shortcuts',
  'app_settings',
  'model_calls',
  'extraction_runs',
] as const;

/** Removes every memory (and its provenance, and anything pending against one). Dictations and settings are untouched. */
export function resetMemories(): void {
  const db = getDb();
  db.transaction(() => {
    // pending_resolutions and memory_provenance both reference memories —
    // clear them first or the FK rejects the delete.
    db.prepare(`DELETE FROM pending_resolutions`).run();
    db.prepare(`DELETE FROM memory_provenance`).run();
    db.prepare(`DELETE FROM memories`).run();
  })();
}

/** Removes every memory and every interaction (dictations + ask memory exchanges). */
export function resetMemoriesAndInteractions(): void {
  const db = getDb();
  db.transaction(() => {
    // pending_resolutions, memory_provenance, and extraction_runs all
    // reference memories and/or interactions — clear them first or the FK
    // rejects the delete.
    db.prepare(`DELETE FROM pending_resolutions`).run();
    db.prepare(`DELETE FROM memory_provenance`).run();
    db.prepare(`DELETE FROM memories`).run();
    db.prepare(`DELETE FROM extraction_runs`).run();
    db.prepare(`DELETE FROM interactions`).run();
  })();
}

/**
 * Deletes the database file outright and relaunches the app. A fresh
 * connection on the new process re-runs every migration from scratch,
 * which is what actually recreates the schema (including seeding
 * app_settings' defaults) — nothing here does that directly.
 */
export function resetDatabaseAndRelaunch(): void {
  const dbPath = getDbPath();
  closeDb();
  if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
  app.relaunch();
  app.exit(0);
}

export async function exportAllData(): Promise<ExportResult> {
  const db = getDb();
  const tables: Record<string, unknown[]> = {};
  for (const table of EXPORTABLE_TABLES) {
    tables[table] = db.prepare(`SELECT * FROM ${table}`).all();
  }

  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'export assistant data',
    defaultPath: `semantic-memory-export-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });

  if (canceled || !filePath) {
    return { saved: false, path: null };
  }

  fs.writeFileSync(
    filePath,
    JSON.stringify({ exportedAt: new Date().toISOString(), tables }, null, 2),
    'utf8'
  );

  return { saved: true, path: filePath };
}
