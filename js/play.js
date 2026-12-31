// 게임 네 개. 게임을 추가하려면 GAMES에 함수를 하나 더하고, app.js의 KINDS·HUE와 i18n.js의 이름·설명을 채운다.
// 한 판을 끝내면 { right: 맞혔는지, helped: 도움을 받았는지 }를 돌려준다.
import { ITEMS } from './art.js';
import { face, shelf } from './cards.js';
import { makeRound, makePath, makeTune, step, roundsFor } from './level.js';
import { sfx, note } from './audio.js';
import { pick, deal, buzz, move, POP, SOFT } from './motion.js';

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9z"/></svg>';
const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const PADS = [ // 색을 구별하기 어려워도 모양으로 알 수 있다
  ['#c2410c', '<circle cx="12" cy="12" r="8.500"/>'], ['#0b7285', '<path d="M12 3l10 17H2z"/>'],
  ['#2b7a3e', '<rect x="4" y="4" width="16" height="16" rx="3"/>'], ['#6741d9', '<path d="M12 2l3 6.500 7 .9-5.100 4.900 1.300 7L12 17.900 5.800 21.300l1.300-7L2 9.400l7-.9z"/>'],
  ['#b0246a', '<path d="M12 21C4 15 2 11 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 3-2 7-10 13z"/>'], ['#855300', '<path d="M12 1.500L22 12 12 22.500 2 12z"/>'],
];
const YES = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.300 3.300L13 5"/></svg>';
const BULB = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v6M8 12.500v.1"/></svg>';
const STOP = Symbol('stop');
const shake = (el) => move(el, [0, -9, 9, -6, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320, easing: 'ease-out' });

export const frame = (T, k, hue) => `<div class="play ${k === 'pic' ? '' : 'tint'}" style="--g:${hue}"><header class="bar"><button data-a="quit">${CLOSE}${T.quit}</button><div class="clock" role="img" aria-label="${T.progress(0, 1)}"><b></b></div><p class="stars" aria-label="${T.stars(0)}">${STAR}<b>0</b></p></header>
  <h1 tabindex="-1" aria-live="polite">${T.ready}</h1><div class="field"><p class="tip">${T.how[k]}</p></div><div class="foot"><button class="go plain hold">${T.seen}</button></div></div>`;

const GAMES = {
  pic: (c, lv) => vanish(c, lv, 'pic'),
  num: (c, lv) => vanish(c, lv, 'num'),

  async path(c, lv) {
    const { size, path } = makePath(lv); const { T } = c; let slips = 0; let helped = false;
    c.field.innerHTML = `<div class="cells" style="--n:${size}">${[...Array(size * size)].map((_, i) => `<button aria-label="${T.cell(Math.floor(i / size) + 1, (i % size) + 1)}"></button>`).join('')}</div>`;
    const box = c.field.firstChild; const cell = [...box.children]; deal(cell);
    const clear = () => cell.forEach((n) => { n.className = ''; n.textContent = ''; });
    const demo = async () => {
      c.title(T.pathLook); box.inert = true; clear(); await c.wait(650);
      for (const [i, p] of path.entries()) {
        cell[p].className = 'lit'; note(i); pick(cell[p]);
        await c.wait(Math.max(420, 720 - lv * 28));
        if (lv > 3) cell[p].className = ''; // 어려워지면 지나간 불은 꺼진다
      }
      await c.wait(450); clear(); cell[path[0]].className = 'first'; cell[path[0]].textContent = T.from; box.inert = false; c.title(c.practice ? T.tapHere : T.pathGo); c.hint(cell[path[0]]);
    };
    await demo();
    for (let i = 0; i < path.length;) {
      const got = await c.tap(box, helped ? '' : T.replay);
      if (got === null) { helped = true; await demo(); i = 0; continue; }
      const n = cell.indexOf(got);
      if (n === path[i]) { got.className = 'lit'; got.textContent = i + 1; note(i, 0.3); pick(got); i++; c.hint(cell[path[i]]); continue; }
      if (path.slice(0, i).includes(n)) continue; // 이미 지나온 칸을 또 누른 것은 틀린 것이 아니다
      shake(got); sfx.oops();
      if (++slips === 1) { helped = true; c.title(T.again); continue; }
      c.title(T.pathGo); c.hint(); box.inert = true; path.forEach((p, k) => { cell[p].className = 'lit'; cell[p].textContent = k + 1; });
      return { right: false };
    }
    box.inert = true; return { right: true, helped };
  },

  async beat(c, lv) {
    const { pads, tune } = makeTune(lv); const { T } = c; let slips = 0; let helped = false;
    if (c.field.dataset.pads !== `${pads}`) {
      c.field.innerHTML = `<div class="pads n${pads}">${PADS.slice(0, pads).map(([h, d], i) => `<button style="--p:${h}" aria-label="${T.pad(i + 1)}"><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg></button>`).join('')}</div><p class="beads" aria-hidden="true"></p>`;
      c.field.dataset.pads = pads; deal(c.field.querySelectorAll('.pads button'));
    }
    const box = c.field.firstChild; const beads = c.field.lastChild; const pad = [...box.children];
    const hit = (n, ms) => { pad[n].classList.remove('hit'); pad[n].offsetWidth; pad[n].classList.add('hit'); note(n); setTimeout(() => pad[n].classList.remove('hit'), ms); };
    const count = (n) => { beads.innerHTML = tune.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); };
    const demo = async () => {
      c.title(T.beatLook); box.inert = true; count(0); pad.forEach((n) => n.classList.remove('was')); await c.wait(800);
      for (const n of tune) { hit(n, 430); await c.wait(Math.max(520, 780 - lv * 26)); }
      await c.wait(150); box.inert = false; c.title(c.practice ? T.tapHere : T.beatGo); c.hint(pad[tune[0]]);
    };
    await demo();
    for (let i = 0; i < tune.length;) {
      const got = await c.tap(box, helped ? '' : T.relisten);
      if (got === null) { helped = true; await demo(); i = 0; continue; }
      const n = pad.indexOf(got);
      if (n === tune[i]) { hit(n, 220); count(++i); c.hint(pad[tune[i]]); continue; }
      shake(got); sfx.oops();
      if (++slips === 1) { helped = true; c.title(T.again); continue; }
      c.title(T.beatGo); c.hint(); box.inert = true; await c.wait(500); note(tune[i]); pad[tune[i]].classList.add('was'); await c.wait(500); // 눌러야 했던 자리를 알려준다
      return { right: false };
    }
    box.inert = true; await c.wait(280); return { right: true, helped };
  },
};

