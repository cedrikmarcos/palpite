/* Palpite — cópia do placar pós-jogo sem spoilers. */
(function(root){
'use strict';
// The existing share format is reduced to a whitelist of non-spoiler tokens.
// No guessed word or definition can be included, even if passed accidentally.
function safeScore(raw){
  const lines=String(raw||'').split(/\r?\n/);
  const header=lines[0]?.match(/^Palpite · (?:Diário|Do dia|Livre|Arquivo|Anterior|Anteriores|Inaugural|Repetição|Replay)(?: · \d{2}\/\d{2}\/\d{4})? · [1-6X]\/6$/u)?.[0]||'Palpite';
  const grid=lines.filter(line=>/^(?:⬛|⬜|🟨|🟩|🟦|🟧){5}$/u.test(line)).slice(0,6);
  return grid.length?[header,...grid,'https://cedrikmarcos.github.io/palpite/'].join('\n'):'';
}
function render({done=false,shareText=''}={}){
  const panel=root.document?.querySelector('#postgame');
  if(!panel)return;
  panel.replaceChildren();
  panel.hidden=!done;
  if(!done)return;
  const el=(tag,text,klass)=>{
    const e=root.document.createElement(tag);
    if(text)e.textContent=text;
    if(klass)e.className=klass;
    return e;
  };
  const score=safeScore(shareText);
  if(!score)return;
  const btn=el('button','Copiar placar','postgame-copy');
  btn.type='button';
  const status=el('p','','postgame-status');
  status.setAttribute('role','status');
  const fallback=el('textarea','','postgame-fallback');
  fallback.value=score; fallback.readOnly=true;fallback.hidden=true;
  fallback.setAttribute('aria-label','Placar para copiar manualmente');
  fallback.rows=4;
  btn.addEventListener('click',async()=>{
    try{
      if(!root.navigator?.clipboard?.writeText)throw new Error('clipboard unavailable');
      await root.navigator.clipboard.writeText(score);
      fallback.hidden=true;
      status.textContent='Placar copiado!';
    }catch{
      fallback.hidden=false;
      status.textContent='Selecione ou copie o placar abaixo.';
      fallback.focus();fallback.select();
    }
  });
  panel.append(btn,status,fallback);
}
root.PalpitePostgame=Object.freeze({render,safeScore});
if(typeof module==='object'&&module.exports)module.exports=root.PalpitePostgame;
})(typeof globalThis!=='undefined'?globalThis:this);
