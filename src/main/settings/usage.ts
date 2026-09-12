// Accumulates model usage and extraction-run history so the settings view has
// somewhere real to read from, instead of guessing from console logs.

import { randomUUID } from 'node:crypto';
import { getDb } from '../db';
import type { LlmUsage } from '../llm';

export function logModelCall(purpose: string, usage: LlmUsage): void {
  getDb()
    .prepare(
      `INSERT INTO model_calls (id, purpose, input_tokens, output_tokens, duration_ms, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(randomUUID(), purpose, usage.inputTokens, usage.outputTokens, usage.ms, new Date().toISOString());
}

export interface UsageSummary {
  totalCalls: number;
  totalInputTokens: number;
  totalOutputTokens: number;
}

export function getUsageSummary(): UsageSummary {
  const row = getDb()
    .prepare(
      `SELECT COUNT(*) AS calls,
              COALESCE(SUM(input_tokens), 0) AS inputTokens,
              COALESCE(SUM(output_tokens), 0) AS outputTokens
         FROM model_calls`
    )
    .get() as { calls: number; inputTokens: number; outputTokens: number };
  return { totalCalls: row.calls, totalInputTokens: row.inputTokens, totalOutputTokens: row.outputTokens };
}

export interface ExtractionRunSummary {
  ranAt: string;
  created: number;
  reinforced: number;
  pending: number;
  rejected: number;
}

export function logExtractionRun(
  interactionId: string,
  counts: { created: number; reinforced: number; pending: number; rejected: number }
): void {
  getDb()
    .prepare(
      `INSERT INTO extraction_runs
         (id, interaction_id, created_count, reinforced_count, pending_count, rejected_count, ran_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      randomUUID(),
      interactionId,
      counts.created,
      counts.reinforced,
      counts.pending,
      counts.rejected,
      new Date().toISOString()
    );
}

export function getLastExtractionRun(): ExtractionRunSummary | null {
  const row = getDb()
    .prepare(
      `SELECT ran_at AS ranAt, created_count AS created, reinforced_count AS reinforced,
              pending_count AS pending, rejected_count AS rejected
         FROM extraction_runs
        ORDER BY ran_at DESC
        LIMIT 1`
    )
    .get() as ExtractionRunSummary | undefined;
  return row ?? null;
}
