// 招式特效：兵器軌跡、九靈根火花、飛劍齊出。只負責畫，時間與血量由 battle.js 管。
// 隨機感一律由 c.seed 與粒子的 p.a 推導，同一招重畫時形狀固定、不閃爍。
import { GOLD, INK } from './palette.js';
import { clamp, ease, lerp } from './util.js';

const TAU = Math.PI * 2;
const HIT = 0.45; // 與 battle.js 的結算時點相同

// ── 共用筆法 ──
function line(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}
// 先描墨邊再填色：淡色屬性在白天背景上仍看得出輪廓
function inked(ctx, edge = INK) {
  const style = ctx.strokeStyle, a = ctx.globalAlpha;
  ctx.strokeStyle = edge; ctx.globalAlpha = a * 0.7; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.strokeStyle = style; ctx.globalAlpha = a; ctx.fill();
}
// 線狀火花：墨線墊底、屬性色在上
function twoTone(ctx, w) {
  const style = ctx.strokeStyle;
  ctx.strokeStyle = INK; ctx.lineWidth = w + 1.8; ctx.stroke();
  ctx.strokeStyle = style; ctx.lineWidth = w; ctx.stroke();
}
function at(ctx, x, y, angle, paint) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); paint(); ctx.restore();
}

// ── 火花形狀 ──
// gravity：每秒向下加速（負值上升）；init(p)：出生時調整；draw(ctx, p, k)：k 由 1 遞減到 0
export const SPARKS = {
  dot: { gravity: 150, draw(ctx, p, k) { ctx.lineWidth = p.r * k; line(ctx, [[p.x, p.y], [p.x - p.vx * 0.03, p.y - p.vy * 0.03]]); ctx.stroke(); } },
  ink: { gravity: 150, draw(ctx, p, k) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.2 + (1 - k) * 2.4), 0, TAU); ctx.fill(); } },
  // 金：四芒碎光與短直刃
  glint: {
    gravity: 190,
    draw(ctx, p) {
      const s = p.r * 3.2;
      if (p.a < 2.6) {
        at(ctx, p.x, p.y, p.a * 0.3, () => {
          ctx.beginPath(); ctx.moveTo(0, -s);
          for (const [x, y] of [[s, 0], [0, s], [-s, 0], [0, -s]]) ctx.quadraticCurveTo(0, 0, x, y);
          inked(ctx);
        });
      } else {
        at(ctx, p.x, p.y, Math.atan2(p.vy, p.vx), () => {
          line(ctx, [[s * 1.4, 0], [0, -1.4], [-s * 1.4, 0], [0, 1.4]]); ctx.closePath(); inked(ctx);
        });
      }
    },
  },
  // 木：旋落的葉片
  leaf: {
    gravity: 80,
    draw(ctx, p) {
      const s = p.r * 3;
      at(ctx, p.x + Math.sin(p.t * 0.014 + p.a) * 3, p.y, p.a + p.t * 0.011, () => {
        ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.85, s, 0); ctx.quadraticCurveTo(0, s * 0.85, -s, 0); inked(ctx);
        const style = ctx.strokeStyle;
        ctx.strokeStyle = INK; ctx.lineWidth = 0.7; line(ctx, [[-s * 1.4, 0], [s * 0.6, 0]]); ctx.stroke();
        ctx.strokeStyle = style;
      });
    },
  },
  // 水：圓頭在前的水滴
  drop: {
    gravity: 320,
    draw(ctx, p) {
      const s = p.r * 1.7;
      at(ctx, p.x, p.y, Math.atan2(p.vy, p.vx), () => {
        ctx.beginPath(); ctx.arc(0, 0, s, -1.9, 1.9); ctx.quadraticCurveTo(-s, s * 0.3, -s * 3.2, 0); ctx.quadraticCurveTo(-s, -s * 0.3, s * Math.cos(-1.9), s * Math.sin(-1.9)); inked(ctx);
        const style = ctx.fillStyle;
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(s * 0.3, -s * 0.35, s * 0.28, 0, TAU); ctx.fill();
        ctx.fillStyle = style;
      });
    },
  },
  // 火：上升的焰舌，帶亮芯
  ember: {
    gravity: -170,
    draw(ctx, p, k) {
      const s = p.r * 2.6 * (0.5 + k * 0.5);
      at(ctx, p.x, p.y, Math.sin(p.a + p.t * 0.016) * 0.35, () => {
        const flame = (w, h) => { ctx.beginPath(); ctx.moveTo(0, -h * 2); ctx.bezierCurveTo(w * 0.2, -h, w, -h * 0.4, w, 0); ctx.arc(0, 0, w, 0, Math.PI); ctx.bezierCurveTo(-w, -h * 0.6, -w * 0.1, -h * 0.8, 0, -h * 2); };
        flame(s * 0.75, s); inked(ctx, '#5a1a10');
        const style = ctx.fillStyle;
        ctx.fillStyle = '#ffe9a8'; flame(s * 0.34, s * 0.48); ctx.fill();
        ctx.fillStyle = style;
      });
    },
  },
  // 土：翻滾的稜角碎石
  rock: {
    gravity: 520,
    draw(ctx, p) {
      const s = p.r * 2.3;
      at(ctx, p.x, p.y, p.a + p.t * 0.008, () => {
        line(ctx, [[-s, -s * 0.3], [-s * 0.2, -s], [s * 0.9, -s * 0.55], [s * 0.7, s * 0.7], [-s * 0.5, s * 0.85]]); ctx.closePath(); inked(ctx);
        const style = ctx.fillStyle, a = ctx.globalAlpha;
        ctx.fillStyle = INK; ctx.globalAlpha = a * 0.35; line(ctx, [[-s, -s * 0.3], [s * 0.7, s * 0.7], [-s * 0.5, s * 0.85]]); ctx.fill();
        ctx.fillStyle = style; ctx.globalAlpha = a;
      });
    },
  },
  // 風：打旋的弧線
  gust: {
    gravity: -10,
    init(p) { p.vx *= 1.5; p.vy *= 1.5; p.r *= 0.85; },
    draw(ctx, p, k) {
      const s = p.r * 4.2, spin = p.a + p.t * 0.018;
      ctx.beginPath(); ctx.arc(p.x, p.y, s, spin, spin + 2.4); ctx.arc(p.x + Math.cos(spin) * 1.5, p.y + Math.sin(spin) * 1.5, s * 0.55, spin + 2.4, spin + 3.6);
      twoTone(ctx, 1 + k);
    },
  },
  // 雷：折線電弧，帶一根分枝
  bolt: {
    gravity: 0,
    init(p) { p.vx *= 1.6; p.vy *= 1.6; p.r *= 0.8; },
    draw(ctx, p, k) {
      const s = p.r * 3.4;
      at(ctx, p.x, p.y, Math.atan2(p.vy, p.vx) + Math.sin(p.a * 3) * 0.4, () => {
        line(ctx, [[-s * 1.7, 0], [-s * 0.6, -s * 0.7], [-s * 0.2, s * 0.4], [s * 0.8, -s * 0.3], [s * 1.8, s * 0.2]]);
        ctx.moveTo(-s * 0.2, s * 0.4); ctx.lineTo(s * 0.4, s * 1.2);
        twoTone(ctx, 0.8 + k);
      });
    },
  },
  // 冰：稜柱碎片與六出霜花
  crystal: {
    gravity: 110,
    draw(ctx, p, k) {
      const s = p.r * 3;
      at(ctx, p.x, p.y, p.a + p.t * 0.003, () => {
        if (p.a < 2.4) {
          ctx.beginPath();
          for (let i = 0; i < 3; i++) {
            const x = Math.cos((i * Math.PI) / 3) * s * 1.2, y = Math.sin((i * Math.PI) / 3) * s * 1.2;
            ctx.moveTo(-x, -y); ctx.lineTo(x, y);
            ctx.moveTo(x * 0.75 - y * 0.3, y * 0.75 + x * 0.3); ctx.lineTo(x * 0.45, y * 0.45); ctx.lineTo(x * 0.75 + y * 0.3, y * 0.75 - x * 0.3);
          }
          twoTone(ctx, 0.6 + k * 0.6);
        } else {
          line(ctx, [[0, -s * 1.6], [s * 0.55, -s * 0.7], [s * 0.55, s * 0.7], [0, s * 1.6], [-s * 0.55, s * 0.7], [-s * 0.55, -s * 0.7]]); ctx.closePath(); inked(ctx);
          const style = ctx.strokeStyle;
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.9; line(ctx, [[0, -s * 1.3], [0, s * 1.3]]); ctx.stroke();
          ctx.strokeStyle = style;
        }
      });
    },
  },
  // 暗：由外向內收攏的墨團，拖著黑煙
  smoke: {
    gravity: -30,
    init(p) {
      const reach = 16 + p.r * 14;
      p.x += Math.cos(p.a) * reach; p.y += Math.sin(p.a) * reach * 0.8;
      p.vx = -Math.cos(p.a) * reach * 3.4; p.vy = -Math.sin(p.a) * reach * 2.7;
      p.life *= 1.15;
    },
    draw(ctx, p, k) {
      const s = p.r * (1.5 + (1 - k)), dx = Math.cos(p.a) * s, dy = Math.sin(p.a) * s * 0.8, a = ctx.globalAlpha, color = ctx.strokeStyle;
      ctx.lineWidth = s * 0.9; ctx.globalAlpha = a * 0.7; ctx.strokeStyle = '#140d1c';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.bezierCurveTo(p.x + dx * 2 - dy, p.y + dy * 2 + dx, p.x + dx * 3 + dy, p.y + dy * 3 - dx, p.x + dx * 5, p.y + dy * 5); ctx.stroke();
      ctx.globalAlpha = a; ctx.fillStyle = '#140d1c'; ctx.strokeStyle = color; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y, s, p.a - 1.3, p.a + 1.3); ctx.stroke();
      ctx.fillStyle = color;
    },
  },
};

