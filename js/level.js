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
