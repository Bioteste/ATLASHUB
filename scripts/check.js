const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const required = [
  'package.json',
  'main.js',
  'preload.js',
  'src/renderer/index.html',
  'src/renderer/htmlcss/app.css',
  'src/renderer/javascript/app.js',
  'src/server/server.js',
  'src/server/database/db.js',
  'src/server/database/schema.sql',
  'src/server/rpc/rpcRouter.js',
  'src/server/services/userService.js',
  'src/server/webrtc/signalingServer.js'
];

let ok = true;
for (const file of required) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) {
    ok = false;
    console.error('[ERRO] faltando', file);
  } else {
    console.log('[OK]', file);
  }
}

function walk(dir) {
  const out = [];
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) out.push(...walk(full));
    else if (item.endsWith('.js')) out.push(full);
  }
  return out;
}

function nodeCheck(file, asModule = false) {
  let target = file;
  let tmp = null;
  if (asModule) {
    tmp = path.join(require('os').tmpdir(), `caixa-hub-check-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`);
    fs.copyFileSync(file, tmp);
    target = tmp;
  }
  const result = spawnSync(process.execPath, ['--check', target], { encoding: 'utf8' });
  if (tmp) fs.rmSync(tmp, { force: true });
  if (result.status !== 0) {
    ok = false;
    console.error('[ERRO SINTAXE]', path.relative(root, file));
    console.error(result.stderr || result.stdout);
  }
}

// CommonJS principais
for (const file of ['main.js', 'preload.js', 'src/server/server.js']) {
  const full = path.join(root, file);
  if (fs.existsSync(full)) nodeCheck(full, false);
}

// Renderer usa ES Modules no navegador, então validamos como .mjs.
const rendererJs = path.join(root, 'src/renderer/javascript');
if (fs.existsSync(rendererJs)) {
  for (const file of walk(rendererJs)) nodeCheck(file, true);
}

console.log(ok ? '[OK] Verificação completa sem erros.' : '[ERRO] Verificação encontrou problemas.');
process.exit(ok ? 0 : 1);
