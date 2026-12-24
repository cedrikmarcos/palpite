'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root=path.resolve(process.env.PALPITE_TEST_ROOT || path.join(__dirname,'..'));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const MS=86400000, offset=10800000, key='palpite-v1';
const serial=x=>JSON.parse(JSON.stringify(x));
class Elem {
 constructor(tag='div', id=''){this.tagName=tag.toUpperCase();this.id=id;this.children=[];this.attrs={};this.style={};this.className='';this.hidden=false;this.open=false;this.textContent='';this.value='';this.listeners={};this.classList={contains:c=>this.className.split(/\s+/).includes(c),add:(...cs)=>this.className=[...new Set([...this.className.split(/\s+/).filter(Boolean),...cs])].join(' '),remove:(...cs)=>this.className=this.className.split(/\s+/).filter(c=>!cs.includes(c)).join(' '),toggle:(c,force)=>{let yes=force===undefined?!this.classList.contains(c):!!force;this.classList[yes?'add':'remove'](c);return yes;}};}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=String(v)}
 getAttribute(k){return this.attrs[k]??null}
 removeAttribute(k){delete this.attrs[k];if(k==='href')delete this.href}
 append(...items){for(const item of items){if(typeof item==='object')item.parentElement=this;this.children.push(item)}}
 appendChild(item){this.append(item);return item}
 replaceChildren(...items){this.children=[];this.append(...items)}
 set innerHTML(value){this._html=String(value);this.children=[]}
 get innerHTML(){return this._html||''}
 matches(s){return s.split(',').some(p=>{p=p.trim();if(p.startsWith('#'))return this.id===p.slice(1);if(p.startsWith('.'))return this.classList.contains(p.slice(1));return this.tagName.toLowerCase()===p.toLowerCase()})}
 closest(s){for(let e=this;e;e=e.parentElement)if(e.matches(s))return e;return null}
 querySelectorAll(s){const a=[];for(const c of this.children)if(c instanceof Elem){if(c.matches(s))a.push(c);a.push(...c.querySelectorAll(s))}return a}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 showModal(){this.open=true}
 close(){this.open=false}
 addEventListener(type,listener){(this.listeners[type]??=[]).push(listener)}
 click(){if(!this.disabled){this.onclick?.({target:this});for(const f of this.listeners.click||[])f({target:this})}}
 focus(){} blur(){} select(){}
}
function boot({date=20812,msTime=0,stored,other={}}={}){
 let now=date*MS+offset+msTime;
 class Clock extends Date {constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
 const nodes=new Map(),storage=new Map(Object.entries(other));if(stored!==undefined)storage.set(key,typeof stored==='string'?stored:JSON.stringify(stored));
 for(const m of html.matchAll(/<([a-z][\w-]*)\b([^>]*\bid="([^"\n]+)"[^>]*)>/gi)){
  const e=new Elem(m[1],m[3]);e.hidden=/(^|\s)hidden(\s|$)/.test(m[2]);nodes.set(m[3],e);
  for(const a of m[2].matchAll(/([\w-]+)="([^"]*)"/g))e.setAttribute(a[1],a[2]);
 }
 const modalSection=new Elem('section');nodes.get('modal').append(modalSection);
 const title=nodes.get('historyTitle');title.textContent='Rodadas anteriores';
 const document={documentElement:new Elem('html'),body:new Elem('body'),activeElement:new Elem('body'),listeners:{},createElement:tag=>new Elem(tag),getElementById:id=>nodes.get(id)||null,querySelector(s){return this.querySelectorAll(s)[0]||null},querySelectorAll(s){if(s==='#modal > section')return [modalSection];if(s.startsWith('#')){const [id,...rest]=s.split(/\s+/),e=nodes.get(id.slice(1));return e?(rest.length?e.querySelectorAll(rest.join(' ')):[e]):[]}return [...nodes.values()].filter(e=>e.matches(s))},addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)}};
 const listeners={},localStorage={getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
 const clipboard=[];const box={Date:Clock,document,localStorage,console,navigator:{clipboard:{writeText:async value=>clipboard.push(value)}},setInterval(){},setTimeout(){},location:{reload(){}},addEventListener(type,fn){(listeners[type]??=[]).push(fn)}};box.window=box;box.globalThis=box;
 const ctx=vm.createContext(box),evaluate=source=>vm.runInContext(source,ctx);
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  const src=m[1].match(/\bsrc="([^"]+)"/);vm.runInContext(src?fs.readFileSync(path.join(root,src[1]),'utf8'):m[2],ctx,{filename:src?.[1]||'index.html'});
 }
 return {evaluate,clipboard,db:()=>JSON.parse(storage.get(key)),storage,nodes,click:id=>nodes.get(id).click(),press:k=>evaluate(`press(${JSON.stringify(k)})`),type(s){for(const letter of s)this.press(letter);this.press('Enter')},setDate(d,msTime=0){now=d*MS+offset+msTime},tick:()=>evaluate('tick()'),dispatchStorage(value){storage.set(key,value);for(const fn of listeners.storage||[])fn({key,newValue:value})}};
}
function answer(g,id){return g.evaluate(`norm(bank[${id}])`)}
function actual(g){return g.evaluate('norm(bank[current().id])')}
function read(g,s){return serial(g.evaluate(s))}

