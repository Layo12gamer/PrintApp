const { app, BrowserWindow, dialog, ipcMain, clipboard, nativeImage } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

ipcMain.handle('layco:save-file', async (_event, bytes, defaultFileName, filters) => {
  const result = await dialog.showSaveDialog({
    defaultPath: defaultFileName,
    filters: Array.isArray(filters) ? filters : []
  });

  if (result.canceled || !result.filePath) return false;
  await fs.writeFile(result.filePath, Buffer.from(bytes));
  return true;
});

ipcMain.handle('layco:read-clipboard-images', async () => {
  const image = clipboard.readImage();
  if (image.isEmpty()) return [];

  return [{
    name: 'Imagen_del_portapapeles.png',
    mimeType: 'image/png',
    data: new Uint8Array(image.toPNG())
  }];
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
