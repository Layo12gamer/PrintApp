const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('node:path');
const { autoUpdater } = require('electron-updater');

let mainWindow;
let updateCheckStarted = false;

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('printapp:update-status', payload);
  }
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

function createWindow() {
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
  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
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

app.whenReady().then(() => {
  createWindow();
  configureUpdater();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