test('legacy daily chronology and inaugural answer remain fixed',()=>{const g=boot();assert.deepEqual(read(g,'[20809,20810,20811,20812].map(d=>dailyId(d))'),[188,4340,2083,1145]);g.evaluate("playPast('opening')");assert.equal(g.evaluate('current().id'),204);assert.equal(g.evaluate('current().rules'),1);});

test('new rules apply at Brasília cutoff only, no early repetition or changed legacy indices',()=>{let g=boot({date:20812,msTime:MS-1});assert.equal(g.evaluate('day()'),20812);assert.equal(g.db().daily.rules,2);g.setDate(20813);g.tick();assert.equal(g.db().daily.rules,3);assert.equal(g.db().daily.id,g.evaluate('dailyId(20813)'));assert.equal(g.evaluate('firstCuratedCycle.every(id=>!publishedV3.has(id))'),true);const first=read(g,'firstCuratedCycle.map((_,i)=>dailyId(curatedCutoff+i))');assert.equal(new Set(first).size,first.length);assert.equal(g.evaluate('v3.guesses.has("AFOGA")||v3.guesses.has("ATOLA")'),false);assert.equal(g.evaluate('v3.guesses.has("ANDAR")'),true);assert.equal(g.evaluate('v3.guesses.has("FARAO")'),true);});

test('migration preserves legacy ongoing daily/free/archive, unknown fields and theme',()=>{const orig={daily:{day:20812,id:188,rows:['ABALO'],rules:1,custom:77},free:{id:188,rows:['ABETO']},historyGames:{20810:{day:20810,id:4340,rows:['ABALO']}},wins:7,total:9,run:3,best:5,lastDaily:20811,custom:{future:true}};const g=boot({stored:orig,other:{'palpite-theme':'light','untouched':'data'}});const migrated=g.db();for(const field of ['daily','free'])assert.deepEqual(migrated[field].rows,orig[field].rows);assert.deepEqual(migrated.historyGames,orig.historyGames);assert.equal(migrated.daily.id,188);assert.equal(migrated.daily.rules,1);assert.equal(migrated.daily.custom,77);assert.deepEqual(migrated.custom,orig.custom);assert.equal(migrated.legacyTotals.total,9);assert.equal(migrated.legacyTotals.wins,7);assert.equal(migrated.run,3);assert.equal(g.storage.get('palpite-theme'),'light');assert.equal(g.storage.get('untouched'),'data');});

test('completed legacy daily and free count once without inflating old totals',()=>{const ref=boot(),id=188,word=answer(ref,id),orig={daily:{day:20812,id,rows:[word]},free:{id,rows:[word]},wins:8,total:12,run:2,best:3,lastDaily:20812};const g=boot({stored:orig});assert.equal(g.db().results.length,2);assert.equal(g.db().results.every(r=>r.legacy),true);assert.equal(g.db().total,12);assert.equal(g.db().wins,8);const reload=boot({stored:g.db()});assert.equal(reload.db().results.length,2);assert.equal(reload.db().run,2);});

test('rollover stores both daily and archive when a date collides',()=>{const ref=boot(),word=answer(ref,4340),orig={daily:{day:20810,id:4340,rows:[word],rules:1},historyGames:{20810:{day:20810,id:188,rows:['ABALO'],rules:1}},wins:1,total:1,run:1,best:1,lastDaily:20810};const g=boot({date:20811,stored:orig});assert.deepEqual(g.db().historyGames[20810],orig.historyGames[20810]);assert.equal(g.db().dailyArchive[20810].id,4340);assert.deepEqual(g.db().dailyArchive[20810].rows,[word]);assert.equal(g.db().daily.day,20811);g.evaluate('playPast(20810)');assert.equal(g.evaluate('current().id'),4340);g.evaluate('playPast(20810,false,-2)');assert.equal(g.evaluate('current().id'),188);});

