// Configure the workspace and its separate status overlay.

import path from 'node:path';
import { BrowserWindow, screen } from 'electron';

const PRELOAD_PATH = path.join(__dirname, '../preload/index.js');

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#0a0a0a',
    show: false,
    webPreferences: {
      preload: PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.once('ready-to-show', () => win.show());

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  return win;
}

const OVERLAY_WIDTH = 360;
const OVERLAY_HEIGHT = 120;
const OVERLAY_BOTTOM_MARGIN = 48;

export function createOverlayWindow(): BrowserWindow {
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

  const win = new BrowserWindow({
    width: OVERLAY_WIDTH,
    height: OVERLAY_HEIGHT,
    x: Math.round((screenWidth - OVERLAY_WIDTH) / 2),
    y: screenHeight - OVERLAY_HEIGHT - OVERLAY_BOTTOM_MARGIN,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    focusable: false,
    skipTaskbar: true,
    resizable: false,
    show: false,
    webPreferences: {
      preload: PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setIgnoreMouseEvents(true, { forward: true });

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(`${process.env.VITE_DEV_SERVER_URL}#/overlay`);
  } else {
    win.loadFile(path.join(__dirname, '../../dist/index.html'), { hash: 'overlay' });
  }

  return win;
}
