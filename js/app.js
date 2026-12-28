import { ITEMS, img, put, url } from './art.js';
import { sfx, unlock } from './audio.js';
import { START, STEPS, nextLevel, makeRound } from './level.js';
import { TEXT } from './i18n.js';
import { GOOGLE, APPLE } from './brand.js';

const $ = (s) => document.querySelector(s);
const view = $('#view');
const KEY = 'memory-game-onboarding-1';
const ORDER = ['login', 'kind', 'intro', 'test', 'level', 'minutes', 'when', 'alarm', 'you', 'done'];
const STOPS = ['kind', 'intro', 'minutes', 'when', 'alarm', 'you']; // 위쪽 길에 보이는 여섯 정거장
const stopOf = { test: 'intro', level: 'intro' };
const fresh = () => ({ at: 'login', lang: /^ko/i.test(navigator.language) ? 'ko' : 'en', provider: '', kind: ['pic'], level: 0, minutes: 3, own: false, when: 'am', time: '09:00', days: [1, 1, 1, 1, 1, 1, 1], alarm: '', year: 0, gender: '' });
const TIMES = { am: '09:00', noon: '12:30', pm: '19:00' };

let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* 저장이 막힌 브라우저 */ }
if (!ORDER.includes(S.at)) S.at = 'login';
let T = TEXT[S.lang];
let run = 0;         // 화면을 떠나면 진행 중이던 문제를 멈춘다
let editing = false; // 마지막 화면에서 고치러 온 경우
let decade = 0;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장 없이 진행 */ } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tick = '<span class="tick"><svg viewBox="0 0 16 16" fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.500l3.300 3.300L13 5"/></svg></span>';
const foot = (label = T.next, { off = false, extra = '', a = 'next' } = {}) => `<div class="foot"><button class="go" data-a="${a}" ${off ? 'disabled' : ''}>${label}</button>${extra}</div>`;
const head = (t, s = '') => `<div><h1 tabindex="-1">${t}</h1>${s ? `<p class="sub" style="margin-top:6px">${s}</p>` : ''}</div>`;
const clock = (t) => { const [h, m] = t.split(':'); return new Date(2020, 0, 1, h, m).toLocaleTimeString(S.lang === 'ko' ? 'ko-KR' : 'en-US', { hour: 'numeric', minute: '2-digit' }); };
const dayName = (i, w = 'narrow') => new Date(2024, 0, 1 + i).toLocaleDateString(S.lang === 'ko' ? 'ko-KR' : 'en-US', { weekday: w });

/* 장면 그림 */
const loginArt = () => `<svg viewBox="0 0 400 420" preserveAspectRatio="xMidYMax slice" role="img" aria-label=""><circle cx="70" cy="96" r="54" fill="#4593fc"/><circle cx="338" cy="190" r="86" fill="#4593fc"/>
${put('donut', 34, 88, 74)}${put('strawberry', 300, 104, 70)}${put('icecream', 226, 62, 74)}${put('key', 122, 140, 58)}
<g class="cat">${put('cat', 112, 196, 176)}</g>
<path d="M28 322h344v24H28z" fill="#d99a5b"/><path d="M40 346h320v80H40z" fill="#b5763f"/><path d="M40 346h320v14H40z" fill="#8a5a33"/><path d="M84 360h12v60H84zM304 360h12v60h-12z" fill="#8a5a33"/>
${put('apple', 38, 262, 66)}${put('milk', 296, 258, 70)}</svg>`;
function sky(t) {
  const [h, m] = t.split(':').map(Number); const x = h + m / 60; const day = x >= 6 && x < 19.5;
  const p = day ? (x - 6) / 13.5 : ((x + 24 - 19.5) % 24) / 10.5;
  const cx = 62 + p * 145; const cy = 108 - Math.sin(p * Math.PI) * 74;
  const bg = !day ? '#194aa6' : x < 8 || x > 17.5 ? '#ffcd80' : '#90c2ff';
  return `<svg viewBox="0 0 360 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="${bg}" d="M-200-200h800v600h-800z"/>${day ? `<circle cx="${cx}" cy="${cy}" r="27" fill="#fff" opacity=".5"/><circle cx="${cx}" cy="${cy}" r="20" fill="${x > 17.5 ? '#fb8800' : '#ffd158'}"/>` : `<circle cx="${cx}" cy="${cy}" r="20" fill="#fff9e7"/><circle cx="${cx + 9}" cy="${cy - 5}" r="17" fill="${bg}"/><g fill="#fff"><circle cx="60" cy="34" r="2.500"/><circle cx="142" cy="22" r="2"/><circle cx="222" cy="44" r="2.500"/><circle cx="308" cy="26" r="2"/></g>`}
  <path d="M-200 150Q60 108 180 138t420-8v240h-800z" fill="${day ? '#3fd599' : '#027648'}"/>${put('house', 236, 74, 84)}${put('cat', 74, 88, 62)}</svg>`;
}
const bellArt = () => `<svg viewBox="0 0 360 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${S.alarm === 'nudge' ? '#aeefd5' : '#ffe69b'}" d="M-200-200h800v600h-800z"/>${S.alarm === 'ring' ? '<g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"><path d="M88 44q-22 38 0 78M272 44q22 38 0 78M58 26q-34 56 0 114M302 26q34 56 0 114"/></g>' : ''}<g class="${S.alarm === 'ring' ? 'buzz' : S.alarm ? 'soft' : ''}">${put('bell', 122, 22, 116)}</g>${put('cat', S.alarm === 'ring' ? 218 : 236, 100, 72)}</svg>`;