test('archive replay is isolated, keeps original answer and does not change daily streak or totals',()=>{const g=boot();g.type(actual(g));const initial=g.db();g.setDate(20813);g.tick();g.evaluate('playPast(20812)');const original=g.db().historyGames[20812];g.click('again');assert.equal(g.evaluate('current().id'),original.id);assert.equal(g.evaluate('current().rules'),original.rules);g.type(actual(g));const after=g.db();assert.deepEqual(after.historyGames[20812],original);assert.equal(after.replays[20812].length,1);assert.equal(after.replays[20812][0].rows.length,1);assert.equal(after.results.filter(r=>r.mode==='replay').length,1);assert.equal(after.total,initial.total);assert.equal(after.run,initial.run);g.click('again');g.press('A');g.click('daily');g.evaluate('playPast(20812)');assert.equal(g.evaluate('archiveSlot'),1);assert.equal(g.evaluate('input'),'A    ');assert.equal(g.db().replays[20812].length,2);});

test('mode switch and reload restore incomplete draft, keyboard and invalid guesses do not consume trials',()=>{const g=boot();g.press('A');g.press('B');g.click('free');g.press('C');g.click('daily');assert.equal(g.evaluate('input'),'AB   ');let reload=boot({stored:g.db()});assert.equal(reload.evaluate('input'),'AB   ');reload.press('Enter');assert.equal(reload.evaluate('current().rows.length'),0);reload.evaluate('input="ZZZZZ"');reload.press('Enter');assert.equal(reload.evaluate('current().rows.length'),0);reload.evaluate('input="ABALO"');reload.press('Enter');assert.equal(reload.evaluate('current().rows.length'),1);reload.evaluate('input="ABALO"');reload.press('Enter');assert.equal(reload.evaluate('current().rows.length'),1);});

test('duplicate scoring allocates marks only as often as letters exist; onscreen key marks use strongest result',()=>{const g=boot();assert.deepEqual(read(g,"score('ARARA','AAAAA')"),[3,1,3,1,3]);assert.deepEqual(read(g,"score('ARARA','RAAAR')"),[2,2,3,2,2]);const id=g.evaluate('bank.findIndex(w=>norm(w)==="ARARA")');g.evaluate(`db.daily.id=${id};db.daily.rows=['RAAAR'];render()`);const letterA=g.nodes.get('keys').querySelectorAll('button').find(k=>k.textContent==='A');assert.equal(letterA.className.split(' ').includes('c3'),true);});

test('statistics and help modals never mutate calendar title; navigation remains available',()=>{const g=boot();g.click('stats');assert.equal(g.nodes.get('modalTitle').textContent,'Seu desempenho');assert.equal(g.nodes.get('historyTitle').textContent,'Rodadas anteriores');g.click('close');g.click('help');assert.equal(g.nodes.get('modalTitle').textContent,'Como jogar');assert.equal(g.nodes.get('historyTitle').textContent,'Rodadas anteriores');g.click('close');g.click('archive');assert.equal(g.nodes.get('calendar').open,true);assert.equal(g.nodes.get('dates').children.length,31);});

test('corrupt legacy JSON and concurrent-tab newer storage are never overwritten',()=>{const corrupt=boot({stored:'{corrupt'});assert.equal(corrupt.storage.get(key),'{corrupt');corrupt.press('A');assert.equal(corrupt.storage.get(key),'{corrupt');const g=boot();const newer=JSON.stringify({...g.db(),future:'newer-tab'});g.dispatchStorage(newer);g.type('ABALO');assert.equal(g.storage.get(key),newer);assert.equal(g.nodes.get('storageWarning').hidden,false);});

