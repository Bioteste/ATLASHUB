const DEFAULT_PORT = 3200;
const DEFAULT_HOSTS = ['127.0.0.1', 'localhost'];
const DISCOVERY_PORTS = [3200];

function rootUrl(host = '127.0.0.1', port = DEFAULT_PORT) {
  return `http://${host}:${Number(port || DEFAULT_PORT)}`;
}
function guardBase(root) { return `${String(root).replace(/\/$/, '')}/browser-guard`; }

async function storageGet(keys) { return await chrome.storage.local.get(keys).catch(() => ({})); }
async function storageSet(values) { return await chrome.storage.local.set(values).catch(() => null); }

async function fetchJson(url, options = {}, timeoutMs = 1500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal, cache: 'no-store', credentials: 'omit' });
    const text = await response.text().catch(() => '');
    let json = { ok: false, error: text || 'Resposta vazia da ponte local.' };
    try { json = text ? JSON.parse(text) : { ok: response.ok }; } catch { /* mantém texto */ }
    return { httpOk: response.ok, status: response.status, json, url };
  } finally {
    clearTimeout(timer);
  }
}

async function tryHealth(root) {
  const cleanRoot = String(root || '').replace(/\/$/, '').replace(/\/browser-guard$/, '');
  const urls = [`${cleanRoot}/browser-guard/health`, `${cleanRoot}/health`];
  for (const url of urls) {
    const result = await fetchJson(url, { method: 'GET' }, 1200).catch((error) => ({ error }));
    if (result?.json?.ok) return { ...result.json, root: cleanRoot, base: guardBase(cleanRoot), healthUrl: url };
  }
  return null;
}

async function bridgeCandidates() {
  const cfg = await storageGet(['bridgeBase', 'bridgePort']);
  const roots = [];
  if (cfg.bridgeBase) roots.push(String(cfg.bridgeBase).replace(/\/browser-guard$/, ''));
  const configuredPort = Number(cfg.bridgePort || DEFAULT_PORT);
  for (const host of DEFAULT_HOSTS) roots.push(rootUrl(host, configuredPort));
  for (const port of DISCOVERY_PORTS) for (const host of DEFAULT_HOSTS) roots.push(rootUrl(host, port));
  return [...new Set(roots)];
}

async function resolveBridge() {
  const candidates = await bridgeCandidates();
  const failures = [];
  for (const root of candidates) {
    const health = await tryHealth(root).catch((error) => { failures.push(`${root}: ${error.message}`); return null; });
    if (health?.ok) {
      await storageSet({ bridgeBase: guardBase(health.root), bridgeRoot: health.root, bridgePort: Number(new URL(health.root).port || DEFAULT_PORT), lastBridgeHealth: health, lastBridgeAt: new Date().toISOString() });
      return { root: health.root, base: guardBase(health.root), health };
    }
    failures.push(`${root}: sem resposta`);
  }
  throw new Error(`Atlas Hub não encontrado em segundo plano. Testados: ${failures.slice(0, 6).join(' | ')}`);
}

async function bridge(path, payload = {}) {
  const { base } = await resolveBridge();
  const result = await fetchJson(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload || {})
  }, 4500);
  const json = result.json || {};
  if (!json.ok) throw new Error(json.error?.message || json.error || `Ponte local recusou a solicitação (${result.status || 'sem status'}).`);
  return json.data || {};
}

async function health() {
  const resolved = await resolveBridge();
  return { ok: true, bridge: resolved.health.bridge || {}, environment: resolved.health.environment || {}, base: resolved.base, root: resolved.root, healthUrl: resolved.health.healthUrl };
}

async function safePolicy(payload = {}) {
  try {
    return await bridge('/policy', payload);
  } catch (error) {
    const h = await health().catch(() => null);
    if (!h?.ok) throw error;
    return {
      enabled: false,
      bridgeOnline: true,
      bridgeWarning: error.message,
      settings: {
        browserTitle: 'Atlas Hub conectado',
        toolbarColor: '#0f4c81',
        newTabEnabled: true,
        showFavoritesOnNewTab: true,
        backgroundBase64: '',
        backgroundMime: ''
      },
      favorites: [],
      blocked: false,
      credential: null,
      message: 'A ponte local respondeu, mas a política ainda não carregou. Verifique banco/login/servidor no Atlas Hub.'
    };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (message?.type === 'policy') {
        const tab = sender?.tab || {};
        const data = await safePolicy({ url: message.url || tab.url || '', title: message.title || tab.title || '', metadata: { tabId: tab.id || null } });
        sendResponse({ ok: true, data });
        return;
      }
      if (message?.type === 'unlock') { sendResponse({ ok: true, data: await bridge('/unlock', { pin: message.pin || '' }) }); return; }
      if (message?.type === 'log') { sendResponse({ ok: true, data: await bridge('/log', message.payload || {}) }); return; }
      if (message?.type === 'health') { sendResponse({ ok: true, data: await health() }); return; }
      if (message?.type === 'setBridgePort') {
        const port = Number(message.port || DEFAULT_PORT) || DEFAULT_PORT;
        await storageSet({ bridgePort: port, bridgeBase: guardBase(rootUrl('127.0.0.1', port)), bridgeRoot: rootUrl('127.0.0.1', port) });
        sendResponse({ ok: true, data: await health() });
        return;
      }
      sendResponse({ ok: false, error: 'Mensagem desconhecida.' });
    } catch (error) { sendResponse({ ok: false, error: error.message }); }
  })();
  return true;
});
