// Key-value settings that control app behaviour (as opposed to settings/store.ts,
// which holds user-authored content like styles/dictionary/shortcuts). Backed by
// app_settings so these persist across restarts — unlike ipc.ts's in-memory
// `activeApp`, which is a known, separate gap.

import { getDb } from '../db';

function getSetting(key: string): string | null {
  const row = getDb().prepare(`SELECT value FROM app_settings WHERE key = ?`).get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? null;
}

function setSetting(key: string, value: string): void {
  getDb()
    .prepare(
      `INSERT INTO app_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    )
    .run(key, value);
}

const DEFAULT_PATTERN_THRESHOLD = 2;

/** How many times a preference must recur before format.ts treats it as real. */
export function getPatternThreshold(): number {
  const raw = getSetting('pattern_threshold');
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_PATTERN_THRESHOLD;
}

export function setPatternThreshold(value: number): void {
  setSetting('pattern_threshold', String(Math.max(1, Math.round(value))));
}

/** Whether pipeline.ts runs extraction after formatting a dictation. */
export function getExtractionEnabled(): boolean {
  return getSetting('extraction_enabled') !== 'false';
}

export function setExtractionEnabled(enabled: boolean): void {
  setSetting('extraction_enabled', enabled ? 'true' : 'false');
}
