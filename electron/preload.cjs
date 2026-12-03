const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('finanzasSync', {
  info: () => ipcRenderer.invoke('sync:info'),
  enable: () => ipcRenderer.invoke('sync:enable'),
  disable: () => ipcRenderer.invoke('sync:disable'),
  push: (data) => ipcRenderer.invoke('sync:push', data),
  onChange: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('sync:changed', listener);
    return () => ipcRenderer.removeListener('sync:changed', listener);
  },
});
