/**
 * ErrorBoundary — Catches unhandled errors in the component tree.
 * Shows a user-friendly error message with a retry button.
 * Placed at page level to prevent full-app crashes.
 */
import { Component } from 'react';
import { colors, fontFamily, fontSize, fontWeight, spacing, borderRadius } from '../theme';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={styles.container}>
          <div style={styles.card}>
            <div style={styles.icon}>!</div>
            <h2 style={styles.title}>Something went wrong</h2>
            <p style={styles.message}>
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <button onClick={this.handleRetry} style={styles.button}>
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: colors.bg,
    fontFamily: fontFamily.sans,
  },
  card: {
    textAlign: 'center',
    padding: spacing[12],
    background: colors.surface,
    borderRadius: borderRadius.xl,
    border: `1px solid ${colors.border}`,
    maxWidth: 400,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: '50%',
    background: colors.dangerBg,
    color: colors.danger,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: `0 auto ${spacing[4]}`,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.text,
    marginBottom: spacing[2],
  },
  message: {
    fontSize: fontSize.base,
    color: colors.textMuted,
    marginBottom: spacing[6],
    lineHeight: 1.5,
  },
  button: {
    padding: `${spacing[3]} ${spacing[6]}`,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    background: colors.accent,
    color: '#fff',
    border: 'none',
    borderRadius: borderRadius.md,
    cursor: 'pointer',
    fontFamily: fontFamily.sans,
  },
};
