import type { SemanticMemoryBridge } from '../../shared/types';

declare global {
  interface Window {
    semanticMemory: SemanticMemoryBridge;
  }
}

export const semanticMemory: SemanticMemoryBridge = window.semanticMemory;
