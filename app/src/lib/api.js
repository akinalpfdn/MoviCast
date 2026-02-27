/**
 * API client for moviCast backend.
 * Single point of contact for all HTTP requests.
 * Automatically injects auth token and handles errors.
 */
import { API_BASE } from './constants';

let authToken = null;
let onAuthError = null;

/**
 * Set the JWT token for subsequent API calls.
 * @param {string|null} token - JWT token or null to clear
 */
export function setAuthToken(token) {
  authToken = token;
}

/**
 * Register a callback for authentication errors (401).
 * @param {Function} callback - Called when a 401 response is received
 */
export function setAuthErrorHandler(callback) {
  onAuthError = callback;
}

/**
 * Make an authenticated API request.
 * @param {string} path - API path (e.g., '/api/login')
 * @param {object} options - Fetch options (method, body, etc.)
 * @returns {Promise<any>} Parsed JSON response
 */
async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    onAuthError?.();
    throw new ApiError('Session expired, please log in again', 401);
  }

  const data = await response.json();

  if (!response.ok) {
    throw new ApiError(data.error || 'Something went wrong', response.status);
  }

  return data;
}

/** Custom error class for API responses. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

export const api = {
  /** Authenticate and receive a JWT token. */
  login: (username, password) =>
    request('/api/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  /** Create a new sharing session (host only). */
  createSession: () =>
    request('/api/session', { method: 'POST' }),

  /** Get the active session info. */
  getSession: () =>
    request('/api/session'),

  /** End the active session. */
  endSession: () =>
    request('/api/session', { method: 'DELETE' }),

  /** Refresh the session key. */
  refreshKey: () =>
    request('/api/session/refresh', { method: 'POST' }),

  /** Join a session with a key (client). */
  join: (key) =>
    request('/api/join', {
      method: 'POST',
      body: JSON.stringify({ key }),
    }),
};
