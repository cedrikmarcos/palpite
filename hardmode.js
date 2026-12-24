/* Regras do modo difícil: somente pistas positivas, contabilizadas por tentativa. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PalpiteHard = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  function clues(answer, priorRows, score) {
    const greens = Array(answer.length).fill(null);
    const yellow = Array.from({length: answer.length}, () => new Set());
    const minimum = new Map();
    for (const row of priorRows) {
      const marks = score(answer, row);
      const positive = new Map();
      for (let i = 0; i < marks.length; i++) {
        if (marks[i] < 2) continue;
        const letter = row[i];
        positive.set(letter, (positive.get(letter) || 0) + 1);
        if (marks[i] === 3) greens[i] = letter;
        else yellow[i].add(letter);
      }
      for (const [letter, count] of positive) {
        minimum.set(letter, Math.max(minimum.get(letter) || 0, count));
      }
    }
    return {greens, yellow, minimum};
  }
  function validate(answer, priorRows, guess, score) {
    const {greens, yellow, minimum} = clues(answer, priorRows, score);
    for (let i = 0; i < greens.length; i++) {
      if (greens[i] && guess[i] !== greens[i])
        return 'Modo difícil: mantenha a letra ' + greens[i] + ' na posição ' + (i + 1) + '.';
    }
    for (let i = 0; i < yellow.length; i++) {
      if (yellow[i].has(guess[i]))
        return 'Modo difícil: a letra ' + guess[i] + ' não pode ficar na posição ' + (i + 1) + '.';
    }
    for (const [letter, count] of minimum) {
      const actual = Array.from(guess).filter(c => c === letter).length;
      if (actual < count)
        return 'Modo difícil: use pelo menos ' + count + ' ' + (count === 1 ? 'vez a letra ' : 'vezes a letra ') + letter + '.';
    }
    return null;
  }
  return {clues, validate};
});
