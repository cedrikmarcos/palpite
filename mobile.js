/* Capacitor integrations: never alter game mechanics or puzzle storage. */
(function(root){
'use strict';
const cap=root.Capacitor;
if(!cap?.isNativePlatform?.())return;
const doc=root.document;
doc.documentElement.classList.add('app-native');

function plugin(name,method){
  const target=cap.Plugins?.[name];
  return cap.isPluginAvailable?.(name)&&typeof target?.[method]==='function'?target:null;
}

// Keep the edge-to-edge system icons readable when the game theme changes.
const systemBars=plugin('SystemBars','setStyle');
if(systemBars){
  const applyBars=()=>Promise.resolve().then(()=>systemBars.setStyle({
    style:doc.documentElement.classList.contains('light')?'LIGHT':'DARK'
  })).catch(()=>{});
  applyBars();
  doc.querySelector('#theme')?.addEventListener('click',applyBars);
}

const sharePlugin=plugin('Share','share');
const share=doc.querySelector('#share');
if(sharePlugin&&share){
  share.textContent='Compartilhar resultado';
  share.addEventListener('click',async event=>{
    event.preventDefault();
    let raw;
    try{raw=new URL(share.href).searchParams.get('text')}catch{return}
    const text=root.PalpitePostgame?.safeScore(raw);
    if(!text)return;
    try{
      await sharePlugin.share({title:'Palpite',text,dialogTitle:'Compartilhar placar'});
    }catch(error){
      if(/cancel|dismiss/i.test(String(error?.message||'')))return;
      const status=doc.querySelector('.postgame-status');
      if(status)status.textContent='Não foi possível compartilhar. Use Copiar placar para tentar novamente.';
    }
  });
}

const haptics=plugin('Haptics','impact');
const options=doc.querySelector('#roundOptions');
if(haptics&&options){
  let enabled=false;
  try{enabled=root.localStorage.getItem('palpite-haptics')==='1'}catch{}
  const toggle=doc.createElement('button');
  toggle.type='button';
  toggle.id='hapticFeedback';
  toggle.textContent='Vibração';
  const update=()=>toggle.setAttribute('aria-pressed',String(enabled));
  const tap=()=>Promise.resolve().then(()=>haptics.impact({style:'LIGHT'})).catch(()=>{});
  update();
  toggle.addEventListener('click',()=>{
    enabled=!enabled;
    try{root.localStorage.setItem('palpite-haptics',enabled?'1':'0')}catch{}
    update();
    if(enabled)tap();
  });
  options.append(toggle);
  doc.addEventListener('click',event=>{
    if(enabled&&event.target?.closest?.('#keys button,#board button')){
      tap();
    }
  });
}
})(typeof globalThis!=='undefined'?globalThis:this);
