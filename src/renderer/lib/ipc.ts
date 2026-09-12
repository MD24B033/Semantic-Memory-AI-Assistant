import type { KiviBridge } from '../../shared/types';

declare global {
  interface Window {
    kivi: KiviBridge;
  }
}

export const kivi: KiviBridge = window.kivi;
