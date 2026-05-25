const FALLBACK_LOGO = 'assets/atlas-hub-logo.png';
let currentMode = 'web';

function send(message) {
  return new Promise((resolve) => chrome.runtime.sendMessage(message, resolve));
}
function esc(value = '') {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function asset(path) { return chrome.runtime.getURL(path); }
function dataImage(base64, mime = 'image/png') { return base64 ? `data:${mime || 'image/png'};base64,${base64}` : ''; }
function tick() {
  const d = new Date();
  document.getElementById('clock').textContent = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
function setLogo(src) {
  const safe = src || asset(FALLBACK_LOGO);
  document.getElementById('brand-logo').src = safe;
  document.getElementById('watermark-logo').src = safe;
}
function normalizeSettings(data = {}) {
  const s = data.settings || {};
  return {
    title: s.appName || s.browserTitle || 'Atlas Hub',
    subtitle: s.browserSubtitle || s.protectionSubtitle || 'Protegendo o navegador contra sites não autorizados e acessos maliciosos.',
    logo: dataImage(s.logoBase64, s.logoMime),
    background: dataImage(s.backgroundBase64, s.backgroundMime),
    color: s.toolbarColor || '#0046b8',
    searchPlaceholder: s.searchPlaceholder || 'Pesquisar ou abrir endereço',
    webUrl: s.webUrl || '',
    showFavorites: s.showFavoritesOnNewTab !== false,
    unitName: data.unit?.unitName || s.unitName || ''
  };
}
function applyTheme(settings, data = {}) {
  document.title = settings.title;
  document.getElementById('brand-title').textContent = settings.title;
  document.getElementById('headline').textContent = settings.title;
  document.getElementById('subtitle').textContent = settings.subtitle;
  document.getElementById('search').placeholder = settings.searchPlaceholder;
  document.getElementById('unit-pill').textContent = settings.unitName ? `Unidade: ${settings.unitName}` : 'Unidade não configurada';
  setLogo(settings.logo);
  const shell = document.getElementById('atlas-shell');
  shell.style.background = `radial-gradient(circle at 20% 8%, ${settings.color}88, transparent 30%), radial-gradient(circle at 85% 65%, rgba(0,215,255,.18), transparent 36%), linear-gradient(135deg,#020b1f 0%,${settings.color} 58%,#03112e 100%)`;
  if (settings.background) {
    const back = document.getElementById('atlas-backdrop');
    back.style.backgroundImage = `linear-gradient(115deg,rgba(0,10,32,.28),rgba(0,12,40,.80)), url(${settings.background})`;
  }
  const open = document.getElementById('open-web');
  open.style.display = settings.webUrl ? 'inline-flex' : 'none';
  open.onclick = () => { if (settings.webUrl) location.href = settings.webUrl; };
  const env = data.environment || data.metadata?.environment || {};
  document.getElementById('machine-status').textContent = env.hostname ? `Computador protegido: ${env.hostname}` : 'Proteção local ativa no computador.';
}
function renderFavorites(favorites = [], enabled = true) {
  const box = document.getElementById('favorites');
  const count = document.getElementById('favorites-count');
  if (!enabled) {
    count.textContent = 'ocultos';
    box.innerHTML = '<div class="empty">Favoritos corporativos ocultos pela política do Atlas Hub.</div>';
    return;
  }
  count.textContent = `${favorites.length || 0} atalho(s)`;
  if (!favorites.length) {
    box.innerHTML = '<div class="empty">Nenhum favorito corporativo cadastrado ainda. Configure em Atlas Hub > Navegador protegido.</div>';
    return;
  }
  box.innerHTML = favorites.map((fav) => {
    const letter = String(fav.title || 'A').trim().charAt(0).toUpperCase() || 'A';
    return `<a class="fav" href="${esc(fav.url)}"><span class="fav-icon">${esc(letter)}</span><b>${esc(fav.title)}</b></a>`;
  }).join('');
}
function openSearch() {
  const q = document.getElementById('search').value.trim();
  if (!q) return;
  if (/^https?:\/\//i.test(q) || (q.includes('.') && !q.includes(' '))) {
    location.href = /^https?:\/\//i.test(q) ? q : `https://${q}`;
    return;
  }
  const page = currentMode === 'images' ? 'images.html' : 'search.html';
  location.href = chrome.runtime.getURL(`${page}?q=${encodeURIComponent(q)}`);
}
async function load() {
  const response = await send({ type: 'policy', url: 'chrome://newtab', title: 'Nova aba Atlas Hub' });
  const status = document.getElementById('bridge-status');
  if (!response?.ok) {
    status.textContent = 'Atlas Hub não encontrado em segundo plano.';
    setLogo('');
    renderFavorites([], true);
    document.getElementById('favorites').innerHTML = '<div class="empty">Abra o Atlas Hub e verifique a ponte local em Configurações > Navegador protegido.</div>';
    return;
  }
  const data = response.data || {};
  const settings = normalizeSettings(data);
  applyTheme(settings, data);
  renderFavorites(data.favorites || [], settings.showFavorites);
  status.textContent = data.enabled ? 'Proteção ativa • Atlas Hub conectado' : (data.message || 'Ponte conectada, política pendente');
}

document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentMode = btn.dataset.mode || 'web';
    document.querySelectorAll('.mode-btn').forEach((item) => item.classList.toggle('active', item === btn));
  });
});
document.getElementById('go').addEventListener('click', openSearch);
document.getElementById('search').addEventListener('keydown', (event) => { if (event.key === 'Enter') openSearch(); });
setInterval(tick, 10000);
tick();
load().catch(() => {
  document.getElementById('bridge-status').textContent = 'Falha ao carregar política do Atlas Hub.';
});
