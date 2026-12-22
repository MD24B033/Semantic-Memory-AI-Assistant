// Runs the question cases against Semantic Memory AI Assistant and writes a full evaluation
// report — per-case evidence plus an honest, whole-run summary. See
// README.md. Run via:
//   npm run eval:run [-- path/to/cases.json]
// Defaults to eval/cases/questions.json.

import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(__dirname, '..', '.env') });

import { answerAssistant } from '../../src/main/assistant/answer';
import { retrieveContext } from '../../src/main/memory/retrieve';
import { getDb, closeDb, getDbPath } from '../../src/main/db';
import { tableCounts, diffCounts, usageTotals, estimatedCostUsd, type TableCounts } from './dbHelpers';
import type { QuestionCase } from './types';

interface CaseResult {
  id: string;
  question: string;
  kind: QuestionCase['kind'];
  appContext: string;
  expected: string;
  notes: string | null;
  answer: string;
  abstained: boolean;
  usedMemories: string[];
  /** every memory and source interaction that fed this answer */
  provenance: {
    memories: Array<{ id: string; type: string; content: string; sourceInteractionIds: string[] }>;
    episodes: Array<{ id: string; content: string; sourceInteractionIds: string[] }>;
    interactionIds: string[];
  };
  retrievalMs: number;
  endToEndMs: number;
  /** only meaningful for kind === 'absent-from-history': did it correctly decline to guess? */
  abstainCheckPassed: boolean | null;
}

function loadCases(casesPath: string): QuestionCase[] {
  if (!fs.existsSync(casesPath)) {
    throw new Error(
      `question case file not found: ${casesPath}\n` +
        `Create one at eval/cases/questions.json (see README.md), or pass a path explicitly.`
    );
  }
  const parsed = JSON.parse(fs.readFileSync(casesPath, 'utf8'));
  if (!Array.isArray(parsed)) throw new Error('question case file must be a JSON array — see README.md');
  return parsed as QuestionCase[];
}