/* 화면들 */
const screens = {
  login: () => `<div class="login"><button class="lang" data-a="lang">${T.other}</button><div class="art">${loginArt()}</div><div class="sheet">${`<h1 tabindex="-1">${T.loginTitle}</h1>`}<p class="sub">${T.loginSub}</p>
    <button class="sign g" data-a="google">${GOOGLE}${T.google}</button><button class="sign a" data-a="apple">${APPLE}${T.apple}</button><small>${T.loginNote}</small></div></div>`,

  kind: () => `<div class="pad">${head(T.kindTitle, T.kindSub)}<div class="grid">${[['pic', 'strawberry'], ['num', ''], ['path', 'trail'], ['beat', 'note']].map(([k, a]) => `<button class="card ${S.kind.includes(k) ? 'on' : ''}" data-kind="${k}" aria-pressed="${S.kind.includes(k)}">${a ? img(a) : `<img alt="" src="${numArt}">`}${T.kinds[k]}${tick}</button>`).join('')}</div></div>${foot(S.kind.length ? T.next : T.kindCta, { off: !S.kind.length })}`,

  intro: () => `<div class="pad"><div class="shelf" style="flex:1 1 180px;max-height:300px">${shelf(['apple', null, 'milk', 'donut'])}<img class="thief" style="transform:translate(-4%,22%)" src="${url('cat')}" alt=""></div>${head(T.introTitle, T.introSub)}<p style="font-weight:600;color:var(--weak-ink)">${T.introNote}</p></div>${foot(T.introCta)}`,

  test: () => { play(); return ''; },

  level: () => `<div class="pad mid"><div class="badge">${img('cat')}<span>${T.level}</span><strong>${S.level}</strong></div>${head(T.overTitle, T.overSub)}</div>${foot()}`,

  minutes: () => `<div class="pad">${head(T.minTitle, T.minSub)}<div class="stack">${[1, 3, 5].map((n) => `<button class="row ${!S.own && S.minutes === n ? 'on' : ''}" data-min="${n}" aria-pressed="${!S.own && S.minutes === n}"><span class="coins" style="${n === 1 ? 'padding-inline-start:14px' : ''}">${img('coin').repeat(Math.min(3, Math.ceil(n / 2)))}</span><span>${T.min(n)}${n === 3 ? `<em>${T.rec}</em>` : ''}<small>${T.minD[n]}</small></span>${tick}</button>`).join('')}
    <button class="row ${S.own ? 'on' : ''}" data-a="own" aria-pressed="${S.own}"><span>${T.own}</span>${tick}</button>${S.own ? `<div class="count"><button data-a="less" aria-label="${T.less}">−</button><b aria-live="polite">${T.min(S.minutes)}</b><button data-a="more" aria-label="${T.more}">+</button></div>` : ''}</div></div>${foot()}`,

  when: () => `<div class="pad"><div class="scene">${sky(S.time)}</div>${head(T.whenTitle, T.whenSub)}<div class="chips">${Object.keys(TIMES).map((k) => `<button class="${S.when === k ? 'on' : ''}" data-when="${k}" aria-pressed="${S.when === k}">${T.whens[k]}</button>`).join('')}</div>
    <input class="time" id="time" type="time" value="${S.time}" aria-label="${T.time}"><div class="chips days" role="group" aria-label="${T.days}">${S.days.map((d, i) => `<button class="${d ? 'on' : ''}" data-day="${i}" aria-pressed="${!!d}" aria-label="${dayName(i, 'long')}">${dayName(i)}</button>`).join('')}</div></div>${foot()}`,

  alarm: () => `<div class="pad"><div class="scene">${bellArt()}</div>${head(T.alarmTitle)}<div class="stack">${['ring', 'nudge'].map((k) => `<button class="row ${S.alarm === k ? 'on' : ''}" data-alarm="${k}" aria-pressed="${S.alarm === k}"><span>${T[k]}<small>${T[`${k}D`]}</small></span>${tick}</button>`).join('')}</div></div>${foot(S.alarm ? T.next : T.alarmCta, { off: !S.alarm })}`,

  you: () => {
    const now = new Date().getFullYear();
    const tens = [...Array(20)].map((_, i) => 1920 + i * 10).filter((d) => d <= now);
    const years = decade ? [...Array(10)].map((_, i) => decade + i).filter((y) => y <= now) : [];
    return `<div class="pad">${head(T.youTitle, T.youSub)}<div class="stack"><div class="label"><span>${decade && !S.year ? T.yearPick : T.year}${S.year ? ` <b style="font-size:26px;margin-inline-start:8px">${S.year}</b>` : ''}</span>${decade || S.year ? `<button data-a="redo">${T.change}</button>` : ''}</div>
      ${S.year ? '' : decade ? `<div class="chips years">${years.map((y) => `<button data-year="${y}">${y}</button>`).join('')}</div>` : `<div class="chips">${tens.map((d) => `<button data-ten="${d}">${T.decade(d)}</button>`).join('')}</div>`}
      ${S.year && now - S.year < 14 ? `<p class="warn">${T.young}</p>` : ''}</div>
      <div class="stack"><div class="label">${T.gender}</div><div class="chips">${Object.keys(T.genders).map((g) => `<button class="${S.gender === g ? 'on' : ''}" data-gender="${g}" aria-pressed="${S.gender === g}">${T.genders[g]}</button>`).join('')}</div></div></div>${foot(S.year || S.gender ? T.next : T.skip)}`;
  },

  done: () => {
    const all = S.days.every(Boolean);
    const rows = { kind: S.kind.map((k) => T.kinds[k]).join(', '), test: `${T.level} ${S.level}`, minutes: T.min(S.minutes), when: `${all ? T.every : S.days.map((d, i) => (d ? dayName(i, 'short') : '')).filter(Boolean).join(' ')} <span class="nb">${clock(S.time)}</span>`, alarm: T.sum[S.alarm] || '' };
    const bits = [...Array(18)].map((_, i) => `<i class="bit" style="left:${(i * 37) % 100}%;background:${['#3182f6', '#ffd158', '#f66570', '#3fd599'][i % 4]};animation-delay:${(i % 7) * 0.09}s"></i>`).join('');
    return `<div class="pad">${bits}<div class="badge" style="padding-block:14px">${img('cat')}</div><div style="text-align:center">${head(T.doneTitle, T.doneSub)}</div><div class="ticket">${Object.entries(rows).map(([k, v]) => `<button data-edit="${k}"><span>${T.rows[k]}</span><b>${v}</b></button>`).join('')}</div></div>${foot(T.play, { a: 'soon', extra: `<button class="link" data-a="again">${T.again}</button>` })}`;
  },
};
const numArt = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="rotate(-9 22 34)"><rect x="4" y="13" width="34" height="42" rx="9" fill="#3182f6"/><text x="21" y="45" font-family="Arial" font-weight="bold" font-size="31" text-anchor="middle" fill="#fff">7</text></g><g transform="rotate(8 44 34)"><rect x="28" y="11" width="33" height="42" rx="9" fill="#ffc342"/><text x="44.500" y="43" font-family="Arial" font-weight="bold" font-size="31" text-anchor="middle" fill="#191f28">3</text></g></svg>')}`;

