/**
 * useLatency — Measures round-trip time via data channel ping/pong.
 * Sends periodic pings and measures the time until pong response.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { MESSAGE_TYPES } from '../lib/constants';

const PING_INTERVAL_MS = 3000;

/**
 * Measures RTT latency via data channel ping/pong.
 * @param {object} dataChannel - Data channel object with send() and onMessage
 * @returns {{ latency: number|null }}
 */
export default function useLatency(dataChannel) {
  const [latency, setLatency] = useState(null);
  const pingTimeRef = useRef(null);
  const intervalRef = useRef(null);

  // Handle incoming pong messages
  const handleMessage = useCallback((data) => {
    if (data.type === MESSAGE_TYPES.PONG && pingTimeRef.current) {
      const rtt = performance.now() - pingTimeRef.current;
      setLatency(Math.round(rtt));
      pingTimeRef.current = null;
    }

    // If we receive a ping, respond with pong (host side)
    if (data.type === MESSAGE_TYPES.PING && dataChannel?.send) {
      dataChannel.send({ type: MESSAGE_TYPES.PONG, timestamp: data.timestamp });
    }
  }, [dataChannel]);

  useEffect(() => {
    if (!dataChannel) return;

    // Register message handler
    const prevHandler = dataChannel.onMessage;
    dataChannel.onMessage = (data) => {
      handleMessage(data);
      prevHandler?.(data);
    };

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
      clearInterval(intervalRef.current);
      dataChannel.onMessage = prevHandler;
    };
  }, [dataChannel, handleMessage]);

  return { latency };
}