// 靈根 → 火花形狀
const BY_ELEMENT = { metal: 'glint', wood: 'leaf', water: 'drop', fire: 'ember', earth: 'rock', wind: 'gust', thunder: 'bolt', ice: 'crystal', dark: 'smoke' };
export const sparkOf = (el) => BY_ELEMENT[el] || 'dot';
export const drawSpark = (ctx, p, k) => (SPARKS[p.shape] || SPARKS.dot).draw(ctx, p, k);
// 單獨放一枚火花圖形（軌跡附著、命中氣象用）
function glyph(ctx, shape, x, y, r, a, color, { t = 0, vx = 1, vy = 0, k = 1 } = {}) {
  ctx.fillStyle = ctx.strokeStyle = color;
  SPARKS[shape].draw(ctx, { x, y, r, a, t, vx, vy }, k);
}

// ── 水墨筆觸 ──
// 沿點列畫一筆；width(u) 是 u∈[0,1] 處的半寬
function ribbon(ctx, pts, width) {
  const n = pts.length - 1;
  const left = [], right = [];
  pts.forEach(([x, y], i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const w = width(i / n), nx = (-(by - ay) / len) * w, ny = ((bx - ax) / len) * w;
    left.push([x + nx, y + ny]); right.unshift([x - nx, y - ny]);
  });
  line(ctx, left.concat(right)); ctx.closePath(); ctx.fill();
}
// 墨邊、屬性色、亮芯三層；dry 是飛白的條數
function stroke(ctx, pts, width, color, alpha, dry = 0) {
  ctx.globalAlpha = alpha * 0.55; ctx.fillStyle = INK; ribbon(ctx, pts, (u) => width(u) * 1.2 + 1.3);
  ctx.globalAlpha = alpha; ctx.fillStyle = color; ribbon(ctx, pts, width);
  ctx.fillStyle = '#ffffff'; ribbon(ctx, pts, (u) => width(u) * 0.28);
  ctx.strokeStyle = color; ctx.globalAlpha = alpha * 0.85;
  for (let i = 1; i <= dry; i++) {
    ctx.lineWidth = 1.8 - i * 0.2; ctx.setLineDash([9 + i * 4, 3 + i * 2, 3, 4]);
    line(ctx, pts.slice(0, Math.ceil(pts.length * (0.95 - i * 0.12))).map(([x, y]) => [x + i * 2.6, y + i * 4])); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = alpha;
}
// 帶墨邊的屬性色線條
function mark(ctx, pts, w, color, alpha) {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = INK; ctx.lineWidth = w + 2.2; line(ctx, pts); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = w; line(ctx, pts); ctx.stroke();
}
const sample = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const belly = (w) => (u) => w * Math.max(0.03, Math.sin(Math.PI * u ** 0.85)) ** 0.8;

// ── 六種兵器軌跡：各自畫出形狀，並回傳主筆的點列供屬性附著 ──
function crescent(ctx, v, { r, from, sweep, rot, w, len, dry }) {
  const { tx, cy, dir, k } = v;
  const end = from + sweep * ease(k / 0.55);
  const tail = Math.max(from, end - len * (1 - k * 0.55));
  const cx = tx - dir * r * 0.4, oy = cy + r * 0.05;
  const arc = (R) => sample(18, (u) => { const a = lerp(tail, end, u) + rot; return [cx + dir * Math.cos(a) * R, oy + Math.sin(a) * R * 0.85]; });
  const pts = arc(r);
  stroke(ctx, pts, belly(w), v.color, v.fade, dry);
  return { pts, arc };
}
const CUTS = {
  // 劍：細長新月，外側一絲劍氣
  sword(ctx, v) {
    const { pts, arc } = crescent(ctx, v, { r: v.S * 0.7, from: -2.45, sweep: 3.1, rot: 0.2 + v.tilt, w: v.S * 0.055, len: 2.5, dry: 0 });
    mark(ctx, arc(v.S * 0.84).slice(4, 17), 1, v.color, v.fade * 0.8);
    return pts;
  },
  // 刀：短而厚的劈砍，尾端飛白
  blade(ctx, v) {
    return crescent(ctx, v, { r: v.S * 0.62, from: -2.5, sweep: 3, rot: 0.45 + v.tilt * 0.4, w: v.S * 0.13, len: 2.2, dry: 3 }).pts;
  },
  // 鞭：自手中甩出的波浪長線，末端炸一聲脆響
  whip(ctx, v) {
    const { fx, tx, cy, dir, k, S, size } = v;
    const p = ease(k / HIT), hx = fx + dir * size * 0.34, hy = cy - size * 0.05;
    const amp = S * 0.34 * (1 - 0.45 * p);
    const pts = sample(32, (u) => [lerp(hx, lerp(hx, tx + dir * 6, p), u), lerp(hy, cy, u) - Math.sin(u * Math.PI * 2.4 - p * 2) * amp * Math.sin(Math.PI * Math.min(1, u * 1.05))]);
    stroke(ctx, pts, (u) => S * lerp(0.04, 0.013, u) + 0.4, v.color, v.fade);
    if (k >= HIT) {
      const g = (k - HIT) / (1 - HIT), [ex, ey] = pts[32];
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + v.seed, c = Math.cos(a), s = Math.sin(a);
        mark(ctx, [[ex + c * (5 + g * 10), ey + s * (5 + g * 10)], [ex + c * (14 + g * 18), ey + s * (14 + g * 18)]], 2.2, v.color, v.fade);
      }
    }
    return pts;
  },
  // 杖：直線橫掃，撞上後推出震波
  staff(ctx, v) {
    const { tx, cy, dir, k, S } = v;
    const head = ease(k / HIT), tail = ease((k - 0.25) / 0.75);
    const pos = (s) => [tx + dir * S * lerp(-0.85, 0.1, s), cy + S * lerp(-0.14, 0.04, s)];
    const pts = sample(10, (u) => pos(lerp(tail * 0.8, head, u)));
    stroke(ctx, pts, (u) => S * 0.075 * (0.4 + 0.6 * u), v.color, v.fade, 2);
    if (k >= HIT * 0.9) {
      const g = ease((k - HIT * 0.9) / (1 - HIT));
      const [ex, ey] = pos(1);
      for (let i = 0; i < 2; i++) {
        const r = S * (0.16 + g * 0.3 + i * 0.13);
        mark(ctx, sample(14, (u) => { const a = lerp(-1.25, 1.25, u); return [ex + dir * (Math.cos(a) * r * 0.55 + i * 3), ey + Math.sin(a) * r]; }), 3.6 - i * 1.4, v.color, v.fade * (1 - g * 0.4));
      }
    }
    return pts;
  },
  // 拳腳：拳風層層推進，命中留下三道爪痕
  unarmed(ctx, v) {
    const { fx, tx, cy, dir, k, S, size } = v;
    const front = lerp(fx + dir * size * 0.4, tx - dir * size * 0.12, ease(k / HIT));
    const wind = k < HIT ? 1 : Math.max(0, 1 - (k - HIT) * 4);
    for (let i = 0; i < 3 && wind > 0; i++) {
      const r = S * (0.25 - i * 0.05);
      const pts = sample(12, (u) => { const a = lerp(-1.15, 1.15, u); return [front - dir * (i * S * 0.17 + r - Math.cos(a) * r), cy + Math.sin(a) * r]; });
      stroke(ctx, pts, belly(S * (0.035 - i * 0.008)), v.color, v.fade * wind * (1 - i * 0.2));
    }
    const slash = ease((k - HIT * 0.75) / 0.3);
    if (slash <= 0) return [[front - dir * S * 0.4, cy], [front, cy]];
    const claws = [-1, 0, 1].map((i) => sample(8, (u) => { const s = u * slash; return [tx + dir * (i * S * 0.13 + S * 0.16 - s * S * 0.3 + Math.sin(s * Math.PI) * 5), cy - S * 0.3 + s * S * 0.55 + i * 3]; }));
    claws.forEach((c) => stroke(ctx, c, belly(S * 0.03), v.color, v.fade));
    return claws[1];
  },
  // 法術：靈球拖尾飛出，命中擴散成環
  spells(ctx, v) {
    const { fx, tx, cy, dir, k, S, size } = v;
    const p = clamp(k / HIT, 0, 1);
    const pos = (s) => [lerp(fx + dir * size * 0.36, tx, s), cy - Math.sin(Math.PI * s) * size * 0.22];
    const pts = sample(14, (u) => pos(lerp(Math.max(0, p - 0.55), p, u)));
    const [ox, oy] = pos(p);
    if (k < HIT + 0.25) {
      const a = v.fade * (k < HIT ? 1 : 1 - (k - HIT) * 4), r = S * 0.1;
      stroke(ctx, pts, (u) => S * 0.075 * u + 0.3, v.color, a);
      const disc = (R, fill, alpha) => { ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(ox, oy, R, 0, TAU); ctx.fill(); };
      disc(r + 2, INK, a * 0.6); disc(r, v.color, a); disc(r * 0.45, '#ffffff', a);
      ctx.strokeStyle = v.color; ctx.lineWidth = 1.6;
      for (const s of [0, Math.PI]) { ctx.beginPath(); ctx.arc(ox, oy, r * 1.75, s + k * 14, s + k * 14 + 1.8); ctx.stroke(); }
    }
    if (k >= HIT) {
      const g = ease((k - HIT) / (1 - HIT)), r = S * (0.14 + g * 0.3);
      mark(ctx, sample(28, (u) => [tx + Math.cos(u * TAU) * r, cy + Math.sin(u * TAU) * r * 0.9]), 4 * (1 - g) + 0.8, v.color, v.fade);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + v.seed, c = Math.cos(a) * r, s = Math.sin(a) * r;
        mark(ctx, [[tx + c * 1.15, cy + s], [tx + c * 1.5, cy + s * 1.35]], 1.8, v.color, v.fade);
      }
    }
    return pts;
  },
};
CUTS.magic = CUTS.spells;

