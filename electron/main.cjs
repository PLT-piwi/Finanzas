const { app, BrowserWindow, shell, Menu, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

Menu.setApplicationMenu(null); // 👈 esto elimina la barra

function resolveIcon() {
  const distIcon = path.join(__dirname, '..', 'dist', 'iconFinanza.ico');
  const publicIcon = path.join(__dirname, '..', 'public', 'iconFinanza.ico');
  return fs.existsSync(distIcon) ? distIcon : publicIcon;
}

// --- Fintoc: config guardada localmente, fuera del repo (app.getPath('userData')) ---
const FINTOC_API_BASE = 'https://api.fintoc.com/v1';

function fintocConfigPath() {
  return path.join(app.getPath('userData'), 'fintoc-config.json');
}

function readFintocConfig() {
  try {
    const raw = fs.readFileSync(fintocConfigPath(), 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeFintocConfig(partial) {
  const current = readFintocConfig();
  const next = { ...current, ...partial };
  fs.mkdirSync(path.dirname(fintocConfigPath()), { recursive: true });
  fs.writeFileSync(fintocConfigPath(), JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

async function fintocFetch(pathname, secretKey) {
  const res = await fetch(`${FINTOC_API_BASE}${pathname}`, {
    headers: { Authorization: secretKey },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Fintoc API ${res.status}: ${body || res.statusText}`);
  }
  return res.json();
}

function registerFintocHandlers() {
  ipcMain.handle('fintoc:get-status', () => {
    const cfg = readFintocConfig();
    return {
      hasSecretKey: !!cfg.secretKey,
      hasPublicKey: !!cfg.publicKey,
      hasLink: !!cfg.linkToken,
      publicKey: cfg.publicKey || null,
      lastSyncAt: cfg.lastSyncAt || null,
    };
  });

  ipcMain.handle('fintoc:save-keys', (_evt, { secretKey, publicKey }) => {
    writeFintocConfig({ secretKey: secretKey || undefined, publicKey: publicKey || undefined });
    return true;
  });

  ipcMain.handle('fintoc:save-link', (_evt, linkToken) => {
    writeFintocConfig({ linkToken });
    return true;
  });

  ipcMain.handle('fintoc:clear-link', () => {
    writeFintocConfig({ linkToken: undefined });
    return true;
  });

  ipcMain.handle('fintoc:sync', async () => {
    const cfg = readFintocConfig();
    if (!cfg.secretKey) throw new Error('Falta configurar la Secret Key de Fintoc.');
    if (!cfg.linkToken) throw new Error('No hay ninguna cuenta bancaria conectada.');

    const accounts = await fintocFetch(`/accounts?link_token=${encodeURIComponent(cfg.linkToken)}`, cfg.secretKey);

    const movements = [];
    for (const account of accounts) {
      const accMovements = await fintocFetch(
        `/accounts/${account.id}/movements?link_token=${encodeURIComponent(cfg.linkToken)}`,
        cfg.secretKey,
      );
      for (const m of accMovements) {
        movements.push({ ...m, accountName: account.name || account.official_name || account.type });
      }
    }

    writeFintocConfig({ lastSyncAt: new Date().toISOString() });
    return movements;
  });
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
      partition: 'persist:finanzas',
      preload: path.join(__dirname, 'preload.cjs'),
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

app.whenReady().then(() => {
  registerFintocHandlers();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

