/**
 * useHostBridge — Bridges LiveKit data channel with Electron native modules.
 * On the host side: receives input commands from client via data channel
 * and forwards them to Electron for nut.js simulation.
 * Also handles bidirectional clipboard sync.
 */
import { useEffect, useRef } from 'react';
import { isElectron } from '../env';
import { MESSAGE_TYPES } from '../lib/constants';

/**
 * Wire data channel messages to Electron native APIs.
 * Only active when running in Electron (host mode).
 * @param {object} dataChannel - Data channel with send() and onMessage()
 */
export default function useHostBridge(dataChannel) {
  const clipboardUnsubRef = useRef(null);

  useEffect(() => {
    if (!isElectron || !dataChannel) return;

    // Listen for input commands and clipboard from remote client
    const unsubData = dataChannel.onMessage((data) => {
      switch (data.type) {
        case MESSAGE_TYPES.MOUSE_MOVE:
        case MESSAGE_TYPES.MOUSE_DOWN:
        case MESSAGE_TYPES.MOUSE_UP:
        case MESSAGE_TYPES.KEY_DOWN:
        case MESSAGE_TYPES.KEY_UP:
        case MESSAGE_TYPES.SCROLL:
          window.electronAPI.simulateInput(data);
          break;

        case MESSAGE_TYPES.CLIPBOARD:
          if (data.text) {
            window.electronAPI.writeClipboard(data.text);
          }
          break;
      }
    });

    // Listen for local clipboard changes and send to remote client
    clipboardUnsubRef.current = window.electronAPI.onClipboardChange((text) => {
      dataChannel.send({ type: MESSAGE_TYPES.CLIPBOARD, text });
    });

    return () => {
      unsubData();
      clipboardUnsubRef.current?.();
    };
  }, [dataChannel]);
}
