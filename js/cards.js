import { img } from './art.js';

/* 카드: 이 앱의 얼굴. 로그인, 안내, 레벨 테스트, 게임에 모두 같은 카드를 쓴다 */
const cols = (n) => (n <= 4 ? 2 : n <= 9 ? 3 : 4);
export const face = (v) => (typeof v === 'number' ? `<b>${v}</b>` : v ? img(v) : '');
export const tile = (v, i = 0, n = 9) => `<div class="tile" data-v="${v ?? ''}" style="--i:${(i / n).toFixed(2)}"><div class="flip"><div class="front ${v || v === 0 ? '' : 'gone'}">${face(v)}</div><div class="back"></div></div></div>`;
export const shelf = (list, n = list.length) => `<div class="things" style="grid-template-columns:repeat(${cols(n)},1fr);grid-template-rows:repeat(${Math.ceil(n / cols(n))},1fr)">${list.map((v, i) => tile(v, i, n)).join('')}</div>`;
