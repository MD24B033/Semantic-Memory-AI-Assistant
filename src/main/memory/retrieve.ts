// Selects what Semantic Memory AI Assistant has to work with when answering a request in a given
// app: memories scoped to that app (plus global ones), a few recent
// episodes, and recent dictations in that app for continuity.

import { getDb } from '../db';
import { recentInApp } from './interactions';
import { toMemory, type MemoryRow } from './store';
import type { AppContext, Interaction, Memory, MemoryUseCase } from '../../shared/types';

export interface RetrievedContext {
  /** preferences/facts/skills scoped to this app's use case, plus global ones */
  memories: Memory[];
  recentEpisodes: Memory[];
  recentInteractions: Interaction[];
}

const MEMORY_LIMIT = 12;
const EPISODE_LIMIT = 5;
const INTERACTION_LIMIT = 5;

export function retrieveContext(appContext: AppContext): RetrievedContext {
  const db = getDb();

  const memories = db
    .prepare(
      `SELECT * FROM memories
        WHERE status = 'active' AND type IN ('preference', 'fact', 'skill')
          AND (use_case = 'global' OR use_case = ?)
        ORDER BY occurrences DESC, updated_at DESC
        LIMIT ?`
    )
    .all(appContext as MemoryUseCase, MEMORY_LIMIT) as MemoryRow[];

  const recentEpisodes = db
    .prepare(
      `SELECT * FROM memories
        WHERE status = 'active' AND type = 'episode'
        ORDER BY occurred_at DESC
        LIMIT ?`
    )
    .all(EPISODE_LIMIT) as MemoryRow[];

  return {
    memories: memories.map(toMemory),
    recentEpisodes: recentEpisodes.map(toMemory),
    recentInteractions: recentInApp(appContext, INTERACTION_LIMIT),
  };
}
