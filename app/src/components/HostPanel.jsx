/**
 * HostPanel — Session management for the host device.
 * Displays session key, monitor selection, and sharing status.
 * Only functional in Electron (host mode requires native screen capture).
 */
import { useState, useCallback, useEffect } from 'react';
import { isElectron } from '../env';
import { api } from '../lib/api';
import useLiveKit from '../hooks/useLiveKit';
import useHostBridge from '../hooks/useHostBridge';
import useLatency from '../hooks/useLatency';
import { Icons } from './Icons';
import { colors, fontFamily, fontSize, fontWeight, spacing, borderRadius } from '../theme';

/**
 * @param {object} props
 * @param {Function} props.onBack - Navigate back to dashboard
 * @param {Function} props.onStarted - Called with (liveKitToken, roomName) when sharing starts
 * @param {string|null} props.liveKitToken - Current LiveKit token
 * @param {string|null} props.roomName - Current room name
 */
export default function HostPanel({ onBack, onStarted, liveKitToken, roomName }) {
  const [session, setSession] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [monitors, setMonitors] = useState([]);
  const [selectedMonitors, setSelectedMonitors] = useState([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // LiveKit connection for host (publish tracks + receive data channel)
  const { dataChannel, connectionState, publishTracks } = useLiveKit(liveKitToken, roomName);

  // Bridge data channel to Electron native modules (input sim + clipboard)
  useHostBridge(dataChannel);

  // Latency measurement (responds to client pings)
  useLatency(dataChannel);

  useEffect(() => {
    if (isElectron) {
      window.electronAPI.getMonitors().then((mons) => {
        setMonitors(mons);
        setSelectedMonitors(mons.map((m) => m.id));
      });
    }
  }, []);

  const createSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.createSession();
      setSession(data.session);
      onStarted(data.token, data.session.roomName);
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [onStarted]);

  const handleStartSharing = useCallback(async () => {
    let sessionData = session;
    if (!sessionData) {
      const result = await createSession();
      if (!result) return;
      sessionData = result.session;
    }

    // Start screen capture and publish tracks to LiveKit
    if (isElectron && selectedMonitors.length > 0) {
      const captureResults = await window.electronAPI.startCapture(selectedMonitors);
      await publishTracks(captureResults);
    }
    setSharing(true);
  }, [session, createSession, selectedMonitors, publishTracks]);

  const handleStopSharing = useCallback(async () => {
    try {
      if (isElectron) {
        await window.electronAPI.stopCapture();
      }
      await api.endSession();
    } catch {
      // Session may already be ended
    }
    setSharing(false);
    setSession(null);
  }, []);

  const handleRefreshKey = useCallback(async () => {
    try {
      const data = await api.refreshKey();
      setSession((prev) => prev ? { ...prev, key: data.key } : null);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const handleCopy = useCallback(() => {
    if (session?.key) {
      navigator.clipboard.writeText(session.key);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [session]);

  const toggleMonitor = useCallback((id) => {
    setSelectedMonitors((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  }, []);

  return (
    <div style={styles.container}>
      {/* Top bar */}
      <div style={styles.topBar}>
        <div style={styles.topBarLeft}>
          <button onClick={onBack} style={styles.backButton}>
            <Icons.Back /> Back
          </button>
          <div style={styles.divider} />
          <div style={styles.statusRow}>
            <div style={{
              ...styles.statusDot,
              background: sharing ? colors.success : colors.textDim,
              boxShadow: sharing ? `0 0 8px ${colors.success}` : 'none',
            }} />
            <span style={styles.statusText}>
              Host Mode {sharing ? '• Live' : ''}
            </span>
          </div>
        </div>
        {sharing && session?.connectedClients > 0 && (
          <div style={styles.topBarRight}>
            <span style={styles.topBarStat}>
              <Icons.Signal /> {session.connectedClients} client(s)
            </span>
            <span style={styles.topBarStat}>
              <Icons.Clipboard /> Sync active
            </span>
          </div>
        )}
      </div>

      <div style={styles.content}>
        {error && <div style={styles.error}>{error}</div>}

        {/* Session Key */}
        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <label style={styles.label}>SESSION KEY</label>
            {session && (
              <button onClick={handleRefreshKey} style={styles.refreshButton}>
                <Icons.Refresh /> Regenerate
              </button>
            )}
          </div>
          <div style={styles.keyRow}>
            <code style={styles.keyDisplay}>
              {session?.key || 'Create a session to generate key'}
            </code>
            {session && (
              <button onClick={handleCopy} style={{
                ...styles.copyButton,
                background: copied ? colors.successBg : colors.bg,
                borderColor: copied ? 'rgba(34,197,94,0.2)' : colors.border,
                color: copied ? colors.success : colors.textMuted,
              }}>
                <Icons.Copy />
              </button>
            )}
          </div>
        </div>

        {/* Monitor Selection */}
        {monitors.length > 0 && (
          <div style={styles.section}>
            <label style={styles.label}>MONITORS TO SHARE</label>
            <div style={styles.monitorGrid}>
              {monitors.map((m) => {
                const isSelected = selectedMonitors.includes(m.id);
                const scale = m.width / 2560;
                return (
                  <button
                    key={m.id}
                    onClick={() => toggleMonitor(m.id)}
                    style={{
                      ...styles.monitorButton,
                      width: 100 * scale + 20,
                      height: 60 * scale + 12,
                      background: isSelected ? colors.accentGlow : 'transparent',
                      borderColor: isSelected ? colors.accent : colors.border,
                    }}
                  >
                    <span style={{
                      fontSize: '10px',
                      fontWeight: fontWeight.semibold,
                      color: isSelected ? colors.accent : colors.textDim,
                    }}>
                      {m.id}
                    </span>
                    <span style={{ fontSize: '8px', color: colors.textDim }}>
                      {m.width}x{m.height}
                    </span>
                    {m.primary && (
                      <div style={styles.primaryBadge}>
                        <span style={{ fontSize: '7px', color: '#fff', fontWeight: fontWeight.bold }}>P</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            <div style={styles.monitorCount}>
              {selectedMonitors.length} of {monitors.length} monitors selected
            </div>
          </div>
        )}

        {/* Action Button / Status */}
        {!sharing ? (
          <button
            onClick={handleStartSharing}
            disabled={loading || (monitors.length > 0 && selectedMonitors.length === 0)}
            style={{
              ...styles.startButton,
              background: (loading || selectedMonitors.length === 0)
                ? colors.surfaceHover
                : `linear-gradient(135deg, ${colors.accent}, #4f46e5)`,
              color: (loading || selectedMonitors.length === 0) ? colors.textDim : '#fff',
              cursor: (loading || selectedMonitors.length === 0) ? 'not-allowed' : 'pointer',
              boxShadow: selectedMonitors.length > 0 ? '0 4px 20px rgba(59,130,246,0.25)' : 'none',
            }}
          >
            {loading ? 'Creating session...' : 'Start Sharing'}
          </button>
        ) : (
          <div style={{
            ...styles.statusCard,
            background: session?.connectedClients > 0 ? colors.successBg : colors.surface,
            borderColor: session?.connectedClients > 0 ? 'rgba(34,197,94,0.15)' : colors.border,
          }}>
            <div style={styles.statusIconWrapper}>
              {session?.connectedClients > 0 ? (
                <div style={{ color: colors.success }}><Icons.Mouse /></div>
              ) : (
                <div style={styles.spinner} />
              )}
            </div>
            <div style={{
              ...styles.statusTitle,
              color: session?.connectedClients > 0 ? colors.success : colors.text,
            }}>
              {session?.connectedClients > 0 ? 'Client Connected' : 'Waiting for client...'}
            </div>
            <div style={styles.statusSubtitle}>
              {session?.connectedClients > 0
                ? 'Remote control active • Clipboard synced'
                : 'Share the session key with your client device'}
            </div>
            <button onClick={handleStopSharing} style={styles.stopButton}>
              Stop Sharing
            </button>
          </div>
        )}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: colors.bg,
    fontFamily: fontFamily.sans,
  },
  topBar: {
    padding: `${spacing[4]} ${spacing[6]}`,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: `1px solid ${colors.border}`,
    background: 'rgba(10,10,11,0.9)',
    backdropFilter: 'blur(12px)',
  },
  topBarLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing[4],
  },
  backButton: {
    background: 'none',
    border: 'none',
    color: colors.textMuted,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: spacing[1],
    fontSize: fontSize.base,
    padding: `${spacing[1]} 0`,
    transition: 'color 0.2s',
    fontFamily: fontFamily.sans,
  },
  divider: {
    width: 1,
    height: 20,
    background: colors.border,
  },
  statusRow: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing[2],
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
  },
  statusText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: colors.text,
  },
  topBarRight: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing[3],
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  topBarStat: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing[1],
  },
  content: {
    maxWidth: 560,
    margin: '0 auto',
    padding: `${spacing[12]} ${spacing[6]}`,
  },
  error: {
    padding: `10px ${spacing[3]}`,
    marginBottom: spacing[6],
    borderRadius: borderRadius.md,
    background: colors.dangerBg,
    border: '1px solid rgba(239,68,68,0.15)',
    color: colors.danger,
    fontSize: fontSize.base,
  },
  section: {
    padding: spacing[6],
    background: colors.surface,
    borderRadius: borderRadius.lg,
    border: `1px solid ${colors.border}`,
    marginBottom: spacing[6],
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.textMuted,
    letterSpacing: '0.04em',
  },
  refreshButton: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing[1],
    padding: `${spacing[1]} 10px`,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    background: 'transparent',
    border: `1px solid ${colors.border}`,
    borderRadius: borderRadius.sm,
    color: colors.textMuted,
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontFamily: fontFamily.sans,
  },
  keyRow: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing[2],
  },
  keyDisplay: {
    flex: 1,
    padding: `${spacing[3]} ${spacing[3]}`,
    background: colors.bg,
    borderRadius: borderRadius.md,
    border: `1px solid ${colors.border}`,
    fontSize: fontSize.base,
    color: colors.accent,
    fontFamily: fontFamily.mono,
    letterSpacing: '0.03em',
    wordBreak: 'break-all',
    lineHeight: 1.5,
  },
  copyButton: {
    padding: spacing[3],
    border: `1px solid ${colors.border}`,
    borderRadius: borderRadius.md,
    cursor: 'pointer',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monitorGrid: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[1],
    padding: `${spacing[5]} 0`,
    marginBottom: spacing[4],
  },
  monitorButton: {
    borderRadius: borderRadius.sm,
    cursor: 'pointer',
    position: 'relative',
    border: '1.5px solid',
    transition: 'all 0.2s',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2px',
    fontFamily: fontFamily.sans,
  },
  primaryBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 12,
    height: 12,
    borderRadius: '50%',
    background: colors.accent,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monitorCount: {
    fontSize: fontSize.xs,
    color: colors.textDim,
    textAlign: 'center',
  },
  startButton: {
    width: '100%',
    padding: '13px 0',
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    border: 'none',
    borderRadius: '10px',
    transition: 'all 0.2s',
    fontFamily: fontFamily.sans,
  },
  statusCard: {
    padding: spacing[5],
    borderRadius: borderRadius.lg,
    border: '1px solid',
    textAlign: 'center',
  },
  statusIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: '50%',
    margin: `0 auto ${spacing[3]}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    width: 20,
    height: 20,
    border: `2px solid ${colors.accent}`,
    borderTopColor: 'transparent',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  statusTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    marginBottom: spacing[1],
  },
  statusSubtitle: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  stopButton: {
    marginTop: spacing[4],
    padding: `${spacing[2]} ${spacing[5]}`,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    background: colors.dangerBg,
    border: '1px solid rgba(239,68,68,0.15)',
    borderRadius: borderRadius.sm,
    color: colors.danger,
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontFamily: fontFamily.sans,
  },
};
