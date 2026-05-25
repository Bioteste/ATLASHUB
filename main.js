const { app, BrowserWindow, ipcMain, Notification, Tray, Menu, nativeImage, shell } = require('electron');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const fs = require('fs');
const { ConfigStore } = require('./src/main/configStore');
const { startServerRuntime, stopServerRuntime, getServerStatus } = require('./src/server/server');
const { testDatabaseConnection, createDatabaseIfMissing, migrateDatabase, setupDatabaseAll, openPool, closePool, getConnectionStatus, schemaStatus, validateDatabaseConfig } = require('./src/server/database/db');
const { handleRpc } = require('./src/server/rpc/rpcRouter');
const { BrowserGuardBridge } = require('./src/main/browserGuardBridge');

let mainWindow;
let tray = null;
let quickReplyWindow = null;
const quickReplyPayloadByWindow = new Map();
let forceQuit = false;
const configStore = new ConfigStore(app);
const browserGuardBridge = new BrowserGuardBridge({ configStore, handleRpc, getEnvironment: getRuntimeEnvironment });

function getLibraryDriveRoot() {
  return path.join(app.getPath('userData'), 'Caixa Hub Drive');
}

function prepareLibraryDrive(options = {}) {
  const root = options.path || getLibraryDriveRoot();
  const folders = ['Biblioteca', 'Chats', 'Uploads', 'Favoritos', '.caixa-hub'];
  fs.mkdirSync(root, { recursive: true });
  for (const name of folders) fs.mkdirSync(path.join(root, name), { recursive: true });
  const readme = path.join(root, 'LEIA-ME-Caixa-Hub-Drive.txt');
  if (!fs.existsSync(readme)) {
    fs.writeFileSync(readme, 'Caixa Hub Drive local\n\nEsta pasta serve como ponte local para integração com Windows Explorer/Linux Files.\nArquivos oficiais continuam protegidos no banco do Caixa Hub e respeitam cota por usuário.\nA montagem como unidade virtual real exigirá driver Dokan/FUSE em etapa futura.\n', 'utf8');
  }
  return { ok: true, path: root, folders };
}





function getRuntimeEnvironment() {
  const cpus = os.cpus() || [];
  const hostname = os.hostname();
  const userDataPath = app.getPath('userData');
  const fingerprintSeed = [hostname, process.platform, process.arch, userDataPath].join('|');
  return {
    platform: process.platform,
    release: os.release(),
    arch: process.arch,
    hostname,
    cpuModel: cpus[0]?.model || '',
    totalMemory: os.totalmem(),
    freeMemory: os.freemem(),
    appVersion: app.getVersion(),
    electronVersion: process.versions.electron,
    nodeVersion: process.versions.node,
    machineFingerprint: crypto.createHash('sha256').update(fingerprintSeed).digest('hex').slice(0, 32),
    isWindows: process.platform === 'win32',
    isLinux: process.platform === 'linux',
    isMac: process.platform === 'darwin'
  };
}

function createTray() {
  try {
    if (tray) return;
    const image = nativeImage.createEmpty();
    tray = new Tray(image);
    tray.setToolTip('Caixa Hub rodando em segundo plano');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Abrir Caixa Hub', click: () => showMainWindow() },
      { label: 'Sair', click: async () => { forceQuit = true; await browserGuardBridge.stop().catch(() => {}); await stopServerRuntime().catch(() => {}); app.quit(); } }
    ]));
    tray.on('click', showMainWindow);
  } catch (error) {
    console.warn('Tray indisponível:', error.message);
  }
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) createWindow();
  mainWindow.show();
  mainWindow.focus();
}

function openChatFromPayload(payload = {}) {
  showMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('chat:open-from-notification', payload);
  }
}

function initialsFromTitle(title = 'CH') {
  return String(title || 'CH').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || 'CH';
}

