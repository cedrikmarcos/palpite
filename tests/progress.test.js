'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../progress.js');
const dbKey='palpite-v1';
const options={bankSize:5100,today:20813,expectedDailyId:()=>117,expectedRules:()=>3};
const raw=JSON.stringify;
function memory(initial={}){
  const records=new Map(Object.entries(initial));return {
    getItem:k=>records.has(k)?records.get(k):null,
    setItem:(k,v)=>records.set(k,String(v)),removeItem:k=>records.delete(k),
    snapshot:()=>Object.fromEntries(records)
  };
}
const migration={wins:5,total:7,run:3,best:4,lastDaily:20812,schemaVersion:2,
  daily:{day:20812,id:1145,rows:['ABALO','CASAL'],rules:2,source:'daily',resultRecorded:true,finished:20812,custom:{retained:true}},
  free:{id:100,rows:['ABETO'],rules:2,draft:{input:'CA   ',pos:2,last:1}},
  historyGames:{20811:{day:20811,id:2083,rows:['ABETO'],source:'daily',rules:1}},
  dailyArchive:{20811:{day:20811,id:2083,rows:['ACENO'],source:'daily',rules:1}},
  replays:{opening:[{day:20809,id:204,rows:['ABALO'],source:'replay',rules:1}]},
  results:[{mode:'daily',won:true,attempts:2,day:20812,id:1145},{mode:'replay',won:false,attempts:6,id:204,key:'opening',day:20812}],
  legacyTotals:{wins:3,total:4,run:2,best:3,lastDaily:20810},custom:{present:[1,true,null]}
};
const fresh={wins:0,total:0,schemaVersion:2,legacyTotals:{wins:0,total:0,run:0,best:0},daily:{day:20813,id:117,rows:[],rules:3,source:'daily'},historyGames:{},dailyArchive:{},replays:{},results:[]};
const original=()=>memory({[dbKey]:raw(migration),'palpite-theme':'light','palpite-contrast':'1','palpite-haptics':'0','another-site-key':'private'});
test('copies every legacy field, daily streak, saved records, drafts and preferences exactly',()=>{
  const source=original(),before=source.snapshot(),dest=memory({[dbKey]:raw(fresh),'another-site-key':'unchanged'});
  const backup=P.exportBackup(source,options);
  assert.equal(backup.includes('another-site-key'),false);
  assert.deepEqual(P.importBackup(dest,backup,options),migration);
  assert.equal(dest.getItem(dbKey),before[dbKey]);
  assert.equal(dest.getItem('palpite-theme'),'light');
  assert.equal(dest.getItem('palpite-contrast'),'1');
  assert.equal(dest.getItem('palpite-haptics'),'0');
  assert.equal(dest.getItem('another-site-key'),'unchanged');
  assert.deepEqual(source.snapshot(),before);
});
test('permits empty destination or idempotent reimport but no merge or replacement of other histories',()=>{
  const backup=P.exportBackup(original(),options);
  const empty=memory();P.importBackup(empty,backup,options);P.importBackup(empty,backup,options);
  assert.equal(empty.getItem(dbKey),raw(migration));
  for(const state of [
    {...fresh,daily:{...fresh.daily,rows:['ABALO']}},
    {...fresh,daily:{...fresh.daily,draft:{input:'A    ',pos:1,last:0}}},
    {...fresh,free:{id:100,rows:[]}},
    {...fresh,custom:{saved:true}},
    {...fresh,run:1},
    {...fresh,daily:{...fresh.daily,id:118}},
    {...fresh,results:[{mode:'daily',won:true,attempts:1,id:117}]}
  ]){
    const dest=memory({[dbKey]:raw(state),'palpite-theme':'dark'}),before=dest.snapshot();
    assert.throws(()=>P.importBackup(dest,backup,options),/Já existem partidas/);
    assert.deepEqual(dest.snapshot(),before);
  }
});
test('legacy schema without results and historical rule markers is accepted losslessly',()=>{
  const legacy={wins:7,total:9,run:3,best:5,lastDaily:20811,daily:{day:20812,id:188,rows:['ABALO'],custom:77},free:{id:188,rows:['ABETO']},historyGames:{20810:{day:20810,id:4340,rows:['ABALO']}},custom:{future:true}};
  const src=memory({[dbKey]:raw(legacy)}),dst=memory();
  P.importBackup(dst,P.exportBackup(src,options),options);assert.equal(dst.getItem(dbKey),raw(legacy));
});
test('invalid schemas, malformed and oversized backups, unknown top-level or preference keys, and prototype keys never write',()=>{
  const backup=P.exportBackup(original(),options);
  const alter=fn=>{const envelope=JSON.parse(backup);fn(envelope);return raw(envelope)};
  for(const corrupt of [
    '{','x'.repeat(2*1024*1024+1),alter(x=>x.version=2),alter(x=>x.extra=true),
    alter(x=>x.preferences['other-key']='x'),alter(x=>x.preferences['palpite-theme']='red'),
    alter(x=>x.game='{"__proto__":{"polluted":1}}'),
    alter(x=>x.game=raw({...migration,schemaVersion:999})),
    alter(x=>x.game=raw({...migration,daily:{day:20813,id:5100,rows:[]}})),
    alter(x=>x.game=raw({...migration,historyGames:[]})),
    alter(x=>x.game=raw({...migration,replays:{opening:[{day:20812,id:204,rows:[]}]}})),
    alter(x=>x.game=raw({...migration,results:[{mode:'daily',won:true,attempts:7,id:1}]})),
    alter(x=>x.game=raw({...migration,free:{id:100,rows:['<bad>']}})),
    alter(x=>x.game=raw({...migration,free:{id:100,rows:[],draft:null}}))
  ]){
    const dst=memory({[dbKey]:raw(fresh)}),before=dst.snapshot();
    assert.throws(()=>P.importBackup(dst,corrupt,options));
    assert.deepEqual(dst.snapshot(),before);
  }
});
test('a malformed destination is preserved rather than overwritten',()=>{
  const dest=memory({[dbKey]:'{broken JSON'}),backup=P.exportBackup(original(),options);
  assert.throws(()=>P.importBackup(dest,backup,options));
  assert.equal(dest.getItem(dbKey),'{broken JSON');
});
test('future daily and conflicting rollover are rejected before replacing anything',()=>{
  const source=memory({[dbKey]:raw({...migration,daily:{...migration.daily,day:20814}})}),dst=memory();
  assert.throws(()=>P.importBackup(dst,P.exportBackup(source,options),options),/futuro/);
  assert.deepEqual(dst.snapshot(),{});
  source.setItem(dbKey,raw({...migration,dailyArchive:{20812:{...migration.daily,rows:['ABALO']}}}));
  assert.throws(()=>P.importBackup(dst,P.exportBackup(source,options),options),/conflita/);
  assert.deepEqual(dst.snapshot(),{});
});
test('write failure rolls back all successful writes and preserves destination game',()=>{
  const source=original(),dest=memory({[dbKey]:raw(fresh),'palpite-theme':'dark','palpite-haptics':'1'}), before=dest.snapshot();
  const set=dest.setItem;dest.setItem=(k,v)=>{if(k===dbKey)throw Error('quota');set(k,v)};
  assert.throws(()=>P.importBackup(dest,P.exportBackup(source,options),options),/histórico anterior permanece/);
  assert.deepEqual(dest.snapshot(),before);
});
test('export refuses corrupt source, and source is never rewritten',()=>{
  const source=memory({[dbKey]:'{broken'});
  assert.throws(()=>P.exportBackup(source,options));assert.equal(source.getItem(dbKey),'{broken');
});
