// 小工具：可重現的偽亂數、一維雜訊、顏色。畫面隨機一律用這裡的 rng，與遊戲亂數無關。
export function rng(seed) {
  let a = (Number(seed) || 1) >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.pick = (list) => list[Math.floor(f() * list.length)];
  return f;
}

// 平滑一維雜訊，回傳 0..1；x 每加 1 換一個節點
export function noise1(R, n = 64) {
  const v = Array.from({ length: n + 1 }, () => R());
  return (x) => {
    const t = ((x % n) + n) % n;
    const i = Math.floor(t);
    const f = t - i;
    const s = f * f * (3 - 2 * f);
    return v[i] * (1 - s) + v[i + 1] * s;
  };
}

// 離屏畫布：頁面裡用一般畫布，背景執行緒裡用 OffscreenCanvas
export function newCanvas(w, h) { if (typeof document === 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// 兩色混合，回傳 '#rrggbb'。人物每格要混上百次同樣的顏色，記住結果；滿了就清掉重來
const mixed = new Map();
export function mix(a, b, t) {
  const key = a + b + t;
  let c = mixed.get(key);
  if (c) return c;
  const [x, y] = [hex(a), hex(b)];
  c = `#${x.map((v, i) => Math.round(lerp(v, y[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join('')}`;
  if (mixed.size > 4000) mixed.clear();
  mixed.set(key, c);
  return c;
}
export function rgba(h, a) {
  const [r, g, b] = hex(h);
  return `rgba(${r},${g},${b},${a})`;
}

export const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  n.append(...kids.flat().filter((x) => x != null && x !== false));
  return n;
};
