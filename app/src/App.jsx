/**
 * App — Root component and screen state machine.
 * Routes between Login, Dashboard, HostPanel, ClientConnect, and RemoteView
 * based on authentication state and user navigation.
 */
import { useState, useCallback, lazy, Suspense } from 'react';
import { useAuth } from './context/AuthContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import HostPanel from './components/HostPanel';
import ClientConnect from './components/ClientConnect';
import ErrorBoundary from './components/ErrorBoundary';
import { colors, fontFamily } from './theme';

const RemoteView = lazy(() => import('./components/RemoteView'));

/** Screen identifiers for the state machine. */
const SCREENS = {
  DASHBOARD: 'dashboard',
  HOST: 'host',
  CLIENT_CONNECT: 'client_connect',
  REMOTE_VIEW: 'remote_view',
};

/**
 * App renders the active screen based on auth state and navigation.
 */
export default function App() {
  const { isAuthenticated } = useAuth();
  const [screen, setScreen] = useState(SCREENS.DASHBOARD);
  const [liveKitToken, setLiveKitToken] = useState(null);
  const [roomName, setRoomName] = useState(null);

  const navigateTo = useCallback((target) => {
    setScreen(target);
  }, []);

  const handleJoinSuccess = useCallback((token, room) => {
    setLiveKitToken(token);
    setRoomName(room);
    setScreen(SCREENS.REMOTE_VIEW);
  }, []);

  const handleHostStarted = useCallback((token, room) => {
    setLiveKitToken(token);
    setRoomName(room);
  }, []);

  const handleBack = useCallback(() => {
    setScreen(SCREENS.DASHBOARD);
    setLiveKitToken(null);
    setRoomName(null);
  }, []);

  if (!isAuthenticated) {
    return <Login />;
  }

  const containerStyle = {
    minHeight: '100vh',
    background: colors.bg,
    fontFamily: fontFamily.sans,
    color: colors.text,
  };

  return (
    <ErrorBoundary>
    <div style={containerStyle}>
      {screen === SCREENS.DASHBOARD && (
        <Dashboard
          onHost={() => navigateTo(SCREENS.HOST)}
          onClient={() => navigateTo(SCREENS.CLIENT_CONNECT)}
        />
      )}
      {screen === SCREENS.HOST && (
        <HostPanel
          onBack={handleBack}
          onStarted={handleHostStarted}
          liveKitToken={liveKitToken}
          roomName={roomName}
        />
      )}
      {screen === SCREENS.CLIENT_CONNECT && (
        <ClientConnect
          onBack={handleBack}
          onJoinSuccess={handleJoinSuccess}
        />
      )}
      {screen === SCREENS.REMOTE_VIEW && (
        <Suspense fallback={<LoadingScreen />}>
          <RemoteView
            token={liveKitToken}
            roomName={roomName}
            onDisconnect={handleBack}
          />
        </Suspense>
      )}
    </div>
    </ErrorBoundary>
  );
}

/** Loading fallback shown while RemoteView chunk loads. */
function LoadingScreen() {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      color: colors.textMuted,
      fontFamily: fontFamily.sans,
    }}>
      Connecting...
    </div>
  );
}
