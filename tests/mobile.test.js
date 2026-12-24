const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {safeScore} = require('../postgame.js');

const source = fs.readFileSync(path.resolve(__dirname,'../mobile.js'),'utf8');
const score = 'Palpite · Diário · 24/12/2026 · 2/6\n⬛⬛🟨🟩⬛\n🟩🟩🟩🟩🟩\nPALAVRA SECRETA';
function setup({native=true,plugins=true,shareError=null,vibration='0'}={}){
  const nodes = {};
  const events = {};
  const calls = {share:[], haptics:[], bars:[]};
  const stored = new Map([['palpite-haptics',vibration]]);
  const classes = new Set();
  function element(){
    return {textContent:'',attrs:{},events:{},children:[],
      setAttribute(k,v){this.attrs[k]=v},
      addEventListener(k,fn){this.events[k]=fn},
      append(el){this.children.push(el)}};
  }
  for(const selector of ['#share','#roundOptions','.postgame-status','#theme'])nodes[selector]=element();
  nodes['#share'].textContent='Compartilhar no WhatsApp';
  nodes['#share'].href='https://wa.me/?text='+encodeURIComponent(score);
  const document={documentElement:{classList:classes},querySelector:s=>nodes[s],createElement:element,addEventListener:(name,fn)=>events[name]=fn};
  document.documentElement.classList.add=classes.add.bind(classes);
  document.documentElement.classList.contains=classes.has.bind(classes);
  const context = {
    URL,document,PalpitePostgame:{safeScore},
    localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)},
    Capacitor:{isNativePlatform:()=>native,isPluginAvailable:()=>plugins,Plugins:{
      Share:{share:async data=>{calls.share.push(data);if(shareError)throw new Error(shareError)}},
      Haptics:{impact:async data=>{calls.haptics.push(data)}},
      SystemBars:{setStyle:async data=>{calls.bars.push(data.style)}}
    }}
  };
  vm.runInNewContext(source,context);
  return {nodes,events,calls,stored,classes};
}
const nextTick=()=>new Promise(resolve=>setImmediate(resolve));

test('mobile integrations have no side effects in browser mode',()=>{
  const {nodes,classes}=setup({native:false});
  assert.equal(classes.has('app-native'),false);
  assert.equal(nodes['#share'].textContent,'Compartilhar no WhatsApp');
  assert.equal(nodes['#roundOptions'].children.length,0);
});
test('native share uses only sanitized result and is triggered once',async()=>{
  const {nodes,calls,classes}=setup();
  let prevented=false;
  await nodes['#share'].events.click({preventDefault(){prevented=true}});
  assert.ok(prevented&&classes.has('app-native'));
  assert.equal(calls.share.length,1);
  assert.equal(calls.share[0].text,safeScore(score));
  assert.equal(calls.share[0].text.includes('SECRETA'),false);
});
test('native share cancellation does not display error; real failure suggests copy',async()=>{
  const canceled=setup({shareError:'Share canceled'});
  await canceled.nodes['#share'].events.click({preventDefault(){}});
  assert.equal(canceled.nodes['.postgame-status'].textContent,'');
  const failed=setup({shareError:'Unavailable'});
  await failed.nodes['#share'].events.click({preventDefault(){}});
  assert.match(failed.nodes['.postgame-status'].textContent,/Copiar placar/);
});
test('vibration is opt-in and respects persisted preferences',async()=>{
  const {nodes,events,calls,stored}=setup();
  const touch={target:{closest:()=>true}};
  const button=nodes['#roundOptions'].children[0];
  assert.equal(button.attrs['aria-pressed'],'false');
  events.click(touch);await nextTick();
  assert.equal(calls.haptics.length,0);
  button.events.click();await nextTick();
  assert.equal(stored.get('palpite-haptics'),'1');
  assert.equal(calls.haptics.length,1);
  events.click(touch);await nextTick();
  assert.equal(calls.haptics.length,2);
  button.events.click();events.click(touch);await nextTick();
  assert.equal(stored.get('palpite-haptics'),'0');
  assert.equal(calls.haptics.length,2);
  const opted=setup({vibration:'1'});
  assert.equal(opted.nodes['#roundOptions'].children[0].attrs['aria-pressed'],'true');
});
test('native wrappers without plugins retain usable original UI',()=>{
  const {nodes,classes}=setup({plugins:false});
  assert.ok(classes.has('app-native'));
  assert.equal(nodes['#share'].textContent,'Compartilhar no WhatsApp');
  assert.equal(nodes['#roundOptions'].children.length,0);
});

test('system bar icons follow the game theme',async()=>{
  const {nodes,calls,classes}=setup();
  await nextTick();
  assert.deepEqual(calls.bars,['DARK']);
  classes.add('light');
  nodes['#theme'].events.click();await nextTick();
  assert.deepEqual(calls.bars,['DARK','LIGHT']);
});
