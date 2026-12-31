import { ITEMS, img } from './art.js';
import { face, tile, shelf } from './cards.js';
import { frame, start, STAR } from './play.js';
import { sfx, unlock } from './audio.js';
import { START, STEPS, MAX, STEPS_PER, LAST, nextLevel, makeRound, firstLevel, lvOf, noOf, firstOf, kindOf, starsOf } from './level.js';
import { TEXT } from './i18n.js';
import { GOOGLE, APPLE, KAKAO } from './brand.js';
import { paint } from './color.js';
import { panel } from './panel.js';
import { calm, leave, enter, pick, roll, deal, countUp, buzz, land, grow, shake } from './motion.js';

const $ = (s) => document.querySelector(s);
const view = $('#view');
const KEY = 'dotorio-onboarding-3';
const ORDER = ['login', 'kind', 'intro', 'test', 'level', 'minutes', 'when', 'alarm', 'you', 'done', 'home', 'games', 'bell', 'me', 'game', 'play', 'win', 'walk', 'talk', 'day'];
const TABS = ['home', 'bell', 'me']; // 아래쪽 메뉴
const MAIN = [...TABS, 'games']; // 아래쪽 메뉴가 보이는 화면
const AFTER = ['win', 'walk', 'talk', 'day']; // 기억 운동을 마친 뒤 이어지는 화면
const HABITS = ['mind', 'walk', 'talk']; // 하루 습관 세 가지
const STOPS = ['kind', 'intro', 'minutes', 'when', 'alarm', 'you']; // 위쪽 길에 보이는 여섯 정거장
const stopOf = { test: 'intro', level: 'intro' };
const fresh = () => ({ at: 'login', lang: /^ko/i.test(navigator.language) ? 'ko' : 'en', provider: '', kind: ['pic'], level: 0, minutes: 3, own: false, when: 'am', time: '09:00', days: [1, 1, 1, 1, 1, 1, 1], off: false, alarm: '', age: -1, gender: '', color: '#6741d9', mode: '', ready: false, log: {}, habit: {}, asked: '', game: 'pic', from: 'home', stage: 0, stars: {}, run: 0, seen: {}, last: { right: 0, stars: 0, n: 0, up: false } });
const TIMES = { am: '09:00', noon: '12:30', pm: '19:00' };

let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* 저장이 막힌 브라우저 */ }
if (!ORDER.includes(S.at)) S.at = 'login';
if (!S.stage) S.stage = firstOf(S.level || 1); // 길이 생기기 전부터 쓰던 사람은 자기 레벨에서 시작한다
S.level ||= 1;
// 설정을 마치고 로그인한 사람은 첫 설정으로 되돌아가지 않는다
const inside = (at) => (at === 'play' ? 'game' : S.ready && S.provider && ![...MAIN, 'game', ...AFTER].includes(at) ? 'home' : at); // 하던 게임은 준비 화면부터 다시
S.at = inside(S.at);
let T = TEXT[S.lang];
let run = 0;         // 화면을 떠나면 진행 중이던 문제를 멈춘다
let editing = ''; // 고치러 온 경우, 끝나면 돌아갈 화면('done', 'bell', 'me')
let from0 = null; // 누른 게임 카드의 자리. 여기서부터 화면이 커진다

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장 없이 진행 */ } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tick = '<span class="tick"><svg viewBox="0 0 16 16" fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.500l3.300 3.300L13 5"/></svg></span>';
const foot = (label = T.next, { off = false, extra = '', a = 'next' } = {}) => `<div class="foot"><button class="go" data-a="${a}" ${off ? 'disabled' : ''}>${label}</button>${extra}</div>`;
const nx = () => (editing ? T.save : T.next);
const head = (t, s = '') => `<div><h1 tabindex="-1">${t}</h1>${s ? `<p class="sub" style="margin-top:6px">${s}</p>` : ''}</div>`;
const clock = (t) => { const [h, m] = t.split(':'); return new Date(2020, 0, 1, h, m).toLocaleTimeString(S.lang === 'ko' ? 'ko-KR' : 'en-US', { hour: 'numeric', minute: '2-digit' }); };
const dayName = (i, w = 'narrow') => new Date(2024, 0, 1 + i).toLocaleDateString(S.lang === 'ko' ? 'ko-KR' : 'en-US', { weekday: w });

