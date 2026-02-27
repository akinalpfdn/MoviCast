/**
 * useLiveKit — Facade over the LiveKit client SDK.
 * Manages room connection, track subscriptions, data channel, and track publishing.
 * Used in both host mode (publish tracks) and client mode (subscribe to tracks).
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { Room, RoomEvent, Track, LocalVideoTrack } from 'livekit-client';
import { useLiveKitContext } from '../context/LiveKitContext';
import { DATA_CHANNEL_TOPIC } from '../lib/constants';

const LIVEKIT_URL = import.meta.env.VITE_LIVEKIT_URL || 'ws://localhost:7880';

/**
 * Connect to a LiveKit room and manage tracks + data channel.
 * @param {string} token - LiveKit access token
 * @param {string} roomName - Room to join
 * @returns {{ room: Room|null, monitors: Array, videoTracks: Map, dataChannel: object, connectionState: string, publishTracks: Function }}
 */
export default function useLiveKit(token, roomName) {
  const roomRef = useRef(null);
  const [connectionState, setConnectionState] = useState('disconnected');
  const [monitors, setMonitors] = useState([]);
  const [videoTracks, setVideoTracks] = useState(new Map());
  const messageHandlersRef = useRef([]);
  const { onConnected, onDisconnected, onError } = useLiveKitContext();

  // Send data via data channel
  const sendData = useCallback((data) => {
    const room = roomRef.current;
    if (!room) return;

    const encoder = new TextEncoder();
    const payload = encoder.encode(JSON.stringify(data));

    room.localParticipant.publishData(payload, {
      topic: DATA_CHANNEL_TOPIC,
    });
  }, []);

  // Register a data message handler — returns unsubscribe function
  const onDataMessage = useCallback((handler) => {
    messageHandlersRef.current.push(handler);
    return () => {
      messageHandlersRef.current = messageHandlersRef.current.filter((h) => h !== handler);
    };
  }, []);

  // Internal data receive dispatcher
  const onDataReceived = useCallback((payload, participant, kind, topic) => {
    if (topic !== DATA_CHANNEL_TOPIC) return;

    try {
      const decoder = new TextDecoder();
      const data = JSON.parse(decoder.decode(payload));
      for (const handler of messageHandlersRef.current) {
        handler(data);
      }
    } catch {
      // Ignore malformed data
    }
  }, []);

  // Publish captured screen tracks to room (host mode)
  const publishTracks = useCallback(async (captureResults) => {
    const room = roomRef.current;
    if (!room) return;

    for (const result of captureResults) {
      // In Electron, getUserMedia with chromeMediaSourceId captures a specific monitor
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          mandatory: {
            chromeMediaSource: 'desktop',
            chromeMediaSourceId: result.sourceId,
          },
        },
      });

      const videoTrack = stream.getVideoTracks()[0];
      const localTrack = new LocalVideoTrack(videoTrack);

      await room.localParticipant.publishTrack(localTrack, {
        name: `monitor-${result.monitorId}`,
        source: Track.Source.ScreenShare,
        metadata: JSON.stringify(result.metadata),
      });
    }
  }, []);

  // Connect to room
  useEffect(() => {
    if (!token || !roomName) return;

    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
    });

    roomRef.current = room;
    setConnectionState('connecting');

    // Track subscribed — extract monitor metadata (client mode)
    room.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
      if (track.kind === 'video') {
        let metadata = {};
        try {
          metadata = JSON.parse(publication.trackInfo?.metadata || '{}');
        } catch { /* use defaults */ }
        const monitorId = metadata.monitorId || publication.trackSid;

        setMonitors((prev) => {
          if (prev.find((m) => m.id === monitorId)) return prev;
          return [...prev, {
            id: monitorId,
            width: metadata.width || 1920,
            height: metadata.height || 1080,
            x: metadata.x || 0,
            y: metadata.y || 0,
            primary: metadata.primary || false,
          }];
        });

        setVideoTracks((prev) => {
          const next = new Map(prev);
          next.set(monitorId, track.mediaStreamTrack);
          return next;
        });
      }
    });

    room.on(RoomEvent.TrackUnsubscribed, (track, publication) => {
      if (track.kind === 'video') {
        let metadata = {};
        try {
          metadata = JSON.parse(publication.trackInfo?.metadata || '{}');
        } catch { /* use defaults */ }
        const monitorId = metadata.monitorId || publication.trackSid;

        setMonitors((prev) => prev.filter((m) => m.id !== monitorId));
        setVideoTracks((prev) => {
          const next = new Map(prev);
          next.delete(monitorId);
          return next;
        });
      }
    });

    room.on(RoomEvent.DataReceived, onDataReceived);

    room.on(RoomEvent.Connected, () => {
      setConnectionState('connected');
      onConnected();
    });

    room.on(RoomEvent.Disconnected, () => {
      setConnectionState('disconnected');
      onDisconnected();
    });

    room.on(RoomEvent.Reconnecting, () => {
      setConnectionState('reconnecting');
    });

    room.on(RoomEvent.Reconnected, () => {
      setConnectionState('connected');
    });

    room.connect(LIVEKIT_URL, token).catch((err) => {
      setConnectionState('error');
      onError(err);
    });

    return () => {
      room.disconnect();
      roomRef.current = null;
    };
  }, [token, roomName, onConnected, onDisconnected, onError, onDataReceived]);

  const dataChannel = {
    send: sendData,
    onMessage: onDataMessage,
  };

  return {
    room: roomRef.current,
    monitors,
    videoTracks,
    dataChannel,
    connectionState,
    publishTracks,
  };
}
