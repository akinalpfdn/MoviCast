/**
 * LiveKitContext — LiveKit connection state management.
 * Provides room connection status, tokens, and room name to all components.
 */
import { createContext, useContext, useState, useCallback, useMemo } from 'react';

const LiveKitContext = createContext(null);

/**
 * LiveKitProvider wraps the app and provides LiveKit connection state.
 * @param {object} props
 * @param {React.ReactNode} props.children
 */
export function LiveKitProvider({ children }) {
  const [connectionState, setConnectionState] = useState('disconnected');
  const [token, setToken] = useState(null);
  const [roomName, setRoomName] = useState(null);
  const [error, setError] = useState(null);

  const connect = useCallback((lkToken, room) => {
    setToken(lkToken);
    setRoomName(room);
    setConnectionState('connecting');
    setError(null);
  }, []);

  const onConnected = useCallback(() => {
    setConnectionState('connected');
  }, []);

  const onDisconnected = useCallback(() => {
    setConnectionState('disconnected');
    setToken(null);
    setRoomName(null);
  }, []);

  const onError = useCallback((err) => {
    setConnectionState('error');
    setError(err.message || 'Connection failed');
  }, []);

  const disconnect = useCallback(() => {
    setConnectionState('disconnected');
    setToken(null);
    setRoomName(null);
    setError(null);
  }, []);

  const value = useMemo(() => ({
    connectionState,
    token,
    roomName,
    error,
    connect,
    onConnected,
    onDisconnected,
    onError,
    disconnect,
  }), [connectionState, token, roomName, error, connect, onConnected, onDisconnected, onError, disconnect]);

  return (
    <LiveKitContext.Provider value={value}>
      {children}
    </LiveKitContext.Provider>
  );
}

/**
 * useLiveKitContext hook for accessing LiveKit connection state.
 * @returns {{ connectionState: string, token: string|null, roomName: string|null, error: string|null, connect: Function, disconnect: Function, onConnected: Function, onDisconnected: Function, onError: Function }}
 */
export function useLiveKitContext() {
  const context = useContext(LiveKitContext);
  if (!context) {
    throw new Error('useLiveKitContext must be used within a LiveKitProvider');
  }
  return context;
}
