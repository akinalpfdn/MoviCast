/**
 * IPC channel name constants.
 * Single source of truth for all Electron IPC communication.
 * Both main process and preload script import from here.
 */

const CHANNELS = {
  GET_MONITORS: 'get-monitors',
  START_CAPTURE: 'start-capture',
  STOP_CAPTURE: 'stop-capture',
  SIMULATE_INPUT: 'simulate-input',
  READ_CLIPBOARD: 'read-clipboard',
  WRITE_CLIPBOARD: 'write-clipboard',
  CLIPBOARD_CHANGED: 'clipboard-changed',
  INPUT_COMMAND: 'input-command',
};

module.exports = CHANNELS;