async function vanish(c, lv, kind) {
  const q = makeRound(lv, kind, ITEMS); const { T } = c;
  c.field.innerHTML = `<div class="shelf">${shelf(q.shelf)}</div><div class="left"><b></b></div><div class="opts"></div>`;
  const [box, bar, opts] = c.field.children;
  c.title(T.look); deal(box.querySelectorAll('.tile'));
  const ms = q.seconds * 1700; // 레벨 테스트보다 넉넉하게 보여준다
  bar.firstChild.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, fill: 'forwards' });
  await Promise.race([c.wait(ms), c.button(T.seen)]); c.button('');
  bar.classList.add('hold'); box.classList.add('shut'); c.title(T.hide); sfx.flip(); await c.wait(620);
  box.firstChild.outerHTML = shelf(q.after, q.after.length); await c.wait(600);
  box.offsetWidth; box.classList.remove('shut'); sfx.flip(); c.title(T.ask);
  opts.innerHTML = q.options.map((o, i) => `<button style="animation-delay:${i * 0.05}s" ${typeof o === 'number' ? '' : `aria-label="${o}"`}>${face(o)}</button>`).join('');
  const yes = opts.children[q.options.indexOf(q.taken)]; if (c.practice) { c.title(T.askHere); c.hint(yes); }
  // 고른 뒤 '확인'을 눌러야 정해진다. 잘못 눌러도 다시 고를 수 있다
  let got = null;
  for (;;) {
    const b = await c.tap(opts, got ? T.check : T.unsure, !!got); if (!b) break;
    got?.classList.remove('on'); got = b; b.classList.add('on'); pick(b); sfx.tap(); if (c.practice) c.hint(b === yes ? c.btn : yes);
  }
  c.hint(); const right = got === yes;
  opts.inert = true; got?.classList.remove('on'); opts.classList.add('done'); yes.classList.add('on');
  if (got && !right) shake(got);
  const hole = box.querySelector('.gone'); if (hole) { hole.classList.add('back-in'); hole.innerHTML = face(q.taken); pick(hole); } // 사라졌던 것이 제자리로 돌아온다
  return { right, answer: face(q.taken) };
}

