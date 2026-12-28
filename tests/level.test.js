import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX, START, STEPS, nextLevel, makeRound } from '../js/level.js';

const run = (answers) => answers.reduce((lv, ok, i) => nextLevel(lv, ok, i), START);

test('모두 맞히면 최고 레벨, 모두 틀리면 1레벨', () => {
  assert.equal(run(STEPS.map(() => true)), MAX);
  assert.equal(run(STEPS.map(() => false)), 1);
});

test('어떤 답을 해도 1~10 안에 있고, 더 맞히면 레벨이 낮아지지 않는다', () => {
  for (let m = 0; m < 16; m++) {
    const a = STEPS.map((_, i) => Boolean(m & (1 << i)));
    assert.ok(run(a) >= 1 && run(a) <= MAX);
    a.forEach((v, i) => { if (!v) assert.ok(run(a.with(i, true)) >= run(a)); });
  }
});

test('문제마다 정답은 하나뿐이고 남은 물건은 보기에 나오지 않는다', () => {
  const items = [...Array(16)].map((_, i) => `i${i}`);
  for (const kind of ['pic', 'num']) for (let lv = 1; lv <= MAX; lv++) for (let k = 0; k < 50; k++) {
    const q = makeRound(lv, kind, items);
    assert.equal(q.shelf.length, lv + 2);
    assert.equal(new Set(q.options).size, 4);
    assert.deepEqual(q.options.filter((o) => q.shelf.includes(o)), [q.taken]);
    assert.ok(!q.after.includes(q.taken));
    assert.equal(q.after.filter((x) => x !== null).length, lv + 1);
  }
});
