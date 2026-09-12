// Pending resolutions: contradictions extraction found but did not act on.
//
// Before this file existed, extract.ts resolved a 'contradicts' match by
// calling supersedeMemory() automatically (or rejecting the candidate
// outright if the existing memory had origin 'user'). VISION.md and
// POSITIONING.md both say Kivi should not do that silently — see
// memory/extract.ts and ARCHITECTURE.md's "Part A" write-up for the full
// reasoning. Now a contradiction is recorded here instead, the existing
// memory is left untouched, and a person resolves it through one of the
// three functions below.
//
// Note on scope: this file intentionally has no "auto-dismiss if a similar
// candidate is dismissed again later" logic. A dismissal only affects the
// one candidate it was recorded against — if a similar contradiction shows
// up from a later dictation, it's flagged again as its own new pending
// resolution, same as any other. That was an explicit product decision,
// not an oversight.

import { randomUUID } from 'node:crypto';
import { getDb } from '../db';
import { getInteraction } from './interactions';
import { getMemory, reinforceMemory, supersedeMemory, withProvenance } from './store';
import type {
  MemoryType,
  MemoryUseCase,
  PendingResolution,
  PendingResolutionWithContext,
} from '../../shared/types';

interface PendingResolutionRow {
  id: string;
  memory_id: string;
  interaction_id: string;
  candidate_type: MemoryType;
  candidate_content: string;
  candidate_subject: string | null;
  candidate_use_case: MemoryUseCase;
  candidate_reason: string | null;
  status: PendingResolution['status'];
  resolved_at: string | null;
  created_at: string;
}

function toPendingResolution(r: PendingResolutionRow): PendingResolution {
  return {
    id: r.id,
    memoryId: r.memory_id,
    interactionId: r.interaction_id,
    candidate: {
      type: r.candidate_type,
      content: r.candidate_content,
      subject: r.candidate_subject,
      useCase: r.candidate_use_case,
      reason: r.candidate_reason,
    },
    status: r.status,
    resolvedAt: r.resolved_at,
    createdAt: r.created_at,
  };
}

export interface NewPendingResolution {
  memoryId: string;
  interactionId: string;
  candidate: {
    type: MemoryType;
    content: string;
    subject: string | null;
    useCase: MemoryUseCase;
    reason?: string;
  };
}

export function createPendingResolution(input: NewPendingResolution): PendingResolution {
  const id = randomUUID();
  const now = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO pending_resolutions
         (id, memory_id, interaction_id, candidate_type, candidate_content,
          candidate_subject, candidate_use_case, candidate_reason, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
    .run(
      id,
      input.memoryId,
      input.interactionId,
      input.candidate.type,
      input.candidate.content,
      input.candidate.subject,
      input.candidate.useCase,
      input.candidate.reason ?? null,
      now
    );
  return getPendingResolution(id)!;
}

export function getPendingResolution(id: string): PendingResolution | null {
  const row = getDb().prepare(`SELECT * FROM pending_resolutions WHERE id = ?`).get(id) as
    | PendingResolutionRow
    | undefined;
  return row ? toPendingResolution(row) : null;
}

export function countPendingResolutions(): number {
  return (
    getDb().prepare(`SELECT COUNT(*) AS n FROM pending_resolutions WHERE status = 'pending'`).get() as {
      n: number;
    }
  ).n;
}

/** Both sides of every open disagreement — the stored memory's own sources included. */
export function listPendingResolutions(): PendingResolutionWithContext[] {
  const rows = getDb()
    .prepare(`SELECT * FROM pending_resolutions WHERE status = 'pending' ORDER BY created_at ASC`)
    .all() as PendingResolutionRow[];

  return rows.map((row) => {
    const pending = toPendingResolution(row);
    const memory = getMemory(pending.memoryId);
    const [existingMemory] = withProvenance(memory ? [memory] : []);
    const sourceInteraction = getInteraction(pending.interactionId);

    return {
      id: pending.id,
      createdAt: pending.createdAt,
      candidate: pending.candidate,
      sourceInteraction: sourceInteraction!,
      existingMemory,
    };
  });
}

function markResolved(id: string, status: 'kept' | 'replaced' | 'dismissed'): PendingResolution {
  getDb()
    .prepare(`UPDATE pending_resolutions SET status = ?, resolved_at = ? WHERE id = ?`)
    .run(status, new Date().toISOString(), id);
  return getPendingResolution(id)!;
}

/** The stored memory was right. Reinforces it — this interaction agreed with it, after all. */
export function keepExistingMemory(pendingId: string): PendingResolution {
  const pending = getPendingResolution(pendingId);
  if (!pending) throw new Error(`no pending resolution: ${pendingId}`);
  reinforceMemory(pending.memoryId, {
    interactionId: pending.interactionId,
    reason: 'confirmed over a conflicting candidate',
  });
  return markResolved(pendingId, 'kept');
}

/** The candidate was right. Goes through supersedeMemory so the chain and provenance stay intact. */
export function replaceWithCandidate(pendingId: string): PendingResolution {
  const pending = getPendingResolution(pendingId);
  if (!pending) throw new Error(`no pending resolution: ${pendingId}`);
  const sourceInteraction = getInteraction(pending.interactionId);
  supersedeMemory(pending.memoryId, {
    type: pending.candidate.type,
    content: pending.candidate.content,
    subject: pending.candidate.subject,
    useCase: pending.candidate.useCase,
    occurredAt: pending.candidate.type === 'episode' ? sourceInteraction?.occurredAt ?? null : null,
    sources: [{ interactionId: pending.interactionId, reason: pending.candidate.reason ?? undefined }],
  });
  return markResolved(pendingId, 'replaced');
}

/** Neither side changes. The candidate is set aside without comment on the stored memory. */
export function dismissCandidate(pendingId: string): PendingResolution {
  const pending = getPendingResolution(pendingId);
  if (!pending) throw new Error(`no pending resolution: ${pendingId}`);
  return markResolved(pendingId, 'dismissed');
}
