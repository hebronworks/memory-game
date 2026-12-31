// 짧은 효과음. 음원 파일 없이 코드로 만든다.
let ctx = null;
export function unlock() {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}
function tone(f, { len = 0.12, type = 'triangle', vol = 0.14, wait = 0, to = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + wait;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}
// 소리 따라 하기의 여섯 음. 어떤 순서로 눌러도 어울린다
export const NOTES = [262, 330, 392, 523, 659, 784];
export const note = (i, len = 0.45) => { const f = NOTES[i % 6]; tone(f, { len, vol: 0.24 }); tone(f * 2, { len: len * 0.7, vol: 0.06, type: 'sine' }); };
export const sfx = {
  yes: () => { tone(659, { len: 0.12 }); tone(988, { wait: 0.09, len: 0.26 }); },
  oops: () => tone(330, { len: 0.22, vol: 0.09, type: 'sine' }),
  tap: () => tone(660, { len: 0.07, vol: 0.08 }),
  count: (n) => tone(420 + n * 55, { len: 0.06, vol: 0.07 }),
  next: () => { tone(523); tone(784, { wait: 0.07, len: 0.18 }); },
  flip: () => [0, 0.06, 0.12].forEach((w, i) => tone(300 + i * 60, { to: 520 + i * 60, wait: w, len: 0.07, vol: 0.08 })),
  ring: () => [0, 0.16, 0.32].forEach((w) => tone(988, { wait: w, len: 0.14 })),
  nudge: () => tone(784, { len: 0.35 }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { wait: i * 0.1, len: 0.28 })),
};
