/**
 * useLiveKit — Facade over the LiveKit client SDK.
 * Manages room connection, track subscriptions, and data channel communication.
 * Used in both host mode (publish) and client mode (subscribe).
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { Room, RoomEvent, DataPacket_Kind } from 'livekit-client';
import { useLiveKitContext } from '../context/LiveKitContext';
import { DATA_CHANNEL_TOPIC } from '../lib/constants';

const LIVEKIT_URL = import.meta.env.VITE_LIVEKIT_URL || 'ws://localhost:7880';

/**
 * Connect to a LiveKit room and manage tracks.
 * @param {string} token - LiveKit access token
 * @param {string} roomName - Room to join
 * @returns {{ room: Room|null, monitors: Array, videoTracks: Map, dataChannel: object, connectionState: string }}
 */
export default function useLiveKit(token, roomName) {
  const roomRef = useRef(null);
  const [connectionState, setConnectionState] = useState('disconnected');
  const [monitors, setMonitors] = useState([]);
  const [videoTracks, setVideoTracks] = useState(new Map());
  const dataChannelRef = useRef(null);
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

  // Receive data handler
  const onDataReceived = useCallback((payload, participant, kind, topic) => {
    if (topic !== DATA_CHANNEL_TOPIC) return;

    try {
      const decoder = new TextDecoder();
      const data = JSON.parse(decoder.decode(payload));
      dataChannelRef.current?.onMessage?.(data);
    } catch {
      // Ignore malformed data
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

    // Track subscribed — extract monitor metadata
    room.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
      if (track.kind === 'video') {
        const metadata = JSON.parse(publication.trackInfo?.metadata || '{}');
        const monitorId = metadata.monitorId || publication.trackSid;

        setMonitors((prev) => {
          const exists = prev.find((m) => m.id === monitorId);
          if (exists) return prev;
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

    // Track unsubscribed
    room.on(RoomEvent.TrackUnsubscribed, (track, publication) => {
      if (track.kind === 'video') {
        const metadata = JSON.parse(publication.trackInfo?.metadata || '{}');
        const monitorId = metadata.monitorId || publication.trackSid;

        setMonitors((prev) => prev.filter((m) => m.id !== monitorId));
        setVideoTracks((prev) => {
          const next = new Map(prev);
          next.delete(monitorId);
          return next;
        });
      }
    });

    // Data received
    room.on(RoomEvent.DataReceived, onDataReceived);

    // Connection state changes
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

    // Connect
    room.connect(LIVEKIT_URL, token).catch((err) => {
      setConnectionState('error');
      onError(err);
    });

    return () => {
      room.disconnect();
      roomRef.current = null;
    };
  }, [token, roomName, onConnected, onDisconnected, onError, onDataReceived]);

  // Expose data channel interface
  const dataChannel = {
    send: sendData,
    onMessage: null, // Set by consumers
    _ref: dataChannelRef,
  };

  // Allow consumers to register message handlers
  dataChannelRef.current = dataChannel;

  return {
    room: roomRef.current,
    monitors,
    videoTracks,
    dataChannel,
    connectionState,
  };
}
