// Ingests a JSONL corpus through the real dictation pipeline. See
// README.md for the input format and setup. Run via:
//   npm run eval:ingest -- path/to/corpus.jsonl

import path from 'node:path';
import fs from 'node:fs';
import readline from 'node:readline';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '..', '.env') });

import { submitTranscript } from '../../src/main/pipeline';
import { getDb, closeDb } from '../../src/main/db';
import { tableCounts } from './dbHelpers';
import type { CorpusRecord } from './types';

const REQUIRED_FIELDS = ['raw_asr', 'occurred_at'] as const;
const KNOWN_FIELDS = new Set(['raw_asr', 'occurred_at', 'formatted_text', 'app_context']);

interface IngestRecordResult {
  line: number;
  interactionId: string;
  rawAsr: string;
  formattedText: string | null;
  created: Array<{ id: string; type: string; content: string }>;
  reinforced: Array<{ id: string; type: string; content: string }>;
  pending: Array<{ id: string; candidate: unknown }>;
  rejected: unknown[];
  timings: { formatMs: number; extractMs: number | null; totalMs: number };
}

interface SkippedRecord {
  line: number;
  raw: string;
  reason: string;
}

async function main() {
  const corpusPath = process.argv[2];
  if (!corpusPath) {
    console.error('usage: npm run eval:ingest -- <path-to-corpus.jsonl>');
    process.exit(1);
  }
  if (!process.env.SEMANTIC_MEMORY_DB_PATH) {
    console.error(
      'SEMANTIC_MEMORY_DB_PATH is not set. Copy eval/.env.example to eval/.env and fill it in — ' +
        'the eval harness refuses to guess a database path, to make sure it never touches your real semantic-memory.db.'
    );
    process.exit(1);
  }
  if (!fs.existsSync(corpusPath)) {
    console.error(`corpus file not found: ${corpusPath}`);
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(process.env.SEMANTIC_MEMORY_DB_PATH), { recursive: true });
  const db = getDb(); // opens the eval database and runs every migration
  const before = tableCounts(db);

  const results: IngestRecordResult[] = [];
  const skipped: SkippedRecord[] = [];

  const rl = readline.createInterface({
    input: fs.createReadStream(corpusPath),
    crlfDelay: Infinity,
  });

  let lineNo = 0;
  for await (const rawLine of rl) {
    lineNo++;
    const line = rawLine.trim();
    if (!line) continue;

    let record: CorpusRecord;
    try {
      record = JSON.parse(line);
    } catch {
      console.error(`line ${lineNo}: invalid JSON — skipped`);
      skipped.push({ line: lineNo, raw: line, reason: 'invalid JSON' });
      continue;
    }

    const missing = REQUIRED_FIELDS.filter(
      (f) => !(f in record) || record[f] === null || record[f] === undefined || record[f] === ''
    );
    if (missing.length) {
      console.error(`line ${lineNo}: missing ${missing.join(', ')} — skipped`);
      skipped.push({ line: lineNo, raw: line, reason: `missing ${missing.join(', ')}` });
      continue;
    }

    const metadata: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(record)) {
      if (!KNOWN_FIELDS.has(key)) metadata[key] = value;
    }

    try {
      const result = await submitTranscript(record.raw_asr, record.app_context ?? 'eval', {
        occurredAt: record.occurred_at,
        preFormattedText: record.formatted_text,
        metadata: Object.keys(metadata).length ? metadata : null,
      });

      results.push({
        line: lineNo,
        interactionId: result.interaction.id,
        rawAsr: record.raw_asr,
        formattedText: result.interaction.formattedText,
        created: (result.extraction?.created ?? []).map((m) => ({ id: m.id, type: m.type, content: m.content })),
        reinforced: (result.extraction?.reinforced ?? []).map((m) => ({
          id: m.id,
          type: m.type,
          content: m.content,
        })),
        pending: (result.extraction?.pending ?? []).map((p) => ({ id: p.id, candidate: p.candidate })),
        rejected: result.extraction?.rejected ?? [],
        timings: result.timings,
      });

      if (results.length % 25 === 0) console.log(`  ...${results.length} ingested`);
    } catch (e) {
      console.error(`line ${lineNo}: pipeline failed — ${e instanceof Error ? e.message : e}`);
      skipped.push({ line: lineNo, raw: line, reason: e instanceof Error ? e.message : String(e) });
    }
  }

  const after = tableCounts(db);

  const outDir = path.join(__dirname, '..', 'results');
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const output = {
    corpusPath,
    ingestedAt: new Date().toISOString(),
    ok: results.length,
    skipped: skipped.length,
    countsBeforeIngest: before,
    countsAfterIngest: after,
    records: results,
    skippedRecords: skipped,
  };

  fs.writeFileSync(path.join(outDir, `ingest-${stamp}.json`), JSON.stringify(output, null, 2));
  fs.writeFileSync(path.join(outDir, 'latest-ingest.json'), JSON.stringify(output, null, 2));

  console.log(`\ningested ${results.length} record(s), skipped ${skipped.length}.`);
  console.log(`created ${results.reduce((n, r) => n + r.created.length, 0)} memories, ` +
    `reinforced ${results.reduce((n, r) => n + r.reinforced.length, 0)}, ` +
    `left ${results.reduce((n, r) => n + r.pending.length, 0)} pending, ` +
    `rejected ${results.reduce((n, r) => n + r.rejected.length, 0)}.`);
  console.log(`results: ${path.join(outDir, `ingest-${stamp}.json`)}`);

  closeDb();
}

main().catch((e) => {
  console.error('ingest failed:', e);
  process.exit(1);
});
