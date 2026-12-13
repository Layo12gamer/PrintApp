const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('laycoDesktop', {
  isElectron: true,
  saveFile: (bytes, defaultFileName, filters) =>
    ipcRenderer.invoke('layco:save-file', bytes, defaultFileName, filters),
  readClipboardImages: () =>
    ipcRenderer.invoke('layco:read-clipboard-images')
});
