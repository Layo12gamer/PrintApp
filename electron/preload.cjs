const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('printAppDesktop', Object.freeze({
  isElectron: true,
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('printapp:get-version'),
  listPrinters: () => ipcRenderer.invoke('printapp:list-printers'),
  printPdf: (bytes, jobTitle, printOptions) => ipcRenderer.invoke('printapp:print-pdf', bytes, jobTitle, printOptions),
  checkForUpdates: () => ipcRenderer.invoke('printapp:check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('printapp:download-update'),
  installUpdate: (opts) => ipcRenderer.invoke('printapp:install-update', opts),
  setUpdaterPrefs: (prefs) => ipcRenderer.invoke('printapp:set-updater-prefs', prefs),
  loadPersistentSettings: () => ipcRenderer.invoke('printapp:load-persistent-settings'),
  savePersistentSettings: (settingsObj) => ipcRenderer.invoke('printapp:save-persistent-settings', settingsObj),
  openReleasesPage: () => ipcRenderer.invoke('printapp:open-releases'),
  selectCvRepoFolder: () => ipcRenderer.invoke('printapp:select-cv-repo-folder'),
  saveFileToFolder: (folderPath, fileName, bytes) =>
    ipcRenderer.invoke('printapp:save-file-to-folder', folderPath, fileName, bytes),
  openFolder: (folderPath) => ipcRenderer.invoke('printapp:open-folder', folderPath),
  listScanners: () => ipcRenderer.invoke('printapp:list-scanners'),
  checkScannerConnection: (deviceId) => ipcRenderer.invoke('printapp:check-scanner', deviceId),
  scanDocument: (options) => ipcRenderer.invoke('printapp:scan-document', options),
  openWindowsScan: () => ipcRenderer.invoke('printapp:open-windows-scan'),
  listRecentScans: () => ipcRenderer.invoke('printapp:list-recent-scans'),
  readRecentScanFile: (filePath) => ipcRenderer.invoke('printapp:read-recent-scan-file', filePath),
  onUpdateStatus: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('printapp:update-status', listener);
    return () => ipcRenderer.removeListener('printapp:update-status', listener);
  }
}));
