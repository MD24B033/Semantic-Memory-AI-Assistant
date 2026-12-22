// Reads and writes for the memories table. No extraction or retrieval logic
// here — this is storage only.

import { randomUUID } from 'node:crypto';
import { getDb } from '../db';
import type {
  Memory,
  MemoryOrigin,
  MemoryType,
  MemoryUseCase,
  MemoryWithProvenance,
} from '../../shared/types';

/** Raw DB row — snake_case, as SQLite returns it. */
export interface MemoryRow {
  id: string;
  type: MemoryType;
  content: string;
  use_case: MemoryUseCase;
  subject: string | null;
  occurred_at: string | null;
  status: 'active' | 'superseded' | 'deleted';
  supersedes: string | null;
  occurrences: number;
  origin: MemoryOrigin;
  created_at: string;
  updated_at: string;
}

export function toMemory(r: MemoryRow): Memory {
  return {
    id: r.id,
    type: r.type,
    content: r.content,
    useCase: r.use_case,
    subject: r.subject,
    occurredAt: r.occurred_at,
    status: r.status,
    supersedes: r.supersedes,
    occurrences: r.occurrences,
    origin: r.origin,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Attach source interactions to a set of memories. */
export function withProvenance(memories: Memory[]): MemoryWithProvenance[] {
  if (memories.length === 0) return [];

  const db = getDb();
  const placeholders = memories.map(() => '?').join(',');

  const rows = db
    .prepare(
      `SELECT p.memory_id      AS memoryId,
              i.id             AS id,
              i.raw_asr        AS rawAsr,
              i.occurred_at    AS occurredAt,
              i.app_context    AS appContext
         FROM memory_provenance p
         JOIN interactions i ON i.id = p.interaction_id
        WHERE p.memory_id IN (${placeholders})
        ORDER BY i.occurred_at ASC`
    )
    .all(...memories.map((m) => m.id)) as Array<{
    memoryId: string;
    id: string;
    rawAsr: string;
    occurredAt: string;
    appContext: string | null;
  }>;

  const byMemory = new Map<string, MemoryWithProvenance['sources']>();
  for (const { memoryId, ...src } of rows) {
    if (!byMemory.has(memoryId)) byMemory.set(memoryId, []);
    byMemory.get(memoryId)!.push(src as MemoryWithProvenance['sources'][number]);
  }

  return memories.map((m) => ({ ...m, sources: byMemory.get(m.id) ?? [] }));
}

export function listEpisodes(): MemoryWithProvenance[] {
  const rows = getDb()
    .prepare(
      `SELECT * FROM memories
        WHERE type = 'episode' AND status = 'active'
        ORDER BY occurred_at DESC`
    )
    .all() as MemoryRow[];

  return withProvenance(rows.map(toMemory));
}

export function listMemories(type?: MemoryType): MemoryWithProvenance[] {
  const db = getDb();
  const rows = (
    type
      ? db
          .prepare(
            `SELECT * FROM memories
              WHERE status = 'active' AND type = ?
              ORDER BY COALESCE(occurred_at, created_at) DESC`
          )
          .all(type)
      : db
          .prepare(
            `SELECT * FROM memories
              WHERE status = 'active'
              ORDER BY COALESCE(occurred_at, created_at) DESC`
          )
          .all()
  ) as MemoryRow[];

  return withProvenance(rows.map(toMemory));
}

export function getMemory(id: string): Memory | null {
  const row = getDb()
    .prepare(`SELECT * FROM memories WHERE id = ?`)
    .get(id) as MemoryRow | undefined;
  return row ? toMemory(row) : null;
}

export interface NewMemory {
  type: MemoryType;
  content: string;
  useCase?: MemoryUseCase;
  subject?: string | null;
  occurredAt?: string | null;
  origin?: MemoryOrigin;
  /** interactions this came from, with an optional reason per link */
  sources?: Array<{ interactionId: string; reason?: string }>;
}

export function createMemory(input: NewMemory): Memory {
  const db = getDb();
  const now = new Date().toISOString();
  const id = randomUUID();

  db.transaction(() => {
    db.prepare(
      `INSERT INTO memories
         (id, type, content, use_case, subject, occurred_at,
          status, supersedes, occurrences, origin, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', NULL, 1, ?, ?, ?)`
    ).run(
      id,
      input.type,
      input.content,
      input.useCase ?? 'global',
      input.subject ?? null,
      input.occurredAt ?? null,
      input.origin ?? 'extracted',
      now,
      now
    );

    for (const s of input.sources ?? []) {
      db.prepare(
        `INSERT OR IGNORE INTO memory_provenance
           (memory_id, interaction_id, reason, created_at)
         VALUES (?, ?, ?, ?)`
      ).run(id, s.interactionId, s.reason ?? null, now);
    }
  })();

  return getMemory(id)!;
}

/**
 * Record that an existing memory was seen again. Adds provenance and bumps
 * the occurrence count — this is what makes a preference "a pattern" rather
 * than a one-off.
 */
export function reinforceMemory(
  id: string,
  source?: { interactionId: string; reason?: string }
): Memory {
  const db = getDb();
  const now = new Date().toISOString();

  db.transaction(() => {
    db.prepare(
      `UPDATE memories
          SET occurrences = occurrences + 1, updated_at = ?
        WHERE id = ?`
    ).run(now, id);

    if (source) {
      db.prepare(
        `INSERT OR IGNORE INTO memory_provenance
           (memory_id, interaction_id, reason, created_at)
         VALUES (?, ?, ?, ?)`
      ).run(id, source.interactionId, source.reason ?? null, now);
    }
  })();

  return getMemory(id)!;
}

/**
 * Replace a memory rather than overwriting it. The old row stays, marked
 * superseded, so what the assistant used to believe is still inspectable.
 */
export function supersedeMemory(oldId: string, input: NewMemory): Memory {
  const db = getDb();
  const now = new Date().toISOString();
  const newId = randomUUID();

  db.transaction(() => {
    db.prepare(
      `INSERT INTO memories
         (id, type, content, use_case, subject, occurred_at,
          status, supersedes, occurrences, origin, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 1, ?, ?, ?)`
    ).run(
      newId,
      input.type,
      input.content,
      input.useCase ?? 'global',
      input.subject ?? null,
      input.occurredAt ?? null,
      oldId,
      input.origin ?? 'extracted',
      now,
      now
    );

    db.prepare(
      `UPDATE memories SET status = 'superseded', updated_at = ? WHERE id = ?`
    ).run(now, oldId);

    for (const s of input.sources ?? []) {
      db.prepare(
        `INSERT OR IGNORE INTO memory_provenance
           (memory_id, interaction_id, reason, created_at)
         VALUES (?, ?, ?, ?)`
      ).run(newId, s.interactionId, s.reason ?? null, now);
    }
  })();

  return getMemory(newId)!;
}

/**
 * A user edit. Marks origin as 'user' so extraction can treat it as
 * authoritative and avoid quietly overwriting a correction.
 */
export function updateMemoryContent(id: string, content: string): Memory {
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `UPDATE memories
          SET content = ?, origin = 'user', updated_at = ?
        WHERE id = ?`
    )
    .run(content, now, id);
  return getMemory(id)!;
}

/**
 * Soft delete. The row and its provenance survive so a past answer that
 * relied on this memory can still be explained.
 */
export function deleteMemory(id: string): void {
  const now = new Date().toISOString();
  getDb()
    .prepare(`UPDATE memories SET status = 'deleted', updated_at = ? WHERE id = ?`)
    .run(now, id);
}

/** Full history of a memory, following the supersedes chain backwards. */
export function memoryHistory(id: string): Memory[] {
  const out: Memory[] = [];
  let current = getMemory(id);
  while (current) {
    out.push(current);
    current = current.supersedes ? getMemory(current.supersedes) : null;
  }
  return out;
}