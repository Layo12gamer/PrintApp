const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('printAppDesktop', Object.freeze({
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('printapp:get-version'),
  checkForUpdates: () => ipcRenderer.invoke('printapp:check-for-updates'),
  onUpdateStatus: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('printapp:update-status', listener);
    return () => ipcRenderer.removeListener('printapp:update-status', listener);
  }
}));
