/**
 * useInputCapture — Captures and throttles mouse/keyboard input events.
 * Sends input commands via LiveKit data channel to the host.
 * Throttles mousemove events to ~60fps for performance.
 */
import { useCallback, useRef } from 'react';
import { INPUT_THROTTLE_MS } from '../lib/constants';

/**
 * Provides a sendInput function that sends input commands via the data channel.
 * @param {object} dataChannel - Data channel object with send() method
 * @returns {{ sendInput: Function }}
 */
export default function useInputCapture(dataChannel) {
  const lastMoveTime = useRef(0);
  const pendingMove = useRef(null);
  const throttleTimer = useRef(null);

  const sendInput = useCallback((command) => {
    if (!dataChannel?.send) return;

    // Throttle mousemove to ~60fps
    if (command.type === 'mousemove') {
      const now = performance.now();
      const elapsed = now - lastMoveTime.current;

      if (elapsed < INPUT_THROTTLE_MS) {
        pendingMove.current = command;

        if (!throttleTimer.current) {
          throttleTimer.current = setTimeout(() => {
            if (pendingMove.current) {
              dataChannel.send(pendingMove.current);
              lastMoveTime.current = performance.now();
              pendingMove.current = null;
            }
            throttleTimer.current = null;
          }, INPUT_THROTTLE_MS - elapsed);
        }
        return;
      }

      lastMoveTime.current = now;
    }

    // All other events are sent immediately
    dataChannel.send(command);
  }, [dataChannel]);

  return { sendInput };
}
