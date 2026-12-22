// Coordinate transcript processing and memory extraction for a single interaction.

import { createInteraction, setFormattedText } from './memory/interactions';
import { formatTranscript } from './memory/format';
import { extractFrom, type ExtractionResult } from './memory/extract';
import { getExtractionEnabled } from './settings/appSettings';
import type { AppContext, Interaction } from '../shared/types';

export interface SubmitResult {
  interaction: Interaction;
  applied: { style: string | null; preferences: string[]; recentContext: string[] };
  extraction: ExtractionResult | null;
  timings: { formatMs: number; extractMs: number | null; totalMs: number };
}

/**
 * Extraction runs after the formatted text is returned, not before — the user
 * should not wait on memory work to see their transcript.
 */
export async function submitTranscript(
  rawAsr: string,
  appContext: AppContext,
  opts: {
    extract?: boolean;
    occurredAt?: string;
    /**
     * Skips the formatting LLM call and uses this text as-is. Used by the
     * eval harness (eval/src/ingest.ts) for corpus records that already
     * carry Sarvam's own formatted_text — real dictation submits never pass
     * this.
     */
    preFormattedText?: string;
    /** Arbitrary extra fields from a corpus record land here, JSON-serialized. */
    metadata?: Record<string, unknown> | null;
  } = {}
): Promise<SubmitResult> {
  const started = Date.now();

  let interaction = createInteraction({
    rawAsr,
    appContext,
    mode: 'dictation',
    occurredAt: opts.occurredAt,
    metadata: opts.metadata,
  });

  let formatted: string;
  let applied: SubmitResult['applied'] = { style: null, preferences: [], recentContext: [] };
  let formatMs = 0;

  if (opts.preFormattedText !== undefined) {
    formatted = opts.preFormattedText;
  } else {
    const result = await formatTranscript(rawAsr, appContext);
    formatted = result.formatted;
    applied = result.applied;
    formatMs = result.usage.ms;
  }

  interaction = setFormattedText(interaction.id, formatted);

  let extraction: ExtractionResult | null = null;
  let extractMs: number | null = null;

  const shouldExtract = opts.extract ?? getExtractionEnabled();

  if (shouldExtract) {
    const t = Date.now();
    try {
      extraction = await extractFrom(interaction);
    } catch (e) {
      console.error('[extract] failed', e);
    }
    extractMs = Date.now() - t;
  }

  return {
    interaction,
    applied,
    extraction,
    timings: {
      formatMs,
      extractMs,
      totalMs: Date.now() - started,
    },
  };
}