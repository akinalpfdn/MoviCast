/**
 * ClientConnect — Session key input screen for the client.
 * Accepts a 32-character session key and joins the remote desktop session.
 */
import { useState, useCallback } from 'react';
import { api } from '../lib/api';
import { Icons } from './Icons';
import { colors, fontFamily, fontSize, fontWeight, spacing, borderRadius } from '../theme';
import { SESSION_KEY_LENGTH } from '../lib/constants';

/**
 * @param {object} props
 * @param {Function} props.onBack - Navigate back to dashboard
 * @param {Function} props.onJoinSuccess - Called with (token, roomName) on successful join
 */
export default function ClientConnect({ onBack, onJoinSuccess }) {
  const [key, setKey] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');

  const handleConnect = useCallback(async () => {
    if (key.length < SESSION_KEY_LENGTH) {
      setError(`Session key must be ${SESSION_KEY_LENGTH} characters`);
      return;
    }

    setConnecting(true);
    setError('');

    try {
      const data = await api.join(key);
      onJoinSuccess(data.token, data.roomName);
    } catch (err) {
      setError(err.message);
      setConnecting(false);
    }
  }, [key, onJoinSuccess]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleConnect();
  };

  return (
    <div style={styles.container}>
      {/* Top bar */}
      <div style={styles.topBar}>
        <button onClick={onBack} style={styles.backButton}>
          <Icons.Back /> Back
        </button>
      </div>

      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconWrapper}>
            <div style={{ color: colors.accent }}><Icons.Client /></div>
          </div>
          <h2 style={styles.title}>Connect to Host</h2>
          <p style={styles.subtitle}>Enter the session key from your host device</p>
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>SESSION KEY</label>
          <input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste 32-character session key"
            maxLength={SESSION_KEY_LENGTH}
            style={styles.input}
          />
          <div style={styles.counter}>
            <span style={{
              fontSize: fontSize.xs,
              fontFamily: fontFamily.mono,
              color: key.length === SESSION_KEY_LENGTH ? colors.success : colors.textDim,
            }}>
              {key.length}/{SESSION_KEY_LENGTH}
            </span>
          </div>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <button
          onClick={handleConnect}
          disabled={connecting || key.length < SESSION_KEY_LENGTH}
          style={{
            ...styles.connectButton,
            background: (connecting || key.length < SESSION_KEY_LENGTH)
              ? colors.surfaceHover
              : `linear-gradient(135deg, ${colors.accent}, #4f46e5)`,
            color: (connecting || key.length < SESSION_KEY_LENGTH) ? colors.textDim : '#fff',
            cursor: (connecting || key.length < SESSION_KEY_LENGTH) ? 'not-allowed' : 'pointer',
            boxShadow: key.length === SESSION_KEY_LENGTH ? '0 4px 20px rgba(59,130,246,0.25)' : 'none',
          }}
        >
          {connecting ? 'Connecting...' : 'Connect'}
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: `radial-gradient(ellipse at 50% 0%, rgba(59,130,246,0.04) 0%, ${colors.bg} 60%)`,
    fontFamily: fontFamily.sans,
  },
  topBar: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    padding: `${spacing[4]} ${spacing[6]}`,
    display: 'flex',
    alignItems: 'center',
    borderBottom: `1px solid ${colors.border}`,
    background: 'rgba(10,10,11,0.8)',
    backdropFilter: 'blur(12px)',
    zIndex: 10,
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
    fontFamily: fontFamily.sans,
  },
  card: {
    width: 420,
    padding: `${spacing[12]} 40px`,
    background: colors.surface,
    borderRadius: borderRadius.xl,
    border: `1px solid ${colors.border}`,
    boxShadow: '0 24px 80px rgba(0,0,0,0.4)',
  },
  header: {
    textAlign: 'center',
    marginBottom: spacing[8],
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    margin: `0 auto ${spacing[4]}`,
    background: colors.accentGlow,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid rgba(59,130,246,0.15)',
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.semibold,
    color: colors.text,
    marginBottom: spacing[1],
  },
  subtitle: {
    fontSize: fontSize.base,
    color: colors.textMuted,
  },
  fieldGroup: {
    marginBottom: spacing[6],
  },
  label: {
    display: 'block',
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.textMuted,
    marginBottom: spacing[2],
    letterSpacing: '0.04em',
  },
  input: {
    width: '100%',
    padding: `${spacing[3]} ${spacing[3]}`,
    fontSize: fontSize.md,
    background: colors.bg,
    border: `1px solid ${colors.border}`,
    borderRadius: borderRadius.md,
    color: colors.text,
    outline: 'none',
    fontFamily: fontFamily.mono,
    letterSpacing: '0.05em',
    boxSizing: 'border-box',
    transition: 'border 0.2s',
  },
  counter: {
    display: 'flex',
    justifyContent: 'flex-end',
    marginTop: spacing[1],
  },
  error: {
    padding: `10px ${spacing[3]}`,
    marginBottom: spacing[4],
    borderRadius: borderRadius.md,
    background: colors.dangerBg,
    border: '1px solid rgba(239,68,68,0.15)',
    color: colors.danger,
    fontSize: fontSize.base,
  },
  connectButton: {
    width: '100%',
    padding: '13px 0',
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    border: 'none',
    borderRadius: borderRadius.md,
    transition: 'all 0.2s',
    letterSpacing: '0.01em',
    fontFamily: fontFamily.sans,
  },
};
