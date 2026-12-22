// Dumps what the system actually learned from a corpus, and what it
// deliberately ignored. This is the "inspect the resulting database and
// memory state" half of the evaluation — run it after ingest, before or
// after the question cases.
//
//   npm run eval:report

import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '..', '.env') });

import { getDb, closeDb, getDbPath } from '../../src/main/db';
import { tableCounts, usageTotals, estimatedCostUsd } from './dbHelpers';

interface LearnedMemory {
  id: string;
  type: string;
  content: string;
  subject: string | null;
  useCase: string;
  occurrences: number;
  origin: string;
  status: string;
  supersedes: string | null;
  occurredAt: string | null;
  sources: Array<{ interactionId: string; rawAsr: string; occurredAt: string; reason: string | null }>;
}

function learned(): LearnedMemory[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM memories ORDER BY type, COALESCE(occurred_at, created_at)`)
    .all() as Array<Record<string, any>>;

  const prov = db
    .prepare(
      `SELECT p.memory_id, p.reason, i.id AS interaction_id, i.raw_asr, i.occurred_at
         FROM memory_provenance p
         JOIN interactions i ON i.id = p.interaction_id
        ORDER BY i.occurred_at`
    )
    .all() as Array<Record<string, any>>;

  const byMemory = new Map<string, LearnedMemory['sources']>();
  for (const r of prov) {
    if (!byMemory.has(r.memory_id)) byMemory.set(r.memory_id, []);
    byMemory.get(r.memory_id)!.push({
      interactionId: r.interaction_id,
      rawAsr: r.raw_asr,
      occurredAt: r.occurred_at,
      reason: r.reason,
    });
  }

  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    content: r.content,
    subject: r.subject,
    useCase: r.use_case,
    occurrences: r.occurrences,
    origin: r.origin,
    status: r.status,
    supersedes: r.supersedes,
    occurredAt: r.occurred_at,
    sources: byMemory.get(r.id) ?? [],
  }));
}

/**
 * What extraction looked at and declined to keep. Read from the ingest log
 * rather than the database — rejected candidates are not stored as rows,
 * they are decisions, and the ingest report is where they are preserved.
 */
function ignored(): Array<{ line: number; rawAsr: string; rejected: unknown[] }> {
  const p = path.join(__dirname, '..', 'results', 'latest-ingest.json');
  if (!fs.existsSync(p)) return [];
  const ingest = JSON.parse(fs.readFileSync(p, 'utf8'));
  return (ingest.records ?? [])
    .filter((r: any) => (r.rejected ?? []).length > 0 || (r.created ?? []).length === 0)
    .map((r: any) => ({ line: r.line, rawAsr: r.rawAsr, rejected: r.rejected ?? [] }));
}

function pending() {
  return getDb()
    .prepare(
      `SELECT p.id, p.status, p.candidate_content, p.created_at,
              m.content AS existing_content, m.id AS existing_id
         FROM pending_resolutions p
         LEFT JOIN memories m ON m.id = p.memory_id
        ORDER BY p.created_at`
    )
    .all();
}

function main() {
  if (!process.env.SEMANTIC_MEMORY_DB_PATH) {
    console.error('SEMANTIC_MEMORY_DB_PATH is not set — copy eval/.env.example to eval/.env first.');
    process.exit(1);
  }

  const db = getDb();
  const counts = tableCounts(db);
  const usage = usageTotals(db);
  const all = learned();
  const notKept = ignored();
  const pend = pending();

  const active = all.filter((m) => m.status === 'active');
  const byType = (t: string) => active.filter((m) => m.type === t);

  const dbSize = (() => {
    try {
      return fs.statSync(getDbPath()).size;
    } catch {
      return 0;
    }
  })();

  const report = {
    generatedAt: new Date().toISOString(),
    databasePath: getDbPath(),
    dbSizeBytes: dbSize,
    counts,
    usage,
    estimatedCostUsd: estimatedCostUsd(usage),
    learned: {
      facts: byType('fact'),
      preferences: byType('preference'),
      skills: byType('skill'),
      episodes: byType('episode'),
    },
    superseded: all.filter((m) => m.status === 'superseded'),
    deleted: all.filter((m) => m.status === 'deleted'),
    pendingResolutions: pend,
    deliberatelyIgnored: notKept,
  };

  const outDir = path.join(__dirname, '..', 'results');
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  fs.writeFileSync(path.join(outDir, `memory-state-${stamp}.json`), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(outDir, 'latest-memory-state.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(outDir, `memory-state-${stamp}.summary.md`), summary(report));
  fs.writeFileSync(path.join(outDir, 'latest-memory-state.summary.md'), summary(report));

  console.log(summary(report));
  console.log(`\nwritten to ${path.join(outDir, `memory-state-${stamp}.json`)}`);
  closeDb();
}

function summary(r: any): string {
  const L: string[] = [];
  const list = (ms: LearnedMemory[]) =>
    ms.length
      ? ms
          .map(
            (m) =>
              `| ${m.content.replace(/\|/g, '\\|')} | ${m.subject ?? '—'} | ${m.useCase} | ${m.occurrences} | ${m.origin} | ${m.sources.length} |`
          )
          .join('\n')
      : '| _none_ | | | | | |';
  const head = '| content | subject | scope | times seen | origin | sources |\n| --- | --- | --- | --- | --- | --- |';

  L.push(`# memory state — ${r.generatedAt}`);
  L.push('');
  L.push(`${r.counts.interactions} interactions ingested, ${r.counts.memories} memories total.`);
  L.push('');

  L.push('## what semanticMemory learned');
  L.push('');
  for (const [label, key] of [
    ['facts', 'facts'],
    ['preferences', 'preferences'],
    ['skills', 'skills'],
    ['episodes', 'episodes'],
  ] as const) {
    L.push(`### ${label} (${r.learned[key].length})`);
    L.push('');
    L.push(head);
    L.push(list(r.learned[key]));
    L.push('');
  }

  L.push('## what changed');
  L.push('');
  L.push(
    r.superseded.length
      ? r.superseded.map((m: LearnedMemory) => `- superseded: ${m.content}`).join('\n')
      : '_nothing was superseded_'
  );
  L.push('');
  L.push(
    r.pendingResolutions.length
      ? `${r.pendingResolutions.length} contradiction(s) are waiting for the person to resolve — semanticMemory did not decide on its own.`
      : '_no contradictions are pending_'
  );
  L.push('');

  L.push('## what semanticMemory deliberately ignored');
  L.push('');
  L.push(
    `${r.deliberatelyIgnored.length} of ${r.counts.interactions} ingested records produced no memory. ` +
      `That is the intended majority case — a system that learns from everything is not selecting.`
  );
  L.push('');
  const withReasons = r.deliberatelyIgnored.filter((x: any) => x.rejected.length > 0);
  if (withReasons.length) {
    L.push('Candidates extraction proposed and then dropped, with the reason:');
    L.push('');
    L.push('| line | said | dropped because |');
    L.push('| --- | --- | --- |');
    for (const x of withReasons.slice(0, 40)) {
      for (const rej of x.rejected as any[]) {
        L.push(
          `| ${x.line} | ${String(x.rawAsr).replace(/\|/g, '\\|')} | ${String(rej.reason ?? '').replace(/\|/g, '\\|')} |`
        );
      }
    }
    L.push('');
  }

  L.push('## cost of getting here');
  L.push('');
  L.push(`- database size: ${(r.dbSizeBytes / 1024).toFixed(1)} KB`);
  L.push(
    `- model calls: ${r.usage.totalCalls} (${r.usage.totalInputTokens} in / ${r.usage.totalOutputTokens} out tokens)`
  );
  L.push(
    `- estimated cost: ${r.estimatedCostUsd === null ? 'not calculated — no confirmed $/token rate for this model' : '$' + r.estimatedCostUsd.toFixed(4)}`
  );

  return L.join('\n');
}

main();
