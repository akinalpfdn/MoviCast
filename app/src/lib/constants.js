/**
 * Shared constants for moviCast.
 * Data channel message types, API endpoints, and configuration values.
 */

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const DATA_CHANNEL_TOPIC = 'movicast-control';

export const MESSAGE_TYPES = {
  MOUSE_MOVE: 'mousemove',
  MOUSE_DOWN: 'mousedown',
  MOUSE_UP: 'mouseup',
  KEY_DOWN: 'keydown',
  KEY_UP: 'keyup',
  SCROLL: 'scroll',
  CLIPBOARD: 'clipboard',
  PING: 'ping',
  PONG: 'pong',
};

export const SESSION_KEY_LENGTH = 32;

export const INPUT_THROTTLE_MS = 16; // ~60fps for mousemove