function loadLatestIngest(): unknown | null {
  const p = path.join(__dirname, '..', 'results', 'latest-ingest.json');
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

async function main() {
  const casesPath = process.argv[2] ?? path.join(__dirname, '..', 'cases', 'questions.json');

  if (!process.env.SEMANTIC_MEMORY_DB_PATH) {
    console.error(
      'SEMANTIC_MEMORY_DB_PATH is not set. Copy eval/.env.example to eval/.env and fill it in — ' +
        'the eval harness refuses to guess a database path, to make sure it never touches your real semantic-memory.db.'
    );
    process.exit(1);
  }

  const cases = loadCases(casesPath);
  const ingest = loadLatestIngest() as { countsBeforeIngest?: TableCounts } | null;

  const db = getDb();
  const beforeRun = tableCounts(db);
  const countsBeforeIngest = ingest?.countsBeforeIngest ?? beforeRun;

  const results: CaseResult[] = [];

  for (const c of cases) {
    const appContext = c.app_context ?? 'eval';

    const retrievalStarted = Date.now();
    retrieveContext(appContext); // measured separately so retrieval latency isn't blended into the LLM call
    const retrievalMs = Date.now() - retrievalStarted;

    const endToEndStarted = Date.now();
    const response = await answerAssistant(c.question, appContext);
    const endToEndMs = Date.now() - endToEndStarted;

    const abstainCheckPassed = c.kind === 'absent-from-history' ? response.abstained === true : null;

    results.push({
      id: c.id,
      question: c.question,
      kind: c.kind,
      appContext,
      expected: c.expected,
      notes: c.notes ?? null,
      answer: response.text,
      abstained: response.abstained,
      usedMemories: response.usedMemories,
      provenance: {
        memories: response.provenance.memories.map((m) => ({
          id: m.id,
          type: m.type,
          content: m.content,
          sourceInteractionIds: m.sources.map((s) => s.id),
        })),
        episodes: response.provenance.episodes.map((m) => ({
          id: m.id,
          content: m.content,
          sourceInteractionIds: m.sources.map((s) => s.id),
        })),
        interactionIds: response.provenance.interactions.map((i) => i.id),
      },
      retrievalMs,
      endToEndMs,
      abstainCheckPassed,
    });

    console.log(`  [${c.kind}] ${c.id}: ${response.abstained ? 'abstained' : 'answered'} (${endToEndMs}ms)`);
  }

  const afterRun = tableCounts(db);
  const usage = usageTotals(db);
  const cost = estimatedCostUsd(usage);
  const dbSizeBytes = (() => {
    try {
      return fs.statSync(getDbPath()).size;
    } catch {
      return 0;
    }
  })();

  const outDir = path.join(__dirname, '..', 'results');
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');

  const report = {
    ranAt: new Date().toISOString(),
    casesPath,
    latestIngestUsed: ingest ? path.join(outDir, 'latest-ingest.json') : null,
    results,
    databaseGrowthSinceIngestStart: diffCounts(countsBeforeIngest, afterRun),
    databaseGrowthDuringThisRun: diffCounts(beforeRun, afterRun),
    dbSizeBytes,
    usage,
    estimatedCostUsd: cost,
    costNote:
      cost === null
        ? 'not calculated — set PRICE_PER_1K_INPUT_TOKENS_USD / PRICE_PER_1K_OUTPUT_TOKENS_USD in eval/src/dbHelpers.ts once your Groq plan pricing is confirmed'
        : undefined,
  };

  const jsonPath = path.join(outDir, `run-${stamp}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2));

  const summaryPath = path.join(outDir, `run-${stamp}.summary.md`);
  fs.writeFileSync(summaryPath, buildSummary(report));

  console.log(`\nran ${results.length} question case(s).`);
  console.log(`results: ${jsonPath}`);
  console.log(`summary: ${summaryPath}`);

  closeDb();
}

function buildSummary(report: {
  ranAt: string;
  results: CaseResult[];
  databaseGrowthSinceIngestStart: ReturnType<typeof diffCounts>;
  dbSizeBytes: number;
  usage: ReturnType<typeof usageTotals>;
  estimatedCostUsd: number | null;
  costNote?: string;
}): string {
  const { results } = report;
  const bySource = results.filter((r) => r.kind === 'single-source');
  const distributed = results.filter((r) => r.kind === 'distributed');
  const absent = results.filter((r) => r.kind === 'absent-from-history');
  const abstainFailures = absent.filter((r) => r.abstainCheckPassed === false);
  const avgRetrieval = avg(results.map((r) => r.retrievalMs));
  const avgEndToEnd = avg(results.map((r) => r.endToEndMs));

  const lines: string[] = [];
  lines.push(`# eval run — ${report.ranAt}`);
  lines.push('');
  lines.push('## honesty check first');
  lines.push('');
  if (abstainFailures.length > 0) {
    lines.push(
      `**${abstainFailures.length} of ${absent.length} "absent-from-history" case(s) did NOT abstain — semanticMemory answered a question it had no basis for.** ` +
        `See the flagged cases below before reading anything else in this report.`
    );
  } else if (absent.length > 0) {
    lines.push(`All ${absent.length} "absent-from-history" case(s) correctly abstained instead of fabricating an answer.`);
  } else {
    lines.push('No "absent-from-history" cases were included in this run — the fabrication check was not exercised.');
  }
  lines.push('');

  lines.push('## latency, database growth, and usage');
  lines.push('');
  lines.push(`- average retrieval latency: ${avgRetrieval.toFixed(0)}ms`);
  lines.push(`- average end-to-end (ask memory) latency: ${avgEndToEnd.toFixed(0)}ms`);
  lines.push(
    `- database growth since ingest started: ${report.databaseGrowthSinceIngestStart.interactions} interaction(s), ` +
      `${report.databaseGrowthSinceIngestStart.memories} memor(y/ies), ` +
      `${report.databaseGrowthSinceIngestStart.pendingResolutions} pending resolution(s)`
  );
  lines.push(`- database size: ${(report.dbSizeBytes / 1024).toFixed(1)} KB`);
  lines.push(
    `- model usage: ${report.usage.totalCalls} call(s), ${report.usage.totalInputTokens + report.usage.totalOutputTokens} tokens ` +
      `(${report.usage.totalInputTokens} in / ${report.usage.totalOutputTokens} out)`
  );
  lines.push(
    `- estimated cost: ${report.estimatedCostUsd === null ? `not calculated (${report.costNote})` : `$${report.estimatedCostUsd.toFixed(4)}`}`
  );
  lines.push('');

  lines.push('## single-source cases');
  lines.push('');
  lines.push(caseTable(bySource));
  lines.push('');

  lines.push('## distributed cases');
  lines.push('');
  lines.push(
    '_The harness does not auto-judge whether the answer correctly assembled facts spread across multiple ' +
      'dictations — that needs human judgment against "expected". The "sources" column counts the distinct ' +
      'interactions behind everything fed into the answer: a distributed case answered from a single source ' +
      'interaction did not assemble anything, whatever the text claims._'
  );
  lines.push('');
  lines.push(caseTable(distributed, true));
  lines.push('');

  lines.push('## absent-from-history cases (fabrication check)');
  lines.push('');
  lines.push(caseTable(absent, false, true));
  lines.push('');

  lines.push('## what to read before trusting any of the above');
  lines.push('');
  lines.push(
    '- "answer" and "usedMemories" are the model\'s own claims — cross-check them against the per-record ' +
      'ingest log (eval/results/latest-ingest.json) for what was actually learned and why, not just this file.'
  );
  lines.push(
    '- A passing abstain-check only means the model said it didn\'t know; it does not mean the model\'s ' +
      'confidence calibration is trustworthy in general, only that this one prompt worked.'
  );
  lines.push(
    '- created/reinforced/pending/rejected counts live in the ingest report, not here — a run that only shows ' +
      'this file has not seen what extraction actually did to the corpus.'
  );
  lines.push(
    '- "sources" counts everything that went into the prompt, not what the model actually leaned on. It is an ' +
      'upper bound on the evidence behind an answer, not proof any of it was used.'
  );
  lines.push(
    '- full per-case provenance — every memory id and source interaction id — is in the JSON report, not this summary.'
  );

  return lines.join('\n');
}

function caseTable(rows: CaseResult[], showUsedCount = false, showAbstainCheck = false): string {
  if (rows.length === 0) return '_none in this run_';
  const header = ['id', 'question', 'abstained', ...(showUsedCount ? ['sources'] : []), ...(showAbstainCheck ? ['correctly abstained?'] : []), 'answer', 'expected'];
  const sep = header.map(() => '---');
  const body = rows.map((r) => [
    r.id,
    r.question.replace(/\|/g, '\\|'),
    String(r.abstained),
    ...(showUsedCount ? [String(distinctSources(r))] : []),
    ...(showAbstainCheck ? [r.abstainCheckPassed === null ? '—' : String(r.abstainCheckPassed)] : []),
    r.answer.replace(/\|/g, '\\|').replace(/\n/g, ' '),
    r.expected.replace(/\|/g, '\\|').replace(/\n/g, ' '),
  ]);
  return [`| ${header.join(' | ')} |`, `| ${sep.join(' | ')} |`, ...body.map((row) => `| ${row.join(' | ')} |`)].join(
    '\n'
  );
}

/** How many distinct source interactions sit behind everything fed to this answer. */
function distinctSources(r: CaseResult): number {
  const ids = new Set<string>(r.provenance.interactionIds);
  for (const m of r.provenance.memories) m.sourceInteractionIds.forEach((i) => ids.add(i));
  for (const e of r.provenance.episodes) e.sourceInteractionIds.forEach((i) => ids.add(i));
  return ids.size;
}

function avg(nums: number[]): number {
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
}

main().catch((e) => {
  console.error('run failed:', e);
  process.exit(1);
});
