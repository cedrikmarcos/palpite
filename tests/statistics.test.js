'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { summarize, render } = require('../statistics.js');
const entry = (mode, won, attempts, legacy = false) => ({ mode, won, attempts, day: 20812, id: 21, legacy });

test('distributes victories by attempts and separates all four modes', () => {
  const model = summarize({ best: 5, results: [entry('daily', true, 1), entry('daily', false, 6), entry('free', true, 6), entry('replay', true, 3), entry('archive', false, 6)] }, 20812, 1);
  assert.deepEqual(model.byMode.daily.distribution, [1, 0, 0, 0, 0, 0]);
  assert.equal(model.byMode.daily.winRate, 50);
  assert.equal(model.byMode.daily.current, 1);
  assert.equal(model.byMode.daily.best, 5);
  assert.equal(model.byMode.free.distribution[5], 1);
  assert.equal(model.byMode.replay.distribution[2], 1);
  assert.equal(model.byMode.archive.wins, 0);
  assert.equal(model.known, 5);
});
test('does not invent unavailable historical distributions or sequences', () => {
  const db = {legacyTotals: {total: 14, wins: 9}, best: 8, results: [entry('free', true, 2, true), entry('free', true, 3), entry('free', false, 6), entry('free', true, 1)]};
  const model = summarize(db, 20813, 3);
  assert.equal(model.byMode.daily.played, 0);
  assert.equal(model.byMode.daily.winRate, null);
  assert.equal(model.byMode.daily.best, 8);
  assert.equal(model.byMode.free.played, 4);
  assert.deepEqual(model.byMode.free.distribution, [1,1,1,0,0,0]);
  assert.equal(model.byMode.free.current, 1);
  assert.equal(model.byMode.free.best, 1);
  assert.deepEqual(model.legacy, {total:14,wins:9});
  assert.match(render(db, 20813, 3), /não os some/);
});
test('invalid data is ignored instead of breaking the stats modal', () => {
  const db = { results: [null, {}, entry('free', true, 9), entry('not-a-mode', true, 1), entry('daily', false, 6)], best: '<img onerror=alert(1)>' };
  const model = summarize(db, 20813, -1);
  assert.equal(model.known, 1);
  assert.equal(model.byMode.daily.best, 0);
  assert.doesNotMatch(render(db, 20813, -1), /onerror/);
});
test('new player does not get fabricated percentages or non-daily records', () => {
  const model = summarize({}, 20813, 0);
  for (const mode of Object.values(model.byMode)) {
    assert.equal(mode.played, 0);
    assert.equal(mode.winRate, null);
    assert.deepEqual(mode.distribution,[0,0,0,0,0,0]);
  }
  assert.match(render({}, 20813, 0), /Sequência registrada: —/);
});
