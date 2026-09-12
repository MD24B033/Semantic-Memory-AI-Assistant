// Types shared across main, preload, and renderer processes.

/** Identifier of the app being dictated into (e.g. 'messages', 'mail'). Stored as-is in the DB. */
export type AppContext = string;

export type InteractionMode = 'dictation' | 'hey_kivi';

export interface Interaction {
  id: string;
  rawAsr: string;
  formattedText: string | null;
  appContext: AppContext | null;
  mode: InteractionMode;
  occurredAt: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export type MemoryType = 'episode' | 'preference' | 'skill' | 'fact';
export type MemoryUseCase = 'global' | 'dictation' | 'mail' | 'personal_chat' | 'code';
export type MemoryOrigin = 'extracted' | 'user';
export type MemoryStatus = 'active' | 'superseded' | 'deleted';

export interface Memory {
  id: string;
  type: MemoryType;
  content: string;
  useCase: MemoryUseCase;
  subject: string | null;
  occurredAt: string | null;
  status: MemoryStatus;
  supersedes: string | null;
  occurrences: number;
  origin: MemoryOrigin;
  createdAt: string;
  updatedAt: string;
}

/** A memory plus the interactions it was derived from, for "why kivi knows this" UI. */
export interface MemoryWithProvenance extends Memory {
  sources: Array<{
    id: string;
    rawAsr: string;
    occurredAt: string;
    appContext: string | null;
  }>;
}

/** A user-authored memory, entered directly in the memory view rather than extracted. */
export interface NewMemoryInput {
  type: Exclude<MemoryType, 'episode'>;
  content: string;
  subject?: string | null;
  useCase?: MemoryUseCase;
}

export interface HeyKiviResponse {
  text: string;
  usedMemories: string[];
  abstained: boolean;
}

export type PendingResolutionStatus = 'pending' | 'kept' | 'replaced' | 'dismissed';

/** The candidate memory extraction found, before anyone has decided about it. */
export interface PendingResolutionCandidate {
  type: MemoryType;
  content: string;
  subject: string | null;
  useCase: MemoryUseCase;
  reason: string | null;
}

export interface PendingResolution {
  id: string;
  memoryId: string;
  interactionId: string;
  candidate: PendingResolutionCandidate;
  status: PendingResolutionStatus;
  resolvedAt: string | null;
  createdAt: string;
}

/**
 * A pending resolution plus both sides of the disagreement, in full — the
 * stored memory with its own sources, and the interaction that produced the
 * candidate. Shown together so the decision isn't made blind.
 */
export interface PendingResolutionWithContext {
  id: string;
  createdAt: string;
  candidate: PendingResolutionCandidate;
  sourceInteraction: Interaction;
  existingMemory: MemoryWithProvenance;
}

/** Per-app formatting instructions, applied when a dictation lands in that app. */
export interface Style {
  appContext: AppContext;
  instructions: string;
}

/** Exact word substitution, applied to every dictation before formatting. */
export interface DictionaryEntry {
  word: string;
  transformedWord: string;
}

/** A trigger phrase that expands into fixed text, applied before dictionary substitutions. */
export interface Shortcut {
  phrase: string;
  expansion: string;
}

/** Everything the settings view's read-only section shows, fetched in one call. */
export interface SettingsStatus {
  model: {
    name: string;
    /** whether GROQ_API_KEY is set — never the key itself */
    apiKeyPresent: boolean;
  };
  database: {
    path: string;
    sizeBytes: number;
  };
  counts: {
    interactions: number;
    memoriesByType: Record<MemoryType, number>;
    superseded: number;
    deleted: number;
    pendingResolutions: number;
  };
  lastExtraction: {
    ranAt: string;
    created: number;
    reinforced: number;
    pending: number;
    rejected: number;
  } | null;
  usage: {
    totalCalls: number;
    totalInputTokens: number;
    totalOutputTokens: number;
  };
  settings: {
    patternThreshold: number;
    extractionEnabled: boolean;
  };
}

export interface ExportResult {
  saved: boolean;
  path: string | null;
}

/**
 * Surface exposed on `window.kivi` by the preload script.
 */
export interface KiviBridge {
  startDictation: () => Promise<void>;
  stopDictation: () => Promise<void>;
  submitTranscript: (rawText: string, appContext: AppContext) => Promise<Interaction>;
  askHeyKivi: (request: string, appContext: AppContext) => Promise<HeyKiviResponse>;
  getActiveApp: () => Promise<AppContext>;
  setActiveApp: (appContext: AppContext) => Promise<void>;
  listInteractions: () => Promise<Interaction[]>;
  listMemories: () => Promise<MemoryWithProvenance[]>;
  listEpisodes: () => Promise<MemoryWithProvenance[]>;
  createMemory: (input: NewMemoryInput) => Promise<Memory>;
  updateMemory: (id: string, content: string) => Promise<Memory>;
  deleteMemory: (id: string) => Promise<void>;

