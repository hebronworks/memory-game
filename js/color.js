// 강조 색 하나로 버튼, 그림자, 옅은 배경을 모두 만든다.
export const COLORS = [['#6741d9', '포도'], ['#cc4208', '감'], ['#2b7a3e', '숲'], ['#0b7285', '바다'], ['#c2255c', '딸기'], ['#ffc419', '햇살'], ['#1c66d6', '하늘']];

const light = (hex) => {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
// 글자는 흰색과 짙은 갈색 중 더 잘 읽히는 쪽
export const onColor = (hex) => (1.05 / (light(hex) + 0.05) >= 4.5 ? '#ffffff' : '#2b1a10');

// 흰 바탕 위 글자로도 읽히도록 4.5:1이 될 때까지 어둡게
const inkOf = (hex) => {
  let k = 0.82; let out;
  do { out = `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`; k -= 0.06; } while (1.05 / (light(out) + 0.05) < 5.5 && k > 0);
  return out;
};

export function paint(color, mode) {
  const r = document.documentElement;
  r.style.setProperty('--c', color);
  r.style.setProperty('--on', onColor(color));
  r.style.setProperty('--ink-c', inkOf(color));
  r.style.colorScheme = mode || '';
  document.querySelector('meta[name=theme-color]').content = color;
}