const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; // S.log의 열쇠. 게임을 마친 날에 한 게임 이름들을 적는다
const whenText = () => (S.off ? T.off : `${S.days.every(Boolean) ? T.every : S.days.map((d, i) => (d ? dayName(i, 'short') : '')).filter(Boolean).join(' ')} <span class="nb">${clock(S.time)}</span>`);
const ticket = (rows) => `<div class="ticket">${Object.entries(rows).map(([k, v]) => `<button data-edit="${k}"><span>${T.rows[k]}</span><b>${v}</b></button>`).join('')}</div>`;
const stairs = () => `<div class="steps" aria-hidden="true">${[...Array(10)].map((_, i) => `<i class="${i < S.level ? 'on' : ''}" style="height:${19 + i * 9}%"></i>`).join('')}</div>`;
const KINDS = ['pic', 'num', 'path', 'beat'];
const kindArt = (k) => (k === 'num' ? `<img alt="" src="${numArt}">` : img({ pic: 'strawberry', path: 'trail', beat: 'note' }[k]));
const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.300 3.300L13 5"/></svg>';
const NEXT = '<svg class="next" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const line = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const TAB = {
  home: line('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'),
  bell: line('<path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21h4"/>'),
  me: line('<circle cx="12" cy="8" r="4"/><path d="M4.500 20c.8-4 3.800-6 7.500-6s6.700 2 7.500 6"/>'),
};
// 게임마다 색과 움직이는 그림이 다르다. 게임을 추가할 때 여기에 한 줄을 더한다
const HUE = { pic: 'var(--c)', num: '#c2410c', path: '#2b7a3e', beat: '#0b7285', walk: '#2b7a3e', talk: '#b0246a' };
const solo = (h) => `<span class="solo">${img(h === 'walk' ? 'shoe' : 'talk')}</span>`;
const demoOf = {
  pic: () => `<div class="trio">${TRIO.map((v, i) => tile(v, i)).join('')}</div>`,
  num: () => `<div class="trio">${[7, 3, 9].map((v, i) => tile(v, i)).join('')}</div>`,
  path: () => `<div class="walk">${[0, 1, -1, -1, -1, 2, 3, 4].map((n) => `<i style="--i:${n}"></i>`).join('')}</div>`,
  beat: () => `<div class="bars">${[46, 78, 58, 100, 70].map((h, i) => `<i style="height:${h}%;--i:${i}"></i>`).join('')}</div>`,
};
const doneToday = (k) => { const d = S.log[dayKey(new Date())]; return k ? Array.isArray(d) && d.includes(k) : !!d; };
const did = (h) => (h === 'mind' ? doneToday() : !!S.habit[dayKey(new Date())]?.[h]);
const nextHabit = () => HABITS.find((h) => !did(h));
// 기억 운동을 마치면 하루에 한 번만 이어서 묻는다. 그 뒤로는 홈 카드에서 기다린다
const toAsk = () => (S.asked === dayKey(new Date()) ? '' : HABITS.slice(1).find((h) => !did(h)) || '');
const POPS = { mind: 'strawberry', walk: 'shoe', talk: 'talk' };
// 오늘 습관 세 가지. 아직 안 한 걷기와 안부는 눌러서 답한다
const trip = () => `<div class="trip" role="group" aria-label="${T.todayHabits}">${HABITS.map((h) => { const ok = did(h); const body = `${ok ? CHECK : img(POPS[h])}${T.short[h]}${ok ? `<span class="sr">${T.did}</span>` : ''}`; return ok || h === 'mind' ? `<span class="${ok ? 'ok' : ''}">${body}</span>` : `<button data-ask="${h}">${body}</button>`; }).join('')}</div>`;

