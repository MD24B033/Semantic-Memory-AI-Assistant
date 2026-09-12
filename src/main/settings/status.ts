// Aggregates everything the settings view's read-only section shows into one
// call, so the renderer needs a single round trip to render the whole page.

import fs from 'node:fs';
import { getDb, getDbPath } from '../db';
import { MODEL } from '../llm';
import { getExtractionEnabled, getPatternThreshold } from './appSettings';
import { getLastExtractionRun, getUsageSummary } from './usage';
import { countPendingResolutions } from '../memory/resolutions';
import type { MemoryType, SettingsStatus } from '../../shared/types';

export function getSettingsStatus(): SettingsStatus {
  const db = getDb();
  const dbPath = getDbPath();

  let sizeBytes = 0;
  try {
    sizeBytes = fs.statSync(dbPath).size;
  } catch {
    sizeBytes = 0;
  }

  const interactions = (
    db.prepare(`SELECT COUNT(*) AS n FROM interactions`).get() as { n: number }
  ).n;

  const typeRows = db
    .prepare(`SELECT type, COUNT(*) AS n FROM memories GROUP BY type`)
    .all() as Array<{ type: MemoryType; n: number }>;
  const memoriesByType: Record<MemoryType, number> = {
    episode: 0,
    preference: 0,
    skill: 0,
    fact: 0,
  };
  for (const row of typeRows) memoriesByType[row.type] = row.n;

  const superseded = (
    db.prepare(`SELECT COUNT(*) AS n FROM memories WHERE status = 'superseded'`).get() as {
      n: number;
    }
  ).n;
  const deleted = (
    db.prepare(`SELECT COUNT(*) AS n FROM memories WHERE status = 'deleted'`).get() as {
      n: number;
    }
  ).n;

  return {
    model: { name: MODEL, apiKeyPresent: Boolean(process.env.GROQ_API_KEY) },
    database: { path: dbPath, sizeBytes },
    counts: {
      interactions,
      memoriesByType,
      superseded,
      deleted,
      pendingResolutions: countPendingResolutions(),
    },
    lastExtraction: getLastExtractionRun(),
    usage: getUsageSummary(),
    settings: { patternThreshold: getPatternThreshold(), extractionEnabled: getExtractionEnabled() },
  };
}
