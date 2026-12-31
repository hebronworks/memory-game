// 게임 네 개. 게임을 추가하려면 GAMES에 함수를 하나 더하고, app.js의 KINDS·HUE와 i18n.js의 이름·설명을 채운다.
// 한 판을 끝내면 { right: 맞혔는지, helped: 도움을 받았는지 }를 돌려준다.
import { ITEMS } from './art.js';
import { face, shelf } from './cards.js';
import { makeRound, makePath, makeTune, step } from './level.js';
import { sfx, note } from './audio.js';
import { pick, deal, buzz, move, POP } from './motion.js';

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.9z"/></svg>';
const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const PADS = [ // 색을 구별하기 어려워도 모양으로 알 수 있다
  ['#c2410c', '<circle cx="12" cy="12" r="8.500"/>'], ['#0b7285', '<path d="M12 3l10 17H2z"/>'],
  ['#2b7a3e', '<rect x="4" y="4" width="16" height="16" rx="3"/>'], ['#6741d9', '<path d="M12 2l3 6.500 7 .9-5.100 4.900 1.300 7L12 17.900 5.800 21.300l1.300-7L2 9.400l7-.9z"/>'],
  ['#b0246a', '<path d="M12 21C4 15 2 11 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 3-2 7-10 13z"/>'], ['#855300', '<path d="M12 1.500L22 12 12 22.500 2 12z"/>'],
];
const STOP = Symbol('stop');
const shake = (el) => move(el, [0, -9, 9, -6, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320, easing: 'ease-out' });

export const frame = (T, k, hue) => `<div class="play ${k === 'pic' ? '' : 'tint'}" style="--g:${hue}"><header class="bar"><button data-a="quit">${CLOSE}${T.quit}</button><div class="clock" role="img" aria-label="${T.timeLeft}"><b></b></div><p class="stars" aria-label="${T.stars(0)}">${STAR}<b>0</b></p></header>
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
      await c.wait(450); clear(); cell[path[0]].className = 'first'; cell[path[0]].textContent = T.from; box.inert = false; c.title(T.pathGo);
    };
    await demo();
    for (let i = 0; i < path.length;) {
      const got = await c.tap(box, helped ? '' : T.replay);
      if (got === null) { helped = true; await demo(); i = 0; continue; }
      const n = cell.indexOf(got);
      if (n === path[i]) { got.className = 'lit'; got.textContent = i + 1; note(i, 0.3); pick(got); i++; continue; }
      if (path.slice(0, i).includes(n)) continue; // 이미 지나온 칸을 또 누른 것은 틀린 것이 아니다
      shake(got); sfx.oops();
      if (++slips === 1) { helped = true; c.title(T.again); continue; }
      box.inert = true; path.forEach((p, k) => { cell[p].className = 'lit'; cell[p].textContent = k + 1; });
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
      c.title(T.beatLook); box.inert = true; count(0); await c.wait(800);
      for (const n of tune) { hit(n, 430); await c.wait(Math.max(520, 780 - lv * 26)); }
      await c.wait(150); box.inert = false; c.title(T.beatGo);
    };
    await demo();
    for (let i = 0; i < tune.length;) {
      const got = await c.tap(box, helped ? '' : T.relisten);
      if (got === null) { helped = true; await demo(); i = 0; continue; }
      const n = pad.indexOf(got);
      if (n === tune[i]) { hit(n, 220); count(++i); continue; }
      shake(got); sfx.oops();
      if (++slips === 1) { helped = true; c.title(T.again); continue; }
      box.inert = true; await c.wait(500); hit(tune[i], 900); // 눌러야 했던 자리를 알려준다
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
  const got = await c.tap(opts, T.unsure);
  const right = got && q.options[[...opts.children].indexOf(got)] === q.taken;
  opts.inert = true; opts.classList.add('done');
  const yes = opts.children[q.options.indexOf(q.taken)]; yes.classList.add('on'); pick(yes);
  if (got && !right) shake(got);
  const hole = box.querySelector('.gone'); if (hole) { hole.classList.add('back-in'); hole.innerHTML = face(q.taken); pick(hole); } // 사라졌던 것이 제자리로 돌아온다
  return { right: !!right };
}

// 정한 시간이 될 때까지 판을 이어 간다. 하던 판은 끝까지 하게 둔다.
export async function start({ view, T, k, level, minutes, alive, end }) {
  const root = view.querySelector('.play'); const field = root.querySelector('.field'); const btn = root.querySelector('.foot button');
  const h1 = root.querySelector('h1'); const stars = root.querySelector('.stars'); const total = minutes * 60000;
  const s = { level, streak: 0, right: 0, rounds: 0, row: 0 }; let spent = 0;
  const seen = () => new Promise((ok) => { if (!document.hidden) ok(); else document.addEventListener('visibilitychange', () => ok(), { once: true }); });
  const c = {
    T, field, title: (t) => { h1.textContent = t; },
    async wait(ms) { await new Promise((r) => setTimeout(r, ms)); await seen(); if (!alive()) throw STOP; },
    button(label) { btn.classList.toggle('hold', !label); if (label) btn.textContent = label; btn.onclick = null; return label ? new Promise((ok) => { btn.onclick = () => { buzz(); ok(null); }; }) : null; },
    // 칸 하나를 누를 때까지 기다린다. 아래 버튼을 누르면 null
    async tap(box, label) {
      const got = await new Promise((ok) => { box.onclick = (e) => { const b = e.target.closest('button'); if (b) { buzz(); ok(b); } }; const p = c.button(label); if (p) p.then(ok); });
      box.onclick = null; c.button(''); if (!alive()) throw STOP; return got;
    },
  };
  const clock = setInterval(() => { if (!alive()) return clearInterval(clock); if (!document.hidden) spent += 250; root.querySelector('.clock b').style.width = `${Math.min(100, (spent / total) * 100)}%`; }, 250);
  root.summary = () => ({ right: s.right, rounds: s.rounds, from: level, to: s.level });
  try {
    await c.wait(1700);
    while (spent < total || !s.rounds) {
      const r = await GAMES[k](c, s.level); c.button('');
      s.rounds++; Object.assign(s, step(s, r.right, r.helped));
      if (r.right) {
        s.right++; s.row++; sfx.yes(); h1.textContent = s.row >= 3 ? T.row(s.row) : T.good[s.right % T.good.length]; move(h1, [{ transform: 'scale(.8)' }, { transform: 'none' }], POP);
        stars.querySelector('b').textContent = s.right; stars.ariaLabel = T.stars(s.right); move(stars, [{ transform: 'scale(1.5) rotate(-12deg)' }, { transform: 'none' }], POP);
        await c.wait(1150);
      } else { s.row = 0; h1.textContent = T.was[k]; await c.wait(2300); }
    }
    end(root.summary());
  } catch (e) { if (e !== STOP) throw e; } finally { clearInterval(clock); }
}
