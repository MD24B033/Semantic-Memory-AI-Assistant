// contextBridge surface. This is the only door between renderer and main —
// keep it strictly typed and free of Node/Electron leakage into the renderer.

import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/types';
import type { AppContext, SemanticMemoryBridge, NewMemoryInput } from '../shared/types';

const semanticMemory: SemanticMemoryBridge = {
  startDictation: () => ipcRenderer.invoke(IPC_CHANNELS.startDictation),
  stopDictation: () => ipcRenderer.invoke(IPC_CHANNELS.stopDictation),
  submitTranscript: (rawText: string, appContext: AppContext) =>
    ipcRenderer.invoke(IPC_CHANNELS.submitTranscript, rawText, appContext),
  askAssistant: (request: string, appContext: AppContext) =>
    ipcRenderer.invoke(IPC_CHANNELS.askAssistant, request, appContext),
  getActiveApp: () => ipcRenderer.invoke(IPC_CHANNELS.getActiveApp),
  setActiveApp: (appContext: AppContext) => ipcRenderer.invoke(IPC_CHANNELS.setActiveApp, appContext),
  listInteractions: () => ipcRenderer.invoke(IPC_CHANNELS.listInteractions),
  listMemories: () => ipcRenderer.invoke(IPC_CHANNELS.listMemories),
  listEpisodes: () => ipcRenderer.invoke(IPC_CHANNELS.listEpisodes),
  createMemory: (input: NewMemoryInput) => ipcRenderer.invoke(IPC_CHANNELS.createMemory, input),
  updateMemory: (id: string, content: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.updateMemory, id, content),
  deleteMemory: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.deleteMemory, id),

  listStyles: () => ipcRenderer.invoke(IPC_CHANNELS.listStyles),
  upsertStyle: (appContext: AppContext, instructions: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.upsertStyle, appContext, instructions),
  deleteStyle: (appContext: AppContext) => ipcRenderer.invoke(IPC_CHANNELS.deleteStyle, appContext),

  listDictionary: () => ipcRenderer.invoke(IPC_CHANNELS.listDictionary),
  upsertDictionaryEntry: (word: string, transformedWord: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.upsertDictionaryEntry, word, transformedWord),
  deleteDictionaryEntry: (word: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.deleteDictionaryEntry, word),

  listShortcuts: () => ipcRenderer.invoke(IPC_CHANNELS.listShortcuts),
  upsertShortcut: (phrase: string, expansion: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.upsertShortcut, phrase, expansion),
  deleteShortcut: (phrase: string) => ipcRenderer.invoke(IPC_CHANNELS.deleteShortcut, phrase),

  getSettingsStatus: () => ipcRenderer.invoke(IPC_CHANNELS.getSettingsStatus),
  setPatternThreshold: (value: number) => ipcRenderer.invoke(IPC_CHANNELS.setPatternThreshold, value),
  setExtractionEnabled: (enabled: boolean) =>
    ipcRenderer.invoke(IPC_CHANNELS.setExtractionEnabled, enabled),
  exportData: () => ipcRenderer.invoke(IPC_CHANNELS.exportData),
  resetMemories: () => ipcRenderer.invoke(IPC_CHANNELS.resetMemories),
  resetMemoriesAndInteractions: () =>
    ipcRenderer.invoke(IPC_CHANNELS.resetMemoriesAndInteractions),
  resetDatabase: () => ipcRenderer.invoke(IPC_CHANNELS.resetDatabase),

  listPendingResolutions: () => ipcRenderer.invoke(IPC_CHANNELS.listPendingResolutions),
  countPendingResolutions: () => ipcRenderer.invoke(IPC_CHANNELS.countPendingResolutions),
  keepPendingMemory: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.keepPendingMemory, id),
  replacePendingMemory: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.replacePendingMemory, id),
  dismissPendingCandidate: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.dismissPendingCandidate, id),
};

contextBridge.exposeInMainWorld('semanticMemory', semanticMemory);