/* 길 */
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="5" y="11" width="14" height="10" rx="3"/></svg>';
const stageKind = (n) => S.stars[n]?.k || kindOf(n, S.kind, KINDS);
const starRow = (k) => `<span class="srow" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= k ? 'on' : ''}">${STAR}</i>`).join('')}</span>`;
const diffOf = (k) => (S.run ? firstLevel(k, lvOf(S.run)) : firstLevel(k, S.level));
const nameOf = (n) => (noOf(n) === STEPS_PER ? T.finale : T.games[stageKind(n)]);
const place = (level) => { S.level = level; S.stage = firstOf(level); };
function node(n) {
  const k = stageKind(n); const got = S.stars[n]?.s || 0; const now = n === S.stage; const past = n < S.stage || got; const last = noOf(n) === STEPS_PER;
  const state = now ? 'now' : got ? 'won' : past ? 'past' : 'shut'; const note = now ? T.nowHere : got ? starRow(got) : past ? T.skipped : '';
  return `<li class="${state}" style="--g:${HUE[k]};--x:${[0, 1, 2, 1, 0][noOf(n) - 1]}"><button data-node="${n}" ${now ? 'aria-current="step"' : ''} aria-label="${T.level} ${lvOf(n)}, ${T.step(noOf(n))}, ${nameOf(n)}, ${now ? T.nowHere : got ? T.starsN(got) : past ? T.skipped : T.locked}"><span class="disc">${last ? img('cup') : kindArt(k)}${state === 'shut' ? `<u>${LOCK}</u>` : got ? `<u>${CHECK}</u>` : ''}</span><span class="lab"><b>${nameOf(n)}</b><small>${note}</small></span></button></li>`;
}
const question = (h) => `<div class="ready ask" style="--g:${HUE[h]}"><div class="mid"><span class="stage" aria-hidden="true">${solo(h)}</span><h1 tabindex="-1">${T.asks[h]}</h1><p>${T.whys[h]}</p></div><div class="foot"><button class="go start" data-yes="${h}">${T.yes[h]}</button><button class="again" data-later="${h}">${T.notYet}</button></div></div>`;
const weekDays = () => { const now = new Date(); const day = (now.getDay() + 6) % 7; return [...Array(day + 1)].filter((_, i) => { const d = new Date(now); d.setDate(now.getDate() - i); return S.log[dayKey(d)]; }).length; };
// 이번 주 일곱 칸. 게임을 하면 오늘 칸이 채워진다
const week = () => {
  const now = new Date(); const day = (now.getDay() + 6) % 7;
  return `<ol class="week" aria-label="${T.week}">${[...Array(7)].map((_, i) => { const d = new Date(now); d.setDate(now.getDate() - day + i); const on = !!S.log[dayKey(d)]; return `<li class="${on ? 'did' : ''} ${i === day ? 'now' : i > day ? 'soon' : ''}" ${i === day ? 'aria-current="date"' : ''}><i>${on ? CHECK : ''}</i><span aria-hidden="true">${dayName(i)}</span><span class="sr">${dayName(i, 'long')}${on ? `, ${T.did}` : ''}</span></li>`; }).join('')}</ol>`;
};

/* 화면들 */
const row = (attr, on, body) => `<button class="row ${on ? 'on' : ''}" ${attr} aria-pressed="${!!on}">${body}${tick}</button>`;
const screens = {
  login: () => `<div class="login"><button class="lang" data-a="lang">${T.other}</button><div class="art"><div class="board" aria-hidden="true">${tile('strawberry')}</div></div><h1 class="logo" tabindex="-1">Dotorio</h1><p class="sub">${T.loginSub}</p>
    <div class="foot">${T.signs.map((k) => `<button class="sign ${k}" data-a="${k}">${SIGN[k]}${T[k]}</button>`).join('')}</div></div>`,

  kind: () => `<div class="pad">${head(T.kindTitle)}<div class="grid">${KINDS.map((k) => `<button class="card ${S.kind.includes(k) ? 'on' : ''}" data-kind="${k}" aria-pressed="${S.kind.includes(k)}">${kindArt(k)}${T.kinds[k]}${tick}</button>`).join('')}</div></div>${foot(S.kind.length ? nx() : T.kindCta, { off: !S.kind.length })}`,

  intro: () => `<div class="pad mid"><div class="hero trio" aria-hidden="true">${TRIO.map((v, i) => tile(v, i)).join('')}</div>${head(T.introTitle, T.introSub)}</div>${foot(T.introCta, { extra: editing ? '' : `<button class="link" data-a="scratch">${T.scratch}</button>` })}`,

  test: () => { play(); return ''; },

  level: () => `<div class="pad mid"><p class="lv">${T.level} ${S.level}</p>${stairs()}${head(T.overTitle, T.overSub)}</div>${foot(nx())}`,

  minutes: () => `<div class="pad">${head(T.minTitle)}<div class="stack">${[1, 3, 5].map((n) => row(`data-min="${n}"`, !S.own && S.minutes === n, `<span class="ring" style="--p:${n * 20}%"></span><span>${T.min(n)}${n === 3 ? `<em>${T.rec}</em>` : ''}</span>`)).join('')}
    ${S.own ? `<div class="count"><button data-a="less" aria-label="${T.less}">−</button><b aria-live="polite">${T.min(S.minutes)}</b><button data-a="more" aria-label="${T.more}">+</button></div>` : `<button class="link" data-a="own">${T.own}</button>`}</div></div>${foot(nx())}`,

  when: () => `<div class="pad">${head(T.whenTitle)}<div class="stack">${Object.keys(TIMES).map((k) => row(`data-when="${k}"`, S.when === k, `<span>${T.whens[k]}</span><span class="at">${clock(TIMES[k])}</span>`)).join('')}
    ${row('data-when="own"', S.when === 'own', `<span>${T.whenOwn}</span>`)}
    ${S.when === 'own' ? `<input class="time" id="time" type="time" value="${S.time}" aria-label="${T.time}"><div class="chips days" role="group" aria-label="${T.days}">${S.days.map((d, i) => `<button class="${d ? 'on' : ''}" data-day="${i}" aria-pressed="${!!d}" aria-label="${dayName(i, 'long')}">${dayName(i)}</button>`).join('')}</div>` : ''}</div></div>${foot(editing && S.alarm ? T.save : T.next, { extra: `<button class="link" data-a="silent">${T.whenOff}</button>` })}`,

  alarm: () => `<div class="pad"><div class="scene ${S.alarm}" aria-hidden="true">${S.alarm === 'nudge' ? `<div class="note">${img('bell')}<span><b>Dotorio</b>${T.due}</span></div>` : `<div class="bell">${img('bell')}</div>`}</div>${head(T.alarmTitle)}<div class="stack">${['ring', 'nudge'].map((k) => row(`data-alarm="${k}"`, S.alarm === k, `<span>${T[k]}<small>${T[`${k}D`]}</small></span>`)).join('')}</div></div>${foot(S.alarm ? nx() : T.alarmCta, { off: !S.alarm })}`,

  you: () => `<div class="pad">${head(T.youTitle)}<p class="label">${T.age}</p><div class="chips ages">${T.ages.map((a, i) => `<button class="${S.age === i ? 'on' : ''}" data-age="${i}" aria-pressed="${S.age === i}">${a}</button>`).join('')}</div>${S.age === 0 ? `<p class="warn">${T.young}</p>` : ''}
    <p class="label">${T.gender}</p><div class="chips two">${Object.keys(T.genders).map((g) => `<button class="${S.gender === g ? 'on' : ''}" data-gender="${g}" aria-pressed="${S.gender === g}">${T.genders[g]}</button>`).join('')}</div></div>${foot(S.age >= 0 || S.gender || editing ? nx() : T.skip)}`,

  done: () => {
    const rows = { minutes: T.min(S.minutes), when: whenText() };
    if (!S.off && S.alarm) rows.alarm = T.sum[S.alarm];
    const bits = [...Array(22)].map((_, i) => `<i class="bit" style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.09}s;background:${CONFETTI[i % CONFETTI.length]}"></i>`).join('');
    return `<div class="pad mid">${bits}<div class="hero seal" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M17 33l10.500 10.500L47.500 22" pathLength="1"/></svg></div>${head(T.doneTitle)}${ticket(rows)}</div>${foot(T.play, { a: 'home' })}`;
  },

  // 홈은 단계를 깨며 내려가는 길이다. 다음 레벨까지만 보여주고 그 뒤는 잠긴 제목만 둔다
  home: () => {
    const lv = lvOf(S.stage); const end = S.stage > LAST; const n = end ? STEPS_PER : noOf(S.stage) - 1; const all = Object.values(S.stars).reduce((a, v) => a + v.s, 0);
    return `<div class="way"><header><div><h1 tabindex="-1">${T.level} ${lv}</h1><p>${n ? T.stepsDone(n, STEPS_PER) : T.stepsGo(STEPS_PER)}</p></div><p class="sum" aria-label="${T.starsN(all)}">${STAR}<b>${all}</b></p><div class="gauge" aria-hidden="true"><b style="width:${(n / STEPS_PER) * 100}%"></b></div></header>${trip()}
      <div class="pad road">${[...Array(MAX)].map((_, i) => i + 1).map((l) => (l > lv + 1 ? `<h2 class="off">${LOCK}${T.level} ${l}</h2>` : `<section><h2>${T.level} ${l}</h2><ol>${[...Array(STEPS_PER)].map((_, i) => node(firstOf(l) + i)).join('')}</ol></section>`)).join('')}</div>
      <div class="foot">${end ? `<button class="go" data-a="games">${T.allDone}</button>` : `<button class="go" data-now style="--g:${HUE[stageKind(S.stage)]}">${T.startStep(noOf(S.stage))}</button>`}</div></div>`;
  },

  // 모든 게임을 같은 크기로. 누르면 바로 그 게임이 열린다
  games: () => `<div class="pad list"><button class="out" data-a="me">${BACK}${T.tabs.me}</button><h1 tabindex="-1">${T.gamesTitle}</h1>${KINDS.map((k) => `<button class="pickone" data-game="${k}" style="--g:${HUE[k]}"><span class="plate">${kindArt(k)}</span><span class="name"><b>${T.games[k]}</b>${T.how[k]}</span>${NEXT}</button>`).join('')}</div>`,

  // 운동 준비. 지나온 단계를 다시 하거나, 자유롭게 골라서 할 때 나온다
  game: () => { const n = S.run; const got = S.stars[n]?.s || 0; return `<div class="ready" style="--g:${HUE[S.game]}"><button class="out" data-a="leave">${BACK}${T.back}</button><div class="mid"><span class="stage" aria-hidden="true">${demoOf[S.game]()}</span>${n ? `<p class="meta">${T.level} ${lvOf(n)} · ${T.step(noOf(n))}</p>` : ''}<h1 tabindex="-1">${T.games[S.game]}</h1><p>${T.how[S.game]}</p>${got ? `${starRow(got)}${got < 3 ? `<p>${T.moreStars}</p>` : ''}` : ''}</div><div class="foot"><button class="go start" data-a="play">${got ? T.onceMore : T.start}</button></div></div>`; },

  play: () => {
    const me = ++run; const k = S.game;
    queueMicrotask(() => start({ view, T, k, level: diffOf(k), minutes: S.minutes, first: !S.seen[k], alive: () => me === run, practiced: () => { S.seen = { ...S.seen, [k]: 1 }; save(); }, end: finish }));
    return frame(T, k, HUE[k]);
  },

  win: () => {
    const { right, stars, n, up } = S.last; const lv = n ? lvOf(n) : 0;
    return `<div class="ready win" style="--g:${HUE[S.game]}"><div class="mid">${confetti()}${stars ? starRow(stars) : `<span class="done" aria-hidden="true">${CHECK}</span>`}<h1 tabindex="-1">${up ? T.levelDone(lv) : n ? T.stepDone(noOf(n)) : T.winTitle}</h1><p>${up && lv < MAX ? T.levelNext(lv + 1) : right ? T.winScore(right) : T.winSub}</p>${week()}</div><div class="foot"><button class="go start" data-a="after">${toAsk() ? T.goOn : T.goHome}</button><button class="again" data-a="play">${T.onceMore}</button></div></div>`;
  },

  // 생활 습관은 한 번에 하나만 묻는다. '아직이요'라고 하면 홈 카드에 남겨 둔다
  walk: () => question('walk'),
  talk: () => question('talk'),
  day: () => `<div class="ready win" style="--g:var(--c)"><div class="mid">${confetti()}<h1 tabindex="-1">${T.dayTitle}</h1><ul class="three">${HABITS.map((h) => `<li><i>${CHECK}</i>${T.habits[h]}</li>`).join('')}</ul><p>${T.winSub}</p></div><div class="foot"><button class="go start" data-a="home">${T.goHome}</button></div></div>`,

  bell: () => `<div class="pad">${head(T.tabs.bell)}<button class="row toggle" role="switch" aria-checked="${!S.off}" data-a="toggle"><span>${T.remind}</span><i class="switch"></i></button>
    ${S.off ? `<p class="sub">${T.offSub}</p>` : `<div class="ticket"><button data-edit="when"><span>${T.rows.when}</span><b>${whenText()}</b></button></div><h2>${T.howRing}</h2><div class="stack">${['ring', 'nudge'].map((k) => row(`data-alarm="${k}"`, S.alarm === k, `<span>${T[k]}<small>${T[`${k}D`]}</small></span>`)).join('')}</div>`}</div>`,

  me: () => {
    const rows = { you: [T.ages[S.age], T.genders[S.gender]].filter(Boolean).join(', ') || T.none, kind: S.kind.map((k) => T.kinds[k]).join(', '), minutes: T.min(S.minutes), intro: `${T.level} ${S.level}` };
    const n = weekDays();
    return `<div class="pad">${head(T.tabs.me)}<section class="box"><h2>${n ? T.weekDid(n) : T.weekNone}</h2>${week()}</section>${ticket(rows)}<div class="ticket"><button data-a="games"><span>${T.freePlay}</span><b class="go-on">${NEXT}</b></button><button data-a="lang"><span>${T.language}</span><b>${T.self}</b></button></div><button class="link quiet" data-a="logout">${T.logout}</button></div>`;
  },
};
const numArt = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="rotate(-9 22 34)"><rect x="4" y="13" width="34" height="42" rx="9" fill="#e8590c"/><text x="21" y="45" font-family="Arial" font-weight="bold" font-size="31" text-anchor="middle" fill="#fff">7</text></g><g transform="rotate(8 44 34)"><rect x="28" y="11" width="33" height="42" rx="9" fill="#ffc342"/><text x="44.500" y="43" font-family="Arial" font-weight="bold" font-size="31" text-anchor="middle" fill="#191f28">3</text></g></svg>')}`;