test('mobile geometry static checks: board, dialogs and keyboard fit common portrait/landscape widths',()=>{assert.match(html,/width=device-width,initial-scale=1/);assert.match(html,/grid-template-columns:repeat\(5,var\(--s\)\)/);assert.match(html,/#keys button\{flex:1/);assert.match(html,/width:min\(92vw,390px\)/);for(const [w,h] of [[320,568],[360,800],[390,844],[430,932],[844,390],[1280,800]]){const size=Math.min(.155*w,(h<=750?.074:.081)*h,h>750?63:Infinity),width=5*size+4*6;assert.ok(width<=Math.min(w,550)-20,`${w}×${h} board`);assert.ok(Math.min(.92*w,390)<=w);}});

test('removed difficulty is ignored even for in-progress legacy hard games',()=>{const ref=boot();const id=ref.evaluate('bank.findIndex(w=>norm(w)==="ARARA")');const g=boot({stored:{daily:{day:20812,id,rows:['ABALO'],hard:true,rules:2},wins:0,total:0}});assert.equal(g.nodes.has('hard'),false);g.type('BOLSA');assert.equal(g.db().daily.rows.length,2);assert.equal(g.db().daily.hard,true);assert.deepEqual(g.db().daily.rows,['ABALO','BOLSA']);});

test('contrast and light/dark preferences remain independent across reload',()=>{const g=boot();g.click('contrast');g.click('theme');assert.equal(g.storage.get('palpite-contrast'),'1');assert.equal(g.storage.get('palpite-theme'),'light');assert.equal(g.nodes.get('contrast').getAttribute('aria-pressed'),'true');const reload=boot({stored:g.db(),other:Object.fromEntries(g.storage)});assert.equal(reload.nodes.get('contrast').getAttribute('aria-pressed'),'true');assert.equal(reload.nodes.get('theme').getAttribute('aria-label'),'Ativar modo escuro');reload.click('contrast');assert.equal(reload.storage.get('palpite-theme'),'light');});

test('copying stays hidden until completion; no glossary or spoiler',async()=>{const g=boot();const panel=g.nodes.get('postgame');assert.ok(panel,'post-game panel exists');assert.equal(panel.hidden,true);assert.equal(panel.children.length,0);const solution=actual(g);g.type(solution);assert.equal(panel.hidden,false);assert.equal(panel.children.some(c=>c.tagName==='A'||c.tagName==='STRONG'),false);const copy=panel.children.find(c=>c.className==='postgame-copy');assert.ok(copy);copy.click();await new Promise(resolve=>setImmediate(resolve));assert.equal(g.clipboard.length,1);assert.match(g.clipboard[0],/Palpite · Diário · 25\/12\/2026 · 1\/6/);assert.match(g.clipboard[0],/🟩🟩🟩🟩🟩/u);assert.equal(g.clipboard[0].toUpperCase().includes(solution),false);g.click('free');assert.equal(panel.hidden,true);assert.equal(panel.children.length,0);});

test('loss is counted exactly once, and a subsequent free round does not erase results',()=>{const g=boot();g.click('free');g.evaluate('db.free.id=bank.findIndex(w=>norm(w)==="ARARA");save()');for(const word of ['ABALO','ABETO','ABRIL','ACASO','ACENO','ACHAR'])g.type(word);assert.equal(g.db().free.rows.length,6);assert.equal(g.db().results.filter(r=>r.mode==='free'&&!r.won).length,1);g.click('again');assert.equal(g.db().free.rows.length,0);assert.equal(g.db().results.filter(r=>r.mode==='free'&&!r.won).length,1);});

test('progress dialog transfers saved daily, free draft, statistics and preferences without modifying source',async()=>{
 const source=boot({date:20813});source.type(actual(source));source.click('free');source.press('A');source.click('contrast');source.click('theme');
 const old=source.storage.get(key);assert.equal(source.db().run,1);
 source.click('progress');assert.equal(source.nodes.get('progressDialog').open,true);source.press('B');
 assert.equal(source.storage.get(key),old,'game keyboard blocked while backup dialog open');
 source.click('progressExport');await new Promise(r=>setImmediate(r));
 const backup=source.nodes.get('progressCode').value;assert.equal(JSON.parse(backup).game,old);
 assert.equal(source.clipboard.at(-1),backup);
 const dst=boot({date:20813});dst.click('progress');dst.nodes.get('progressCode').value=backup;dst.click('progressImport');
 assert.equal(dst.storage.get(key),old);
 const restored=boot({date:20813,stored:dst.db(),other:Object.fromEntries(dst.storage)});
 assert.equal(restored.db().run,1);assert.equal(restored.storage.get('palpite-theme'),'light');assert.equal(restored.storage.get('palpite-contrast'),'1');
 restored.click('free');assert.equal(restored.evaluate('input'),'A    ');
 const changed=JSON.parse(backup),other=JSON.parse(changed.game);other.total+=1;changed.game=JSON.stringify(other);
 const saved=restored.storage.get(key);restored.click('progress');restored.nodes.get('progressCode').value=JSON.stringify(changed);restored.click('progressImport');
 assert.match(restored.nodes.get('progressStatus').textContent,/Já existem partidas/);assert.equal(restored.storage.get(key),saved);
 assert.equal(source.storage.get(key),old);
});
