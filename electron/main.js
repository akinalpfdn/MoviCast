/**
 * Electron main process — Application entry point.
 * Creates BrowserWindow, system tray, and registers all IPC handlers.
 * Loads the React app from Vite dev server (dev) or built dist (prod).
 */
const { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage } = require('electron');
const path = require('path');
const CHANNELS = require('./channels');
const capture = require('./native/capture');
const { simulateInput } = require('./native/input');
const clipboardModule = require('./native/clipboard');

let mainWindow = null;
let tray = null;

/** Whether we're in development mode. */
const isDev = !app.isPackaged;

/**
 * Create the main application window.
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'moviCast',
    backgroundColor: '#0a0a0b',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'app', 'dist', 'index.html'));
  }

  mainWindow.on('close', (e) => {
    // Minimize to tray instead of closing
    if (tray) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
}

/**
 * Create system tray icon with context menu.
 */
function createTray() {
  // Use a simple 16x16 icon — replace with actual icon file in production
  const icon = nativeImage.createEmpty();
  tray = new Tray(icon);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show moviCast',
      click: () => {
        mainWindow?.show();
        mainWindow?.focus();
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        tray = null;
        app.quit();
      },
    },
  ]);

  tray.setToolTip('moviCast');
  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });
}

/**
 * Register all IPC handlers that the renderer can invoke via preload.
 */
function registerIpcHandlers() {
  // Screen capture
  ipcMain.handle(CHANNELS.GET_MONITORS, () => {
    return capture.getMonitors();
  });

  ipcMain.handle(CHANNELS.START_CAPTURE, async (_event, monitorIds) => {
    return capture.startCapture(monitorIds);
  });

  ipcMain.handle(CHANNELS.STOP_CAPTURE, () => {
    capture.stopCapture();
    clipboardModule.stopPolling();
    return true;
  });

  // Input simulation
  ipcMain.handle(CHANNELS.SIMULATE_INPUT, async (_event, command) => {
    await simulateInput(command);
    return true;
  });

  // Clipboard
  ipcMain.handle(CHANNELS.READ_CLIPBOARD, () => {
    return clipboardModule.readClipboard();
  });

  ipcMain.handle(CHANNELS.WRITE_CLIPBOARD, (_event, text) => {
    clipboardModule.writeClipboard(text);
    return true;
  });
}

/**
 * Start clipboard polling and forward changes to renderer.
 */
function startClipboardSync() {
  clipboardModule.startPolling((text) => {
    mainWindow?.webContents.send(CHANNELS.CLIPBOARD_CHANGED, text);
  });
}

// App lifecycle
app.whenReady().then(() => {
  createWindow();
  createTray();
  registerIpcHandlers();
  startClipboardSync();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  capture.stopCapture();
  clipboardModule.stopPolling();
});
