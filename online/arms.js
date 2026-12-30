// 主角拿兵器：身體、兵器、手指三層合成一張，之後就和其他原畫一樣打光、彎折、拉伸。
// 身體圖上沒有劍（art/tools/disarm.py），握點與方向在 grip.gen.js，兵器圖集在 arms.gen.js。
import { CAST } from './catalog.js';
import { PACK } from './cast.pack.js';
import { GRIP } from './grip.gen.js';
import { ARMS, ZOOM } from './arms.gen.js';

// 衣服染色，和 dye.js 同一套算式：一般避開膚色；大幅改色（青袍）只染靛藍布料
const lin = (v) => (v / 255) ** 2.2, step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function tintOf(dye) {
  const strong = Math.max(...dye) > 1.4;
  return (p, i) => { const r = lin(p[i]), b = lin(p[i + 2]), k = strong ? step(1.12, 1.35, (b + 0.004) / (r + 0.004)) : 1 - step(0.06, 0.20, r - b) * step(0.35, 0.60, r); for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, p[i + j] * (1 + (dye[j] - 1) * k) ** (1 / 2.2)); };
}
const SETS = new Map(); // 組合代號 → { body, dye, look, tint }
export const armed = (id) => SETS.get(id) || null;
// 兵器在這個姿勢的位置：仿射矩陣 [a, b, c, d, e, f]（圖集像素 → 姿勢圖像素）與圖層
function place(body, pose, look) {
  const g = GRIP[body]?.[pose], A = ARMS[look]; if (!g || !A) return []; const k = g.u / ZOOM, [, , w, h] = A.box, [ax, ay] = A.at, [dx, dy] = g.to;
  const put = (x, y, ux, uy, flip, layer) => { const f = flip ? -1 : 1; return { m: [ux * k, uy * k, -uy * k * f, ux * k * f, x - (ux * ax - uy * ay * f) * k, y - (uy * ax + ux * ay * f) * k], w, h, layer }; };
  if (A.way === 'fist') return g.fist.map(([x, y, ux, uy]) => put(x, y, ux, uy, ux < -0.2, 'top'));
  if (A.way === 'hover') return pose === 'down' ? [] : [put(g.at[0] + dx * 70 * g.u, g.at[1] + (Math.min(0.1, dy) * 70 - 18) * g.u, 1, 0, false, g.in === 'back' ? 'back' : 'top')];
  const layer = { front: 'front', back: 'back', float: 'top', lay: 'top' }[g.in]; if (A.way === 'up' && pose !== 'down') return [put(g.at[0], g.at[1], 1, 0, false, pose === 'guard' ? 'back' : layer)]; // 格擋時手在臉前，旗子放到身後才不會遮臉
  if (A.way === 'up') return [put(g.at[0], g.at[1], -dy, dx, false, layer)]; // 倒地時旗桿順著地面
  return [put(g.at[0], g.at[1], dx, dy, dx < 0, layer)];
}
// 放得下兵器的畫布：往外加的邊
function frame(body, pose, list) {
  const [, , w, h] = PACK[body][pose]; let x0 = 0, y0 = 0, x1 = w, y1 = h;
  for (const { m, w: iw, h: ih } of list) for (const [u, v] of [[0, 0], [iw, 0], [0, ih], [iw, ih]]) { const x = m[0] * u + m[2] * v + m[4], y = m[1] * u + m[3] * v + m[5]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (pose === 'idle') { y0 = 0; y1 = h; } // 站姿的高度就是身高，頭像與立繪都靠它
  x0 = Math.floor(x0); y0 = Math.floor(y0); return { ox: -x0, oy: -y0, W: Math.ceil(x1) - x0, H: Math.ceil(y1) - y0, w, h };
}
// 登記一種組合，回傳代號；同樣的組合只登記一次
export function outfit({ id: body, dye = null }, arm) {
  const [look, tint = null] = arm || []; if (!GRIP[body] || (look && !ARMS[look])) return body; if (!look && !dye) return body;
  const id = [body, look || 'bare', dye || '', tint || ''].join('~').replaceAll('.', '_'); if (SETS.has(id)) return id;
  const B = CAST[body], poses = {}; let face = B.face;
  for (const p of Object.keys(B.poses)) { const F = frame(body, p, look ? place(body, p, look) : []), c = B.poses[p], k = c.h / F.h, under = F.H - F.h - F.oy; poses[p] = { h: c.h * F.H / F.h, foot: (c.foot * F.w + F.ox) / F.W, shadow: c.shadow, lift: c.lift - under * k }; if (p === 'idle') face = [(B.face[0] * F.h + F.ox) / F.H, B.face[1], B.face[2]]; }
  CAST[id] = { ...B, face, poses }; SETS.set(id, { body, dye, look: look || null, tint }); return id;
}

let sheet = null; const atlas = (base) => (sheet ??= (async () => { const i = new Image(); i.src = `${base}arms.webp`; await i.decode(); return i; })().catch((e) => { sheet = null; throw e; }));
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
const bitmap = (d, w, h) => createImageBitmap(new ImageData(d, w, h), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const rest = () => new Promise((r) => { setTimeout(r, 0); });
// 組出一個姿勢的顏色與法線。img 是整張人物圖
export async function compose(id, pose, img, base) {
  const S = SETS.get(id), list = S.look ? place(S.body, pose, S.look) : [], F = frame(S.body, pose, list), [x, ny, w, h] = PACK[S.body][pose], { W, H, ox, oy } = F, sprites = list.length ? await atlas(base) : null; await rest();
  const a = canvas(W, H), b = canvas(W, H); a.drawImage(img, x, 0, w, h, ox, oy, w, h); b.drawImage(img, x, ny, w, h, ox, oy, w, h); const C = a.getImageData(0, 0, W, H).data, N = b.getImageData(0, 0, W, H).data;
  if (S.dye) { const f = tintOf(S.dye); for (let i = 0; i < C.length; i += 4) if (C[i + 3]) f(C, i); }
  const [bx, by, bw, bh] = S.look ? ARMS[S.look].box : [];
  for (const { m, layer } of list) {
    const c = canvas(W, H); c.imageSmoothingQuality = 'high'; c.setTransform(m[0], m[1], m[2], m[3], m[4] + ox, m[5] + oy); c.drawImage(sprites, bx, by, bw, bh, 0, 0, bw, bh); const I = c.getImageData(0, 0, W, H).data, T = S.tint ? S.tint.map((v) => v ** (1 / 2.2)) : null; // 染色的倍率和人物相同，算在線性光
    const kx = m[2], ky = m[3], len = Math.hypot(kx, ky) || 1, half = (bh * len) / 2, mx = m[0] * bw / 2 + m[2] * bh / 2 + m[4] + ox, my = m[1] * bw / 2 + m[3] * bh / 2 + m[5] + oy, nx = kx / len, nyy = ky / len;
    for (let i = 0, p = 0; i < I.length; i += 4, p++) {
      const wa = I[i + 3] / 255; if (!wa) continue; if (layer === 'front' && N[i + 3] === 254) continue; // 手指蓋在握把上
      const ba = C[i + 3] / 255, over = layer === 'back' ? wa * (1 - ba) : wa, keep = layer === 'back' ? ba : ba * (1 - wa), out = over + keep; if (!over) continue;
      const q = Math.max(-1, Math.min(1, (((p % W) - mx) * nx + (((p / W) | 0) - my) * nyy) / half)) * 0.55; // 兵器當成略圓的條狀物打光
      for (let j = 0; j < 3; j++) { C[i + j] = (Math.min(255, I[i + j] * (T ? T[j] : 1)) * over + C[i + j] * keep) / out; N[i + j] = ((j === 0 ? 128 + nx * q * 127 : j === 1 ? 128 - nyy * q * 127 : 236) * over + N[i + j] * keep) / out; } C[i + 3] = out * 255;
    }
  }
  // 透明處補上鄰近的顏色，縮小顯示時邊緣才不會發黑
  const D = [-4, 4, -4 * W, 4 * W, -8, 8, -8 * W, 8 * W]; for (let i = 0; i < C.length; i += 4) { if (C[i + 3]) { N[i + 3] = 255; continue; } for (const d of D) if (C[i + d + 3]) { C[i] = C[i + d]; C[i + 1] = C[i + d + 1]; C[i + 2] = C[i + d + 2]; break; } N[i] = N[i + 1] = 128; N[i + 2] = N[i + 3] = 255; }
  return Promise.all([bitmap(C, W, H), bitmap(N, W, H)]);
}
