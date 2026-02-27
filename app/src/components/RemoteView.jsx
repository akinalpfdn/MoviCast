/**
 * RemoteView — Main remote desktop viewport.
 * Renders subscribed monitor streams in a seamless spatial layout
 * and captures user input for forwarding to the host.
 * This is the heaviest component and is lazy-loaded.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { useLiveKitContext } from '../context/LiveKitContext';
import useLiveKit from '../hooks/useLiveKit';
import useInputCapture from '../hooks/useInputCapture';
import useLatency from '../hooks/useLatency';
import useClipboardSync from '../hooks/useClipboardSync';
import MonitorLayout from './MonitorLayout';
import { Icons } from './Icons';
import { colors, fontFamily, fontSize, fontWeight, spacing, borderRadius } from '../theme';

/**
 * @param {object} props
 * @param {string} props.token - LiveKit access token
 * @param {string} props.roomName - LiveKit room name
 * @param {Function} props.onDisconnect - Called when user disconnects
 */
export default function RemoteView({ token, roomName, onDisconnect }) {
  const [maximizedMonitor, setMaximizedMonitor] = useState(null);
  const [activeMonitor, setActiveMonitor] = useState(null);

  const { room, monitors, videoTracks, dataChannel, connectionState } = useLiveKit(token, roomName);
  const { latency } = useLatency(dataChannel);
  const { sendInput } = useInputCapture(dataChannel);
  useClipboardSync(dataChannel);

  const handleMouseMove = useCallback((e, monitorId) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    setActiveMonitor(monitorId);
    sendInput({ type: 'mousemove', monitorId, x: relX, y: relY });
  }, [sendInput]);

  const handleMouseDown = useCallback((e, monitorId) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    sendInput({ type: 'mousedown', monitorId, x: relX, y: relY, button: e.button });
  }, [sendInput]);

  const handleMouseUp = useCallback((e, monitorId) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    sendInput({ type: 'mouseup', monitorId, x: relX, y: relY, button: e.button });
  }, [sendInput]);

  const handleWheel = useCallback((e, monitorId) => {
    sendInput({ type: 'scroll', monitorId, deltaX: e.deltaX, deltaY: e.deltaY });
  }, [sendInput]);

  const handleDoubleClick = useCallback((monitorId) => {
    setMaximizedMonitor((prev) => (prev === monitorId ? null : monitorId));
  }, []);

  // Document-level keyboard capture when RemoteView is active
  useEffect(() => {
    const handleKeyDown = (e) => {
      e.preventDefault();
      sendInput({
        type: 'keydown',
        key: e.key,
        code: e.code,
        modifiers: {
          ctrl: e.ctrlKey,
          shift: e.shiftKey,
          alt: e.altKey,
          meta: e.metaKey,
        },
      });
    };

    const handleKeyUp = (e) => {
      e.preventDefault();
      sendInput({
        type: 'keyup',
        key: e.key,
        code: e.code,
        modifiers: {
          ctrl: e.ctrlKey,
          shift: e.shiftKey,
          alt: e.altKey,
          meta: e.metaKey,
        },
      });
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, [sendInput]);

  // Keyboard shortcut: Ctrl+Shift+F for fullscreen, Esc to exit maximize
  useEffect(() => {
    const handleShortcut = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'F') {
        document.documentElement.requestFullscreen?.();
      }
      if (e.key === 'Escape' && maximizedMonitor != null) {
        setMaximizedMonitor(null);
      }
    };

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [maximizedMonitor]);

  const latencyColor = latency < 100 ? colors.success : latency < 150 ? colors.warning : colors.danger;

  return (
    <div style={styles.container}>
      {/* Top bar */}
      <div style={styles.topBar}>
        <div style={styles.topBarLeft}>
          <div style={styles.connectedDot} />
          <span style={styles.connectedText}>Connected</span>
          <div style={styles.divider} />
          <span style={{ ...styles.latency, color: latencyColor }}>
            <Icons.Signal /> {latency != null ? `${latency}ms` : '---'}
          </span>
          <div style={styles.divider} />
          <span style={styles.clipboardStatus}>
            <Icons.Clipboard /> Clipboard synced
          </span>
        </div>

        <div style={styles.topBarRight}>
          {/* Monitor tabs */}
          {monitors.map((m) => (
            <button
              key={m.id}
              onClick={() => setMaximizedMonitor(maximizedMonitor === m.id ? null : m.id)}
              style={{
                ...styles.monitorTab,
                background: maximizedMonitor === m.id ? colors.accentGlow : 'transparent',
                borderColor: maximizedMonitor === m.id ? colors.accent : colors.border,
                color: maximizedMonitor === m.id ? colors.accent : colors.textMuted,
              }}
            >
              <Icons.Monitor /> {m.id}
              {maximizedMonitor === m.id ? <Icons.Minimize /> : <Icons.Maximize />}
            </button>
          ))}
          <div style={styles.divider} />
          <button onClick={onDisconnect} style={styles.disconnectButton}>
            <Icons.Disconnect /> Disconnect
          </button>
        </div>
      </div>

      {/* Monitor viewport */}
      <div style={{
        ...styles.viewport,
        padding: maximizedMonitor != null ? 0 : spacing[4],
        cursor: 'none',
      }}>
        <MonitorLayout
          monitors={monitors}
          videoTracks={videoTracks}
          maximizedMonitor={maximizedMonitor}
          activeMonitor={activeMonitor}
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
          onDoubleClick={handleDoubleClick}
        />
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: '#000',
    fontFamily: fontFamily.sans,
    display: 'flex',
    flexDirection: 'column',
  },
  topBar: {
    padding: `${spacing[2]} ${spacing[4]}`,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(10,10,11,0.95)',
    borderBottom: `1px solid ${colors.border}`,
    backdropFilter: 'blur(12px)',
    zIndex: 20,
    flexShrink: 0,
  },
  topBarLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing[3],
  },
  connectedDot: {
    width: 7,
    height: 7,
    borderRadius: '50%',
    background: colors.success,
    boxShadow: `0 0 6px ${colors.success}`,
  },
  connectedText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.text,
  },
  divider: {
    width: 1,
    height: 16,
    background: colors.border,
  },
  latency: {
    fontSize: fontSize.xs,
    display: 'flex',
    alignItems: 'center',
    gap: spacing[1],
    fontFamily: fontFamily.mono,
  },
  clipboardStatus: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    display: 'flex',
    alignItems: 'center',
    gap: spacing[1],
  },
  topBarRight: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing[2],
  },
  monitorTab: {
    padding: `${spacing[1]} 10px`,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    border: '1px solid',
    borderRadius: '5px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: spacing[1],
    fontFamily: fontFamily.sans,
  },
  disconnectButton: {
    padding: `5px ${spacing[3]}`,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    background: colors.dangerBg,
    border: '1px solid rgba(239,68,68,0.15)',
    borderRadius: '5px',
    color: colors.danger,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: spacing[1],
    transition: 'all 0.2s',
    fontFamily: fontFamily.sans,
  },
  viewport: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#050505',
    position: 'relative',
    overflow: 'hidden',
  },
};
