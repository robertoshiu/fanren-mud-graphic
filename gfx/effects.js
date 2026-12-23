// 招式特效：兵器軌跡、九靈根火花、飛劍齊出。只負責畫，時間與血量由 battle.js 管。
import { clamp, ease, lerp, rgba } from './util.js';

// 火花形狀。gravity：每秒向下加速（負值上升）；draw(ctx, p, k)：k 由 1 遞減到 0
export const SPARKS = {
  dot: { gravity: 150, draw(ctx, p, k) { ctx.lineWidth = p.r * k; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke(); } },
  shard: { gravity: 150, draw(ctx, p) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a + p.t * 0.004); ctx.beginPath(); ctx.moveTo(0, -p.r * 2.4); ctx.lineTo(p.r * 0.9, 0); ctx.lineTo(0, p.r * 2.4); ctx.lineTo(-p.r * 0.9, 0); ctx.fill(); ctx.restore(); } },
  ink: { gravity: 150, draw(ctx, p, k) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.2 + (1 - k) * 2.4), 0, 7); ctx.fill(); } },
};
SPARKS.ember = { gravity: -90, draw: SPARKS.dot.draw };

// 靈根 → 火花形狀
const BY_ELEMENT = { fire: 'ember', ice: 'shard', metal: 'shard', earth: 'ink', dark: 'ink' };
export const sparkOf = (el) => BY_ELEMENT[el] || 'dot';
export const drawSpark = (ctx, p, k) => (SPARKS[p.shape] || SPARKS.dot).draw(ctx, p, k);

// 招式軌跡：依兵器類別六種
export function drawCut(ctx, c, x, y, size) {
  const { e, color } = c;
  const k = clamp(c.t / c.len, 0, 1);
  const fx = x(e.from), tx = x(e.to);
  const dir = Math.sign(tx - fx) || 1;
  const cy = y(e.to) - size * 0.55;
  const S = size * (e.big ? 1.3 : 0.85);
  const fade = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'lighter';
  if (e.cat === 'spells' || e.cat === 'magic') {
    const p = ease(k / 0.5);
    const px = lerp(fx + dir * size * 0.3, tx, p);
    const g = ctx.createRadialGradient(px, cy, 0, px, cy, S * 0.34);
    g.addColorStop(0, '#fff'); g.addColorStop(0.3, rgba(color, 0.9 * fade)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g; ctx.fillRect(px - S * 0.4, cy - S * 0.4, S * 0.8, S * 0.8);
    ctx.strokeStyle = rgba(color, 0.5 * fade); ctx.lineWidth = S * 0.08; ctx.beginPath(); ctx.moveTo(px - dir * S * 0.7 * (1 - k), cy); ctx.lineTo(px, cy); ctx.stroke();
  } else if (e.cat === 'unarmed') {
    for (let i = -1; i <= 1; i++) {
      ctx.strokeStyle = rgba(color, 0.9 * fade); ctx.lineWidth = 3.2 * fade + 0.4;
      const a = tx + dir * (i * 9 - 12), len = S * 0.62 * ease(k / 0.5);
      ctx.beginPath(); ctx.moveTo(a + dir * 8, cy - S * 0.32); ctx.quadraticCurveTo(a + dir * 14, cy - S * 0.32 + len * 0.5, a - dir * 4, cy - S * 0.32 + len); ctx.stroke();
    }
  } else {
    const wide = e.cat === 'blade' ? 0.19 : e.cat === 'staff' ? 0.24 : 0.1;
    const sweep = ease(k / 0.55);
    const start = -2.2, end = start + 2.9 * sweep;
    const tail = Math.max(start, end - 1.9 * (1 - k * 0.6));
    const r = S * 0.62;
    ctx.translate(tx - dir * r * 0.35, cy + r * 0.1); ctx.scale(dir, 0.82); ctx.rotate(0.25 + Math.sin(c.seed) * 0.4);
    // 新月形刀光：外弧減內弧
    ctx.beginPath(); ctx.arc(0, 0, r, tail, end);
    ctx.quadraticCurveTo(Math.cos(end) * r * 0.96, Math.sin(end) * r * 0.96, Math.cos((end + tail) / 2) * r * (1 - wide * 2), Math.sin((end + tail) / 2) * r * (1 - wide * 2));
    ctx.quadraticCurveTo(Math.cos(tail) * r * 0.98, Math.sin(tail) * r * 0.98, Math.cos(tail) * r, Math.sin(tail) * r);
    const g = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r);
    g.addColorStop(0, rgba(color, 0)); g.addColorStop(0.8, rgba(color, 0.7 * fade)); g.addColorStop(1, rgba('#ffffff', 0.95 * fade));
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.restore();
}
