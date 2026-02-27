/**
 * useClipboardSync — Syncs clipboard between local browser and remote host via data channel.
 * Polls local clipboard for changes and sends to host.
 * Receives clipboard updates from host and writes to local clipboard.
 * Uses the Strategy Pattern clipboard module (browser vs electron).
 */
import { useEffect, useRef } from 'react';
import { clipboard } from '../lib/clipboard';
import { MESSAGE_TYPES } from '../lib/constants';

const POLL_INTERVAL_MS = 1000;

/**
 * Bidirectional clipboard sync via data channel.
 * @param {object} dataChannel - Data channel with send() and onMessage()
 */
export default function useClipboardSync(dataChannel) {
  const lastTextRef = useRef('');
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!dataChannel?.onMessage) return;

    // Receive clipboard from remote
    const unsub = dataChannel.onMessage((data) => {
      if (data.type === MESSAGE_TYPES.CLIPBOARD && data.text) {
        lastTextRef.current = data.text;
        clipboard.write(data.text);
      }
    });

    // Poll local clipboard and send changes
    intervalRef.current = setInterval(async () => {
      const current = await clipboard.read();
      if (current && current !== lastTextRef.current) {
        lastTextRef.current = current;
        dataChannel.send({ type: MESSAGE_TYPES.CLIPBOARD, text: current });
      }
    }, POLL_INTERVAL_MS);

    return () => {
      unsub();
      clearInterval(intervalRef.current);
    };
  }, [dataChannel]);
}
