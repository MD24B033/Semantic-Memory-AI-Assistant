// Storage for interactions. Mirrors store.ts in style.

import { randomUUID } from 'node:crypto';
import { getDb } from '../db';
import type { AppContext, Interaction, InteractionMode } from '../../shared/types';

interface InteractionRow {
  id: string;
  raw_asr: string;
  formatted_text: string | null;
  app_context: string | null;
  mode: InteractionMode;
  occurred_at: string;
  metadata: string | null;
  created_at: string;
  updated_at: string;
}

function toInteraction(r: InteractionRow): Interaction {
  return {
    id: r.id,
    rawAsr: r.raw_asr,
    formattedText: r.formatted_text,
    appContext: (r.app_context as AppContext) ?? null,
    mode: r.mode,
    occurredAt: r.occurred_at,
    metadata: r.metadata ? JSON.parse(r.metadata) : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export interface NewInteraction {
  rawAsr: string;
  formattedText?: string | null;
  appContext?: AppContext | null;
  mode?: InteractionMode;
  /** when it was spoken — defaults to now, but corpus imports supply their own */
  occurredAt?: string;
  metadata?: Record<string, unknown> | null;
}

export function createInteraction(input: NewInteraction): Interaction {
  const now = new Date().toISOString();
  const id = randomUUID();

  getDb()
    .prepare(
      `INSERT INTO interactions
         (id, raw_asr, formatted_text, app_context, mode,
          occurred_at, metadata, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      input.rawAsr,
      input.formattedText ?? null,
      input.appContext ?? null,
      input.mode ?? 'dictation',
      input.occurredAt ?? now,
      input.metadata ? JSON.stringify(input.metadata) : null,
      now,
      now
    );

  return getInteraction(id)!;
}

export function setFormattedText(id: string, formatted: string): Interaction {
  getDb()
    .prepare(
      `UPDATE interactions SET formatted_text = ?, updated_at = ? WHERE id = ?`
    )
    .run(formatted, new Date().toISOString(), id);
  return getInteraction(id)!;
}

export function getInteraction(id: string): Interaction | null {
  const row = getDb()
    .prepare(`SELECT * FROM interactions WHERE id = ?`)
    .get(id) as InteractionRow | undefined;
  return row ? toInteraction(row) : null;
}

export function listInteractions(limit = 100): Interaction[] {
  const rows = getDb()
    .prepare(`SELECT * FROM interactions ORDER BY occurred_at DESC LIMIT ?`)
    .all(limit) as InteractionRow[];
  return rows.map(toInteraction);
}

/**
 * Recent dictations in one app — used as light context when formatting and
 * when Semantic Memory AI Assistant answers a request in that app.
 *
 * Only formatted, dictation-mode interactions qualify. `mode = 'dictation'`
 * keeps Semantic Memory AI Assistant's own logged Q&A out of this window (it would otherwise
 * read back as a "recent dictation" the next time something formats).
 * `formatted_text IS NOT NULL` keeps the interaction currently being
 * formatted out of its own window: its row exists (raw_asr inserted) but
 * formatted_text is still null at the point formatTranscript asks for context.
 */
export function recentInApp(appContext: AppContext, limit = 5): Interaction[] {
  const rows = getDb()
    .prepare(
      `SELECT * FROM interactions
        WHERE app_context = ? AND mode = 'dictation' AND formatted_text IS NOT NULL
        ORDER BY occurred_at DESC
        LIMIT ?`
    )
    .all(appContext, limit) as InteractionRow[];
  return rows.map(toInteraction);
}