// 정한 문제 수만큼 이어 간다. 답을 하면 아래에 결과가 올라오고, '계속하기'를 눌러야 다음으로 간다
export async function start({ view, T, k, level, minutes, first, alive, practiced, end }) {
  const root = view.querySelector('.play'); const field = root.querySelector('.field'); const btn = root.querySelector('.foot button');
  const h1 = root.querySelector('h1'); const stars = root.querySelector('.stars'); const bar = root.querySelector('.clock'); const total = roundsFor(minutes);
  const s = { level, streak: 0, right: 0, rounds: 0, row: 0 };
  let paused = null; // 그만할지 묻는 동안 게임도 멈춘다
  const seen = () => new Promise((ok) => { if (!document.hidden) ok(); else document.addEventListener('visibilitychange', () => ok(), { once: true }); });
  const c = {
    T, field, btn, practice: false, title: (t) => { h1.textContent = t; },
    async wait(ms) { await new Promise((r) => setTimeout(r, ms)); await seen(); await paused; if (!alive()) throw STOP; },
    button(label, main = false) { btn.classList.toggle('hold', !label); btn.classList.toggle('plain', !main); if (label) btn.textContent = label; btn.onclick = null; return label ? new Promise((ok) => { btn.onclick = () => { buzz(); ok(null); }; }) : null; },
    // 칸 하나를 누를 때까지 기다린다. 아래 버튼을 누르면 null
    async tap(box, label, main) {
      const got = await new Promise((ok) => { box.onclick = (e) => { const b = e.target.closest('button'); if (b) { buzz(); ok(b); } }; const p = c.button(label, main); if (p) p.then(ok); });
      box.onclick = null; c.button(''); if (!alive()) throw STOP; return got;
    },
    // 연습할 때 누를 곳을 알려준다
    hint(el) { root.querySelectorAll('.hint').forEach((n) => n.classList.remove('hint')); if (c.practice) el?.classList.add('hint'); },
  };
  // 아래에서 올라오는 판. 버튼을 누를 때까지 기다린다
  const sheet = (cls, body, buttons) => new Promise((ok) => {
    const el = document.createElement('section'); el.className = `sheet ${cls}`;
    el.innerHTML = `<div class="say" role="status">${body}</div>${buttons.map(([t, main], i) => `<button class="${main ? 'go' : 'link'}" data-n="${i}">${t}</button>`).join('')}`;
    root.append(el); move(el, [{ transform: 'translateY(100%)' }, { transform: 'none' }], SOFT);
    // 판이 놀이판을 가리면 놀이판을 줄여서 답이 다 보이게 한다
    const box = field.querySelector('.cells, .pads'); const a = box?.getBoundingClientRect(); const top = root.getBoundingClientRect().bottom - el.offsetHeight;
    if (cls !== 'ask' && a && a.bottom + 8 > top && el.offsetWidth === root.offsetWidth) box.style.transform = `translateY(-6px) scale(${(top - 2 - a.top) / a.height})`;
    el.querySelector('.go').focus({ preventScroll: true });
    el.onclick = (e) => { const b = e.target.closest('button'); if (b) { buzz(); sfx.tap(); el.remove(); if (box && cls !== 'ask') box.style.transform = ''; ok(+b.dataset.n); } };
  });
  root.askQuit = async () => {
    if (paused) return null;
    let go; paused = new Promise((r) => { go = r; });
    const rest = [...root.children]; rest.forEach((n) => { n.inert = true; });
    const veil = document.createElement('div'); veil.className = 'veil'; root.append(veil);
    const n = await sheet('ask', `<b>${T.quitTitle}</b><span>${s.rounds >= 3 ? T.quitOk : T.quitSoon}</span>`, [[T.keepOn, true], [T.quit, false]]);
    veil.remove(); rest.forEach((x) => { x.inert = false; }); paused = null; go();
    return n === 1 ? { right: s.right, rounds: s.rounds, from: level, to: s.level } : null;
  };
  try {
    await c.wait(first ? 400 : 1300);
    if (first) { // 처음 하는 게임은 설명 대신 쉬운 문제로 한 번 해본다. 점수와 레벨에는 넣지 않는다
      c.title(T.practice); await c.wait(1900);
      c.practice = true; await GAMES[k](c, 1); c.practice = false; c.hint(); c.button(''); sfx.yes();
      await sheet('yes', `<i>${YES}</i><b>${T.gotIt}</b>`, [[T.start, true]]); if (!alive()) throw STOP;
      practiced();
    }
    while (s.rounds < total) {
      const r = await GAMES[k](c, s.level); c.button('');
      await c.wait(420); s.rounds++; Object.assign(s, step(s, r.right, r.helped));
      bar.firstChild.style.width = `${(s.rounds / total) * 100}%`; bar.ariaLabel = T.progress(s.rounds, total);
      let say;
      if (r.right) {
        s.right++; s.row++; sfx.yes(); say = `<i>${YES}</i><b>${s.row >= 3 ? T.row(s.row) : T.good[s.right % T.good.length]}</b>`;
        stars.querySelector('b').textContent = s.right; stars.ariaLabel = T.stars(s.right); move(stars, [{ transform: 'scale(1.5) rotate(-12deg)' }, { transform: 'none' }], POP);
      } else { s.row = 0; sfx.oops(); say = `<i>${BULB}</i><b>${T.was[k]}</b>${r.answer ? `<em>${r.answer}</em>` : ''}`; }
      await sheet(r.right ? 'yes' : 'no', say, [[T.goOn, true]]); if (!alive()) throw STOP;
    }
    end({ right: s.right, rounds: s.rounds, from: level, to: s.level });
  } catch (e) { if (e !== STOP) throw e; }
}