const SIGN = { google: GOOGLE, apple: APPLE, kakao: KAKAO };
const confetti = () => [...Array(26)].map((_, i) => `<i class="bit" style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.09}s;background:${['#ffc342', '#fff', '#fb8890', '#76e4b8'][i % 4]}"></i>`).join('');
const TRIO = ['fish', 'strawberry', 'donut'];
const CONFETTI = ['var(--c)', '#ffc342', '#30b6b6', '#fb8890', '#02a262'];

async function play() {
  const me = ++run;
  let level = START;
  for (let i = 0; i < STEPS.length; i++) {
    // 그림과 숫자를 모두 골랐으면 번갈아 낸다. 길 찾기와 음악은 그림으로 대신한다.
    const num = S.kind.includes('num') && (!S.kind.some((k) => k !== 'num') || i % 2 === 1);
    const q = makeRound(level, num ? 'num' : 'pic', ITEMS);
    view.innerHTML = `<div class="room"><p class="dots" role="img" aria-label="${T.round(i + 1)}">${STEPS.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</p><h1 tabindex="-1" aria-live="polite">${T.look}</h1><div class="shelf">${shelf(q.shelf)}</div><div class="left"><b></b></div><div class="opts"></div></div><div class="foot"><button class="go plain hold" data-a="none">${T.unsure}</button></div>`;
    deal(view.querySelectorAll('.tile'));
    const box = view.querySelector('.shelf'); const title = view.querySelector('h1');
    view.querySelector('.left b').animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: q.seconds * 1000, fill: 'forwards' });
    await wait(q.seconds * 1000); if (me !== run) return;
    box.classList.add('shut'); title.textContent = T.hide; sfx.flip();
    await wait(620); if (me !== run) return;
    box.querySelector('.things').outerHTML = shelf(q.after, q.after.length);
    await wait(700); if (me !== run) return;
    box.offsetWidth; box.classList.remove('shut'); sfx.flip(); title.textContent = T.ask;
    view.querySelector('.left').classList.add('hold');
    const opts = view.querySelector('.opts'); const none = view.querySelector('[data-a=none]');
    opts.innerHTML = q.options.map((o, k) => `<button data-o="${k}" style="animation-delay:${k * 0.05}s" ${typeof o === 'number' ? '' : `aria-label="${o}"`}>${face(o)}</button>`).join('');
    none.classList.remove('hold');
    const got = await new Promise((ok) => {
      opts.onclick = (e) => { const b = e.target.closest('button'); if (b) { b.classList.add('on'); opts.classList.add('done'); pick(b); buzz(); ok(q.options[b.dataset.o]); } };
      none.onclick = () => ok(null);
    });
    if (me !== run) return;
    opts.onclick = none.onclick = null; none.disabled = true;
    // 맞았는지 틀렸는지 알 수 없도록 언제나 같은 반응을 보여준다
    title.textContent = T.ok[i]; sfx.next();
    level = nextLevel(level, got === q.taken, i);
    await wait(750); if (me !== run) return;
  }
  place(level); sfx.win(); go('level', true);
}
// 운동을 마쳤을 때: 오늘 한 것으로 적고, 끝까지 했으면 별을 주고 다음 단계를 연다
function finish(r) {
  const d = dayKey(new Date()); S.log[d] = [...new Set([S.log[d] || [], S.game].flat())];
  const n = r.early ? 0 : S.run; const stars = n ? starsOf(r.right, r.rounds) : 0; let up = false;
  if (n) {
    S.stars = { ...S.stars, [n]: { s: Math.max(stars, S.stars[n]?.s || 0), k: S.game } };
    if (n === S.stage) { up = noOf(n) === STEPS_PER; do S.stage++; while (S.stars[S.stage]); S.level = lvOf(S.stage); }
  }
  S.last = { right: r.right, stars, n, up }; sfx.win(); go('win', true);
}

