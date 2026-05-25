const http = require('http');
const crypto = require('crypto');

const DEFAULT_BROWSER_GUARD_PORT = 3200;
const LEGACY_BROWSER_GUARD_PORTS = new Set([3197, 3198, 3199]);

class BrowserGuardBridge {
  constructor({ configStore, handleRpc, getEnvironment }) {
    this.configStore = configStore;
    this.handleRpc = handleRpc;
    this.getEnvironment = getEnvironment;
    this.server = null;
    this.servers = [];
    this.port = null;
    this.host = '127.0.0.1';
    this.status = { ok: false, running: false, message: 'Ponte do navegador parada.' };
  }

  getConfig() {
    try { return this.configStore ? this.configStore.get() : {}; } catch { return {}; }
  }

  ensureClientToken() {
    const cfg = this.getConfig();
    if (cfg.browserGuard?.clientToken) return cfg.browserGuard.clientToken;
    const token = crypto.randomBytes(24).toString('hex');
    if (this.configStore) this.configStore.merge({ browserGuard: { ...(cfg.browserGuard || {}), clientToken: token } });
    return token;
  }

  async listenSingle(port, host) {
    const server = http.createServer((req, res) => this.handleRequest(req, res));
    await new Promise((resolve, reject) => {
      const onError = (error) => { server.removeListener('listening', onListening); reject(error); };
      const onListening = () => { server.removeListener('error', onError); resolve(); };
      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(port, host);
    });
    return server;
  }

  async listenOn(port) {
    const servers = [];
    const primary = await this.listenSingle(port, '127.0.0.1');
    servers.push(primary);
    // Windows/Chrome às vezes resolve localhost como ::1. Mantemos os dois loops locais ativos.
    try { servers.push(await this.listenSingle(port, '::1')); } catch (_) {}
    this.servers = servers;
    return primary;
  }

  async start(options = {}) {
    const cfg = this.getConfig();
    const configuredPort = Number(cfg.browserGuard?.localBridgePort || cfg.server?.browserGuardBridgePort || DEFAULT_BROWSER_GUARD_PORT);
    const explicitPort = Number(options.port || 0);
    const preferredPort = explicitPort || (LEGACY_BROWSER_GUARD_PORTS.has(configuredPort) ? DEFAULT_BROWSER_GUARD_PORT : configuredPort) || DEFAULT_BROWSER_GUARD_PORT;
    if (this.server) {
      if (Number(this.port) === preferredPort) return this.getStatus();
      await this.stop().catch(() => null);
    }

    this.ensureClientToken();
    const candidatePorts = options.allowFallback ? [...new Set([preferredPort, DEFAULT_BROWSER_GUARD_PORT, 3197, 3198, 3199].map(Number).filter(Boolean))] : [preferredPort];
    let lastError = null;
    for (const port of candidatePorts) {
      try {
        this.server = await this.listenOn(port);
        this.port = port;
        this.host = '127.0.0.1 / localhost';
        this.status = { ok: true, running: true, port, host: this.host, url: `http://127.0.0.1:${port}`, message: 'Ponte local do navegador ativa.' };
        if (this.configStore) {
          const latest = this.getConfig();
          this.configStore.merge({ browserGuard: { ...(latest.browserGuard || {}), localBridgePort: port } });
        }
        return this.getStatus();
      } catch (error) {
        lastError = error;
        this.server = null;
        this.servers = [];
      }
    }
    this.status = {
      ok: false,
      running: false,
      port: preferredPort,
      host: '127.0.0.1',
      message: `Falha ao abrir ponte local do navegador: ${lastError?.message || 'porta indisponível'}`
    };
    return this.getStatus();
  }

  async stop() {
    if (!this.server && !this.servers.length) return this.getStatus();
    await Promise.all((this.servers.length ? this.servers : [this.server]).filter(Boolean).map((srv) => new Promise((resolve) => srv.close(resolve))));
    this.server = null;
    this.servers = [];
    this.status = { ok: false, running: false, port: this.port, host: this.host, message: 'Ponte local do navegador parada.' };
    return this.getStatus();
  }

