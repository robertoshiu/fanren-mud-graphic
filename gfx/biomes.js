// 地貌：每種地貌畫中景與地面，地標（feature）畫在中景前。新增地貌時在 BIOMES 加一個函式即可。
// 函式簽名：(ctx, w, h, { P, R, noise, gy, glow }) ；gy 為地面高度，glow 為燈火強度（夜晚 1、白天 0.15）
import { lerp, mix, rgba } from './util.js';
import { GOLD } from './palette.js';
import { bamboo, grass, hall, mist, paifang, pine, ridge, ridgeLine, rock } from './ink.js';

function mountain(ctx, w, h, { P, R, noise, gy, glow }) {
  const side = R() < 0.5 ? 0 : 1;
  const c = P.depth(0.34);
  // 一側主崖
  const X = side ? w * R.range(0.76, 0.86) : w * R.range(0.14, 0.24);
  const line0 = ridgeLine(w, gy + h * 0.06, h * 0.3, R, noise, { peaks: 4, rough: 0.2 });
  const spread = w * R.range(0.2, 0.27);
  const line = (x) => Math.min(line0(x), gy + h * 0.05 - h * 0.74 * Math.max(0, 1 - (Math.abs(x - X) / spread) ** 1.35) * (0.88 + (noise((x / w) * 40) - 0.5) * 0.3 + (noise((x / w) * 130) - 0.5) * 0.1));
  ridge(ctx, w, h, line, c, { fade: 0.95, cun: Math.round(w * 0.55), R, edge: 0.5 });
  // 崖頂小亭
  const px = X + R.range(-0.12, 0.12) * spread;
  hall(ctx, px, line(px) + h * 0.03, h * 0.17, h * 0.17, P, { tiers: 1, color: P.depth(0.16), gold: mix(P.depth(0.16), GOLD, 0.4), glow });
  for (let i = 0; i < 4; i++) {
    const x = X + R.range(-0.6, 0.6) * spread;
    pine(ctx, x, line(x) + 4, h * R.range(0.12, 0.2), P.depth(0.1), R, R.pick([-1, 1]), mix(P.depth(0.14), '#3f6a55', P.night ? 0.12 : 0.4));
  }
  mist(ctx, w, gy - h * 0.06, h * 0.16, P.low, P.night ? 0.2 : 0.5, R, 6);
}

function sect(ctx, w, h, { P, R, noise, gy, glow }) {
  const far = P.depth(0.46);
  const near = P.depth(0.2);
  const gold = mix(near, GOLD, P.night ? 0.45 : 0.62);
  const cx = w * R.range(0.5, 0.62);
  const line = ridgeLine(w, gy + h * 0.04, h * 0.42, R, noise, { peaks: 5, rough: 0.16 });
  ridge(ctx, w, h, line, P.depth(0.58), { fade: 0.9, cun: Math.round(w * 0.25), R });
  // 依山而上的偏殿
  for (const [dx, up, k] of [[-0.3, 0.2, 0.72], [0.27, 0.24, 0.66], [-0.43, 0.08, 0.6], [0.42, 0.1, 0.62]]) {
    hall(ctx, cx + dx * w * 0.92, gy - h * up, h * 0.42 * k, h * 0.42 * k, P, { tiers: 1, color: far, gold: mix(far, GOLD, 0.3), glow: glow * 0.7 });
  }
  mist(ctx, w, gy - h * 0.14, h * 0.13, P.low, P.night ? 0.2 : 0.46, R, 6);
  // 主殿與長階
  hall(ctx, cx, gy - h * 0.13, h * 0.95, h * 0.72, P, { tiers: 2, color: near, gold, glow });
  ctx.fillStyle = mix(near, P.low, 0.3);
  for (let i = 0; i < 7; i++) { const ww = h * (0.26 + i * 0.045); ctx.globalAlpha = 0.95 - i * 0.05; ctx.fillRect(cx - ww / 2, gy - h * 0.13 + i * h * 0.024, ww, h * 0.015); }
  ctx.globalAlpha = 1;
  mist(ctx, w, gy + h * 0.01, h * 0.08, P.low, P.night ? 0.12 : 0.3, R, 5);
}

export const BIOMES = { mountain, sect };
// 尚未繪製的地貌先借用相近的畫法，房間不會空白
const FALLBACK = { altar: 'sect', town: 'sect' };
// 遠景與天空的替換：地貌沒有遠山（洞窟、虛空等）時提供 (ctx, w, h, kit)，由 landscape.js 取代預設的遠山層
export const FAR = {};
export const painterOf = (biome) => BIOMES[biome] || BIOMES[FALLBACK[biome]] || mountain;

// 前景地標；x 為 0..1 的水平位置
export const FEATURES = {
  gate(ctx, w, h, { P, gy }, x) {
    const c = P.depth(0.05);
    paifang(ctx, x * w, gy + h * 0.05, h * 0.92, h * 0.86, P, c, mix(c, GOLD, P.night ? 0.5 : 0.66));
  },
  peak(ctx, w, h, { P, R, gy }, x) {
    const c = P.depth(0.04);
    rock(ctx, x * w, gy + h * 0.1, h * 0.36, c, R, mix(c, P.low, P.night ? 0.12 : 0.34));
    rock(ctx, x * w + h * 0.34, gy + h * 0.11, h * 0.2, c, R, mix(c, P.low, 0.2));
    pine(ctx, x * w - h * 0.04, gy - h * 0.12, h * 0.52, c, R, x < 0.5 ? 1 : -1, mix(c, '#3f6a55', P.night ? 0.1 : 0.34));
  },
  tree(ctx, w, h, { P, R, gy }, x) {
    const c = P.depth(0.06);
    for (let i = 0; i < 6; i++) bamboo(ctx, x * w + (i - 3) * h * 0.09 + R.range(-3, 3), gy + h * 0.06, h * R.range(0.62, 0.95), mix(c, '#3f6a55', P.night ? 0.14 : 0.4), R);
  },
  hall(ctx, w, h, { P, gy, glow }, x) {
    const c = P.depth(0.08);
    hall(ctx, x * w, gy + h * 0.04, h * 0.7, h * 0.62, P, { tiers: 1, color: c, gold: mix(c, GOLD, 0.5), glow });
  },
};
FEATURES.tower = (ctx, w, h, k, x) => { const c = k.P.depth(0.1); hall(ctx, x * w, k.gy + h * 0.03, h * 0.42, h * 0.95, k.P, { tiers: 4, color: c, gold: mix(c, GOLD, 0.5), glow: k.glow }); };

// 最前景：黑色剪影壓住兩角
export function foreground(ctx, w, h, { P, R }) {
  const c = mix(P.ink, '#000000', 0.35);
  rock(ctx, R.range(-0.02, 0.05) * w, h * 1.04, h * 0.3, c, R);
  rock(ctx, R.range(0.95, 1.02) * w, h * 1.04, h * 0.26, c, R);
  for (let i = 0; i < 7; i++) grass(ctx, (i < 4 ? R.range(0, 0.16) : R.range(0.84, 1)) * w, h * 1.01, h * R.range(0.12, 0.22), c, R);
}
