/**
 * Reusable component style presets for moviCast design system.
 * These are shared style objects that multiple components consume.
 */
import { colors } from './colors';
import { fontFamily, fontSize, fontWeight } from './typography';
import { spacing, borderRadius } from './spacing';
import { shadows } from './shadows';
import { transition } from './animations';

export const componentStyles = {
  buttonPrimary: {
    background: colors.accent,
    color: '#fff',
    border: 'none',
    borderRadius: borderRadius.md,
    padding: `${spacing[3]} ${spacing[6]}`,
    fontSize: fontSize.base,
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.semibold,
    cursor: 'pointer',
    transition: `all ${transition.fast}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },

  buttonSecondary: {
    background: 'transparent',
    color: colors.textMuted,
    border: `1px solid ${colors.border}`,
    borderRadius: borderRadius.md,
    padding: `${spacing[2]} ${spacing[4]}`,
    fontSize: fontSize.sm,
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.medium,
    cursor: 'pointer',
    transition: `all ${transition.fast}`,
  },

  buttonDanger: {
    background: colors.dangerBg,
    color: colors.danger,
    border: `1px solid transparent`,
    borderRadius: borderRadius.md,
    padding: `${spacing[3]} ${spacing[6]}`,
    fontSize: fontSize.base,
    fontFamily: fontFamily.sans,
    fontWeight: fontWeight.semibold,
    cursor: 'pointer',
    transition: `all ${transition.fast}`,
  },

  inputBase: {
    background: colors.bg,
    color: colors.text,
    border: `1px solid ${colors.border}`,
    borderRadius: borderRadius.md,
    padding: `${spacing[3]} ${spacing[4]}`,
    fontSize: fontSize.md,
    fontFamily: fontFamily.sans,
    outline: 'none',
    width: '100%',
    transition: `border-color ${transition.fast}`,
  },

  card: {
    background: colors.surface,
    border: `1px solid ${colors.border}`,
    borderRadius: borderRadius.lg,
    padding: spacing[6],
  },

  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: spacing[1],
    padding: `${spacing[1]} ${spacing[2]}`,
    borderRadius: borderRadius.full,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },

  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: `${spacing[3]} ${spacing[4]}`,
    background: colors.surface,
    borderBottom: `1px solid ${colors.border}`,
  },

  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },

  tooltip: {
    background: colors.surface,
    border: `1px solid ${colors.border}`,
    borderRadius: borderRadius.sm,
    padding: `${spacing[2]} ${spacing[3]}`,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    boxShadow: shadows.md,
  },
};
