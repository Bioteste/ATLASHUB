const FALLBACK_LOGO = 'assets/atlas-hub-logo.png';
function send(message){return new Promise((resolve)=>chrome.runtime.sendMessage(message,resolve));}
function esc(v=''){return String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function dataImage(base64,mime='image/png'){return base64?`data:${mime||'image/png'};base64,${base64}`:''}
function query(){return new URLSearchParams(location.search).get('q')||''}
function providerUrl(q,s={}){const tpl=s.searchEngineUrl||'https://www.google.com/search?q={q}';return tpl.includes('{q}')?tpl.replace('{q}',encodeURIComponent(q)):`${tpl}${encodeURIComponent(q)}`}
function imageUrl(q,s={}){const tpl=s.imageSearchEngineUrl||'https://www.google.com/search?tbm=isch&q={q}';return tpl.includes('{q}')?tpl.replace('{q}',encodeURIComponent(q)):`${tpl}${encodeURIComponent(q)}`}
function apply(data={}){
 const s=data.settings||{}; const title=s.appName||s.browserTitle||'Atlas Hub'; const q=query();
 document.title=`${title} • Pesquisa`;
 document.getElementById('brand-title').textContent=title;
 document.getElementById('status').textContent=data.enabled?'Pesquisa protegida ativa':'Ponte conectada, política pendente';
 document.getElementById('q').value=q;
 document.getElementById('query-label').textContent=q||'sem termo';
 document.getElementById('count-label').textContent=data.unit?.unitName?`Unidade ${data.unit.unitName}`:'Atlas Hub';
 document.getElementById('unit-label').textContent=data.unit?.unitName?`Unidade: ${data.unit.unitName}`:'Navegador protegido';
 const logo=dataImage(s.logoBase64,s.logoMime)||chrome.runtime.getURL(FALLBACK_LOGO); document.getElementById('brand-logo').src=logo;
 document.getElementById('provider-link').href=providerUrl(q,s); document.getElementById('external-search').href=providerUrl(q,s); document.getElementById('images-link').href=chrome.runtime.getURL(`images.html?q=${encodeURIComponent(q)}`); document.getElementById('nav-images').href=chrome.runtime.getURL(`images.html?q=${encodeURIComponent(q)}`); document.getElementById('nav-web').href=chrome.runtime.getURL(`search.html?q=${encodeURIComponent(q)}`);
 const open=document.getElementById('open-web'); if(s.webUrl){open.href=s.webUrl}else{open.style.display='none'}
 const favs=data.favorites||[]; document.getElementById('favorites').innerHTML=favs.length?favs.map(f=>`<a class="fav" href="${esc(f.url)}"><i>${esc(String(f.title||'A').charAt(0).toUpperCase()||'A')}</i>${esc(f.title)}</a>`).join(''):'<div class="security-box">Nenhum favorito corporativo cadastrado ainda.</div>';
}
function submit(e){e.preventDefault();const q=document.getElementById('q').value.trim();if(q)location.href=chrome.runtime.getURL(`search.html?q=${encodeURIComponent(q)}`)}
document.getElementById('search-form').addEventListener('submit',submit);
send({type:'policy',url:location.href,title:document.title}).then((r)=>apply(r?.data||{})).catch(()=>apply({settings:{}}));
