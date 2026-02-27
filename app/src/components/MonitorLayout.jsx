/**
 * MonitorLayout — Renders multiple video streams in a seamless spatial layout.
 * Positions video elements according to monitor geometry metadata from the host.
 * Supports both multi-monitor view and single maximized monitor.
 */
import { useRef, useCallback } from 'react';
import { colors, fontFamily, fontSize, fontWeight } from '../theme';

/**
 * @param {object} props
 * @param {Array} props.monitors - Monitor metadata array [{id, width, height, x, y, primary}]
 * @param {Map} props.videoTracks - Map of monitorId → MediaStreamTrack
 * @param {number|null} props.maximizedMonitor - ID of the maximized monitor, or null for all
 * @param {number} props.activeMonitor - ID of the monitor the cursor is over
 * @param {Function} props.onMouseMove - (event, monitorId) handler
 * @param {Function} props.onMouseDown - (event, monitorId) handler
 * @param {Function} props.onMouseUp - (event, monitorId) handler
 * @param {Function} props.onWheel - (event, monitorId) handler
 * @param {Function} props.onDoubleClick - (monitorId) handler
 */
export default function MonitorLayout({
  monitors,
  videoTracks,
  maximizedMonitor,
  activeMonitor,
  onMouseMove,
  onMouseDown,
  onMouseUp,
  onWheel,
  onDoubleClick,
}) {
  if (!monitors || monitors.length === 0) {
    return <div style={styles.empty}>No monitors available</div>;
  }

  // Calculate normalized layout bounds
  const minX = Math.min(...monitors.map((m) => m.x));
  const minY = Math.min(...monitors.map((m) => m.y));
  const maxX = Math.max(...monitors.map((m) => m.x + m.width));
  const maxY = Math.max(...monitors.map((m) => m.y + m.height));
  const totalW = maxX - minX;
  const totalH = maxY - minY;

  if (maximizedMonitor != null) {
    const monitor = monitors.find((m) => m.id === maximizedMonitor);
    if (!monitor) return null;

    return (
      <MonitorView
        monitor={monitor}
        track={videoTracks?.get(monitor.id)}
        style={{ width: '100%', height: '100%', borderRadius: 0 }}
        onMouseMove={(e) => onMouseMove(e, monitor.id)}
        onMouseDown={(e) => onMouseDown(e, monitor.id)}
        onMouseUp={(e) => onMouseUp(e, monitor.id)}
        onWheel={(e) => onWheel(e, monitor.id)}
        onDoubleClick={() => onDoubleClick(monitor.id)}
        isActive
      />
    );
  }

  return (
    <div style={{
      ...styles.layout,
      aspectRatio: `${totalW} / ${totalH}`,
    }}>
      {monitors.map((m) => {
        const left = ((m.x - minX) / totalW) * 100;
        const top = ((m.y - minY) / totalH) * 100;
        const width = (m.width / totalW) * 100;
        const height = (m.height / totalH) * 100;

        return (
          <MonitorView
            key={m.id}
            monitor={m}
            track={videoTracks?.get(m.id)}
            style={{
              position: 'absolute',
              left: `${left}%`,
              top: `${top}%`,
              width: `${width}%`,
              height: `${height}%`,
            }}
            onMouseMove={(e) => onMouseMove(e, m.id)}
            onMouseDown={(e) => onMouseDown(e, m.id)}
            onMouseUp={(e) => onMouseUp(e, m.id)}
            onWheel={(e) => onWheel(e, m.id)}
            onDoubleClick={() => onDoubleClick(m.id)}
            isActive={activeMonitor === m.id}
          />
        );
      })}
    </div>
  );
}

/**
 * MonitorView — Single monitor with video element and interaction handlers.
 */
function MonitorView({ monitor, track, style, onMouseMove, onMouseDown, onMouseUp, onWheel, onDoubleClick, isActive }) {
  const videoRef = useRef(null);

  const setVideoRef = useCallback((el) => {
    videoRef.current = el;
    if (el && track) {
      const stream = new MediaStream([track]);
      el.srcObject = stream;
    }
  }, [track]);

  return (
    <div
      onMouseMove={onMouseMove}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onWheel={onWheel}
      onDoubleClick={onDoubleClick}
      style={{
        ...style,
        background: 'linear-gradient(145deg, #0f1218, #0a0d12)',
        borderRadius: style.borderRadius ?? 6,
        border: `1px solid ${isActive ? 'rgba(59,130,246,0.3)' : colors.border}`,
        overflow: 'hidden',
        transition: 'border 0.2s',
        boxShadow: isActive ? '0 0 20px rgba(59,130,246,0.1)' : 'none',
        position: style.position ?? 'relative',
      }}
    >
      <video
        ref={setVideoRef}
        autoPlay
        playsInline
        muted
        style={styles.video}
      />
      {/* Monitor label */}
      <div style={styles.monitorLabel}>
        Monitor {monitor.id} • {monitor.width}x{monitor.height}
        {monitor.primary ? ' • Primary' : ''}
      </div>
    </div>
  );
}

const styles = {
  empty: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: colors.textMuted,
    fontFamily: fontFamily.sans,
    fontSize: fontSize.md,
  },
  layout: {
    position: 'relative',
    width: '85vw',
    maxHeight: '80vh',
  },
  video: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    display: 'block',
  },
  monitorLabel: {
    position: 'absolute',
    top: 8,
    left: 8,
    padding: '2px 8px',
    background: 'rgba(0,0,0,0.6)',
    borderRadius: 4,
    fontSize: '10px',
    color: 'rgba(255,255,255,0.4)',
    fontWeight: fontWeight.medium,
    backdropFilter: 'blur(4px)',
    fontFamily: fontFamily.sans,
  },
};