// 길에서 단계를 눌렀을 때: 지금 단계는 바로 시작, 지나온 단계는 준비 화면, 잠긴 단계는 안내
function openNode(n, el) {
  if (n > S.stage && !S.stars[n]) { shake(el); view.querySelector('.toast')?.remove(); view.insertAdjacentHTML('beforeend', `<p class="toast" role="status">${T.lockedMsg}</p>`); setTimeout(() => view.querySelector('.toast')?.remove(), 2600); return; }
  from0 = el.getBoundingClientRect(); S.run = n; S.game = stageKind(n); S.from = 'home'; sfx.next(); go(n === S.stage ? 'play' : 'game');
}
// 걷기, 안부에 답했을 때
function answer(h, yes) {
  const day = dayKey(new Date()); const chain = S.asked !== day;
  if (yes) { S.habit = { [day]: { ...S.habit[day], [h]: 1 } }; sfx.yes(); }
  if (chain && h === 'walk' && !did('talk')) return go('talk', true); // 운동 뒤에 이어서 묻는 중
  S.asked = day;
  if (yes && !nextHabit()) { sfx.win(); go('day', true); } else go('home', true);
}

/* 이동 */
function render() {
  dispatchEvent(new Event('screen'));
  T = TEXT[S.lang];
  document.documentElement.lang = S.lang;
  const top = $('#top'); const now = STOPS.indexOf(stopOf[S.at] || S.at);
  top.hidden = now < 0;
  $('#trail').style.visibility = editing ? 'hidden' : '';
  const tabs = $('#tabs'); tabs.hidden = !MAIN.includes(S.at); tabs.ariaLabel = T.menu;
  tabs.innerHTML = TABS.map((k) => `<button data-tab="${k}" ${S.at === k ? 'aria-current="page"' : k === 'me' && S.at === 'games' ? 'aria-current="true"' : ''}><i>${TAB[k]}</i>${T.tabs[k]}</button>`).join('');
  $('#back').ariaLabel = T.back;
  const trail = $('#trail');
  if (!trail.children.length) trail.innerHTML = '<b class="fill"></b>';
  trail.ariaLabel = T.stop(now + 1, STOPS.length);
  trail.querySelector('.fill').style.width = `${((now + 1) / (STOPS.length + 1)) * 100}%`;
  const h = screens[S.at]();
  if (h) view.innerHTML = h;
  if (S.at === 'home') { const r = view.querySelector('.road'); const c = r.querySelector('.now') || r.querySelector('section:last-of-type'); r.scrollTop = c.offsetTop - (r.clientHeight - c.offsetHeight) / 2; }
  demo();
}
// 앞으로 가면 오른쪽에서, 뒤로 가면 왼쪽에서 들어온다
function show(from) {
  const tab = MAIN.includes(S.at); const was = MAIN.includes(from);
  const dir = was && editing ? 1 : tab && !was && !['login', 'done'].includes(from) ? -1 : ORDER.indexOf(S.at) < ORDER.indexOf(from) ? -1 : 1;
  if (['game', 'play', 'walk', 'talk'].includes(S.at) && from0) { const old = view.firstElementChild; render(); grow(view, old, from0); from0 = null; return; }
  leave(view, dir); render(); enter(view, dir);
  if (S.at === 'home') { const c = view.querySelector('.now .disc'); if (c) land(c); }
  if (S.at === 'win') { deal(view.querySelectorAll('.srow .on')); setTimeout(() => pick(view.querySelector('.now i')), 500); }
  if (was && TABS.includes(S.at)) pick(document.querySelector(`#tabs [data-tab=${S.at}] i`));
  if (S.at === 'level') countUp(view.querySelector('.lv'), S.level, (n) => `${T.level} ${n}`, (n) => { view.querySelectorAll('.steps i').forEach((s, i) => s.classList.toggle('on', i < n)); if (n > 1) sfx.count(n); });
}
function go(at, replace = false) {
  const from = S.at;
  run++; S.at = at; save();
  history[replace ? 'replaceState' : 'pushState']({ at }, '');
  show(from); view.querySelector('h1')?.focus({ preventScroll: true });
}
// 같은 화면 안에서 고른 것만 바뀔 때: 스크롤과 초점을 그대로 둔다
function redraw(sel) {
  save(); const y = view.querySelector('.pad')?.scrollTop || 0; render();
  const p = view.querySelector('.pad'); if (p) p.scrollTop = y;
  const el = sel && view.querySelector(sel);
  if (el) { el.focus({ preventScroll: true }); if (el.matches('.on')) pick(el); }
}
addEventListener('popstate', (e) => { const from = S.at; run++; S.at = inside(e.state?.at || 'login'); if (S.at === 'test') S.at = 'intro'; editing = ''; save(); show(from); });
addEventListener('pointerdown', unlock, { once: true });
$('#back').onclick = () => { if (editing) { const to = editing; editing = ''; go(to, true); } else if (S.at === 'kind') go('login', true); else { const i = ORDER.indexOf(S.at); go(S.at === 'minutes' ? 'intro' : S.at === 'you' && S.off ? 'when' : ORDER[i - 1] === 'test' ? 'intro' : ORDER[i - 1], true); } };