function showQuickReplyToast(options = {}) {
  const payload = options.payload || {};
  if (!payload.conversationId || options.quickReply === false) return { ok: false, skipped: true };
  const cfg = configStore.get();
  if (cfg.background?.quickReplyNotifications === false) return { ok: false, skipped: true };
  try {
    if (quickReplyWindow && !quickReplyWindow.isDestroyed()) quickReplyWindow.close();
    const display = require('electron').screen.getPrimaryDisplay();
    const bounds = display.workArea || display.bounds;
    quickReplyWindow = new BrowserWindow({
      width: 476,
      height: 245,
      x: Math.max(0, bounds.x + bounds.width - 496),
      y: Math.max(0, bounds.y + bounds.height - 270),
      frame: false,
      resizable: false,
      show: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      backgroundColor: '#00000000',
      transparent: true,
      webPreferences: {
        preload: path.join(__dirname, 'src/main/quickReplyPreload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false
      }
    });
    quickReplyPayloadByWindow.set(quickReplyWindow.id, payload);
    quickReplyWindow.on('closed', () => {
      if (quickReplyWindow) quickReplyPayloadByWindow.delete(quickReplyWindow.id);
      quickReplyWindow = null;
    });
    quickReplyWindow.loadFile(path.join(__dirname, 'src/renderer/quick-reply.html'));
    quickReplyWindow.once('ready-to-show', () => {
      quickReplyWindow.showInactive();
      quickReplyWindow.webContents.send('quick-reply:init', {
        title: options.title || 'Nova mensagem',
        subtitle: payload.conversationTitle || 'Chat interno',
        body: options.body || '',
        avatarBase64: payload.senderAvatarBase64 || '',
        avatarMime: payload.senderAvatarMime || 'image/png',
        initials: initialsFromTitle(options.title || 'CH')
      });
    });
    setTimeout(() => { if (quickReplyWindow && !quickReplyWindow.isDestroyed()) quickReplyWindow.close(); }, Number(options.timeoutMs || 18000));
    return { ok: true, quickReply: true };
  } catch (error) {
    console.warn('Resposta rápida indisponível:', error.message);
    return { ok: false, quickReply: false, message: error.message };
  }
}

function notifyNative(options = {}) {
  const title = options.title || 'Caixa Hub';
  const body = options.body || '';
  const quick = showQuickReplyToast(options);
  if (Notification.isSupported()) {
    const notification = new Notification({ title, body, silent: !!options.silent });
    notification.on('click', () => openChatFromPayload(options.payload || {}));
    notification.show();
    return { ok: true, native: true, quickReply: !!quick.ok };
  }
  return { ok: !!quick.ok, native: false, quickReply: !!quick.ok, message: quick.ok ? 'Notificação rápida exibida.' : 'Notificações nativas não suportadas neste sistema.' };
}

function getPrinterOwnerWindow() {
  return BrowserWindow.getFocusedWindow() || mainWindow || BrowserWindow.getAllWindows()[0] || null;
}

async function listSystemPrinters() {
  const owner = getPrinterOwnerWindow();
  if (!owner) return [];
  const printers = await owner.webContents.getPrintersAsync();
  return printers.map((p) => ({
    name: p.name,
    displayName: p.displayName || p.name,
    description: p.description || '',
    status: p.status,
    isDefault: !!p.isDefault,
    options: p.options || {}
  }));
}

async function printTestSilent(options = {}) {
  const html = options.html || `<!doctype html><html><body style="font-family:Arial;padding:20px"><h2>Caixa Hub</h2><p>Teste de impressão silenciosa.</p><p>${new Date().toLocaleString('pt-BR')}</p></body></html>`;
  const win = new BrowserWindow({ show: false, webPreferences: { sandbox: true } });
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  const result = await new Promise((resolve) => {
    win.webContents.print({
      silent: options.silent !== false,
      printBackground: true,
      deviceName: options.deviceName || options.printerName || '',
      copies: Number(options.copies || 1),
      pageSize: options.paperSize || 'A4',
      margins: { marginType: 'custom', top: Number(options.marginMm || 5) * 1000, bottom: Number(options.marginMm || 5) * 1000, left: Number(options.marginMm || 5) * 1000, right: Number(options.marginMm || 5) * 1000 }
    }, (success, failureReason) => resolve({ ok: success, message: success ? 'Impressão enviada.' : (failureReason || 'Falha ao imprimir.') }));
  });
  setTimeout(() => { if (!win.isDestroyed()) win.close(); }, 500);
  return result;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: '#f9f9fe',
    title: 'Caixa Hub',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src/renderer/index.html'));

  mainWindow.on('close', (event) => {
    const cfg = configStore.get();
    const hideOnClose = cfg.background?.hideOnClose !== false;
    if (!forceQuit && hideOnClose) {
      event.preventDefault();
      mainWindow.hide();
      notifyNative({ title: 'Caixa Hub', body: 'O sistema continua rodando em segundo plano.' });
    }
  });
}

app.whenReady().then(() => {
  registerIpc();
  createTray();
  createWindow();
  browserGuardBridge.start({ port: 3200 }).catch((error) => console.warn('Ponte local do navegador indisponível:', error.message));
  const cfg = configStore.get();
  if (cfg.background?.startWithSystem) {
    app.setLoginItemSettings({ openAtLogin: true, path: app.getPath('exe') });
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', async () => {
  if (process.platform === 'darwin') return;
  const cfg = configStore.get();
  if (!forceQuit && cfg.background?.hideOnClose !== false) return;
  await browserGuardBridge.stop().catch(() => {});
  await stopServerRuntime();
  app.quit();
});

function registerIpc() {
  ipcMain.handle('config:get', async () => configStore.get());
  ipcMain.handle('config:save', async (_event, patch) => configStore.merge(patch));
  ipcMain.handle('config:reset', async () => configStore.reset());
  ipcMain.handle('app:paths', async () => ({ userData: app.getPath('userData') }));
  ipcMain.handle('app:environment', async () => getRuntimeEnvironment());
  ipcMain.handle('drive:status', async () => ({ ok: true, path: getLibraryDriveRoot(), exists: fs.existsSync(getLibraryDriveRoot()), platform: process.platform }));
  ipcMain.handle('drive:prepare', async (_event, options) => prepareLibraryDrive(options || {}));
  ipcMain.handle('drive:open', async (_event, targetPath) => { const prepared = prepareLibraryDrive({ path: targetPath || getLibraryDriveRoot() }); await shell.openPath(prepared.path); return prepared; });
  ipcMain.handle('browser-guard:bridge-status', async () => browserGuardBridge.getStatus());
  ipcMain.handle('browser-guard:bridge-start', async (_event, options) => browserGuardBridge.start(options || {}));
  ipcMain.handle('browser-guard:bridge-stop', async () => browserGuardBridge.stop());
  ipcMain.handle('printer:list', async () => listSystemPrinters());
  ipcMain.handle('printer:test', async (_event, options) => printTestSilent(options || {}));
  ipcMain.handle('notify:show', async (_event, options) => notifyNative(options || {}));

  ipcMain.handle('quick-reply:send', async (event, text) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const payload = win ? quickReplyPayloadByWindow.get(win.id) : null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('chat:quick-reply-submit', { payload, text: String(text || '').trim() });
    }
    if (win && !win.isDestroyed()) win.close();
    return { ok: true };
  });
  ipcMain.handle('quick-reply:open', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const payload = win ? quickReplyPayloadByWindow.get(win.id) : null;
    if (win && !win.isDestroyed()) win.close();
    openChatFromPayload(payload || {});
    return { ok: true };
  });
  ipcMain.handle('quick-reply:close', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win && !win.isDestroyed()) win.close();
    return { ok: true };
  });

  ipcMain.handle('background:apply', async (_event, options = {}) => {
    const cfg = configStore.merge({ background: { ...(configStore.get().background || {}), ...options } });
    app.setLoginItemSettings({ openAtLogin: !!cfg.background.startWithSystem, path: app.getPath('exe') });
    createTray();
    return { ok: true, background: cfg.background };
  });

  ipcMain.handle('db:test', async (_event, dbConfig) => testDatabaseConnection(dbConfig));
  ipcMain.handle('db:create', async (_event, dbConfig) => createDatabaseIfMissing(dbConfig));
  ipcMain.handle('db:migrate', async (_event, dbConfig) => migrateDatabase(dbConfig));
  ipcMain.handle('db:setupAll', async (_event, dbConfig, options) => setupDatabaseAll(dbConfig, options));
  ipcMain.handle('db:connect', async (_event, dbConfig) => openPool(dbConfig));
  ipcMain.handle('db:disconnect', async () => closePool());
  ipcMain.handle('db:status', async () => getConnectionStatus());
  ipcMain.handle('db:schemaStatus', async (_event, dbConfig) => schemaStatus(dbConfig));
  ipcMain.handle('db:validate', async (_event, dbConfig) => validateDatabaseConfig(dbConfig));

  ipcMain.handle('server:start', async (_event, serverConfig) => {
    const current = configStore.get();
    const merged = configStore.merge({
      configured: true,
      mode: 'SERVER',
      server: { ...(current.server || {}), ...(serverConfig || {}) }
    });
    return startServerRuntime(merged.server, configStore);
  });

  ipcMain.handle('server:stop', async () => stopServerRuntime());
  ipcMain.handle('server:status', async () => getServerStatus());

  ipcMain.handle('rpc:call', async (_event, envelope) => {
    const cfg = configStore.get();
    return handleRpc(envelope, { configStore, appConfig: cfg, source: 'ipc-local' });
  });
}