  getStatus() {
    const cfg = this.getConfig();
    const configuredPort = Number(cfg.browserGuard?.localBridgePort || cfg.server?.browserGuardBridgePort || DEFAULT_BROWSER_GUARD_PORT);
    const port = this.port || (LEGACY_BROWSER_GUARD_PORTS.has(configuredPort) ? DEFAULT_BROWSER_GUARD_PORT : configuredPort) || DEFAULT_BROWSER_GUARD_PORT;
    return {
      ...this.status,
      ok: Boolean(this.server && this.status.ok),
      running: Boolean(this.server || this.servers.length),
      port,
      host: this.host || '127.0.0.1',
      url: this.server ? `http://127.0.0.1:${port}` : undefined,
      clientTokenConfigured: Boolean(cfg.browserGuard?.clientToken),
      extensionFolder: 'src/browser-extension/caixa-hub-browser-guard'
    };
  }

  isAllowedOrigin(origin = '') {
    if (!origin) return true;
    const value = String(origin);
    return value.startsWith('chrome-extension://') || value.startsWith('moz-extension://') || value === 'null';
  }

  setCors(req, res) {
    const origin = req.headers.origin || '';
    if (this.isAllowedOrigin(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin || '*');
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Caixa-Hub-Token, Access-Control-Request-Private-Network');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    res.setHeader('Access-Control-Max-Age', '86400');
    res.setHeader('X-Caixa-Hub-Bridge', 'browser-guard');
  }

  readJson(req) {
    return new Promise((resolve) => {
      let raw = '';
      req.on('data', (chunk) => { raw += chunk.toString(); if (raw.length > 1024 * 1024) req.destroy(); });
      req.on('end', () => {
        if (!raw) return resolve({});
        try { resolve(JSON.parse(raw)); } catch { resolve({}); }
      });
      req.on('error', () => resolve({}));
    });
  }

  send(res, statusCode, body = {}) {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (statusCode === 204) return res.end();
    res.end(JSON.stringify(body));
  }

  async handleRequest(req, res) {
    this.setCors(req, res);
    if (req.method === 'OPTIONS') return this.send(res, 204, {});
    if (!this.isAllowedOrigin(req.headers.origin || '')) return this.send(res, 403, { ok: false, error: 'Origem não autorizada.' });

    const url = new URL(req.url || '/', `http://127.0.0.1:${this.port || DEFAULT_BROWSER_GUARD_PORT}`);
    if (req.method === 'GET' && (url.pathname === '/browser-guard/health' || url.pathname === '/health' || url.pathname === '/')) {
      return this.send(res, 200, {
        ok: true,
        app: 'Atlas Hub',
        service: 'browser-guard-bridge',
        bridge: this.getStatus(),
        root: `http://127.0.0.1:${this.port || DEFAULT_BROWSER_GUARD_PORT}`,
        base: `http://127.0.0.1:${this.port || DEFAULT_BROWSER_GUARD_PORT}/browser-guard`,
        environment: this.getEnvironment ? this.getEnvironment() : {},
        timestamp: new Date().toISOString()
      });
    }

    if (req.method !== 'POST') return this.send(res, 404, { ok: false, error: 'Rota não encontrada.' });
    const payload = await this.readJson(req);
    const cfg = this.getConfig();
    const environment = this.getEnvironment ? this.getEnvironment() : {};
    const terminal = cfg.terminal || cfg.currentUnit || {};

    const basePayload = {
      ...payload,
      terminalCode: payload.terminalCode || terminal.terminalCode || environment.machineFingerprint || '',
      machineFingerprint: payload.machineFingerprint || environment.machineFingerprint || '',
      metadata: { ...(payload.metadata || {}), environment, bridge: 'local-browser-guard' }
    };

    let route = null;
    if (url.pathname === '/browser-guard/policy' || url.pathname === '/policy') route = 'browserGuard.public.policy';
    if (url.pathname === '/browser-guard/unlock' || url.pathname === '/unlock') route = 'browserGuard.public.unlock';
    if (url.pathname === '/browser-guard/log' || url.pathname === '/log') route = 'browserGuard.public.log';
    if (!route) return this.send(res, 404, { ok: false, error: 'Rota não encontrada.' });

    try {
      const rpcResponse = await this.handleRpc({ id: crypto.randomUUID(), route, payload: basePayload, auth: {}, terminal }, { configStore: this.configStore, appConfig: cfg, source: 'browser-guard-local-bridge' });
      return this.send(res, rpcResponse.ok ? 200 : 500, rpcResponse);
    } catch (error) {
      return this.send(res, 500, {
        ok: false,
        error: { code: 'BROWSER_GUARD_BRIDGE_ERROR', message: error.message || 'Falha na ponte local do navegador.' },
        bridge: this.getStatus()
      });
    }
  }
}

module.exports = { BrowserGuardBridge };
