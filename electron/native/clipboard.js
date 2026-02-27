/**
 * Clipboard sync module — System clipboard polling and sync.
 * Polls the system clipboard every 500ms and notifies when content changes.
 * Can also write received clipboard content from remote client.
 */
const { clipboard } = require('electron');

const POLL_INTERVAL_MS = 500;

let lastClipboardText = '';
let pollInterval = null;

/**
 * Start polling the system clipboard for changes.
 * @param {Function} onChange - Called with (text) when clipboard content changes
 */
function startPolling(onChange) {
  lastClipboardText = clipboard.readText();

  pollInterval = setInterval(() => {
    const current = clipboard.readText();
    if (current !== lastClipboardText && current.length > 0) {
      lastClipboardText = current;
      onChange(current);
    }
  }, POLL_INTERVAL_MS);
}

/**
 * Stop clipboard polling.
 */
function stopPolling() {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
}

/**
 * Read the current clipboard text.
 * @returns {string}
 */
function readClipboard() {
  return clipboard.readText();
}

/**
 * Write text to the system clipboard.
 * Updates lastClipboardText to prevent echo back.
 * @param {string} text
 */
function writeClipboard(text) {
  lastClipboardText = text;
  clipboard.writeText(text);
}

module.exports = { startPolling, stopPolling, readClipboard, writeClipboard };