// ── 九靈根的命中氣象 ──
// o.g：命中後進度 0..1；o.R：範圍半徑；o.a：淡出；o.h(i)：固定的偽亂數
const BURSTS = {
  // 金：向四方迸射的直刃寒光
  metal(ctx, { x, y, R, g, h, color, a }) {
    const out = ease(g);
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * TAU + h(i) * 0.5, near = R * (0.2 + out * 0.5), far = R * (0.55 + out * (0.55 + h(i + 9) * 0.45));
      const pts = sample(4, (u) => [x + Math.cos(t) * lerp(near, far, u), y + Math.sin(t) * lerp(near, far, u) * 0.85]);
      stroke(ctx, pts, (u) => R * 0.045 * Math.sin(Math.PI * u), color, a);
    }
  },
  // 木：自地面盤起的藤蔓與嫩葉
  wood(ctx, { x, y, ground, R, g, color, a, seed }) {
    const grow = ease(g * 1.6);
    for (const s of [-1, 1]) {
      const vine = sample(22, (u) => { const v = u * grow; return [x + s * (R * (0.95 - v * 0.45) + Math.sin(v * 9 + seed) * R * 0.2), lerp(ground, y - R * 0.75, v)]; });
      stroke(ctx, vine, (u) => R * 0.06 * (1 - u) + 0.7, color, a);
      for (const i of [7, 13, 19]) glyph(ctx, 'leaf', vine[i][0] + s * 5, vine[i][1], R * 0.032 * grow + 0.3, s * i, color);
    }
  },
  // 水：左右推開的浪弧，浪頭捲起
  water(ctx, { x, ground, R, g, color, a }) {
    const out = ease(g);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const base = x + s * R * (0.3 + out * 0.75 - i * 0.32), tall = R * (0.8 - i * 0.28) * (1 - g * 0.4);
        const wave = sample(20, (u) => {
          if (u < 0.6) { const v = u / 0.6; return [base - s * R * 0.42 * (1 - v), ground - tall * Math.sin((v * Math.PI) / 2)]; }
          const t = -Math.PI / 2 + ((u - 0.6) / 0.4) * 3.6, r = tall * 0.24 * (1.6 - u);
          return [base + s * Math.cos(t) * r, ground - tall * 0.76 + Math.sin(t) * r];
        });
        stroke(ctx, wave, (u) => R * 0.075 * (1 - u * 0.75), color, a);
      }
    }
  },
  // 火：向上竄起的焰舌
  fire(ctx, { x, y, R, g, h, color, a }) {
    const rise = ease(g * 1.4);
    for (let i = 0; i < 6; i++) {
      const bx = x + (i - 2.5) * R * 0.34, by = y + R * (0.45 - g * 0.3) - h(i) * R * 0.2;
      const tall = R * (0.55 + h(i + 6) * 0.75) * (0.35 + rise * 0.65), w = R * 0.17 * (1 - g * 0.5), lean = (h(i + 12) - 0.5) * R * 0.5;
      const flame = (s, fill) => {
        ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(bx + lean * s, by - tall * s);
        ctx.bezierCurveTo(bx + lean * 0.1, by - tall * s * 0.6, bx + w * s * 2, by - tall * s * 0.25, bx, by);
        ctx.bezierCurveTo(bx - w * s * 2, by - tall * s * 0.25, bx - w * s, by - tall * s * 0.55, bx + lean * s, by - tall * s);
        ctx.fill();
      };
      ctx.globalAlpha = a * 0.85; flame(1, color);
      ctx.strokeStyle = '#6a1c10'; ctx.lineWidth = 1.2; ctx.stroke();
      flame(0.5, '#ffe9a8');
    }
  },
  // 土：貼地塵環，岩塊崩起後落下
  earth(ctx, { x, ground, R, g, h, color, a }) {
    const out = ease(g);
    ctx.fillStyle = color;
    for (let i = 0; i < 14; i++) {
      const t = (i / 14) * TAU, r = R * (0.5 + out * 0.95);
      ctx.globalAlpha = a * 0.5; ctx.beginPath();
      ctx.ellipse(x + Math.cos(t) * r, ground + Math.sin(t) * r * 0.2 - 2, R * (0.1 + out * 0.1 + h(i) * 0.05), R * (0.07 + h(i) * 0.05), 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = a; ctx.strokeStyle = INK;
    for (let i = 0; i < 6; i++) {
      const s = i - 2.5, w = R * (0.13 + h(i) * 0.1);
      const bx = x + s * R * (0.32 + out * 0.14), by = ground - w * 0.5 - Math.sin(Math.min(1, g * 1.3 + 0.15) * Math.PI) * R * (0.25 + h(i + 6) * 0.55);
      at(ctx, bx, by, h(i + 12) * 6 + g * s, () => {
        line(ctx, sample(5, (u) => { const t = u * TAU * (5 / 6), q = w * (0.75 + h(i * 6 + u * 5) * 0.5); return [Math.cos(t) * q, Math.sin(t) * q]; })); ctx.closePath(); inked(ctx);
        const style = ctx.fillStyle;
        ctx.fillStyle = INK; ctx.globalAlpha = a * 0.35; line(ctx, [[-w * 0.8, 0], [w * 0.8, w * 0.1], [0, w * 0.75]]); ctx.fill();
        ctx.fillStyle = style; ctx.globalAlpha = a;
      });
    }
  },
  // 風：繞身旋轉的氣旋
  wind(ctx, { x, y, R, g, color, a, seed }) {
    for (let i = 0; i < 4; i++) {
      const spin = seed + i * 1.7 + g * 4, r = R * (1.05 - i * 0.12 + g * 0.25), oy = y - R * 0.55 + i * R * 0.34;
      const pts = sample(20, (u) => { const t = spin + u * 3.7, q = r * (0.45 + u * 0.55); return [x + Math.cos(t) * q, oy + Math.sin(t) * q * 0.3 - u * R * 0.14]; });
      stroke(ctx, pts, belly(R * 0.038), color, a);
    }
  },
  // 雷：劈落的折線與短促分枝
  thunder(ctx, { x, y, R, g, h, color, a }) {
    for (let i = 0; i < 3; i++) {
      const sx = x + (i - 1) * R * 0.75, ex = x + (i - 1) * R * 0.22, top = y - R * (1.25 - h(i) * 0.3);
      const pts = sample(6, (u) => [lerp(sx, ex, u) + (u > 0 && u < 1 ? (h(i * 7 + u * 6) - 0.5) * R * 0.55 : 0), lerp(top, y + R * 0.4, u)]);
      mark(ctx, pts, i === 1 ? 3.4 : 2.2, color, a);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.9; line(ctx, pts); ctx.stroke();
      const [bx, by] = pts[3], s = i === 0 ? -1 : 1;
      mark(ctx, [[bx, by], [bx + s * R * 0.28, by + R * 0.03], [bx + s * R * 0.3, by + R * 0.22], [bx + s * R * 0.52, by + R * 0.28]], 1.4, color, a * (1 - g * 0.3));
    }
  },
  // 冰：自地面刺出的冰稜與霜花
  ice(ctx, { x, y, ground, R, g, h, color, a }) {
    const grow = ease(g * 2.5);
    for (let i = 0; i < 7; i++) {
      const s = i - 3, bx = x + s * R * 0.27, tall = R * (0.95 - Math.abs(s) * 0.19 + h(i) * 0.25) * grow, tip = bx + s * R * 0.2, mid = lerp(bx, tip, 0.6), w = R * 0.085;
      ctx.globalAlpha = a * 0.68; ctx.fillStyle = color; ctx.strokeStyle = INK;
      line(ctx, [[bx - w, ground + 2], [mid - w, ground - tall * 0.6], [tip, ground - tall], [mid + w, ground - tall * 0.55], [bx + w, ground + 2]]); ctx.closePath(); inked(ctx);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; line(ctx, [[bx, ground], [tip, ground - tall]]); ctx.stroke();
    }
    ctx.globalAlpha = a;
    for (let i = 0; i < 3; i++) glyph(ctx, 'crystal', x + (i - 1) * R * 0.85, y - R * (0.35 + (i % 2) * 0.45), R * 0.05 * grow + 0.3, i * 0.5, color);
  },
  // 暗：墨霧向中心收攏，黑煙拖尾
  dark(ctx, { x, y, R, g, h, color, a }) {
    const pull = 1 - ease(g) * 0.6;
    for (let i = 0; i < 7; i++) {
      const t = (i / 7) * TAU + h(i) * 0.6;
      const tail = sample(14, (u) => { const q = R * pull * (0.45 + (1 - u) * 0.95), w = t - (1 - u) * 1.5; return [x + Math.cos(w) * q, y + Math.sin(w) * q * 0.85]; });
      ctx.globalAlpha = a * 0.75; ctx.fillStyle = '#140d1c'; ribbon(ctx, tail, (u) => R * 0.13 * u ** 1.6);
      ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.globalAlpha = a; line(ctx, tail.slice(3)); ctx.stroke();
    }
  },
};

// ── 飛劍齊出 ──
function flyingSword(ctx, x, y, angle, len, color, alpha) {
  at(ctx, x, y, angle, () => {
    const w = len * 0.105;
    ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    line(ctx, [[len * 0.55, 0], [len * 0.34, -w], [-len * 0.2, -w * 0.8], [-len * 0.2, w * 0.8], [len * 0.34, w]]); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.fillStyle = GOLD; ctx.fillRect(-len * 0.26, -w * 1.9, len * 0.07, w * 3.8);
    ctx.fillStyle = INK; ctx.fillRect(-len * 0.45, -w * 0.45, len * 0.19, w * 0.9);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.9; line(ctx, [[-len * 0.17, 0], [len * 0.45, 0]]); ctx.stroke();
  });
}
// v.k：-0.26..1。自身後升起成扇形 → 依序射出（最後一口在結算時抵達）→ 撞開翻落
function swordVolley(ctx, v, n) {
  const { fx, tx, cy, dir, size, color, k } = v;
  const len = size * (n <= 3 ? 0.66 : n <= 7 ? 0.48 : 0.4); // 口數越少、每把越大
  const rise = ease((k + 0.26) / 0.24);
  const ox = fx - dir * size * 0.06, oy = cy + size * 0.02;
  const half = Math.min(1.2, n * 0.22);
  const flight = HIT - 0.25;
  for (let i = 0; i < n; i++) {
    const q = n > 1 ? i / (n - 1) : 0.5;
    const spread = lerp(2.3 + half, 2.3 - half, q); // 由身後下方展到前上方
    const far = i % 2 && n > 6 ? 0.72 : 1;
    const hx = ox + dir * Math.cos(spread) * size * 0.8 * far, hy = oy - Math.sin(spread) * size * 0.62 * far;
    const out = Math.atan2(hy - oy, hx - ox);
    const go = 0.05 + q * 0.2;
    const f = (k - go) / flight;
    const ex = tx - dir * size * 0.12 + dir * ((i * 7) % 5) * 3, ey = cy + (((i * 5) % 7) - 3) * size * 0.05;
    if (f <= 0) {
      flyingSword(ctx, lerp(ox, hx, rise), lerp(oy + size * 0.3, hy, rise), out, len, color, clamp(rise * 1.6, 0, 1));
    } else if (f < 1) {
      // 二次曲線飛行，劍尖沿切線，身後一道細尾
      const mx = lerp(hx, ex, 0.3), my = Math.min(hy, ey) - size * 0.2;
      const pos = (s) => [(1 - s) ** 2 * hx + 2 * s * (1 - s) * mx + s * s * ex, (1 - s) ** 2 * hy + 2 * s * (1 - s) * my + s * s * ey];
      const t = f * f, back = Math.max(0, t - 0.22), [x, y] = pos(t), [px, py] = pos(back);
      ctx.globalAlpha = 0.6; ctx.fillStyle = color; ribbon(ctx, sample(5, (u) => pos(lerp(back, t, u))), (u) => u * len * 0.08);
      flyingSword(ctx, x, y, t < 0.08 ? out : Math.atan2(y - py, x - px), len, color, 1);
    } else {
      const after = clamp((k - go - flight) / (1 - HIT), 0, 1);
      const away = (dir > 0 ? Math.PI : 0) + (((i * 0.618) % 1) - 0.5) * 5;
      const d = ease(after) * size * 0.55;
      flyingSword(ctx, ex + Math.cos(away) * d, ey + Math.sin(away) * d * 0.7, away + after * (i % 2 ? 5 : -5), len * (1 - after * 0.3), color, 1 - after * after);
      if (after < 0.45) mark(ctx, [[ex - 6 - after * 14, ey - 6 - after * 14], [ex + 6 + after * 14, ey + 6 + after * 14]], 1.6, color, 1 - after * 2.2);
    }
  }
}

// 一次招式：兵器軌跡＋屬性附著＋命中氣象；有 swords 時另有飛劍
export function drawCut(ctx, c, x, y, size) {
  const { e, color, seed } = c;
  const k = clamp(c.t / c.len, 0, 1);
  const fx = x(e.from), tx = x(e.to);
  const dir = Math.sign(tx - fx) || 1;
  const ground = y(e.to), cy = ground - size * 0.55;
  const S = size * (e.big ? 1.3 : 0.85);
  const fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
  const h = (i) => { const n = Math.sin(seed * 37.1 + i * 91.7) * 43758.5; return n - Math.floor(n); };
  const v = { fx, tx, cy, dir, size, S, color, seed, fade, k, tilt: Math.sin(seed) * 0.3 };
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (c.t > 0) {
    const pts = (CUTS[e.cat] || CUTS.sword)(ctx, v);
    if (BURSTS[e.el]) {
      // 附著在軌跡上的屬性碎片：大招多、普攻點到為止
      const n = e.big ? 7 : 3;
      for (let i = 0; i < n; i++) {
        const j = Math.round(lerp(0.2, 0.98, (i + h(i + 40)) / n) * (pts.length - 1));
        const [px, py] = pts[j], [bx, by] = pts[Math.max(0, j - 1)];
        ctx.globalAlpha = fade;
        glyph(ctx, sparkOf(e.el), px + (h(i + 50) - 0.5) * S * 0.2, py + (h(i + 60) - 0.5) * S * 0.2, e.big ? 1.9 : 1.3, h(i + 70) * TAU, color, { t: c.t, vx: px - bx, vy: py - by, k: fade });
      }
      if (e.result === 'hit' && k >= HIT) {
        const g = (k - HIT) / (1 - HIT);
        BURSTS[e.el](ctx, { x: tx, y: cy, ground, R: size * (e.big ? 0.62 : 0.3), g, a: 1 - g ** 3, h, color, seed });
      }
    }
  }
  if (e.swords) swordVolley(ctx, { ...v, k: clamp(c.t / c.len, -0.26, 1) }, clamp(Math.round(e.swords), 2, 12));
  ctx.restore();
}
