/**
 * Clipboard utility with Strategy Pattern.
 * Two implementations: BrowserClipboardStrategy (navigator.clipboard API)
 * and ElectronClipboardStrategy (window.electronAPI bridge).
 * Both are interchangeable through a common interface.
 */
import { isElectron } from '../env';

const BrowserClipboardStrategy = {
  /** Read text from the system clipboard (requires HTTPS + user gesture). */
  async read() {
    try {
      return await navigator.clipboard.readText();
    } catch {
      return null;
    }
  },

  /** Write text to the system clipboard. */
  async write(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  },
};

const ElectronClipboardStrategy = {
  /** Read text from the system clipboard via Electron IPC. */
  async read() {
    try {
      return await window.electronAPI.readClipboard();
    } catch {
      return null;
    }
  },

  /** Write text to the system clipboard via Electron IPC. */
  async write(text) {
    try {
      await window.electronAPI.writeClipboard(text);
      return true;
    } catch {
      return false;
    }
  },
};

/** Active clipboard strategy based on runtime environment. */
export const clipboard = isElectron
  ? ElectronClipboardStrategy
  : BrowserClipboardStrategy;
