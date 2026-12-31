// 검토용 조작 패널: 화면 이동, 강조 색, 언어, 밝기.
import { COLORS } from './color.js';

const NAMES = { login: '로그인', kind: '운동 종류', intro: '테스트 안내', test: '레벨 테스트', level: '테스트 결과', minutes: '운동 시간', when: '알림 시간', alarm: '알림 방식', you: '나이·성별', done: '완료', home: '홈(레벨 길)', games: '다른 운동', bell: '알림', me: '내 정보', game: '운동 준비', play: '기억 운동', win: '운동 마침', walk: '걷기 질문', talk: '안부 질문', day: '하루 마침' };

export function panel(app) {
  const el = document.createElement('aside');
  el.id = 'panel';
  el.innerHTML = `<button id="panel-open" aria-expanded="false" aria-controls="panel-body" aria-label="패널 펼치기">‹</button><div id="panel-body"></div>`;
  document.body.append(el);
  const open = el.querySelector('#panel-open');
  const body = el.querySelector('#panel-body');
  const wide = matchMedia('(min-width: 800px) and (min-height: 501px)'); // css/app.css의 PC 조건과 같다
  const KEY = 'dotorio-panel';
  const show = (v) => { el.classList.toggle('open', v); open.setAttribute('aria-expanded', v); };
  const keep = (v) => { show(v); if (wide.matches) try { localStorage.setItem(KEY, v ? 'open' : 'folded'); } catch { /* 저장 없이 진행 */ } };
  const start = () => { let v = ''; try { v = localStorage.getItem(KEY); } catch { /* 저장이 막힌 브라우저 */ } show(wide.matches && v !== 'folded'); };
  wide.addEventListener('change', start); start();
  const draw = () => {
    const s = app.state();
    const seg = (k, list) => `<div class="seg">${list.map(([v, n]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${s[k] === v}">${n}</button>`).join('')}</div>`;
    body.innerHTML = `<button class="fold" data-fold>패널 접기<span aria-hidden="true">›</span></button><h2>화면</h2><nav>${app.screens.map((id, i) => `<button data-go="${id}" ${s.at === id ? 'aria-current="true"' : ''}><span>${i + 1}</span>${NAMES[id]}</button>`).join('')}</nav>
      <h2>강조 색</h2><div class="dots-c">${COLORS.map(([c, n]) => `<button data-k="color" data-v="${c}" style="--d:${c}" aria-label="${n}" title="${n}" aria-pressed="${s.color === c}"></button>`).join('')}<label title="직접 고르기"><input type="color" id="own-color" value="${s.color}" aria-label="색 직접 고르기"></label></div>
      <h2>언어</h2>${seg('lang', [['ko', '한국어'], ['en', 'English']])}<h2>밝기</h2>${seg('mode', [['', '자동'], ['light', '밝게'], ['dark', '어둡게']])}
      <button class="reset" data-reset>처음부터 다시</button><p class="memo">테스트 버전이라 로그인 버튼을 눌러도 계정은 만들어지지 않고, 알림도 울리지 않아요. 기억 운동은 실제로 할 수 있어요.</p>`;
  };
  open.onclick = () => { keep(true); body.querySelector('.fold').focus(); };
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('fold' in b.dataset) { keep(false); open.focus(); return; }
    const close = () => { if (!wide.matches) show(false); }; // 휴대폰에서는 패널이 화면을 가리므로 고르면 닫는다
    if (b.dataset.go) { app.jump(b.dataset.go); close(); } else if (b.dataset.k) app.set(b.dataset.k, b.dataset.v); else { app.reset(); close(); }
    draw();
  });
  body.addEventListener('input', (e) => { if (e.target.id === 'own-color') app.set('color', e.target.value); });
  body.addEventListener('change', draw);
  addEventListener('screen', () => queueMicrotask(draw));
  draw();
}
