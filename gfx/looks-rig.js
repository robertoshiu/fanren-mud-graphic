// 要角剪影共用骨架：精簡路徑、臉與髮、手臂衣袖、下裳與靴。座標規則同 figures.js。
import { lerp, mix } from './util.js';
import { body, rim } from './brush.js';

export const TAU = Math.PI * 2;

// 精簡路徑：首項為起點；之後 2 個數是直線、4 個數是二次曲線、6 個數是三次曲線
export const trace = (pts) => (c) => {
  c.moveTo(...pts[0]);
  for (const q of pts.slice(1)) c[q.length === 2 ? 'lineTo' : q.length === 4 ? 'quadraticCurveTo' : 'bezierCurveTo'](...q);
};
// 墨色塊面（漸層＋閉合）
export const ink = (ctx, C, pts, h) => body(ctx, C, (c) => { trace(pts)(c); c.closePath(); }, h);
export const edge = (ctx, C, pts, w) => rim(ctx, C, trace(pts), w);
export const fill = (ctx, color, pts) => { ctx.beginPath(); trace(pts)(ctx); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); };
export const line = (ctx, color, w, pts) => {
  ctx.beginPath(); trace(pts)(ctx); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke();
};
export const oval = (ctx, color, x, y, rx, ry = rx, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fillStyle = color; ctx.fill(); };
// 換一套漸層色：淺色衣料或後方的暗面
export const tint = (C, light, base = light, dark = base) => ({ ...C, light, fill: base, dark });
export const back = (C) => tint(C, C.fill, C.dark);
export const pale = (C, k = 0) => tint(C, C.steel, mix(C.steel, C.wash, 0.22 + k), mix(C.steel, C.fill, 0.38 + k));

// 姿態換算：cr 蹲伏下沉、st 步幅、sway 隨時間輕擺（t 為 0 時靜止）。前傾以斜切表現，腳底不動
export function stance(ctx, p, o, lean = 0.9) {
  ctx.transform(1, 0, -p.lean * lean, 1, 0, 0);
  const t = o.t || 0;
  return { cr: p.crouch * 9, st: p.step * 15, sway: (k, a = 2) => Math.sin(t * 0.0022 + k) * a };
}

// 臉與短髮；頭飾與髮型由 under（臉後）與 over（臉前）回呼以頭部中心為原點加畫
export function head(ctx, C, p, x, y, { under, over, hair = C.hair } = {}) {
  ctx.save();
  ctx.translate(x + p.head * 3, y); ctx.rotate(p.head * 0.35);
  under?.();
  ctx.fillStyle = C.fill; ctx.fillRect(-3, 2, 6, 8);
  oval(ctx, C.skin, 1.2, -2, 6.2, 7.4);
  fill(ctx, hair, [[5.8, -6.4], [3, -12.8, -3, -10.8], [-9.5, -7, -7.4, 3], [-6, 6, -3.6, 4], [-3.4, -4.6, 5.8, -6.4]]);
  over?.();
  ctx.restore();
}

// 手臂與衣袖，回傳手的位置。drop 袖口垂幅、len 臂長、up 舉高量
export function arm(ctx, C, p, sx, sy, { len = 25, drop = 14, width = 5, lift = 0, hand = true, K = C } = {}) {
  const a = lerp(1.32, -0.06, p.arm) - lift;
  const cx = Math.cos(a), cy = Math.sin(a);
  const hx = sx + cx * len, hy = sy + cy * len;
  ink(ctx, K, [[sx - 2, sy - width], [hx + cy * 3, hy - cx * 3], [hx - cy * 4, hy + cx * 4],
    [hx - cx * 4 - cy * drop * 0.4, hy + drop, hx - cx * 9, hy - cy * 9 + drop],
    [sx + 2, sy + drop * 0.8 + 3, sx - 5, sy + 8]]);
  edge(ctx, C, [[sx - 2, sy - width], [hx + cy * 3, hy - cx * 3]]);
  if (hand) oval(ctx, C.skin, hx, hy, 2.8);
  return { x: hx, y: hy, a };
}

// 褲腿與靴：top 為腰下起點高度
export function legs(ctx, C, p, st, top = -36, w = 4) {
  for (const [d, K] of [[-1, back(C)], [1, C]]) {
    const x = d * (5 + st * 0.7);
    ink(ctx, K, [[d * 2 - w, top], [x - w, -4], [x - w, 0], [x + w + 4, 0], [x + w, -5], [d * 2 + w + 1, top]]);
  }
}
