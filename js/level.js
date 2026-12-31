// 시작 레벨 찾기. 화면과 무관한 계산만 모아 따로 테스트한다.
export const MAX = 10;
export const START = 4;          // 조금 쉬운 문제부터
export const STEPS = [3, 2, 1, 1]; // 네 문제, 갈수록 촘촘하게

const clamp = (v) => Math.max(1, Math.min(MAX, v));
// i번째 문제의 결과로 다음 레벨을 정한다. "모르겠어요"는 틀린 것과 같다.
export const nextLevel = (level, right, i) => clamp(level + (right ? STEPS[i] : -STEPS[i]));

const shuffle = (a, r) => a.map((v) => [r(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

// 고양이가 하나를 가져가는 문제. 보기에는 선반에 없는 것만 나와서 정답이 하나뿐이다.
export function makeRound(level, kind, items, r = Math.random) {
  const n = level + 2;
  const pool = kind === 'num' ? shuffle([...Array(90)].map((_, i) => i + 10), r).slice(0, n + 3) : shuffle(items, r).slice(0, n + 3);
  const shelf = pool.slice(0, n);
  const taken = shelf[Math.floor(r() * n)];
  const mixed = level >= 5; // 5레벨부터는 자리도 뒤섞는다
  const after = mixed ? shuffle(shelf.filter((x) => x !== taken), r) : shelf.map((x) => (x === taken ? null : x));
  return { shelf, taken, after, options: shuffle([taken, ...pool.slice(n)], r), seconds: 1.4 + n * 0.45 };
}

/* 게임 */
// 세 번 이어서 맞히면 한 단계 올리고, 틀리면 한 단계 내린다. 열에 여덟쯤 맞히는 자리에 머문다.
// 도움(다시 보기, 한 번 봐주기)을 받은 판은 단계를 바꾸지 않는다.
export function step({ level, streak }, right, helped = false) {
  if (!right) return { level: clamp(level - 1), streak: 0 };
  if (helped) return { level, streak };
  return streak + 1 >= 3 ? { level: clamp(level + 1), streak: 0 } : { level, streak: streak + 1 };
}
// 순서를 외우는 게임은 그림 고르기보다 어려워서 절반 레벨에서 시작한다
export const firstLevel = (kind, level) => (kind === 'path' || kind === 'beat' ? Math.ceil((level || 1) / 2) : level || 1);

// 고른 시간만큼의 문제 수. 한 문제에 20초쯤 걸린다. 시간으로 끊지 않아서 천천히 해도 손해가 없다
export const roundsFor = (minutes) => Math.max(3, Math.round(minutes * 3.2));

// 이웃한 칸으로만 이어지고 같은 칸을 두 번 지나지 않는 길
export function makePath(level, r = Math.random) {
  const size = level <= 3 ? 3 : level <= 7 ? 4 : 5; const len = level + 2;
  const near = (c) => { const x = c % size; const y = Math.floor(c / size); return [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < size && b < size).map(([a, b]) => b * size + a); };
  for (;;) {
    const path = [Math.floor(r() * size * size)];
    while (path.length < len) {
      const next = near(path.at(-1)).filter((c) => !path.includes(c));
      if (!next.length) break;
      path.push(next[Math.floor(r() * next.length)]);
    }
    if (path.length === len) return { size, path };
  }
}
// 같은 소리가 세 번 이어지지 않는 가락
export function makeTune(level, r = Math.random) {
  const pads = level <= 2 ? 3 : level <= 6 ? 4 : 6; const tune = [];
  while (tune.length < level + 1) { const n = Math.floor(r() * pads); if (!(tune.at(-1) === n && tune.at(-2) === n)) tune.push(n); }
  return { pads, tune };
}

/* 길: 레벨 10개, 레벨마다 다섯 단계. 단계 번호는 1부터 50까지 이어진다 */
export const STEPS_PER = 5;
export const LAST = MAX * STEPS_PER;
export const lvOf = (n) => Math.min(MAX, Math.ceil(n / STEPS_PER));
export const noOf = (n) => ((n - 1) % STEPS_PER) + 1; // 레벨 안에서 몇 번째 단계인지
export const firstOf = (level) => (level - 1) * STEPS_PER + 1;
// 앞의 네 단계는 네 가지 운동을 한 번씩(좋아하는 것부터), 다섯째는 좋아하는 운동으로 마무리한다
export function kindOf(n, liked, all) {
  const like = all.filter((k) => liked.includes(k)); const order = [...like, ...all.filter((k) => !like.includes(k))];
  return noOf(n) === STEPS_PER ? (like.length ? like : all)[(lvOf(n) - 1) % (like.length || all.length)] : order[noOf(n) - 1];
}
// 끝까지 하면 누구나 별 하나. 많이 맞힐수록 별이 늘어난다
export const starsOf = (right, rounds) => (right >= rounds * 0.9 ? 3 : right >= rounds * 0.6 ? 2 : 1);
