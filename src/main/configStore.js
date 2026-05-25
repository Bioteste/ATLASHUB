const fs = require('fs');
const path = require('path');

const DEFAULT_CONFIG = {
  appName: 'Atlas Hub',
  version: '1.0.0-beta',
  configured: false,
  mode: null,
  auth: {
    token: null,
    user: null
  },
  server: {
    companyName: '',
    serverName: 'Servidor Principal',
    environment: 'production',
    timezone: 'America/Sao_Paulo',
    autoStartServer: true,
    autoOpenDatabase: true,
    autoMigrateOnStart: true,
    createAdminOnSetup: true,
    rpcPort: 1578,
    signalingPort: 1578,
    pairingCode: '',
    pairingMode: 'AUTO_APPROVE',
    allowNewPairings: true,
    requirePairingCode: false,
    maxTerminals: 20,
    heartbeatIntervalMs: 15000,
    reconnectIntervalMs: 3000,
    publicServerUrl: 'https://sistematerminais.biotesteinline.shop',
    iceServers: 'stun:stun.l.google.com:19302',
    databaseUrl: '',
    dbHost: 'localhost',
    dbPort: 5432,
    dbName: 'caixa_hub',
    dbUser: 'postgres',
    dbPassword: '',
    dbSslMode: 'disable',
    dbPoolMax: 10,
    dbIdleTimeoutMs: 30000,
    dbConnectionTimeoutMs: 8000,
    dbStatementTimeoutMs: 30000,
    sessionTimeoutMinutes: 480,
    lockAfterIdleMinutes: 30,
    auditEnabled: true,
    auditRetentionDays: 365,
    backupFolder: '',
    autoBackupBeforeMigration: true,
    backupRetentionDays: 15,
    dangerousActionsConfirm: 'ENTENDO_RISCO_FINANCEIRO',
    onlyOfficeAutoConfigure: true,
    onlyOfficeNativeMode: true,
    onlyOfficeDocumentServerUrl: '',
    onlyOfficeJwtSecret: '',
    onlyOfficeBridgeBaseUrl: '',
    onlyOfficeBridgePort: 3035,
    onlyOfficeBridgeSecret: ''
  },
  onlyOffice: {
    autoConfigure: true,
    nativeMode: true,
    documentServerUrl: '',
    jwtSecret: '',
    bridgeBaseUrl: '',
    bridgePort: 3035,
    bridgeSecret: '',
    lastAutoConfiguredAt: '',
    lastAutoStatus: ''
  },
  background: {
    hideOnClose: true,
    startWithSystem: true,
    nativeNotifications: true,
    quickReplyNotifications: true,
    idleLogoutMinutes: 20
  },
  browserGuard: {
    localBridgePort: 3200,
    clientToken: ''
  },
  printing: {
    defaultPrinterName: '',
    receiptPrinterName: '',
    reportPrinterName: '',
    labelPrinterName: '',
    silentPrint: true,
    printPreview: false,
    paperSize: 'A4',
    marginMm: 5,
    copies: 1
  },
  currentUnit: {
    unitId: null,
    unitName: '',
    unitCode: ''
  },
  terminal: {
    terminalName: 'Terminal 01',
    serverHost: 'https://sistematerminais.biotesteinline.shop',
    signalingPort: 1578,
    pairingCode: '',
    unitId: null,
    unitName: '',
    receiptPrinterName: '',
    reportPrinterName: ''
  }
};

class ConfigStore {
  constructor(app) {
    this.filePath = path.join(app.getPath('userData'), 'caixa-hub.config.json');
    this.ensure();
  }

  ensure() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(this.filePath)) this.write(DEFAULT_CONFIG);
  }

  get() {
    this.ensure();
    try {
      const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf-8'));
      const merged = deepMerge(structuredCloneSafe(DEFAULT_CONFIG), parsed);
      const repaired = repairNetworkConfig(merged);
      if (repaired.changed) this.write(repaired.config);
      return repaired.config;
    } catch (error) {
      return structuredCloneSafe(DEFAULT_CONFIG);
    }
  }

  write(config) {
    fs.writeFileSync(this.filePath, JSON.stringify(config, null, 2), 'utf-8');
    return config;
  }

  merge(patch) {
    const current = this.get();
    const merged = deepMerge(current, patch || {});
    return this.write(merged);
  }

  reset() {
    return this.write(structuredCloneSafe(DEFAULT_CONFIG));
  }
}

function structuredCloneSafe(value) {
  return JSON.parse(JSON.stringify(value));
}

function deepMerge(target, source) {
  for (const [key, value] of Object.entries(source || {})) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      target[key] = deepMerge(target[key] || {}, value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

const DEFAULT_PUBLIC_SERVER_URL = 'https://sistematerminais.biotesteinline.shop';
const DEFAULT_PUBLIC_PORT = 1578;

function isLoopbackHostValue(host = '') {
  const value = String(host || '').trim().toLowerCase();
  if (!value) return true;
  return ['localhost', '127.0.0.1', '::1', 'http://localhost', 'https://localhost', 'ws://localhost', 'wss://localhost'].some((x) => value === x || value.startsWith(`${x}:`) || value.startsWith(`${x}/`));
}

function repairNetworkConfig(config) {
  const next = structuredCloneSafe(config || DEFAULT_CONFIG);
  let changed = false;
  next.server = next.server || {};
  next.terminal = next.terminal || {};

  if (!String(next.server.publicServerUrl || '').trim()) {
    next.server.publicServerUrl = DEFAULT_PUBLIC_SERVER_URL;
    changed = true;
  }
  if (!Number(next.server.rpcPort)) {
    next.server.rpcPort = DEFAULT_PUBLIC_PORT;
    changed = true;
  }
  if (!Number(next.server.signalingPort) || Number(next.server.signalingPort) === 3021) {
    next.server.signalingPort = DEFAULT_PUBLIC_PORT;
    changed = true;
  }

  const mode = String(next.mode || '').trim().toUpperCase();
  const terminalHost = String(next.terminal.serverHost || '').trim();
  const terminalPort = Number(next.terminal.signalingPort || 0);
  if (mode === 'TERMINAL' && (isLoopbackHostValue(terminalHost) || terminalPort === 3021)) {
    next.terminal.serverHost = DEFAULT_PUBLIC_SERVER_URL;
    next.terminal.signalingPort = DEFAULT_PUBLIC_PORT;
    next.terminal.lastAutoFixedAt = new Date().toISOString();
    next.terminal.lastAutoFixReason = 'Terminal estava apontando para localhost/3021. Ajustado para URL pública/VPN.';
    changed = true;
  }

  return { config: next, changed };
}

module.exports = { ConfigStore, DEFAULT_CONFIG };

