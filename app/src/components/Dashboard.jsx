/**
 * Dashboard — Mode selection screen.
 * Presents Host and Client options as cards.
 * Host card is disabled when not running in Electron.
 */
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isElectron } from '../env';
import { Icons } from './Icons';
import { colors, fontFamily, fontSize, fontWeight, spacing, borderRadius } from '../theme';

/**
 * @param {object} props
 * @param {Function} props.onHost - Called when user selects Host mode
 * @param {Function} props.onClient - Called when user selects Client mode
 */
export default function Dashboard({ onHost, onClient }) {
  const { user, logout } = useAuth();
  const [hovered, setHovered] = useState(null);

  const options = [
    {
      id: 'host',
      icon: <Icons.Host />,
      title: 'Host',
      desc: 'Share your screen and allow remote control',
      detail: 'Start a session from this device',
      onClick: onHost,
      disabled: !isElectron,
    },
    {
      id: 'client',
      icon: <Icons.Client />,
      title: 'Client',
      desc: 'Connect to a remote host device',
      detail: 'Enter a session key to connect',
      onClick: onClient,
      disabled: false,
    },
  ];

  return (
    <div style={styles.container}>
      {/* Top bar */}
      <div style={styles.topBar}>
        <div style={styles.topBarLeft}>
          <div style={styles.topBarLogo}>
            <Icons.MonitorSmall />
          </div>
          <span style={styles.topBarTitle}>moviCast</span>
        </div>
        <div style={styles.topBarRight}>
          <span style={styles.username}>{user?.username}</span>
          <button onClick={logout} style={styles.signOutButton}>
            Sign out
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ textAlign: 'center' }}>
        <h1 style={styles.heading}>Choose Mode</h1>
        <p style={styles.subheading}>How would you like to use this device?</p>

        <div style={styles.cardRow}>
          {options.map((opt) => {
            const isHovered = hovered === opt.id && !opt.disabled;

            return (
              <button
                key={opt.id}
                onClick={opt.disabled ? undefined : opt.onClick}
                onMouseEnter={() => setHovered(opt.id)}
                onMouseLeave={() => setHovered(null)}
                disabled={opt.disabled}
                style={{
                  ...styles.card,
                  background: isHovered ? colors.surfaceHover : colors.surface,
                  borderColor: isHovered ? colors.borderLight : colors.border,
                  boxShadow: isHovered
                    ? `0 8px 40px rgba(0,0,0,0.3), 0 0 0 1px ${colors.borderLight}`
                    : '0 2px 12px rgba(0,0,0,0.15)',
                  transform: isHovered ? 'translateY(-2px)' : 'none',
                  cursor: opt.disabled ? 'not-allowed' : 'pointer',
                  opacity: opt.disabled ? 0.5 : 1,
                }}
              >
                {isHovered && <div style={styles.cardAccentLine} />}

                <div style={{
                  ...styles.cardIcon,
                  color: isHovered ? colors.accent : colors.textMuted,
                }}>
                  {opt.icon}
                </div>
                <div style={styles.cardTitle}>{opt.title}</div>
                <div style={styles.cardDesc}>{opt.desc}</div>

                {opt.disabled && (
                  <div style={styles.disabledBadge}>Desktop app required</div>
                )}

                <div style={styles.cardDetail}>
                  {opt.detail} <Icons.ArrowRight />
                </div>
              </button>
            );
          })}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(10,10,11,0.8)',
    backdropFilter: 'blur(12px)',
    borderBottom: `1px solid ${colors.border}`,
    zIndex: 10,
  },
  topBarLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing[2],
  },
  topBarLogo: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.sm,
    background: `linear-gradient(135deg, ${colors.accent}, #6366f1)`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: '15px',
    fontWeight: fontWeight.semibold,
    color: colors.text,
    letterSpacing: '-0.01em',
  },
  topBarRight: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing[4],
  },
  username: {
    fontSize: fontSize.base,
    color: colors.textMuted,
  },
  signOutButton: {
    padding: `${spacing[1]} ${spacing[3]}`,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    background: 'transparent',
    border: `1px solid ${colors.border}`,
    borderRadius: borderRadius.sm,
    color: colors.textMuted,
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontFamily: fontFamily.sans,
  },
  heading: {
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.semibold,
    color: '#ffffff',
    marginBottom: spacing[2],
    letterSpacing: '-0.03em',
  },
  subheading: {
    fontSize: fontSize.md,
    color: '#d4d4d8',
    marginBottom: spacing[12],
  },
  cardRow: {
    display: 'flex',
    gap: spacing[5],
  },
  card: {
    width: 240,
    padding: `36px 28px`,
    border: `1px solid ${colors.border}`,
    borderRadius: '14px',
    textAlign: 'left',
    transition: 'all 0.25s ease',
    position: 'relative',
    overflow: 'hidden',
    fontFamily: fontFamily.sans,
  },
  cardAccentLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    background: `linear-gradient(90deg, ${colors.accent}, #6366f1)`,
  },
  cardIcon: {
    marginBottom: spacing[4],
    transition: 'color 0.2s',
  },
  cardTitle: {
    fontSize: '18px',
    fontWeight: fontWeight.semibold,
    color: colors.text,
    marginBottom: spacing[1],
    letterSpacing: '-0.01em',
  },
  cardDesc: {
    fontSize: fontSize.base,
    color: colors.textMuted,
    lineHeight: 1.5,
    marginBottom: spacing[4],
  },
  cardDetail: {
    fontSize: fontSize.xs,
    color: colors.textDim,
    display: 'flex',
    alignItems: 'center',
    gap: spacing[1],
  },
  disabledBadge: {
    display: 'inline-block',
    padding: `${spacing[1]} ${spacing[2]}`,
    marginBottom: spacing[3],
    borderRadius: borderRadius.full,
    background: colors.warningBg,
    color: colors.warning,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
};
