import { ipcMain, BrowserWindow } from 'electron';
import { IPC_CHANNELS } from '../shared/types';
import type {
  AppContext,
  DictionaryEntry,
  ExportResult,
  AssistantResponse,
  Interaction,
  Memory,
  MemoryWithProvenance,
  NewMemoryInput,
  PendingResolutionWithContext,
  SettingsStatus,
  Shortcut,
  Style,
} from '../shared/types';
import { submitTranscript } from './pipeline';
import { answerAssistant } from './assistant/answer';
import { listInteractions } from './memory/interactions';
import {
  createMemory,
  listEpisodes,
  listMemories,
  updateMemoryContent,
  deleteMemory,
} from './memory/store';
import {
  countPendingResolutions,
  dismissCandidate,
  keepExistingMemory,
  listPendingResolutions,
  replaceWithCandidate,
} from './memory/resolutions';
import {
  listStyles,
  upsertStyle,
  deleteStyle,
  listDictionary,
  upsertDictionaryEntry,
  deleteDictionaryEntry,
  listShortcuts,
  upsertShortcut,
  deleteShortcut,
} from './settings/store';
import { setExtractionEnabled, setPatternThreshold } from './settings/appSettings';
import { getSettingsStatus } from './settings/status';
import {
  exportAllData,
  resetDatabaseAndRelaunch,
  resetMemories,
  resetMemoriesAndInteractions,
} from './settings/adminActions';

let activeApp: AppContext = 'messages';

export function registerIpcHandlers(getOverlayWindow: () => BrowserWindow | null): void {
  ipcMain.handle(IPC_CHANNELS.startDictation, async () => {
    getOverlayWindow()?.showInactive();
  });

  ipcMain.handle(IPC_CHANNELS.stopDictation, async () => {
    getOverlayWindow()?.hide();
  });

  ipcMain.handle(
    IPC_CHANNELS.submitTranscript,
    async (_e, rawText: string, appContext: AppContext): Promise<Interaction> => {
      const result = await submitTranscript(rawText, appContext);
      console.log('[submit]', result.timings, {
        created: result.extraction?.created.length ?? 0,
        reinforced: result.extraction?.reinforced.length ?? 0,
        pending: result.extraction?.pending.length ?? 0,
        rejected: result.extraction?.rejected.length ?? 0,
      });
      return result.interaction;
    },
  );

  ipcMain.handle(
    IPC_CHANNELS.askAssistant,
    async (_e, request: string, appContext: AppContext): Promise<AssistantResponse> =>
      answerAssistant(request, appContext),
  );

  ipcMain.handle(IPC_CHANNELS.getActiveApp, async () => activeApp);

  ipcMain.handle(IPC_CHANNELS.setActiveApp, async (_e, appContext: AppContext) => {
    activeApp = appContext;
  });

  ipcMain.handle(IPC_CHANNELS.listInteractions, async () => listInteractions());

  ipcMain.handle(IPC_CHANNELS.listMemories, async (): Promise<MemoryWithProvenance[]> =>
    listMemories(),
  );

  ipcMain.handle(IPC_CHANNELS.listEpisodes, async (): Promise<MemoryWithProvenance[]> =>
    listEpisodes(),
  );

  ipcMain.handle(
    IPC_CHANNELS.createMemory,
    async (_e, input: NewMemoryInput): Promise<Memory> =>
      createMemory({
        type: input.type,
        content: input.content,
        subject: input.subject ?? null,
        useCase: input.useCase,
        origin: 'user',
      }),
  );

  ipcMain.handle(IPC_CHANNELS.updateMemory, async (_e, id: string, content: string) =>
    updateMemoryContent(id, content),
  );

  ipcMain.handle(IPC_CHANNELS.deleteMemory, async (_e, id: string) => {
    deleteMemory(id);
  });

  ipcMain.handle(IPC_CHANNELS.listStyles, async (): Promise<Style[]> => listStyles());

  ipcMain.handle(
    IPC_CHANNELS.upsertStyle,
    async (_e, appContext: AppContext, instructions: string): Promise<Style> =>
      upsertStyle(appContext, instructions),
  );

  ipcMain.handle(IPC_CHANNELS.deleteStyle, async (_e, appContext: AppContext) => {
    deleteStyle(appContext);
  });

  ipcMain.handle(IPC_CHANNELS.listDictionary, async (): Promise<DictionaryEntry[]> =>
    listDictionary(),
  );

  ipcMain.handle(
    IPC_CHANNELS.upsertDictionaryEntry,
    async (_e, word: string, transformedWord: string): Promise<DictionaryEntry> =>
      upsertDictionaryEntry(word, transformedWord),
  );

  ipcMain.handle(IPC_CHANNELS.deleteDictionaryEntry, async (_e, word: string) => {
    deleteDictionaryEntry(word);
  });

  ipcMain.handle(IPC_CHANNELS.listShortcuts, async (): Promise<Shortcut[]> => listShortcuts());

  ipcMain.handle(
    IPC_CHANNELS.upsertShortcut,
    async (_e, phrase: string, expansion: string): Promise<Shortcut> =>
      upsertShortcut(phrase, expansion),
  );

  ipcMain.handle(IPC_CHANNELS.deleteShortcut, async (_e, phrase: string) => {
    deleteShortcut(phrase);
  });

  ipcMain.handle(IPC_CHANNELS.getSettingsStatus, async (): Promise<SettingsStatus> =>
    getSettingsStatus(),
  );

  ipcMain.handle(IPC_CHANNELS.setPatternThreshold, async (_e, value: number) => {
    setPatternThreshold(value);
  });

  ipcMain.handle(IPC_CHANNELS.setExtractionEnabled, async (_e, enabled: boolean) => {
    setExtractionEnabled(enabled);
  });

  ipcMain.handle(IPC_CHANNELS.exportData, async (): Promise<ExportResult> => exportAllData());

  ipcMain.handle(IPC_CHANNELS.resetMemories, async () => {
    resetMemories();
  });

  ipcMain.handle(IPC_CHANNELS.resetMemoriesAndInteractions, async () => {
    resetMemoriesAndInteractions();
  });

  ipcMain.handle(IPC_CHANNELS.resetDatabase, async () => {
    resetDatabaseAndRelaunch();
  });

  ipcMain.handle(
    IPC_CHANNELS.listPendingResolutions,
    async (): Promise<PendingResolutionWithContext[]> => listPendingResolutions(),
  );

  ipcMain.handle(IPC_CHANNELS.countPendingResolutions, async (): Promise<number> =>
    countPendingResolutions(),
  );

  ipcMain.handle(IPC_CHANNELS.keepPendingMemory, async (_e, id: string) => {
    keepExistingMemory(id);
  });

  ipcMain.handle(IPC_CHANNELS.replacePendingMemory, async (_e, id: string) => {
    replaceWithCandidate(id);
  });

  ipcMain.handle(IPC_CHANNELS.dismissPendingCandidate, async (_e, id: string) => {
    dismissCandidate(id);
  });
}