// 검토용 조작 패널: 화면 이동, 강조 색, 언어, 밝기.
import { COLORS } from './color.js';

const NAMES = { login: '로그인', kind: '게임 고르기', intro: '테스트 안내', test: '레벨 테스트', level: '테스트 결과', minutes: '훈련 시간', when: '알림 시간', alarm: '알림 방식', you: '나이·성별', done: '완료', home: '홈', games: '다른 게임', bell: '알림', me: '내 정보', game: '게임 준비', play: '게임', win: '게임 결과' };

export function panel(app) {
  const el = document.createElement('aside');
  el.id = 'panel';
  el.innerHTML = `<button id="panel-open" aria-expanded="false" aria-controls="panel-body" aria-label="화면 조작 패널">‹</button><div id="panel-body"></div>`;
  document.body.append(el);
  const open = el.querySelector('#panel-open');
  const body = el.querySelector('#panel-body');
  const show = (v) => { el.classList.toggle('open', v); open.setAttribute('aria-expanded', v); open.textContent = v ? '›' : '‹'; };
  const draw = () => {
    const s = app.state();
    const seg = (k, list) => `<div class="seg">${list.map(([v, n]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${s[k] === v}">${n}</button>`).join('')}</div>`;
    body.innerHTML = `<h2>화면</h2><nav>${app.screens.map((id, i) => `<button data-go="${id}" ${s.at === id ? 'aria-current="true"' : ''}><span>${i + 1}</span>${NAMES[id]}</button>`).join('')}</nav>
      <h2>강조 색</h2><div class="dots-c">${COLORS.map(([c, n]) => `<button data-k="color" data-v="${c}" style="--d:${c}" aria-label="${n}" title="${n}" aria-pressed="${s.color === c}"></button>`).join('')}<label title="직접 고르기"><input type="color" id="own-color" value="${s.color}" aria-label="색 직접 고르기"></label></div>
      <h2>언어</h2>${seg('lang', [['ko', '한국어'], ['en', 'English']])}<h2>밝기</h2>${seg('mode', [['', '자동'], ['light', '밝게'], ['dark', '어둡게']])}
      <button class="reset" data-reset>처음부터 다시</button><p class="memo">테스트 버전이라 로그인 버튼을 눌러도 계정은 만들어지지 않고, 알림도 울리지 않아요. 게임은 실제로 할 수 있어요.</p>`;
  };
  open.onclick = () => show(!el.classList.contains('open'));
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) { app.jump(b.dataset.go); show(false); } else if (b.dataset.k) app.set(b.dataset.k, b.dataset.v); else { app.reset(); show(false); }
    draw();
  });
  body.addEventListener('input', (e) => { if (e.target.id === 'own-color') app.set('color', e.target.value); });
  body.addEventListener('change', draw);
  addEventListener('screen', () => queueMicrotask(draw));
  draw();
}
