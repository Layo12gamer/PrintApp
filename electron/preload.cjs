const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('printAppDesktop', Object.freeze({
  isElectron: true,
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('printapp:get-version'),
  printPdf: (bytes, jobTitle, printOptions) => ipcRenderer.invoke('printapp:print-pdf', bytes, jobTitle, printOptions),
  checkForUpdates: () => ipcRenderer.invoke('printapp:check-for-updates'),
  onUpdateStatus: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('printapp:update-status', listener);
    return () => ipcRenderer.removeListener('printapp:update-status', listener);
  }
}));
