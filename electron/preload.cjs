const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fintoc', {
  getStatus: () => ipcRenderer.invoke('fintoc:get-status'),
  saveKeys: (keys) => ipcRenderer.invoke('fintoc:save-keys', keys),
  saveLink: (linkToken) => ipcRenderer.invoke('fintoc:save-link', linkToken),
  clearLink: () => ipcRenderer.invoke('fintoc:clear-link'),
  sync: () => ipcRenderer.invoke('fintoc:sync'),
});
