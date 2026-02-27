/**
 * Entry point for moviCast React app.
 * Wires provider hierarchy: AuthProvider → LiveKitProvider → App.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from './context/AuthContext';
import { LiveKitProvider } from './context/LiveKitContext';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <LiveKitProvider>
        <App />
      </LiveKitProvider>
    </AuthProvider>
  </StrictMode>
);
