const test=require('node:test'), assert=require('node:assert/strict');
const postgame=require('../postgame.js');
test('glossário preserva acentos e não confunde homógrafos',()=>{
  assert.equal(postgame.lookup('FOSSO').category,'Substantivo masculino');
  assert.ok(postgame.lookup('SÁBIA'));assert.equal(postgame.lookup('sabia'),null);
  for(const w of ['sonho','volta','morim','couto'])assert.ok(postgame.lookup(w));
  assert.equal(postgame.lookup('qwert'),null);
});
test('placar mantém somente metadados conhecidos e linhas de emojis',()=>{
  const score=postgame.safeScore('Palpite · Diário · 24/12/2026 · 2/6\n⬛🟨🟩⬛🟨\n🟩🟩🟩🟩🟩\nPALAVRA: FOSSO');
  assert.equal(score,'Palpite · Diário · 24/12/2026 · 2/6\n⬛🟨🟩⬛🟨\n🟩🟩🟩🟩🟩\nhttps://cedrikmarcos.github.io/palpite/');
  assert.equal(postgame.safeScore('FOSSO'), '');
  assert.equal(postgame.safeScore('FOSSO\n🟩🟩🟩🟩🟩').split('\n')[0], 'Palpite');
});
test('painel limpa dados da última rodada e não mostra resposta antes do fim',()=>{
  let panel={hidden:false,children:['palavra antiga'],replaceChildren(){this.children=[]}};
  global.document={querySelector(){return panel}};
  try{postgame.render({done:false,word:'fosso',shareText:'FOSSO'});assert.equal(panel.hidden,true);assert.deepEqual(panel.children,[])}finally{delete global.document}
});
test('URL externa é bem formada e não injeta caminho',()=>assert.equal(postgame.dictionaryUrl('ÁGUIA'), 'https://www.aulete.com.br/%C3%A1guia'));
