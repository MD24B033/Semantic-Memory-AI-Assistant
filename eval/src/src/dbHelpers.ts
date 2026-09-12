// Small, eval-only DB reads. Kept separate from src/main/settings so this
// harness stays a pure consumer of the pipeline modules — see the header of
// each eval script and eval/README.md for the import-direction rule.

import type Database from 'better-sqlite3';

export interface TableCounts {
  interactions: number;
  memories: number;
  memoriesByType: Record<string, number>;
  pendingResolutions: number;
}

export function tableCounts(db: Database.Database): TableCounts {
  const count = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  const byType = db
    .prepare(`SELECT type, COUNT(*) AS n FROM memories GROUP BY type`)
    .all() as Array<{ type: string; n: number }>;

  return {
    interactions: count(`SELECT COUNT(*) AS n FROM interactions`),
    memories: count(`SELECT COUNT(*) AS n FROM memories`),
    memoriesByType: Object.fromEntries(byType.map((r) => [r.type, r.n])),
    pendingResolutions: count(`SELECT COUNT(*) AS n FROM pending_resolutions WHERE status = 'pending'`),
  };
}

export function diffCounts(before: TableCounts, after: TableCounts) {
  const typeKeys = new Set([...Object.keys(before.memoriesByType), ...Object.keys(after.memoriesByType)]);
  const memoriesByType: Record<string, number> = {};
  for (const k of typeKeys) {
    memoriesByType[k] = (after.memoriesByType[k] ?? 0) - (before.memoriesByType[k] ?? 0);
  }
  return {
    interactions: after.interactions - before.interactions,
    memories: after.memories - before.memories,
    memoriesByType,
    pendingResolutions: after.pendingResolutions - before.pendingResolutions,
  };
}

export interface UsageTotals {
  totalCalls: number;
  totalInputTokens: number;
  totalOutputTokens: number;
}

/**
 * Cost is deliberately NOT calculated here. This codebase has no fixed
 * $/token rate for the configured model on your actual Groq plan, and
 * guessing one would produce a dollar figure nobody asked for and nobody
 * verified. Report token totals; fill in PRICE_PER_1K_TOKENS_USD below once
 * your plan's real pricing is confirmed, if you want a dollar figure later.
 */
export const PRICE_PER_1K_INPUT_TOKENS_USD: number | null = null;
export const PRICE_PER_1K_OUTPUT_TOKENS_USD: number | null = null;

export function usageTotals(db: Database.Database): UsageTotals {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS calls,
              COALESCE(SUM(input_tokens), 0) AS inputTokens,
              COALESCE(SUM(output_tokens), 0) AS outputTokens
         FROM model_calls`
    )
    .get() as { calls: number; inputTokens: number; outputTokens: number };
  return { totalCalls: row.calls, totalInputTokens: row.inputTokens, totalOutputTokens: row.outputTokens };
}

export function estimatedCostUsd(usage: UsageTotals): number | null {
  if (PRICE_PER_1K_INPUT_TOKENS_USD == null || PRICE_PER_1K_OUTPUT_TOKENS_USD == null) return null;
  return (
    (usage.totalInputTokens / 1000) * PRICE_PER_1K_INPUT_TOKENS_USD +
    (usage.totalOutputTokens / 1000) * PRICE_PER_1K_OUTPUT_TOKENS_USD
  );
}
