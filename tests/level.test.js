import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX, START, STEPS, nextLevel, makeRound, step, makePath, makeTune, LAST, STEPS_PER, lvOf, noOf, firstOf, kindOf, starsOf } from '../js/level.js';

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

test('세 번 이어서 맞히면 오르고, 틀리면 내리고, 도움을 받으면 그대로', () => {
  let s = { level: 4, streak: 0 };
  s = step(step(s, true), true); assert.equal(s.level, 4);
  assert.equal(step(s, true, true).level, 4);
  assert.equal(step(s, true).level, 5);
  assert.deepEqual(step(s, false), { level: 3, streak: 0 });
  assert.equal(step({ level: 1, streak: 0 }, false).level, 1);
  assert.equal(step({ level: MAX, streak: 2 }, true).level, MAX);
});

test('길은 이웃한 칸으로만 이어지고 겹치지 않는다', () => {
  for (let lv = 1; lv <= MAX; lv++) for (let k = 0; k < 200; k++) {
    const { size, path } = makePath(lv);
    assert.equal(path.length, lv + 2); assert.equal(new Set(path).size, path.length);
    path.slice(1).forEach((c, i) => { const p = path[i]; assert.equal(Math.abs((c % size) - (p % size)) + Math.abs(Math.floor(c / size) - Math.floor(p / size)), 1); });
  }
});

test('가락은 있는 소리만 쓰고 같은 소리가 세 번 이어지지 않는다', () => {
  for (let lv = 1; lv <= MAX; lv++) for (let k = 0; k < 200; k++) {
    const { pads, tune } = makeTune(lv);
    assert.equal(tune.length, lv + 1); assert.ok(tune.every((n) => n >= 0 && n < pads));
    assert.ok(!tune.some((n, i) => i > 1 && n === tune[i - 1] && n === tune[i - 2]));
  }
});

test('길: 레벨마다 네 가지 운동이 모두 나오고 좋아하는 운동으로 끝난다', () => {
  const all = ['pic', 'num', 'path', 'beat'];
  assert.equal(LAST, 50); assert.equal(lvOf(1), 1); assert.equal(lvOf(5), 1); assert.equal(lvOf(6), 2); assert.equal(lvOf(LAST), MAX); assert.equal(lvOf(LAST + 1), MAX);
  for (let m = 0; m < 16; m++) for (let lv = 1; lv <= MAX; lv++) {
    const liked = all.filter((_, i) => m & (1 << i)); const s = [...Array(STEPS_PER)].map((_, i) => firstOf(lv) + i);
    assert.ok(s.every((n, i) => lvOf(n) === lv && noOf(n) === i + 1));
    assert.equal(new Set(s.slice(0, 4).map((n) => kindOf(n, liked, all))).size, 4);
    if (liked.length) { assert.ok(liked.includes(kindOf(s[0], liked, all))); assert.ok(liked.includes(kindOf(s[4], liked, all))); }
  }
});

test('별은 끝까지 하면 하나 이상이고 많이 맞힐수록 는다', () => {
  assert.deepEqual([0, 5, 6, 8, 9, 10].map((r) => starsOf(r, 10)), [1, 1, 2, 2, 3, 3]);
  assert.equal(starsOf(3, 3), 3);
});
