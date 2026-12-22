// Initialize storage, create the workspace and overlay, then register IPC handlers.

import 'dotenv/config';
import { app, BrowserWindow } from 'electron';
import { createMainWindow, createOverlayWindow } from './windows';
import { registerIpcHandlers } from './ipc';
import { getDb } from './db';

let overlayWindow: BrowserWindow | null = null;

app.whenReady().then(() => {
  getDb();

  createMainWindow();

  overlayWindow = createOverlayWindow();

  registerIpcHandlers(() => overlayWindow);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
