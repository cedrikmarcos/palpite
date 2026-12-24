const test = require('node:test');
const assert = require('node:assert/strict');
const { validate, clues } = require('../hardmode.js');
function score(answer, guess) {
  const left = answer.split(''), out = Array(guess.length).fill(1);
  for (let i=0;i<guess.length;i++) if (guess[i]===answer[i]) {out[i]=3;left[i]=null;}
  for (let i=0;i<guess.length;i++) if (out[i]===1) {
    const at=left.indexOf(guess[i]); if(at>=0){out[i]=2;left[at]=null;}
  }
  return out;
}
test('no positive discoveries imposes no requirements',()=> {
  assert.equal(validate('CRAVO',['DENTE'],'PEIXE',score),null);
  assert.equal(validate('CRAVO',[],'PEIXE',score),null);
});
test('a green letter remains in its discovered position',()=> {
  assert.match(validate('CRAVO',['CASCA'],'TRAVO',score),/letra C na posição 1/);
  assert.equal(validate('CRAVO',['CASCA'],'CRAVO',score),null);
});
test('yellow letters cannot remain in their wrong position',()=> {
  assert.match(validate('TERRA',['RETAS'],'RETEM',score),/letra R não pode ficar na posição 1/);
});
test('positive clues from all attempts persist',()=> {
  const result=validate('TERRA',['RETAS','TERNO'],'TENDA',score);
  assert.match(result,/letra R na posição 3/);
});
test('the minimum number of repeated letters is the maximum per row, not the sum',()=> {
  const result=clues('TERRA',['RETAS','REMAR'],score);
  assert.equal(result.minimum.get('R'),2);
  assert.equal(result.minimum.get('E'),1);
  assert.equal(validate('TERRA',['RETAS','REMAR'],'TERRA',score),null);
  assert.match(validate('TERRA',['RETAS','REMAR'],'TERNA',score),/2 vezes a letra R/);
});
test('a gray extra occurrence does not impose a false lower bound',()=> {
  const result=clues('FESTA',['FESSE'],score);
  assert.equal(result.minimum.get('S'),1);
  assert.equal(result.minimum.get('E'),1);
  assert.equal(validate('FESTA',['FESSE'],'FESTA',score),null);
});
