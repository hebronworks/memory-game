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
export const sfx = {
  tap: () => tone(660, { len: 0.07, vol: 0.08 }),
  next: () => { tone(523); tone(784, { wait: 0.07, len: 0.18 }); },
  meow: () => { tone(700, { type: 'sawtooth', len: 0.16, to: 1050, vol: 0.035 }); tone(1050, { type: 'sawtooth', len: 0.24, to: 520, vol: 0.035, wait: 0.15 }); },
  ring: () => [0, 0.16, 0.32].forEach((w) => tone(988, { wait: w, len: 0.14 })),
  nudge: () => tone(784, { len: 0.35 }),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { wait: i * 0.1, len: 0.28 })),
};
