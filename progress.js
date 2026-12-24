/* Palpite — transferência de progresso sem sobrescrever partidas. */
(function(root){
'use strict';
const FORMAT='palpite-backup', VERSION=1, GAME='palpite-v1';
const PREFS=Object.freeze({'palpite-theme':['light','dark'],'palpite-contrast':['0','1'],'palpite-haptics':['0','1']});
const LIMIT=2*1024*1024;
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const num=v=>Number.isSafeInteger(v)&&v>=0;
const date=v=>num(v)&&v<=2932896;
const key=v=>v==='opening'||(typeof v==='string'&&/^(0|[1-9]\d*)$/.test(v)&&date(Number(v)))||date(v);
const known=(v,k)=>Object.keys(v).every(x=>k.includes(x));
const requireValue=(ok,msg)=>{if(!ok)throw Error(msg)};
const optional=(o,k,test)=>!has(o,k)||test(o[k]);
function safeJson(value){
  const walk=(v,depth)=>{
    requireValue(depth<=24,'Arquivo com estrutura muito profunda.');
    if(v===null||typeof v==='boolean'||typeof v==='string')return;
    if(typeof v==='number'){requireValue(Number.isFinite(v),'Número inválido.');return}
    requireValue(typeof v==='object','Valor inválido.');
    for(const k of Object.keys(v)){
      requireValue(!['__proto__','constructor','prototype'].includes(k),'Chave de segurança inválida.');
      walk(v[k],depth+1);
    }
  };
  walk(value,0);
}
function parse(text){
  requireValue(typeof text==='string'&&text.length>0&&text.length<=LIMIT,'Arquivo vazio ou muito grande.');
  let value;
  try{value=JSON.parse(text)}catch{throw Error('O código não é um JSON válido.')}
  safeJson(value);
  return value;
}
function validateState(raw,{bankSize=5100}={}){
  const state=parse(raw);
  const id=v=>num(v)&&v<bankSize;
  const draft=v=>obj(v)&&typeof v.input==='string'&&/^[A-Z ]{5}$/.test(v.input)&&num(v.pos)&&v.pos<=5&&Number.isInteger(v.last)&&v.last>=-1&&v.last<=4;
  const game=(v,needDate)=>obj(v)&&id(v.id)&&Array.isArray(v.rows)&&v.rows.length<=6&&v.rows.every(r=>typeof r==='string'&&/^[A-Z]{5}$/.test(r))&&
    (needDate?date(v.day):optional(v,'day',date))&&optional(v,'rules',x=>[1,2,3].includes(x))&&optional(v,'source',x=>['daily','free','archive','replay'].includes(x))&&
    optional(v,'finished',date)&&optional(v,'resultRecorded',x=>typeof x==='boolean')&&optional(v,'draft',draft)&&optional(v,'hard',x=>typeof x==='boolean');
  const counts=v=>obj(v)&&['wins','total','run','best'].every(k=>optional(v,k,num))&&optional(v,'lastDaily',date)&&(!has(v,'wins')||!has(v,'total')||v.wins<=v.total);
  const sameDate=(k,g)=>g.day===(k==='opening'?20809:Number(k));
  const archive=v=>obj(v)&&Object.keys(v).every(k=>key(k)&&game(v[k],true)&&sameDate(k,v[k]));
  const result=v=>obj(v)&&['daily','free','archive','replay'].includes(v.mode)&&typeof v.won==='boolean'&&num(v.attempts)&&v.attempts>=1&&v.attempts<=6&&id(v.id)&&optional(v,'day',date)&&optional(v,'key',key)&&optional(v,'legacy',x=>typeof x==='boolean');
  requireValue(counts(state)&&optional(state,'schemaVersion',x=>[1,2].includes(x)),'Estatísticas ou versão incompatíveis.');
  requireValue(optional(state,'daily',v=>game(v,true))&&optional(state,'free',v=>game(v,false)),'Partida inválida.');
  requireValue(optional(state,'historyGames',archive)&&optional(state,'dailyArchive',archive),'Arquivo de partidas inválido.');
  requireValue(optional(state,'replays',v=>obj(v)&&Object.keys(v).every(k=>key(k)&&Array.isArray(v[k])&&v[k].every(g=>game(g,true)&&sameDate(k,g)))),'Repetições inválidas.');
  requireValue(optional(state,'results',v=>Array.isArray(v)&&v.every(result))&&optional(state,'legacyTotals',counts),'Histórico estatístico inválido.');
  // Legacy fields not consumed by the current game remain intact.
  return state;
}
function validateBackup(raw,options){
  const envelope=parse(raw);
  requireValue(obj(envelope)&&known(envelope,['format','version','game','preferences'])&&envelope.format===FORMAT&&envelope.version===VERSION,'Formato ou versão de backup não reconhecidos.');
  const state=validateState(envelope.game,options);
  requireValue(obj(envelope.preferences)&&known(envelope.preferences,Object.keys(PREFS)),'Preferências inválidas.');
  for(const [k,values] of Object.entries(PREFS)){
    requireValue(has(envelope.preferences,k)&&(envelope.preferences[k]===null||values.includes(envelope.preferences[k])),'Preferência desconhecida: '+k);
  }
  return {envelope,state};
}
function exportBackup(storage,options){
  const game=storage.getItem(GAME);
  validateState(game,options);
  const preferences=Object.fromEntries(Object.keys(PREFS).map(k=>[k,storage.getItem(k)]));
  const raw=JSON.stringify({format:FORMAT,version:VERSION,game,preferences});
  validateBackup(raw,options);return raw;
}
const keysOnlyZero=(o,k)=>obj(o)&&known(o,k)&&Object.values(o).every(v=>v===0);
function isPristine(state,options={}){
  const blankMap=v=>obj(v)&&Object.keys(v).length===0;
  const blank=d=>obj(d)&&known(d,['day','id','rows','rules','source','draft'])&&d.rows.length===0&&
    (!options.expectedDailyId||d.id===options.expectedDailyId(d.day))&&(!options.expectedRules||d.rules===undefined||d.rules===options.expectedRules(d.day))&&
    (d.source===undefined||d.source==='daily')&&(!d.draft||(known(d.draft,['input','pos','last'])&&d.draft.input==='     '));
  return known(state,['wins','total','run','best','daily','historyGames','dailyArchive','replays','results','legacyTotals','schemaVersion'])&&
    ['wins','total','run','best'].every(k=>optional(state,k,v=>v===0))&&optional(state,'daily',blank)&&
    ['historyGames','dailyArchive','replays'].every(k=>optional(state,k,blankMap))&&
    optional(state,'results',v=>Array.isArray(v)&&v.length===0)&&optional(state,'legacyTotals',v=>keysOnlyZero(v,['wins','total','run','best']));
}
function equal(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const ka=Object.keys(a),kb=Object.keys(b);
  return ka.length===kb.length&&ka.every(k=>has(b,k)&&equal(a[k],b[k]));
}
function validateRollover(state,today){
  if(!Number.isInteger(today)||!state.daily)return;
  const previous=state.daily;
  requireValue(previous.day<=today,'O desafio salvo está no futuro. Confira a data do dispositivo.');
  if(previous.day<today){
    const existing=state.dailyArchive?.[previous.day]||(state.historyGames?.[previous.day]?.source==='daily'?state.historyGames[previous.day]:null);
    if(existing)requireValue(equal(existing,{...previous,source:'daily'}),'A partida diária antiga conflita com outro registro do backup.');
  }
}
function importBackup(storage,text,options={}){
  const {envelope,state}=validateBackup(text,options);
  validateRollover(state,options.today);
  const old=Object.fromEntries([GAME,...Object.keys(PREFS)].map(k=>[k,storage.getItem(k)]));
  if(old[GAME]!==null){
    const current=validateState(old[GAME],options);
    requireValue(equal(current,state)||isPristine(current,options),'Já existem partidas ou estatísticas neste dispositivo. Nada foi substituído; faça backup dos dois históricos.');
  }
  const next={...envelope.preferences,[GAME]:envelope.game};
  // All checks are synchronous. Guard against an intervening write by another tab.
  requireValue(Object.entries(old).every(([k,v])=>storage.getItem(k)===v),'Os dados mudaram. Feche outras abas e tente novamente.');
  const written=[];
  try{
    for(const [k,v] of Object.entries(next)){
      if(old[k]===v)continue;
      if(v===null)storage.removeItem(k);else storage.setItem(k,v);
      written.push(k);
    }
  }catch{
    let rollbackOk=true;
    for(const k of written.reverse()){
      try{
        // Do not overwrite a different value supplied concurrently by another tab.
        if(storage.getItem(k)!==next[k]){rollbackOk=false;continue}
        if(old[k]===null)storage.removeItem(k);else storage.setItem(k,old[k]);
      }catch{rollbackOk=false}
    }
    throw Error(rollbackOk?'Não foi possível gravar o backup. O histórico anterior permanece.':'Erro de armazenamento. Não jogue antes de verificar os backups.');
  }
  return state;
}
function init({options,canTransfer}){
  const $=id=>root.document.getElementById(id);
  const dialog=$('progressDialog'),area=$('progressCode'),status=$('progressStatus'),file=$('progressFile');
  const report=message=>{status.textContent=message};
  const check=()=>requireValue(canTransfer(),'Não foi possível confirmar o histórico salvo. Recarregue e tente novamente.');
  $('progress').onclick=()=>{area.value='';file.value='';report('');dialog.showModal()};
  $('progressClose').onclick=()=>{dialog.close();area.value='';file.value='';report('')};
  dialog.addEventListener('close',()=>{area.value='';file.value='';report('')});
  $('progressExport').onclick=async()=>{
    try{
      check();area.value=exportBackup(root.localStorage,options());
      try{
        if(root.Capacitor?.isNativePlatform?.()&&root.Capacitor.Plugins?.Clipboard?.write)await root.Capacitor.Plugins.Clipboard.write({string:area.value});
        else await root.navigator.clipboard.writeText(area.value);
        report('Backup copiado. Guarde o código em local seguro.');
      }catch{area.focus();area.select();report('Selecione e copie o código do backup.')}
    }catch(e){report(e.message)}
  };
  $('progressDownload').onclick=()=>{
    try{
      check();const backup=exportBackup(root.localStorage,options());
      const url=URL.createObjectURL(new Blob([backup],{type:'application/json'}));
      const a=root.document.createElement('a');a.href=url;a.download='palpite-progresso.json';root.document.body.append(a);a.click();a.remove();
      root.setTimeout(()=>URL.revokeObjectURL(url),1000);
      report('Backup preparado para download.');
    }catch(e){report(e.message)}
  };
  // Download is browser-only; Android WebViews cannot handle every blob download.
  $('progressDownload').hidden=!!root.Capacitor?.isNativePlatform?.();
  file.onchange=async()=>{
    const f=file.files?.[0];if(!f)return;
    if(f.size>LIMIT){report('Arquivo muito grande.');file.value='';return}
    try{area.value=await f.text();report('Arquivo carregado. Confirme em Importar.')}catch{report('Não foi possível ler o arquivo.')}
    file.value='';
  };
  $('progressImport').onclick=()=>{
    try{check();importBackup(root.localStorage,area.value.trim(),options());report('Progresso importado. Recarregando…');root.location.reload()}
    catch(e){report(e.message)}
  };
}
const api=Object.freeze({validateState,validateBackup,exportBackup,importBackup,isPristine,init});
root.PalpiteProgress=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
