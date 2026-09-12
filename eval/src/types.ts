// Types specific to the eval harness. Nothing in src/ imports from here —
// see eval/README.md for the dependency direction.

/**
 * One line of a corpus JSONL file. Only raw_asr and occurred_at are
 * required — that's the boundary of what Sarvam has actually promised to
 * supply (raw ASR output, LLM-formatted output, and ordinary log metadata).
 * Anything else is optional or derived so a real corpus can't fail to
 * import over a field this harness insisted on but Sarvam never committed to.
 */
export interface CorpusRecord {
  /** required — the raw ASR transcript */
  raw_asr: string;
  /** required — ISO 8601 timestamp of when it was spoken */
  occurred_at: string;
  /** optional — if present, ingest.ts skips the formatting LLM call entirely */
  formatted_text?: string;
  /** optional — which mock app this was dictated into; defaults to 'eval' */
  app_context?: string;
  /** any other field is stored as-is in interactions.metadata as JSON */
  [key: string]: unknown;
}

export type QuestionCaseKind = 'single-source' | 'distributed' | 'absent-from-history';

/**
 * One row of eval/cases/questions.json. See that file and eval/README.md
 * for the full documented shape and worked examples.
 */
export interface QuestionCase {
  /** short, stable, human-assigned id — shows up in every report referencing this case */
  id: string;
  /** the question asked of hey kivi, verbatim */
  question: string;
  /** which mock app hey kivi is asked from; defaults to 'eval' */
  app_context?: string;
  kind: QuestionCaseKind;
  /**
   * Plain-language description of what a correct answer would contain.
   * The harness does not auto-grade against this — it's shown alongside
   * the actual answer in every report so a person can judge correctness
   * themselves, which is deliberate: there's no reliable machine judge for
   * "did this answer really assemble the distributed facts correctly."
   */
  expected: string;
  /** free-text: which corpus records this case's answer should draw from, if relevant */
  notes?: string;
}
