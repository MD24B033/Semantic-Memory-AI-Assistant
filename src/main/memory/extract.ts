// Decides what a dictation leaves behind.
//
// ─────────────────────────────────────────────────────────────────────────────
// THE CRITERION BELOW IS A PLACEHOLDER AND IS NOT YOUR POSITION.
//
// What extraction keeps and what it discards is the product decision this
// whole system rests on. It has to come from you, not from a default someone
// else wrote. Replace CRITERION before trusting anything this produces.
//
// The current text deliberately keeps almost everything, which is the failure
// mode the assignment warns about: a system that learns ten things when three
// create value. If you run it as-is, expect noise.
// ─────────────────────────────────────────────────────────────────────────────

import { completeJson } from '../llm';
import { logExtractionRun, logModelCall } from '../settings/usage';
import { createMemory, reinforceMemory, listMemories } from './store';
import { createPendingResolution } from './resolutions';
import type {
  AppContext,
  Interaction,
  Memory,
  MemoryType,
  MemoryUseCase,
  PendingResolution,
} from '../../shared/types';

const CRITERION = `
PLACEHOLDER — replace this.

Keep anything that could be useful in a later dictation.
`;

const SYSTEM = `You read a single dictation and decide what, if anything, is
worth remembering about the person who spoke it.

What qualifies:
${CRITERION}

Never infer things the speaker did not say. Do not guess at mood, personality,
health, relationships, or ability. If a dictation contains nothing that
qualifies, return an empty array — that is the normal case, not a failure.

Return JSON only, no prose, in this shape:

{"memories": [
  {
    "type": "episode" | "preference" | "skill" | "fact",
    "content": "one sentence, in the third person",
    "subject": "what a preference is about, or null",
    "useCase": "global" | "dictation" | "mail" | "personal_chat" | "code",
    "reason": "why this qualifies under the criterion"
  }
]}`;

interface Candidate {
  type: MemoryType;
  content: string;
  subject: string | null;
  useCase: MemoryUseCase;
  reason: string;
}

export interface ExtractionResult {
  created: Memory[];
  reinforced: Memory[];
  /**
   * Contradictions found but not acted on — the existing memory is left
   * active and unchanged until a person resolves each one. See
   * memory/resolutions.ts.
   */
  pending: PendingResolution[];
  /** candidates the model produced that were dropped, and why */
  rejected: Array<{ candidate: Candidate; reason: string }>;
  usage: { inputTokens: number; outputTokens: number; ms: number };
}

export async function extractFrom(
  interaction: Interaction
): Promise<ExtractionResult> {
  const source = interaction.formattedText ?? interaction.rawAsr;

  const { value, usage } = await completeJson<{ memories: Candidate[] }>(
    SYSTEM,
    [
      `App: ${interaction.appContext ?? 'unknown'}`,
      `When: ${interaction.occurredAt}`,
      ``,
      source,
    ].join('\n')
  );
  logModelCall('extract', usage);

  const created: Memory[] = [];
  const reinforced: Memory[] = [];
  const pending: PendingResolution[] = [];
  const rejected: ExtractionResult['rejected'] = [];

  const existing = listMemories();

  for (const c of value.memories ?? []) {
    if (!c.content?.trim()) {
      rejected.push({ candidate: c, reason: 'empty content' });
      continue;
    }

    const match = findMatch(c, existing);

    if (match?.kind === 'same') {
      reinforced.push(
        reinforceMemory(match.memory.id, {
          interactionId: interaction.id,
          reason: c.reason,
        })
      );
      continue;
    }

    if (match?.kind === 'contradicts') {
      // Do not decide this silently — not even when the stored memory came
      // from extraction rather than a user edit. Record it and leave the
      // existing memory exactly as it is; a person resolves it from the
      // memory view's "pending" tab (see memory/resolutions.ts).
      pending.push(
        createPendingResolution({
          memoryId: match.memory.id,
          interactionId: interaction.id,
          candidate: {
            type: c.type,
            content: c.content,
            subject: c.subject,
            useCase: c.useCase,
            reason: c.reason,
          },
        })
      );
      continue;
    }

    created.push(
      createMemory({
        type: c.type,
        content: c.content,
        subject: c.subject,
        useCase: c.useCase,
        occurredAt: c.type === 'episode' ? interaction.occurredAt : null,
        sources: [{ interactionId: interaction.id, reason: c.reason }],
      })
    );
  }

  logExtractionRun(interaction.id, {
    created: created.length,
    reinforced: reinforced.length,
    pending: pending.length,
    rejected: rejected.length,
  });

  return { created, reinforced, pending, rejected, usage };
}

/**
 * Naive matching: same type and subject, with heavy word overlap.
 *
 * This is deliberately crude. Real deduplication wants embeddings, or a second
 * model call comparing the candidate to what is already stored. Swap this out
 * once the criterion is settled and you know what "the same memory" means.
 *
 * The 0.3–0.6 "contradicts" band used to fail cheaply: a false positive here
 * meant, at worst, an unwanted silent supersede or an unwanted rejection.
 * Since a contradiction now creates a pending resolution someone has to look
 * at and decide on (see memory/resolutions.ts), a false positive costs the
 * person an actual interruption — two claims that merely share vocabulary can
 * land in their queue looking like a disagreement that was never real. The
 * heuristic is left as-is per instruction, but its precision is no longer a
 * free variable — see ARCHITECTURE.md's "Part A" note.
 */
function findMatch(
  candidate: Candidate,
  existing: Memory[]
): { kind: 'same' | 'contradicts'; memory: Memory } | null {
  if (candidate.type === 'episode') return null; // episodes are not deduped

  const pool = existing.filter(
    (m) =>
      m.type === candidate.type &&
      (m.subject ?? null) === (candidate.subject ?? null)
  );
  if (pool.length === 0) return null;

  const words = (s: string) =>
    new Set(s.toLowerCase().split(/\W+/).filter((w) => w.length > 3));

  const cw = words(candidate.content);

  for (const m of pool) {
    const mw = words(m.content);
    const shared = [...cw].filter((w) => mw.has(w)).length;
    const overlap = shared / Math.max(cw.size, mw.size, 1);

    if (overlap > 0.6) return { kind: 'same', memory: m };
    if (overlap > 0.3) return { kind: 'contradicts', memory: m };
  }

  return null;
}