/**
 * Preload script — Exposes minimal API surface to the renderer.
 * Uses contextBridge to safely expose IPC methods as window.electronAPI.
 * Only exposes what the renderer actually needs — nothing more.
 */
const { contextBridge, ipcRenderer } = require('electron');
const CHANNELS = require('./channels');

contextBridge.exposeInMainWorld('electronAPI', {
  /** Get available monitors with geometry info. */
  getMonitors: () => ipcRenderer.invoke(CHANNELS.GET_MONITORS),

  /** Start screen capture for selected monitor IDs. */
  startCapture: (monitorIds) => ipcRenderer.invoke(CHANNELS.START_CAPTURE, monitorIds),

  /** Stop all screen captures. */
  stopCapture: () => ipcRenderer.invoke(CHANNELS.STOP_CAPTURE),

  /** Forward an input command to the main process for nut.js simulation. */
  simulateInput: (command) => ipcRenderer.invoke(CHANNELS.SIMULATE_INPUT, command),

  /** Read current system clipboard text. */
  readClipboard: () => ipcRenderer.invoke(CHANNELS.READ_CLIPBOARD),

  /** Write text to system clipboard. */
  writeClipboard: (text) => ipcRenderer.invoke(CHANNELS.WRITE_CLIPBOARD, text),

  /** Register listener for clipboard changes detected by polling. */
  onClipboardChange: (callback) => {
    const handler = (_event, text) => callback(text);
    ipcRenderer.on(CHANNELS.CLIPBOARD_CHANGED, handler);
    return () => ipcRenderer.removeListener(CHANNELS.CLIPBOARD_CHANGED, handler);
  },

  /** Register listener for input commands received via data channel. */
  onInputCommand: (callback) => {
    const handler = (_event, command) => callback(command);
    ipcRenderer.on(CHANNELS.INPUT_COMMAND, handler);
    return () => ipcRenderer.removeListener(CHANNELS.INPUT_COMMAND, handler);
  },
});
