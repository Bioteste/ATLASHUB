const FALLBACK_LOGO = 'assets/atlas-hub-logo.png';
function send(message){return new Promise((resolve)=>chrome.runtime.sendMessage(message,resolve));}
function esc(v=''){return String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function dataImage(base64,mime='image/png'){return base64?`data:${mime||'image/png'};base64,${base64}`:''}
function query(){return new URLSearchParams(location.search).get('q')||''}
function imageUrl(q,s={}){const tpl=s.imageSearchEngineUrl||'https://www.google.com/search?tbm=isch&q={q}';return tpl.includes('{q}')?tpl.replace('{q}',encodeURIComponent(q)):`${tpl}${encodeURIComponent(q)}`}
function webUrl(q){return chrome.runtime.getURL(`search.html?q=${encodeURIComponent(q)}`)}
function card(i,q){const icons=['A','H','🛡️','🌐','📁','⭐','🔎','☁️'];const heights=[260,180,320,220,280,200,340,240];return `<article class="image-card"><div class="image-thumb" style="--h:${heights[i%heights.length]}px">${icons[i%icons.length]}</div><div><b>${esc(q||'Atlas Hub')} • referência ${i+1}</b><small>Abra a busca externa para imagens reais mantendo a proteção ativa.</small></div></article>`}
function apply(data={}){
 const s=data.settings||{}; const title=s.appName||s.browserTitle||'Atlas Hub'; const q=query();
 document.title=`${title} • Imagens`; document.getElementById('brand-title').textContent=title; document.getElementById('status').textContent=data.enabled?'Galeria protegida ativa':'Ponte conectada, política pendente'; document.getElementById('q').value=q; document.getElementById('query-label').textContent=q||'sem termo';
 document.getElementById('brand-logo').src=dataImage(s.logoBase64,s.logoMime)||chrome.runtime.getURL(FALLBACK_LOGO);
 document.getElementById('provider-link').href=imageUrl(q,s); document.getElementById('nav-web').href=webUrl(q); document.getElementById('nav-images').href=chrome.runtime.getURL(`images.html?q=${encodeURIComponent(q)}`);
 document.getElementById('masonry').innerHTML=Array.from({length:12},(_,i)=>card(i,q)).join('');
}
function submit(e){e.preventDefault();const q=document.getElementById('q').value.trim();if(q)location.href=chrome.runtime.getURL(`images.html?q=${encodeURIComponent(q)}`)}
document.getElementById('search-form').addEventListener('submit',submit);
send({type:'policy',url:location.href,title:document.title}).then((r)=>apply(r?.data||{})).catch(()=>apply({settings:{}}));