/* 고양이가 하나를 가져가는 레벨 테스트 */
const cols = (n) => (n <= 4 ? 2 : n <= 9 ? 3 : 4);
const face = (v) => (typeof v === 'number' ? `<b>${v}</b>` : v ? img(v) : '');
const shelf = (list, n = list.length) => `<div class="things" style="grid-template-columns:repeat(${cols(n)},1fr);grid-template-rows:repeat(${Math.ceil(n / cols(n))},1fr)">${list.map((v) => `<div class="cell">${face(v)}</div>`).join('')}</div>`;

async function play() {
  const me = ++run;
  let level = START;
  for (let i = 0; i < STEPS.length; i++) {
    // 그림과 숫자를 모두 골랐으면 번갈아 낸다. 길 찾기와 음악은 그림으로 대신한다.
    const num = S.kind.includes('num') && (!S.kind.some((k) => k !== 'num') || i % 2 === 1);
    const q = makeRound(level, num ? 'num' : 'pic', ITEMS);
    view.innerHTML = `<div class="room"><p class="sub">${T.round(i + 1)}</p><h1 tabindex="-1" aria-live="polite">${T.look}</h1><div class="shelf">${shelf(q.shelf)}<div class="drape l"></div><div class="drape r"></div><img class="thief" src="${url('cat')}" alt=""></div><div class="left"><b></b></div><div class="opts"></div></div><div class="foot"><button class="go hold" data-a="none" style="background:var(--surface);color:var(--ink)">${T.unsure}</button></div>`;
    const box = view.querySelector('.shelf'); const title = view.querySelector('h1');
    view.querySelector('.left b').animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: q.seconds * 1000, fill: 'forwards' });
    await wait(q.seconds * 1000); if (me !== run) return;
    box.classList.add('shut'); title.textContent = T.hide; sfx.meow();
    await wait(480); if (me !== run) return;
    box.querySelector('.things').outerHTML = shelf(q.after, q.after.length);
    await wait(1150); if (me !== run) return;
    box.classList.remove('shut'); title.textContent = T.ask;
    view.querySelector('.left').classList.add('hold');
    const opts = view.querySelector('.opts'); const none = view.querySelector('[data-a=none]');
    opts.innerHTML = q.options.map((o, k) => `<button data-o="${k}" style="animation-delay:${k * 0.05}s" ${typeof o === 'number' ? '' : `aria-label="${o}"`}>${face(o)}</button>`).join('');
    none.classList.remove('hold');
    const got = await new Promise((ok) => {
      opts.onclick = (e) => { const b = e.target.closest('button'); if (b) { b.classList.add('on'); ok(q.options[b.dataset.o]); } };
      none.onclick = () => ok(null);
    });
    if (me !== run) return;
    opts.onclick = none.onclick = null; none.disabled = true;
    // 맞았는지 틀렸는지 알 수 없도록 언제나 같은 반응을 보여준다
    title.textContent = T.ok[i]; sfx.next();
    level = nextLevel(level, got === q.taken, i);
    await wait(750); if (me !== run) return;
  }
  S.level = level; sfx.win(); go('level', true);
}

