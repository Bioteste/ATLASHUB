function sendToWorker(message) {
  return new Promise((resolve) => chrome.runtime.sendMessage(message, resolve));
}
function escapeHtml(value = '') {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function dataImage(base64, mime = 'image/png') {
  return base64 ? `data:${mime || 'image/png'};base64,${base64}` : '';
}
function extensionLogo() {
  try { return chrome.runtime.getURL('assets/atlas-hub-logo.png'); } catch { return ''; }
}

function injectBlockedPage(policy) {
  const settings = policy?.settings || {};
  const appName = settings.appName || settings.browserTitle || 'Atlas Hub';
  const logo = dataImage(settings.logoBase64, settings.logoMime) || extensionLogo();
  const bg = dataImage(settings.backgroundBase64, settings.backgroundMime);
  const color = settings.toolbarColor || '#0046b8';
  const reason = policy?.block?.reason || settings.blockedText || 'Este site está bloqueado pela política do Atlas Hub.';
  const label = policy?.block?.label || 'Site bloqueado';
  const unitName = policy?.unit?.unitName || '';
  document.documentElement.innerHTML = `
    <head><title>Site bloqueado • ${escapeHtml(appName)}</title></head>
    <body style="margin:0;font-family:Inter,Segoe UI,Arial,sans-serif;background:#03132c;color:white;min-height:100vh;display:grid;place-items:center;overflow:hidden">
      <div style="position:fixed;inset:0;background:radial-gradient(circle at 20% 8%,${escapeHtml(color)}88,transparent 30%),linear-gradient(135deg,#020b1f,${escapeHtml(color)},#020b1f);z-index:0"></div>
      ${bg ? `<div style="position:fixed;inset:0;background:linear-gradient(115deg,rgba(0,10,32,.28),rgba(0,12,40,.82)),url(${bg});background-size:cover;background-position:center;z-index:0"></div>` : ''}
      <div style="position:fixed;inset:0;display:grid;place-items:center;opacity:.14;z-index:1;pointer-events:none"><img src="${escapeHtml(logo)}" style="width:min(54vw,620px);max-height:70vh;object-fit:contain;filter:drop-shadow(0 40px 110px rgba(0,105,255,.5))"></div>
      <main style="position:relative;z-index:2;width:min(760px,92vw);background:linear-gradient(180deg,rgba(10,30,76,.62),rgba(5,16,40,.42));border:1px solid rgba(142,190,255,.28);border-radius:36px;padding:34px;box-shadow:0 36px 130px rgba(0,0,0,.45);backdrop-filter:blur(24px)">
        <div style="display:flex;gap:14px;align-items:center;margin-bottom:22px"><img src="${escapeHtml(logo)}" style="width:58px;height:58px;border-radius:20px;object-fit:cover;background:white"><div><b style="display:block;font-size:20px;text-transform:uppercase;letter-spacing:.02em">${escapeHtml(appName)}</b><span style="color:#b8d6ff;font-size:13px">${unitName ? `Unidade: ${escapeHtml(unitName)} • ` : ''}Navegador protegido</span></div></div>
        <div style="display:inline-flex;align-items:center;gap:8px;border:1px solid rgba(107,184,255,.38);background:rgba(4,20,54,.62);border-radius:999px;padding:8px 14px;color:#d9ecff;font-size:13px;font-weight:900;margin-bottom:14px">🛡️ Política de segurança</div>
        <h1 style="margin:0 0 10px;font-size:clamp(30px,5vw,48px);letter-spacing:-.04em;line-height:1">Acesso bloqueado</h1>
        <p style="font-size:17px;line-height:1.58;color:#d3e7ff;margin:0 0 18px">${escapeHtml(reason)}</p>
        <div style="padding:15px 16px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.12);border-radius:18px;color:#eaf4ff;line-height:1.55">
          <b>Regra:</b> ${escapeHtml(label)}<br>
          <b>URL:</b> ${escapeHtml(location.href)}
        </div>
        <p style="color:#a9caff;margin:20px 0 0;font-size:14px">Se esse acesso for necessário para o trabalho, solicite liberação ao administrador do Atlas Hub.</p>
      </main>
    </body>`;
}

function visibleInputs() {
  return Array.from(document.querySelectorAll('input')).filter((input) => {
    const type = String(input.type || 'text').toLowerCase();
    return !['hidden', 'submit', 'button', 'checkbox', 'radio', 'file'].includes(type) && !input.disabled && !input.readOnly;
  });
}
function setNativeValue(el, value) {
  const proto = Object.getPrototypeOf(el);
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor?.set) descriptor.set.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}
async function autofill(credential) {
  if (!credential?.username || !credential?.password) return;
  if (credential.requireSecurityPin) {
    const answer = window.prompt('Atlas Hub: confirme a senha de segurança deste computador para preencher este acesso.');
    if (!answer) return;
    const unlock = await sendToWorker({ type: 'unlock', pin: answer });
    if (!unlock?.ok || unlock?.data?.unlocked === false) {
      alert('Atlas Hub: senha de segurança inválida. O preenchimento foi bloqueado.');
      return;
    }
  }
  const inputs = visibleInputs();
  const pass = inputs.find((i) => String(i.type || '').toLowerCase() === 'password') || document.querySelector('input[type="password"]');
  const user = inputs.find((i) => {
    const hint = `${i.name || ''} ${i.id || ''} ${i.placeholder || ''}`.toLowerCase();
    return i !== pass && /(user|login|email|e-mail|usuario|usuário|cpf|cnpj)/i.test(hint);
  }) || inputs.find((i) => i !== pass);
  if (user) setNativeValue(user, credential.username);
  if (pass) setNativeValue(pass, credential.password);
}

(async function boot() {
  if (location.protocol === 'chrome:' || location.protocol === 'chrome-extension:') return;
  const response = await sendToWorker({ type: 'policy', url: location.href, title: document.title });
  if (!response?.ok) return;
  const policy = response.data || {};
  if (policy.blocked) return injectBlockedPage(policy);
  if (policy.credential) await autofill(policy.credential);
})();
