// 場景光源：畫風景時 ink.js 的 halo() 會把每一團光記下來（燈籠、篝火、岩漿、水晶、陣法…），
// 這裡挑出最亮的幾處，讓它們閃動，並告訴人物「這裡被什麼顏色照著」。
import { rgba } from './util.js';

const MAX = 7;
const sprites = new Map();
// 一團柔光，每種顏色畫一次重複用
export function glowSprite(color) {
  let c = sprites.get(color);
  if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 96;
  const x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, rgba(color, 0.9)); g.addColorStop(0.35, rgba(color, 0.32)); g.addColorStop(1, rgba(color, 0));
  x.fillStyle = g; x.fillRect(0, 0, 96, 96);
  if (sprites.size > 40) sprites.clear();
  sprites.set(color, c);
  return c;
}

// raw：[{ x, y, r, color, a }]（畫面座標）。合併靠在一起的，留最亮的幾處
export function pickLights(raw, w, h) {
  const out = [];
  for (const l of raw.filter((q) => q.r > h * 0.05 && q.a > 0.1 && q.x > -q.r && q.x < w + q.r).sort((p, q) => q.r * q.a - p.r * p.a)) {
    const near = out.find((o) => Math.abs(o.x - l.x) < w * 0.05 && Math.abs(o.y - l.y) < h * 0.3);
    if (near) near.a = Math.min(0.9, near.a + l.a * 0.15);
    else if (out.length < MAX) out.push({ ...l });
  }
  return out;
}

export function createLights() {
  let list = [], W = 1, H = 1, night = false, sun = null, flashes = [];
  return {
    setup(o) { W = o.w; H = o.h; night = o.night; sun = o.sun; list = pickLights(o.raw, W, H).map((l, i) => ({ ...l, p: i * 2.4 })); },
    get list() { return list; },
    // 出招的光：每格由舞台填入 [{ x, y, color, k }]
    set flashes(v) { flashes = v; },
    // 閃動的光暈（疊加在背景上）
    draw(ctx, t, ground) {
      if (!list.length && !flashes.length) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const l of list) {
        const f = 0.55 + 0.25 * Math.sin(t * 0.0021 + l.p) + 0.2 * Math.sin(t * 0.0083 + l.p * 3) * Math.sin(t * 0.0031 + l.p);
        const r = Math.min(l.r, H * 0.5) * (0.92 + 0.1 * f);
        ctx.globalAlpha = l.a * f * (night ? 0.5 : 0.26);
        ctx.drawImage(glowSprite(l.color), l.x - r, l.y - r, r * 2, r * 2);
      }
      for (const q of flashes) { // 地上的一灘光
        const r = H * 0.62; ctx.globalAlpha = q.k * 0.5;
        ctx.drawImage(glowSprite(q.color), q.x - r, ground - r * 0.2, r * 2, r * 0.4);
      }
      ctx.restore();
    },
    // 站在 x 的人被照成什麼樣：lit 最強的一盞、shade 影子往哪邊拉多長
    at(x) {
      let best = null, k = 0;
      for (const q of flashes) { const v = q.k * Math.max(0, 1 - Math.abs(q.x - x) / (W * 0.34)); if (v > k) { k = v; best = q; } }
      for (const l of list) { const v = Math.min(1, l.a * 2.6) * (night ? 1 : 0.5) * Math.max(0, 1 - Math.abs(l.x - x) / Math.max(H * 0.9, l.r * 1.4)); if (v > k) { k = v; best = l; } }
      const src = k > 0.25 ? best.x : sun ? sun.x : x;
      const dx = Math.max(-1, Math.min(1, (x - src) / (W * 0.4)));
      // 強度分六級：同一級用同一組顏色，不必每格重算
      const q = Math.round(Math.min(1, k) * 6) / 6;
      return { lit: q > 0 ? { color: best.color, k: q } : null, shade: { dx, len: 1 + Math.abs(dx) * 0.7 } };
    },
  };
}