const acts = {
  lang() { S.lang = S.lang === 'ko' ? 'en' : 'ko'; redraw('[data-a=lang]'); },
  kakao() { S.provider = 'kakao'; go(S.ready ? 'home' : 'kind'); },
  google() { S.provider = 'google'; go(S.ready ? 'home' : 'kind'); },
  apple() { S.provider = 'apple'; go(S.ready ? 'home' : 'kind'); },
  next() {
    const n = ORDER[ORDER.indexOf(S.at) + 1];
    if (S.at === 'when') S.off = false;
    if (editing && S.at !== 'intro' && !(S.at === 'when' && !S.alarm)) { const to = editing; editing = ''; go(to); } else go(n);
  },
  silent() { S.off = true; const to = editing || 'you'; editing = ''; go(to); },
  own() { S.own = true; if ([1, 3, 5].includes(S.minutes)) S.minutes = 10; redraw('[data-a=own]'); view.querySelector('.count').scrollIntoView({ block: 'end' }); },
  less() { S.minutes = Math.max(1, S.minutes - 1); redraw('[data-a=less]'); roll(view.querySelector('.count b'), -1); },
  more() { S.minutes = Math.min(60, S.minutes + 1); redraw('[data-a=more]'); roll(view.querySelector('.count b'), 1); },
  play() { go('play', S.at === 'win'); },
  // 세 판 넘게 했으면 그만해도 오늘 한 것으로 친다
  async quit() { const me = run; const r = await view.querySelector('.play').askQuit?.(); if (!r || me !== run) return; if (r.rounds >= 3) finish(r); else acts.leave(); },
  home() { S.ready = true; go('home', true); },
  games() { go('games'); },
  scratch() { place(1); go('minutes'); },
  after() { go(toAsk() || 'home', true); },
  leave() { go(S.from === 'games' ? 'games' : 'home', true); },
  me() { go('me', true); },
  toggle() { S.off = !S.off; S.alarm ||= 'nudge'; redraw('[data-a=toggle]'); },
  logout() { S.provider = ''; go('login', true); },
  none() {},
};
// 로그인: 카드 한 장이 뒤집히며 다른 그림이 된다. 눌러도 뒤집힌다.
async function swap(t) {
  if (t.classList.contains('down')) return;
  t.classList.add('down'); await wait(620);
  const used = [...view.querySelectorAll('.board .tile')].map((n) => n.dataset.v);
  const left = ITEMS.filter((v) => !used.includes(v)); const v = left[Math.floor(Math.random() * left.length)];
  if (v) { t.dataset.v = v; t.querySelector('.front').innerHTML = img(v); }
  t.classList.remove('down');
}
// 안내: 세 장이 뒤집혔다가 한 장이 빠져서 돌아온다. 설명 대신 규칙을 보여준다.
async function vanish(box) {
  const mid = box.children[1].querySelector('.front'); const full = mid.innerHTML;
  const turn = async (fn) => { box.classList.add('shut'); await wait(800); fn(); box.classList.remove('shut'); };
  while (box.isConnected) {
    await wait(1500); if (!box.isConnected) return;
    await turn(() => { mid.classList.add('gone'); mid.innerHTML = '<b>?</b>'; });
    await wait(2000); if (!box.isConnected) return;
    await turn(() => { mid.classList.remove('gone'); mid.innerHTML = full; });
  }
}
async function demo() {
  const trio = view.querySelector('.trio'); const board = view.querySelector('.board');
  if (calm.matches) { if (trio) { const m = trio.children[1].querySelector('.front'); m.classList.add('gone'); m.innerHTML = '<b>?</b>'; } return; }
  if (trio) vanish(trio);
  while (board) { await wait(2000); if (!board.isConnected) return; swap(board.children[0]); }
}
view.addEventListener('click', (e) => {
  const t = e.target.closest('.board .tile'); if (t) { sfx.flip(); buzz(); return swap(t); }
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset; if (b.closest('.play') && !d.a) return; // 게임 안의 버튼은 play.js가 맡는다
  buzz();
  if (d.o === undefined && d.a !== 'none') (d.a === 'next' ? sfx.next : d.alarm ? sfx[d.alarm] : sfx.tap)();
  if (d.a) acts[d.a]();
  else if (d.kind) { S.kind = S.kind.includes(d.kind) ? S.kind.filter((k) => k !== d.kind) : [...S.kind, d.kind]; redraw(`[data-kind=${d.kind}]`); }
  else if (d.min) { S.minutes = +d.min; S.own = false; redraw(`[data-min="${d.min}"]`); }
  else if (d.when) { S.when = d.when; if (TIMES[d.when]) { S.time = TIMES[d.when]; S.days = [1, 1, 1, 1, 1, 1, 1]; } redraw(`[data-when=${d.when}]`); if (d.when === 'own') view.querySelector('.days').scrollIntoView({ block: 'end' }); }
  else if (d.day) { const i = +d.day; if (!(S.days[i] && S.days.filter(Boolean).length === 1)) S.days[i] = S.days[i] ? 0 : 1; redraw(`[data-day="${i}"]`); }
  else if (d.alarm) { const was = S.alarm; S.alarm = d.alarm; redraw(`[data-alarm=${d.alarm}]`); if (was !== d.alarm) land(view.querySelector('.scene')); }
  else if (d.age) { S.age = S.age === +d.age ? -1 : +d.age; redraw(`[data-age="${d.age}"]`); }
  else if (d.gender) { S.gender = S.gender === d.gender ? '' : d.gender; redraw(`[data-gender=${d.gender}]`); }
  else if (d.edit) { editing = S.at; go(d.edit); }
  else if (d.game) { from0 = b.getBoundingClientRect(); S.game = d.game; S.run = 0; S.from = S.at; sfx.next(); go('game'); }
  else if (d.node) openNode(+d.node, b.querySelector('.disc'));
  else if (d.ask) { from0 = b.getBoundingClientRect(); S.asked = dayKey(new Date()); go(d.ask); }
  else if (d.yes || d.later) answer(d.yes || d.later, !!d.yes);
  else if (d.now !== undefined) openNode(S.stage, b);
});
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.tab !== S.at) { buzz(); sfx.tap(); go(b.dataset.tab); } });
view.addEventListener('change', (e) => { if (e.target.id === 'time' && e.target.value) { S.time = e.target.value; save(); } });

if (S.at === 'test') S.at = 'intro';
history.replaceState({ at: S.at }, '');
paint(S.color, S.mode);
render(); enter(view, 1);

/* 검토용 패널. PC에서는 펼쳐져 있고, 접으면 접은 채로 기억한다. 정식 출시 때는 이 아래를 지운다 */
panel({
  screens: ORDER,
  state: () => S,
  jump(at) {
    editing = ''; const main = [...MAIN, 'game', 'play', ...AFTER].includes(at); if (at === 'win' && !S.last.n) S.last = { right: 8, stars: 2, n: 2, up: false };
    if ((main || at === 'done') && !S.off) S.alarm ||= 'ring';
    if (main) { S.ready = true; S.provider ||= T.signs[0]; }
    go(at);
  },
  set(k, v) { S[k] = v; save(); if (k === 'lang') redraw(); else paint(S.color, S.mode); },
  reset() { const { lang, color, mode } = S; editing = ''; S = { ...fresh(), lang, color, mode }; go('login'); },
});
