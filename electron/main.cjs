const { app, BrowserWindow, shell, Menu, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

Menu.setApplicationMenu(null); // 👈 esto elimina la barra

function resolveIcon() {
  const distIcon = path.join(__dirname, '..', 'dist', 'iconFinanza.ico');
  const publicIcon = path.join(__dirname, '..', 'public', 'iconFinanza.ico');
  return fs.existsSync(distIcon) ? distIcon : publicIcon;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 720,
    minHeight: 500,
    title: 'Mis Finanzas',
    titleBarStyle: 'hiddenInset',
    icon: resolveIcon(),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
      partition: 'persist:finanzas',
    },
  });

  const devServerURL = process.env.VITE_DEV_SERVER_URL;
  if (devServerURL) {
    win.loadURL(devServerURL);
  } else {
    // Producción:
    // - Si existe dist, lo usamos
    // - Si no (o si falta contenido estático), caemos a index.html del root
    const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
    const rootIndex = path.join(__dirname, '..', 'index.html');
    win.loadFile(fs.existsSync(distIndex) ? distIndex : rootIndex);
  }

  // Abrir links externos en el navegador del sistema
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

async function setupSync() {
  const { createSync } = await import('./syncServer.mjs');
  const sync = createSync({
    file: path.join(app.getPath('userData'), 'sync.json'),
    distDir: path.join(__dirname, '..', 'dist'),
    onChange: () => BrowserWindow.getAllWindows().forEach((w) => w.webContents.send('sync:changed')),
  });
  ipcMain.handle('sync:info', () => sync.info());
  ipcMain.handle('sync:enable', () => sync.enable());
  ipcMain.handle('sync:disable', () => sync.disable());
  ipcMain.handle('sync:push', (_, data) => sync.push(data));
  await sync.resume().catch((e) => console.warn('No se pudo iniciar la sincronización Wi-Fi:', e));
}

app.whenReady().then(async () => {
  await setupSync();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