  listStyles: () => Promise<Style[]>;
  upsertStyle: (appContext: AppContext, instructions: string) => Promise<Style>;
  deleteStyle: (appContext: AppContext) => Promise<void>;

  listDictionary: () => Promise<DictionaryEntry[]>;
  upsertDictionaryEntry: (word: string, transformedWord: string) => Promise<DictionaryEntry>;
  deleteDictionaryEntry: (word: string) => Promise<void>;

  listShortcuts: () => Promise<Shortcut[]>;
  upsertShortcut: (phrase: string, expansion: string) => Promise<Shortcut>;
  deleteShortcut: (phrase: string) => Promise<void>;

  getSettingsStatus: () => Promise<SettingsStatus>;
  setPatternThreshold: (value: number) => Promise<void>;
  setExtractionEnabled: (enabled: boolean) => Promise<void>;
  exportData: () => Promise<ExportResult>;
  resetMemories: () => Promise<void>;
  resetMemoriesAndInteractions: () => Promise<void>;
  resetDatabase: () => Promise<void>;

  listPendingResolutions: () => Promise<PendingResolutionWithContext[]>;
  countPendingResolutions: () => Promise<number>;
  keepPendingMemory: (id: string) => Promise<void>;
  replacePendingMemory: (id: string) => Promise<void>;
  dismissPendingCandidate: (id: string) => Promise<void>;
}

export const IPC_CHANNELS = {
  startDictation: 'kivi:startDictation',
  stopDictation: 'kivi:stopDictation',
  submitTranscript: 'kivi:submitTranscript',
  askHeyKivi: 'kivi:askHeyKivi',
  getActiveApp: 'kivi:getActiveApp',
  setActiveApp: 'kivi:setActiveApp',
  listInteractions: 'kivi:listInteractions',
  listMemories: 'kivi:listMemories',
  listEpisodes: 'kivi:listEpisodes',
  createMemory: 'kivi:createMemory',
  updateMemory: 'kivi:updateMemory',
  deleteMemory: 'kivi:deleteMemory',

  listStyles: 'kivi:listStyles',
  upsertStyle: 'kivi:upsertStyle',
  deleteStyle: 'kivi:deleteStyle',

  listDictionary: 'kivi:listDictionary',
  upsertDictionaryEntry: 'kivi:upsertDictionaryEntry',
  deleteDictionaryEntry: 'kivi:deleteDictionaryEntry',

  listShortcuts: 'kivi:listShortcuts',
  upsertShortcut: 'kivi:upsertShortcut',
  deleteShortcut: 'kivi:deleteShortcut',

  getSettingsStatus: 'kivi:getSettingsStatus',
  setPatternThreshold: 'kivi:setPatternThreshold',
  setExtractionEnabled: 'kivi:setExtractionEnabled',
  exportData: 'kivi:exportData',
  resetMemories: 'kivi:resetMemories',
  resetMemoriesAndInteractions: 'kivi:resetMemoriesAndInteractions',
  resetDatabase: 'kivi:resetDatabase',

  listPendingResolutions: 'kivi:listPendingResolutions',
  countPendingResolutions: 'kivi:countPendingResolutions',
  keepPendingMemory: 'kivi:keepPendingMemory',
  replacePendingMemory: 'kivi:replacePendingMemory',
  dismissPendingCandidate: 'kivi:dismissPendingCandidate',
} as const;