/* 이동 */
function render() {
  T = TEXT[S.lang];
  document.documentElement.lang = S.lang;
  const top = $('#top'); const now = STOPS.indexOf(stopOf[S.at] || S.at);
  top.hidden = now < 0;
  $('#back').ariaLabel = T.back;
  const trail = $('#trail');
  if (!trail.children.length) trail.innerHTML = `${STOPS.map((_, i) => `<i style="left:${(i / STOPS.length) * 100}%"></i>`).join('')}<img class="goal" src="${url('house')}" alt=""><img class="me" src="${url('cat')}" alt="">`;
  trail.ariaLabel = T.stop(now + 1, STOPS.length);
  trail.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i <= now));
  trail.querySelector('.me').style.left = `${(Math.max(0, now) / STOPS.length) * 100}%`;
  const h = screens[S.at]();
  if (h) view.innerHTML = h;
}
function go(at, replace = false) {
  run++; S.at = at; decade = 0; save();
  history[replace ? 'replaceState' : 'pushState']({ at }, '');
  render(); view.querySelector('h1')?.focus({ preventScroll: true });
}
// 같은 화면 안에서 고른 것만 바뀔 때: 스크롤과 초점을 그대로 둔다
function redraw(sel) {
  save(); const y = view.querySelector('.pad')?.scrollTop || 0; render();
  const p = view.querySelector('.pad'); if (p) { p.style.animation = 'none'; p.scrollTop = y; }
  if (sel) view.querySelector(sel)?.focus({ preventScroll: true });
}
addEventListener('popstate', (e) => { run++; S.at = e.state?.at || 'login'; if (S.at === 'test') S.at = 'intro'; decade = 0; editing = false; save(); render(); });
addEventListener('pointerdown', unlock, { once: true });
$('#back').onclick = () => { if (S.at === 'you' && decade) { decade = 0; redraw(); } else if (S.at === 'kind') go('login', true); else if (editing) { editing = false; go('done', true); } else { const i = ORDER.indexOf(S.at); go(S.at === 'minutes' ? 'intro' : ORDER[i - 1] === 'test' ? 'intro' : ORDER[i - 1], true); } };

