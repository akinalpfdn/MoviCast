/**
 * AuthContext — Authentication state management.
 * Stores JWT token and username in React state (not localStorage).
 * Provides login/logout actions to all descendant components.
 */
import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { api, setAuthToken, setAuthErrorHandler } from '../lib/api';

const AuthContext = createContext(null);

/**
 * AuthProvider wraps the app and provides authentication state.
 * @param {object} props
 * @param {React.ReactNode} props.children
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const logout = useCallback(() => {
    setUser(null);
    setAuthToken(null);
    setError(null);
  }, []);

  // Register 401 handler so expired tokens auto-logout
  setAuthErrorHandler(logout);

  const login = useCallback(async (username, password) => {
    setLoading(true);
    setError(null);

    try {
      const data = await api.login(username, password);
      setAuthToken(data.token);
      setUser({ username, token: data.token });
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    error,
    login,
    logout,
    isAuthenticated: !!user,
  }), [user, loading, error, login, logout]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * useAuth hook for accessing authentication state and actions.
 * @returns {{ user: object|null, loading: boolean, error: string|null, login: Function, logout: Function, isAuthenticated: boolean }}
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
