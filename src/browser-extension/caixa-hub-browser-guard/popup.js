function send(m){return new Promise(r=>chrome.runtime.sendMessage(m,r));}
function setStatus(ok, text, detail=''){
  const s=document.getElementById('status');
  const d=document.getElementById('details');
  s.className=ok?'ok':'bad';
  s.textContent=text;
  d.textContent=detail;
}
async function check(){
  setStatus(false,'Verificando...','Testando portas 3200 em 127.0.0.1/localhost.');
  const r=await send({type:'health'});
  if(r?.ok){
    const data=r.data||{};
    const bridge=data.bridge||{};
    document.getElementById('port').value=bridge.port||new URL(data.root||data.base||'http://127.0.0.1:3200').port||3200;
    setStatus(true,'Atlas Hub online ✅',`${data.root||data.base||bridge.url||''}\nHost: ${data.environment?.hostname||'computador local'}\nServiço: ${bridge.message||'ativo'}`);
  }else{
    setStatus(false,'Ponte local offline',r?.error||'Abra o Atlas Hub, confira Configurações > Navegador protegido e reinicie a ponte local.');
  }
}
async function save(){
  const port=Number(document.getElementById('port').value||3200)||3200;
  setStatus(false,'Salvando porta...','Testando a porta informada.');
  const r=await send({type:'setBridgePort',port});
  if(r?.ok) setStatus(true,'Porta salva e ponte online ✅',`Porta ${port}`);
  else setStatus(false,'Não encontrei a ponte nessa porta',r?.error||`Porta ${port}`);
}
document.getElementById('check').onclick=check;
document.getElementById('save').onclick=save;
check();