const acts = {
  lang() { S.lang = S.lang === 'ko' ? 'en' : 'ko'; redraw('[data-a=lang]'); },
  google() { S.provider = 'google'; go('kind'); },
  apple() { S.provider = 'apple'; go('kind'); },
  next() { const n = ORDER[ORDER.indexOf(S.at) + 1]; if (editing && S.at !== 'intro') { editing = false; go('done'); } else go(n); },
  own() { S.own = true; if ([1, 3, 5].includes(S.minutes)) S.minutes = 10; redraw('[data-a=own]'); view.querySelector('.count').scrollIntoView({ block: 'end' }); },
  less() { S.minutes = Math.max(1, S.minutes - 1); redraw('[data-a=less]'); },
  more() { S.minutes = Math.min(60, S.minutes + 1); redraw('[data-a=more]'); },
  redo() { S.year = 0; decade = 0; redraw(); },
  soon() { view.querySelector('.toast')?.remove(); view.insertAdjacentHTML('beforeend', `<p class="toast" role="status">${T.soon}</p>`); setTimeout(() => view.querySelector('.toast')?.remove(), 2200); },
  again() { const { lang } = S; S = { ...fresh(), lang }; go('login'); },
  none() {},
};
view.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.o === undefined && d.a !== 'none') (d.a === 'next' ? sfx.next : d.alarm ? sfx[d.alarm] : sfx.tap)();
  if (d.a) acts[d.a]();
  else if (d.kind) { S.kind = S.kind.includes(d.kind) ? S.kind.filter((k) => k !== d.kind) : [...S.kind, d.kind]; redraw(`[data-kind=${d.kind}]`); }
  else if (d.min) { S.minutes = +d.min; S.own = false; redraw(`[data-min="${d.min}"]`); }
  else if (d.when) { S.when = d.when; S.time = TIMES[d.when]; redraw(`[data-when=${d.when}]`); }
  else if (d.day) { const i = +d.day; if (!(S.days[i] && S.days.filter(Boolean).length === 1)) S.days[i] = S.days[i] ? 0 : 1; redraw(`[data-day="${i}"]`); }
  else if (d.alarm) { S.alarm = d.alarm; redraw(`[data-alarm=${d.alarm}]`); }
  else if (d.ten) { decade = +d.ten; redraw(); }
  else if (d.year) { S.year = +d.year; decade = 0; redraw('[data-a=redo]'); }
  else if (d.gender) { S.gender = S.gender === d.gender ? '' : d.gender; redraw(`[data-gender=${d.gender}]`); }
  else if (d.edit) { editing = true; go(d.edit === 'test' ? 'intro' : d.edit); }
});
view.addEventListener('change', (e) => { if (e.target.id === 'time' && e.target.value) { S.time = e.target.value; S.when = Object.keys(TIMES).find((k) => TIMES[k] === S.time) || ''; redraw(); } });

if (S.at === 'test') S.at = 'intro';
history.replaceState({ at: S.at }, '');
render();
