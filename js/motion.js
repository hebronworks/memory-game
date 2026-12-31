// 스프링으로 움직이는 모션. transform과 opacity만 써서 느린 휴대폰에서도 부드럽다.
// 기기에서 '동작 줄이기'를 켜면 모두 멈춘다.
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

// 실제 용수철을 계산해 CSS linear() 곡선으로 바꾼다
function spring(k, c) {
  const pts = []; let x = 0; let v = 0; const dt = 1 / 240; let t = 0; let rest = 0;
  while (t < 1.6 && rest < 12) {
    if (Math.round(t * 240) % 6 === 0) pts.push(+x.toFixed(4));
    v += (k * (1 - x) - c * v) * dt; x += v * dt; t += dt;
    rest = Math.abs(1 - x) < 0.002 && Math.abs(v) < 0.02 ? rest + 1 : 0;
  }
  return { easing: `linear(${pts.join(',')},1)`, duration: t * 1000, fallback: 'cubic-bezier(.3,1.35,.5,1)' };
}
export const SOFT = spring(260, 26);   // 화면, 카드: 거의 튕기지 않음
export const POP = spring(420, 17);    // 고른 것, 숫자: 통 튀는 느낌
export const JELLY = spring(300, 10);  // 큰 그림, 아이콘: 말랑하게 출렁

export function move(el, frames, s = SOFT, o = {}) {
  if (!el || calm.matches) return null;
  const opt = { duration: s.duration, easing: s.easing, fill: 'backwards', ...o };
  try { return el.animate(frames, opt); } catch { return el.animate(frames, { ...opt, easing: s.fallback, duration: 420 }); }
}

// 화면 전환: 이전 화면은 밀려나고, 새 화면은 위에서부터 차례로 따라 들어온다
export function leave(view, dir) {
  const old = view.firstElementChild;
  if (!old || calm.matches) return;
  const g = old.cloneNode(true);
  g.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  const a = old.getBoundingClientRect(); const p = view.parentElement; const b = p.getBoundingClientRect();
  Object.assign(g.style, { position: 'absolute', left: `${a.left - b.left}px`, top: `${a.top - b.top}px`, width: `${a.width}px`, height: `${a.height}px`, pointerEvents: 'none', margin: 0 });
  g.inert = true; g.setAttribute('aria-hidden', 'true');
  p.append(g);
  g.scrollTop = old.scrollTop;
  g.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${dir * -48}px)` }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished.finally(() => g.remove());
}
export function enter(view, dir) {
  const pad = view.querySelector('.pad, .login');
  if (!pad) return;
  const list = [...pad.children].flatMap((n) => (n.matches('.stack, .grid') ? [...n.children] : n.matches('.bit, .hero, .scene, .lang, .art') ? [] : [n]));
  list.forEach((n, i) => move(n, [{ opacity: 0, transform: `translateX(${dir * 44}px)` }, { opacity: 1, transform: 'none' }], SOFT, { delay: 60 + Math.min(i, 8) * 42 }));
  land(pad.querySelector('.hero, .scene, .stage'));
  deal(pad.querySelectorAll('.week li'));
  deal(pad.querySelectorAll('.board .tile'));
}

// 위에서 떨어져 말랑하게 자리 잡는다
export const land = (el) => move(el, [
  { transform: 'translateY(-46px) scale(.9, 1.08)', opacity: 0 },
  { transform: 'none', opacity: 1 },
], JELLY, { delay: 40 });

/* 고르기, 숫자 */
export const pick = (el) => {
  if (!el) return;
  move(el, [{ transform: 'scale(.93)' }, { transform: 'none' }], POP);
  move(el.querySelector('.tick'), [{ transform: 'scale(0) rotate(-60deg)' }, { transform: 'none' }], POP);
  el.querySelectorAll(':scope > img, .ring').forEach((n, i) => move(n, [{ transform: 'translateY(9px) rotate(-14deg)' }, { transform: 'none' }], JELLY, { delay: i * 45 }));
};
export const roll = (el, dir) => move(el, [{ transform: `translateY(${dir * 22}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], POP);
export const deal = (nodes) => [...nodes].forEach((n, i) => move(n, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], POP, { delay: i * 32 }));
export function countUp(el, to, text, onTick) {
  if (!el) return;
  el.setAttribute('aria-label', text(to));
  if (calm.matches || to < 2) { move(el, [{ transform: 'scale(.6)' }, { transform: 'none' }], JELLY); return; }
  let n = 1; el.textContent = text(n); onTick(n);
  const step = () => {
    if (!el.isConnected) return;
    n += 1; el.textContent = text(n); onTick(n);
    if (n < to) setTimeout(step, 70 + n * 14);
    else move(el, [{ transform: 'scale(1.35)' }, { transform: 'none' }], JELLY);
  };
  setTimeout(step, 420);
}
export const buzz = () => { try { navigator.vibrate?.(8); } catch { /* 진동 없는 기기 */ } };

// 누른 카드가 그 자리에서 화면 가득 커진다
export function grow(view, old, a) {
  const el = view.firstElementChild; const b = el.getBoundingClientRect();
  if (calm.matches) return;
  Object.assign(old.style, { position: 'absolute', inset: 0, zIndex: -1 }); // 커지는 동안 뒤에 홈을 남겨 둔다
  const y = old.scrollTop; old.inert = true; old.setAttribute('aria-hidden', 'true'); view.append(old); old.scrollTop = y;
  setTimeout(() => old.remove(), 650);
  move(el, [{ clipPath: `inset(${Math.max(0, a.top - b.top)}px ${b.right - a.right}px ${Math.max(0, b.bottom - a.bottom)}px ${a.left - b.left}px round 30px)` }, { clipPath: 'inset(0 0 0 0 round 0px)' }], SOFT);
  [...el.querySelectorAll('.mid > *, .foot')].forEach((n, i) => move(n, [{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], SOFT, { delay: 130 + i * 55 }));
}

export const shake = (el) => move(el, [0, -9, 9, -6, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320, easing: 'ease-out' });
