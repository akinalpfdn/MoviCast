/**
 * useLatency — Measures round-trip time via data channel ping/pong.
 * Sends periodic pings and measures the time until pong response.
 * Also responds to incoming pings with pongs (host side).
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { MESSAGE_TYPES } from '../lib/constants';

const PING_INTERVAL_MS = 3000;

/**
 * Measures RTT latency via data channel ping/pong.
 * @param {object} dataChannel - Data channel with send() and onMessage()
 * @returns {{ latency: number|null }}
 */
export default function useLatency(dataChannel) {
  const [latency, setLatency] = useState(null);
  const pingTimeRef = useRef(null);
  const intervalRef = useRef(null);

  const handleMessage = useCallback((data) => {
    // Received pong — calculate RTT
    if (data.type === MESSAGE_TYPES.PONG && pingTimeRef.current) {
      const rtt = performance.now() - pingTimeRef.current;
      setLatency(Math.round(rtt));
      pingTimeRef.current = null;
    }

    // Received ping — respond with pong (host side)
    if (data.type === MESSAGE_TYPES.PING && dataChannel?.send) {
      dataChannel.send({ type: MESSAGE_TYPES.PONG, timestamp: data.timestamp });
    }
  }, [dataChannel]);

  useEffect(() => {
    if (!dataChannel?.onMessage) return;

    // Register handler via new subscribe API
    const unsub = dataChannel.onMessage(handleMessage);

    // Send periodic pings
    intervalRef.current = setInterval(() => {
      if (dataChannel.send) {
        pingTimeRef.current = performance.now();
        dataChannel.send({
          type: MESSAGE_TYPES.PING,
          timestamp: Date.now(),
        });
      }
    }, PING_INTERVAL_MS);

    return () => {
      unsub();
      clearInterval(intervalRef.current);
    };
  }, [dataChannel, handleMessage]);

  return { latency };
}
