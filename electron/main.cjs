const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('node:path');
const express = require('express');
const http = require('node:http');
const { autoUpdater } = require('electron-updater');

let mainWindow;
let localServer;
let localOrigin;
let updateCheckStarted = false;

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('printapp:update-status', payload);
  }
}

function startLocalAppServer() {
  return new Promise((resolve, reject) => {
    const distDirectory = path.join(__dirname, '..', 'dist');
    const serverApp = express();
    serverApp.disable('x-powered-by');
    serverApp.use(express.static(distDirectory, { index: false, fallthrough: true }));
    serverApp.get('*', (_request, response) => {
      response.sendFile(path.join(distDirectory, 'index.html'));
    });

    localServer = http.createServer(serverApp);
    localServer.once('error', reject);
    localServer.listen(0, '127.0.0.1', () => {
      const address = localServer.address();
      if (!address || typeof address === 'string') {
        reject(new Error('No se pudo iniciar el servidor local de Print App.'));
        return;
      }
      localOrigin = `http://127.0.0.1:${address.port}`;
      resolve(localOrigin);
    });
  });
}

function configureUpdater() {
  if (!app.isPackaged || updateCheckStarted) return;
  updateCheckStarted = true;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;
  autoUpdater.on('checking-for-update', () => sendUpdateStatus({ state: 'checking' }));
  autoUpdater.on('update-available', info => sendUpdateStatus({ state: 'available', version: info.version }));
  autoUpdater.on('update-not-available', info => sendUpdateStatus({ state: 'current', version: info.version }));
  autoUpdater.on('download-progress', progress => sendUpdateStatus({
    state: 'downloading',
    percent: Math.round(progress.percent),
    transferred: progress.transferred,
    total: progress.total
  }));
  autoUpdater.on('update-downloaded', info => sendUpdateStatus({
    state: 'downloaded',
    version: info.version,
    message: 'La actualización se instalará al cerrar Print App.'
  }));
  autoUpdater.on('error', error => sendUpdateStatus({
    state: 'error',
    message: error && error.message ? error.message : 'No se pudo comprobar la actualización.'
  }));
  autoUpdater.checkForUpdatesAndNotify().catch(error => {
    sendUpdateStatus({ state: 'error', message: error.message });
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 680,
    show: false,
    backgroundColor: '#F7F7FC',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(localOrigin)) return;
    event.preventDefault();
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
  });
  await mainWindow.loadURL(localOrigin);
  mainWindow.on('closed', () => { mainWindow = null; });
}

ipcMain.handle('printapp:get-version', () => app.getVersion());
ipcMain.handle('printapp:check-for-updates', async () => {
  if (!app.isPackaged) return { state: 'development', message: 'Las actualizaciones están disponibles en la versión instalada.' };
  try {
    const result = await autoUpdater.checkForUpdates();
    return { state: result ? 'checking' : 'unknown', version: result?.updateInfo?.version };
  } catch (error) {
    return { state: 'error', message: error.message };
  }
});

app.whenReady().then(async () => {
  try {
    await startLocalAppServer();
    await createWindow();
    configureUpdater();
  } catch (error) {
    console.error('No se pudo iniciar Print App:', error);
    app.quit();
  }
  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) await createWindow();
  });
});
app.on('before-quit', () => {
  if (localServer) localServer.close();
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
