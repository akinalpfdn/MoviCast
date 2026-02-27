/**
 * Login — Authentication screen.
 * Collects username/password and authenticates via the backend API.
 * Stores JWT in AuthContext (memory only, not localStorage).
 */
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Icons } from './Icons';
import { colors, fontFamily, fontSize, fontWeight, spacing, borderRadius } from '../theme';

export default function Login() {
  const { login, loading, error } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = () => {
    if (!username || !password) return;
    login(username, password);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSubmit();
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.logoRow}>
            <div style={styles.logoIcon}>
              <Icons.MonitorSmall />
            </div>
            <span style={styles.logoText}>moviCast</span>
          </div>
          <p style={styles.subtitle}>Remote desktop, your way</p>
        </div>

        <div>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>USERNAME</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter username"
              style={styles.input}
            />
          </div>

          <div style={{ ...styles.fieldGroup, marginBottom: spacing[6] }}>
            <label style={styles.label}>PASSWORD</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Enter password"
                style={{ ...styles.input, paddingRight: '40px' }}
              />
              <button
                onClick={() => setShowPassword(!showPassword)}
                style={styles.eyeButton}
              >
                {showPassword ? <Icons.EyeOff /> : <Icons.Eye />}
              </button>
            </div>
          </div>

          {error && <div style={styles.error}>{error}</div>}

          <button
            onClick={handleSubmit}
            disabled={loading || !username || !password}
            style={{
              ...styles.submitButton,
              background: loading ? colors.surfaceHover : `linear-gradient(135deg, ${colors.accent}, #4f46e5)`,
              cursor: loading ? 'wait' : 'pointer',
              boxShadow: loading ? 'none' : '0 4px 20px rgba(59,130,246,0.25)',
            }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </div>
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
    background: `radial-gradient(ellipse at 50% 0%, rgba(59,130,246,0.06) 0%, ${colors.bg} 60%)`,
    fontFamily: fontFamily.sans,
  },
  card: {
    width: 380,
    padding: `${spacing[12]} 40px`,
    background: colors.surface,
    borderRadius: borderRadius.xl,
    border: `1px solid ${colors.border}`,
    boxShadow: '0 24px 80px rgba(0,0,0,0.4)',
  },
  header: {
    textAlign: 'center',
    marginBottom: '40px',
  },
  logoRow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: spacing[2],
  },
  logoIcon: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.md,
    background: `linear-gradient(135deg, ${colors.accent}, #6366f1)`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: '22px',
    fontWeight: fontWeight.semibold,
    color: colors.text,
    letterSpacing: '-0.02em',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.base,
    marginTop: spacing[2],
    lineHeight: 1.5,
  },
  fieldGroup: {
    marginBottom: spacing[4],
  },
  label: {
    display: 'block',
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.textMuted,
    marginBottom: spacing[1],
    letterSpacing: '0.02em',
  },
  input: {
    width: '100%',
    padding: `10px ${spacing[3]}`,
    fontSize: fontSize.md,
    background: colors.bg,
    border: `1px solid ${colors.border}`,
    borderRadius: borderRadius.md,
    color: colors.text,
    outline: 'none',
    transition: 'border 0.2s',
    boxSizing: 'border-box',
    fontFamily: fontFamily.sans,
  },
  eyeButton: {
    position: 'absolute',
    right: '10px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    color: colors.textDim,
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    alignItems: 'center',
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
  submitButton: {
    width: '100%',
    padding: '11px 0',
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    color: '#fff',
    border: 'none',
    borderRadius: borderRadius.md,
    transition: 'all 0.2s',
    letterSpacing: '0.01em',
    fontFamily: fontFamily.sans,
  },
};
