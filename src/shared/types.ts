// Types shared across main, preload, and renderer processes.

/** Identifier of the app being dictated into (e.g. 'messages', 'mail'). Stored as-is in the DB. */
export type AppContext = string;

export type InteractionMode = 'dictation' | 'assistant';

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

/** A memory plus the interactions it was derived from, for "why semanticMemory knows this" UI. */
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

export interface AssistantResponse {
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
 * Surface exposed on `window.semanticMemory` by the preload script.
 */
export interface SemanticMemoryBridge {
  startDictation: () => Promise<void>;
  stopDictation: () => Promise<void>;
  submitTranscript: (rawText: string, appContext: AppContext) => Promise<Interaction>;
  askAssistant: (request: string, appContext: AppContext) => Promise<AssistantResponse>;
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
  startDictation: 'semanticMemory:startDictation',
  stopDictation: 'semanticMemory:stopDictation',
  submitTranscript: 'semanticMemory:submitTranscript',
  askAssistant: 'semanticMemory:askAssistant',
  getActiveApp: 'semanticMemory:getActiveApp',
  setActiveApp: 'semanticMemory:setActiveApp',
  listInteractions: 'semanticMemory:listInteractions',
  listMemories: 'semanticMemory:listMemories',
  listEpisodes: 'semanticMemory:listEpisodes',
  createMemory: 'semanticMemory:createMemory',
  updateMemory: 'semanticMemory:updateMemory',
  deleteMemory: 'semanticMemory:deleteMemory',

  listStyles: 'semanticMemory:listStyles',
  upsertStyle: 'semanticMemory:upsertStyle',
  deleteStyle: 'semanticMemory:deleteStyle',

  listDictionary: 'semanticMemory:listDictionary',
  upsertDictionaryEntry: 'semanticMemory:upsertDictionaryEntry',
  deleteDictionaryEntry: 'semanticMemory:deleteDictionaryEntry',

  listShortcuts: 'semanticMemory:listShortcuts',
  upsertShortcut: 'semanticMemory:upsertShortcut',
  deleteShortcut: 'semanticMemory:deleteShortcut',

  getSettingsStatus: 'semanticMemory:getSettingsStatus',
  setPatternThreshold: 'semanticMemory:setPatternThreshold',
  setExtractionEnabled: 'semanticMemory:setExtractionEnabled',
  exportData: 'semanticMemory:exportData',
  resetMemories: 'semanticMemory:resetMemories',
  resetMemoriesAndInteractions: 'semanticMemory:resetMemoriesAndInteractions',
  resetDatabase: 'semanticMemory:resetDatabase',

  listPendingResolutions: 'semanticMemory:listPendingResolutions',
  countPendingResolutions: 'semanticMemory:countPendingResolutions',
  keepPendingMemory: 'semanticMemory:keepPendingMemory',
  replacePendingMemory: 'semanticMemory:replacePendingMemory',
  dismissPendingCandidate: 'semanticMemory:dismissPendingCandidate',
} as const;
