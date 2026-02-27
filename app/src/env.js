/**
 * Runtime environment detection.
 * Determines whether the app is running inside Electron or a regular browser.
 * All native-dependent features check isElectron before accessing electronAPI.
 */

export const isElectron = typeof window !== 'undefined' && !!window.electronAPI;
