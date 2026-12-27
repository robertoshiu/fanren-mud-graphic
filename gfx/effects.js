// 招式特效：兵器軌跡、九靈根火花、飛劍齊出。只負責畫，時間與血量由 battle.js 管。
// 隨機感一律由 c.seed 與粒子的 p.a 推導，同一招重畫時形狀固定、不閃爍。
import { GOLD } from './palette.js';
import { clamp, ease, lerp, mix } from './util.js';
import { gem, metal, plate, taper } from './cloth.js';

const INK = '#0c1c44'; // 靈光的暗部用深青，不用純黑
const hot = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? mix(c, '#ffffff', 0.62) : '#ffffff');

const TAU = Math.PI * 2;
const HIT = 0.45; // 與 battle.js 的結算時點相同

// ── 共用筆法 ──
function line(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}
// 靈力凝成的形體：外圍兩層光暈、半透的身、發亮的邊
function inked(ctx) {
  const c = ctx.fillStyle, style = ctx.strokeStyle, a = ctx.globalAlpha;
  ctx.strokeStyle = c; if (!slim) { ctx.globalAlpha = a * 0.16; ctx.lineWidth = 8; ctx.stroke(); } ctx.globalAlpha = a * 0.34; ctx.lineWidth = 3.6; ctx.stroke();
  ctx.globalAlpha = a * 0.72; ctx.fill();
  ctx.strokeStyle = hot(c); ctx.globalAlpha = a * 0.95; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.strokeStyle = style; ctx.globalAlpha = a;
}
// 線狀火花：光暈墊底、白熱芯在上
function twoTone(ctx, w) {
  const style = ctx.strokeStyle, a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.2; ctx.lineWidth = w + 7; ctx.stroke(); ctx.globalAlpha = a * 0.5; ctx.lineWidth = w + 2.4; ctx.stroke();
  ctx.globalAlpha = a; ctx.strokeStyle = hot(style); ctx.lineWidth = w * 0.8; ctx.stroke(); ctx.strokeStyle = style;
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
// 一道劍氣：由外而內是散光、流光、白熱的芯；dry 是伴隨的光絲條數
let slim = false; // 手機尺寸：光層與光點減量
function stroke(ctx, pts, width, color, alpha, dry = 0) {
  if (slim) { ctx.fillStyle = color; ctx.globalAlpha = alpha * 0.28; ribbon(ctx, pts, (u) => width(u) * 2.2 + 1); ctx.globalAlpha = alpha * 0.85; ribbon(ctx, pts, width); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = alpha; ribbon(ctx, pts, (u) => width(u) * 0.36); ctx.strokeStyle = ctx.fillStyle = color; return; }
  ctx.fillStyle = color; ctx.globalAlpha = alpha * 0.13; ribbon(ctx, pts, (u) => width(u) * 3.1 + 2); ctx.globalAlpha = alpha * 0.26; ribbon(ctx, pts, (u) => width(u) * 1.8 + 1);
  ctx.globalAlpha = alpha * 0.8; ribbon(ctx, pts, width);
  ctx.fillStyle = hot(color); ctx.globalAlpha = alpha * 0.85; ribbon(ctx, pts, (u) => width(u) * 0.55);
  ctx.fillStyle = '#ffffff'; ctx.globalAlpha = alpha; ribbon(ctx, pts, (u) => width(u) * 0.24);
  for (let i = 1; i <= dry + 1; i++) taper(ctx, pts.slice(0, Math.ceil(pts.length * (0.97 - i * 0.1))).map(([x, y], n) => [x + i * 3.4 + Math.sin(n * 0.7 + i) * 2, y + i * 4.6]), 2.2 - i * 0.3, i % 2 ? hot(color) : color, alpha * 0.8);
  // 沿途灑落的光點
  ctx.fillStyle = '#ffffff'; for (let i = 1; i < pts.length; i += 2) { const [x, y] = pts[i], q = Math.sin(i * 12.9 + pts[0][0]) * 0.5 + 0.5, w = width(i / (pts.length - 1)); ctx.globalAlpha = alpha * (0.3 + q * 0.6); ctx.beginPath(); ctx.arc(x + (q - 0.5) * w * 5, y + Math.cos(i * 7.3) * w * 2.4, 0.5 + q * 1.1, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = ctx.fillStyle = color; ctx.globalAlpha = alpha;
}
// 帶墨邊的屬性色線條
function mark(ctx, pts, w, color, alpha) {
  ctx.globalAlpha = alpha;
  line(ctx, pts); ctx.strokeStyle = color; ctx.globalAlpha = alpha * 0.2; ctx.lineWidth = w * 2.6 + 5; ctx.stroke(); ctx.globalAlpha = alpha * 0.55; ctx.lineWidth = w + 1.6; ctx.stroke();
  ctx.strokeStyle = hot(color); ctx.globalAlpha = alpha; ctx.lineWidth = w * 0.7; ctx.stroke(); ctx.strokeStyle = color;
}
const sample = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const belly = (w) => (u) => w * Math.max(0.03, Math.sin(Math.PI * u ** 0.85)) ** 0.8;

// ── 招式軌跡：每種各自畫出形狀，並回傳主筆的點列供屬性附著 ──
// v.k 為進度（HIT 時命中）；近身兵器的刀光在快打到時才出現，揮擊本身由兵器與殘影表現
const START = 0.27;
const late = (v) => ({ ...v, k: v.k < HIT ? Math.max(0, (v.k - START) / (HIT - START)) * 0.5 : 0.5 + ((v.k - HIT) / (1 - HIT)) * 0.5 });
const after = (v) => clamp((v.k - HIT) / (1 - HIT), 0, 1); // 命中後 0..1
const fly = (v) => clamp((v.k - 0.12) / (HIT - 0.12), 0, 1); // 飛行 0..1
const tip = (w) => (u) => w * (0.12 + 0.88 * u) * Math.min(1, (1 - u) * 5 + 0.04); // 尾細頭粗、末端收尖
// 貼地裂紋與震起的塵環
function crack(ctx, v, w) {
  const g = after(v);
  if (g <= 0) return;
  const { tx, ground, S, color, seed } = v, r = S * w * ease(g * 1.6);
  for (let i = 0; i < 5; i++) {
    const a = lerp(-0.12, Math.PI + 0.12, i / 4), jag = (n) => Math.sin(seed * 9 + i * 5 + n * 3) * 4;
    mark(ctx, [[tx, ground], [tx + Math.cos(a) * r * 0.5, ground + Math.sin(a) * r * 0.1 + jag(1)], [tx + Math.cos(a) * r, ground + Math.sin(a) * r * 0.2 + jag(2) * 0.5]], 2.4 * (1 - g) + 0.6, color, v.fade * (1 - g * 0.5));
  }
  ctx.globalAlpha = v.fade * (1 - g); ctx.strokeStyle = color; ctx.lineWidth = 3.4 * (1 - g) + 0.6;
  ctx.beginPath(); ctx.ellipse(tx, ground, r * 1.15, r * 0.24, 0, 0, TAU); ctx.stroke();
}
// 由 (x0,y0) 到 (x1,y1) 的貫穿直線，頭重尾輕
function pierceLine(ctx, v, [x0, y0], [x1, y1], w) {
  const h = ease((v.k - START) / (HIT - START)), t = ease((v.k - 0.36) / 0.64);
  if (h <= 0) return [];
  const pts = sample(12, (u) => { const s = lerp(t, h, u); return [lerp(x0, x1, s), lerp(y0, y1, s)]; });
  stroke(ctx, pts, tip(w), v.color, v.fade);
  return pts;
}
function crescent(ctx, v, { r, from, sweep, rot, w, len, dry }) {
  if (v.k <= 0) return { pts: [], arc: () => [] }; // 還沒揮到：不附著屬性碎片
  const { tx, cy, dir, k } = v;
  const end = from + sweep * ease(k / 0.55);
  const tail = sweep > 0 ? Math.max(from, end - len * (1 - k * 0.55)) : Math.min(from, end - len * (1 - k * 0.55));
  const cx = tx - dir * r * 0.4, oy = cy + r * 0.05;
  const arc = (R) => sample(18, (u) => { const a = lerp(tail, end, u) + rot; return [cx + dir * Math.cos(a) * R, oy + Math.sin(a) * R * 0.85]; });
  const pts = arc(r);
  stroke(ctx, pts, belly(w), v.color, v.fade, dry);
  return { pts, arc };
}
// 握兵器的手大約在這裡（出手者已前衝）
const handOf = (v) => v.hand || [v.hx + v.dir * v.size * 0.34, v.cy - v.size * 0.05];
const CUTS = {
  // 削、撩：細長新月，外側一絲劍氣
  crescent(ctx, v0) {
    const v = late(v0), up = v.up ? -1 : 1;
    const { pts, arc } = crescent(ctx, v, { r: v.S * 0.7, from: -2.45 * up, sweep: 3.1 * up, rot: 0.2 * up + v.tilt * 0.5, w: v.S * (v.arm === 'blade' ? 0.085 : 0.05), len: 2.5 * up, dry: v.arm === 'blade' ? 3 : 0 });
    if (v.arm !== 'blade' && v.k > 0) mark(ctx, arc(v.S * 0.84).slice(4, 17), 1, v.color, v.fade * 0.8);
    return pts;
  },
  // 刺：一線寒芒貫穿，穿出處盪開兩圈
  needle(ctx, v) {
    const { tx, cy, dir, S } = v, g = after(v);
    const pts = pierceLine(ctx, v, [tx - dir * S * 0.95, cy + S * 0.05], [tx + dir * S * 0.62, cy - S * 0.03], S * 0.05);
    for (const s of [-1, 1]) mark(ctx, pts.slice(3).map(([x, y], i) => [x - dir * 6, y + s * (4 + i * 0.5)]), 0.9, v.color, v.fade * 0.6);
    if (g > 0) for (let i = 0; i < 2; i++) { const r = S * (0.14 + g * (0.24 + i * 0.14)); mark(ctx, sample(20, (u) => [tx + dir * S * (0.12 + i * 0.2) + Math.cos(u * TAU) * r * 0.32, cy + Math.sin(u * TAU) * r]), 2.4 * (1 - g) + 0.5, v.color, v.fade * (1 - g * 0.6)); }
    return pts;
  },
  // 旋身：兩道劍光交叉成十字
  cross(ctx, v0) {
    const v = late(v0);
    const one = crescent(ctx, v, { r: v.S * 0.66, from: -2.5, sweep: 3.2, rot: 0.55, w: v.S * 0.055, len: 2.4, dry: 0 });
    if (v0.k > 0.37) crescent(ctx, { ...late({ ...v0, k: v0.k - 0.1 }), fade: v.fade }, { r: v.S * 0.66, from: 2.5, sweep: -3.2, rot: -0.55, w: v.S * 0.055, len: -2.4, dry: 0 });
    return one.pts;
  },
  // 劈：自頭頂直落的厚重刀光，劈開地面
  cleft(ctx, v0) {
    const v = late(v0), { tx, cy, dir, S, k } = v, h = ease(k / 0.5), t = ease((k - 0.3) / 0.7);
    const pts = sample(16, (u) => { const s = lerp(t * 0.7, h, u); return [tx - dir * (S * 0.42 - Math.sin(s * Math.PI * 0.62) * S * 0.5), lerp(cy - S * 0.95, v.ground - 2, s)]; });
    if (k <= 0) return [];
    stroke(ctx, pts, belly(S * 0.095), v.color, v.fade, 3);
    crack(ctx, v0, 0.6);
    return pts;
  },
  // 橫斬、甩尾：齊腰一道寬弧
  wide(ctx, v0) {
    const v = late(v0), { tx, cy, dir, S, k } = v, h = ease(k / 0.55), t = ease((k - 0.35) / 0.65);
    const pts = sample(18, (u) => { const a = lerp(2.75, 0.2, lerp(t * 0.75, h, u)); return [tx + dir * Math.cos(a) * S * 0.85, cy + S * 0.02 + Math.sin(a) * S * 0.3]; });
    if (k <= 0) return [];
    stroke(ctx, pts, belly(S * 0.075), v.color, v.fade, 3);
    return pts;
  },
  // 鞭：自手中甩出的波浪長線，末端炸一聲脆響
  lash(ctx, v) {
    const { tx, cy, dir, k, S } = v;
    const p = ease((k - 0.2) / (HIT - 0.2)), [hx, hy] = handOf(v);
    if (p <= 0) return [];
    const amp = S * 0.34 * (1 - 0.45 * p);
    const pts = sample(32, (u) => [lerp(hx, lerp(hx, tx + dir * 6, p), u), lerp(hy, cy, u) - Math.sin(u * Math.PI * 2.4 - p * 2) * amp * Math.sin(Math.PI * Math.min(1, u * 1.05))]);
    stroke(ctx, pts, (u) => S * lerp(0.024, 0.008, u) + 0.5, v.color, v.fade);
    if (k >= HIT) {
      const g = (k - HIT) / (1 - HIT), [ex, ey] = pts[32];
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + v.seed, c = Math.cos(a), s = Math.sin(a);
        mark(ctx, [[ex + c * (5 + g * 10), ey + s * (5 + g * 10)], [ex + c * (14 + g * 18), ey + s * (14 + g * 18)]], 2.2, v.color, v.fade);
      }
    }
    return pts;
  },
  // 纏：繩索或藤蔓自手中飛出，在對手身上收緊三圈
  bind(ctx, v) {
    const { tx, cy, dir, k, S, ground } = v, [hx, hy] = handOf(v), p = fly(v), g = after(v);
    const w = () => S * 0.014 + 0.7;
    const pts = sample(26, (u) => { const s = u * p; return [lerp(hx, tx, s), lerp(hy, cy, s) - Math.sin(s * Math.PI * 3 + 0.4) * S * 0.12 * (1 - g)]; });
    if (v.arm === 'whip' || g < 0.5) stroke(ctx, pts, w, v.color, v.fade * (v.arm === 'whip' ? 1 : 1 - g * 2));
    const wrap = ease((k - HIT * 0.8) / 0.35), R = S * lerp(0.42, 0.24, ease(g * 1.4));
    if (wrap > 0) for (let i = 0; i < 3; i++) {
      const y = lerp(ground - S * 0.18, cy - S * 0.24, i / 2);
      stroke(ctx, sample(22, (u) => { const a = u * wrap * 6.6 + i; return [tx + Math.cos(a) * R, y + Math.sin(a) * R * 0.24 + (u - 0.5) * 6]; }), (u) => (Math.sin(u * wrap * 6.6 + i) > -0.15 ? 1 : 0.3) * w(), v.color, v.fade); // 繞到身後的半圈較細
    }
    return pts;
  },
  // 棍：直線橫掃，撞上後推出震波
  ram(ctx, v) {
    const { tx, cy, dir, k, S } = v;
    const head = ease((k - START) / (HIT - START)), tail = ease((k - 0.36) / 0.64);
    const pos = (s) => [tx + dir * S * lerp(-0.85, 0.1, s), cy + S * lerp(-0.14, 0.04, s)];
    const pts = sample(10, (u) => pos(lerp(tail * 0.8, head, u)));
    if (head <= 0) return [];
    stroke(ctx, pts, tip(S * 0.065), v.color, v.fade, 2);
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
  // 砸：柱狀落勢，地面炸開
  quake(ctx, v0) {
    const v = late(v0), { tx, cy, S, k, dir } = v, h = ease(k / 0.42), t = ease((k - 0.3) / 0.7);
    const pts = sample(10, (u) => [tx - dir * S * 0.2 * (1 - lerp(t, h, u)), lerp(cy - S * 0.85, v.ground - 3, lerp(t, h, u))]);
    if (k <= 0) return [];
    stroke(ctx, pts, tip(S * 0.075), v.color, v.fade, 2);
    crack(ctx, v0, 0.8);
    const g = after(v0);
    if (g > 0) for (let i = 0; i < 7; i++) { const s = i - 3, up = Math.sin(Math.min(1, g * 1.2) * Math.PI) * S * (0.3 + v.h(i) * 0.4); at(ctx, tx + s * S * (0.13 + g * 0.12), v.ground - up, v.h(i) * 6 + g * 3, () => { ctx.globalAlpha = v.fade; ctx.fillStyle = v.color; ctx.strokeStyle = INK; const q = S * 0.032 * (1 + v.h(i + 9)); line(ctx, [[-q, -q], [q, -q * 0.6], [q * 0.8, q], [-q * 0.7, q * 0.8]]); ctx.closePath(); inked(ctx); }); }
    return pts;
  },
  // 槍：直線貫出，槍尖帶旋
  lance(ctx, v) {
    const { tx, cy, dir, S } = v;
    const pts = pierceLine(ctx, v, [tx - dir * S * 1.15, cy + S * 0.06], [tx + dir * S * 0.75, cy - S * 0.04], S * 0.055);
    if (pts.length > 2) for (const s of [0, Math.PI]) mark(ctx, pts.map(([x, y], i) => [x, y + Math.sin(i * 0.9 + s + v.k * 12) * S * (0.05 + i * 0.012)]), 1.5, v.color, v.fade * 0.85);
    const g = after(v);
    if (g > 0) for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.34, r0 = S * (0.3 + g * 0.3), r1 = S * (0.45 + g * 0.55); mark(ctx, [[tx + dir * Math.cos(a) * r0, cy + Math.sin(a) * r0], [tx + dir * Math.cos(a) * r1, cy + Math.sin(a) * r1]], 2, v.color, v.fade * (1 - g * 0.4)); }
    return pts;
  },
  // 拳：拳風層層，命中處炸開短促的放射線
  fist(ctx, v) {
    const { tx, cy, dir, S } = v, g = after(v);
    if (v.k < 0.2) return [];
    if (v.k < HIT) {
      const front = tx - dir * S * lerp(0.7, 0.1, fly(v));
      for (let i = 0; i < 3; i++) stroke(ctx, sample(12, (u) => { const a = lerp(-1.15, 1.15, u), r = S * (0.24 - i * 0.05); return [front - dir * (i * S * 0.15 + r - Math.cos(a) * r), cy + Math.sin(a) * r]; }), belly(S * (0.035 - i * 0.008)), v.color, v.fade * (1 - i * 0.2));
      return [[front - dir * S * 0.4, cy], [front, cy]];
    }
    const r = S * (0.14 + ease(g) * 0.22);
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + v.seed, q = i % 2 ? 1.2 : 1.5; stroke(ctx, sample(3, (u) => { const s = lerp(r * 0.75, r * q, u); return [tx + Math.cos(a) * s, cy + Math.sin(a) * s * 0.9]; }), (u) => S * 0.026 * (1 - u) + 0.3, v.color, v.fade); }
    ctx.globalAlpha = v.fade * (1 - g) * 0.9; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(tx, cy, S * 0.13 * (1 - g), 0, TAU); ctx.fill();
    return [[tx - r, cy], [tx, cy], [tx + r, cy]];
  },
  // 掌：一枚巨大掌印推到對手身上
  palm(ctx, v) {
    const { tx, cy, dir, S, color } = v, p = ease(fly(v)), g = after(v);
    const x = lerp(v.hx + dir * v.size * 0.5, tx, p), s = S * lerp(0.16, 0.34, p) * (1 + g * 0.3);
    ctx.save(); ctx.translate(x, cy); ctx.scale(dir * s, s);
    // 掌心在前：四指朝上、拇指在旁，略扁成透視
    const hand = () => { ctx.beginPath(); ctx.ellipse(0, 0.24, 0.42, 0.5, 0, 0, TAU); for (const [fx, fy, r, q] of [[-0.33, -0.44, 0.11, -0.16], [-0.1, -0.6, 0.12, -0.05], [0.13, -0.58, 0.12, 0.07], [0.35, -0.42, 0.1, 0.18], [-0.5, 0.06, 0.12, -0.8]]) { ctx.moveTo(fx + r, fy); ctx.ellipse(fx, fy, r, 0.36, q, 0, TAU); } };
    ctx.fillStyle = color; for (const [q, al] of [[1.5, 0.12], [1.28, 0.2], [1.12, 0.32]]) { ctx.globalAlpha = v.fade * al; ctx.save(); ctx.scale(q, q); hand(); ctx.fill(); ctx.restore(); }
    { const g2 = ctx.createRadialGradient(0, 0.1, 0.05, 0, 0.05, 1); g2.addColorStop(0, '#ffffff'); g2.addColorStop(0.35, hot(color)); g2.addColorStop(1, color); ctx.globalAlpha = v.fade * 0.86; ctx.fillStyle = g2; hand(); ctx.fill(); }
    ctx.globalAlpha = v.fade * 0.8; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.035; ctx.beginPath(); ctx.moveTo(-0.3, 0.08); ctx.quadraticCurveTo(0, 0.22, 0.32, 0.02); ctx.moveTo(-0.26, 0.24); ctx.quadraticCurveTo(-0.02, 0.36, 0.06, 0.66); ctx.stroke();
    ctx.restore();
    for (let i = 1; i <= 3 && g <= 0; i++) mark(ctx, [[x - dir * s * (0.6 + i * 0.35), cy + (i - 2) * s * 0.5], [x - dir * s * (1.2 + i * 0.4), cy + (i - 2) * s * 0.5]], 1.6, color, v.fade * 0.7);
    if (g > 0) { const r = S * (0.4 + g * 0.35); mark(ctx, sample(26, (u) => [tx + Math.cos(u * TAU) * r, cy + Math.sin(u * TAU) * r]), 3 * (1 - g) + 0.6, color, v.fade * (1 - g * 0.5)); }
    return [[x - dir * s, cy], [x, cy], [x + dir * s * 0.5, cy]];
  },
  // 指、光、箭：自指尖射出的細長光束
  beam(ctx, v) {
    const { tx, cy, dir, S } = v, [hx, hy] = handOf(v), h = ease(fly(v)), g = after(v), thin = 1 - ease(g);
    const pts = sample(12, (u) => [lerp(hx, tx + dir * S * 0.3 * (g > 0 ? 1 : 0), u * h), lerp(hy, cy, u * h)]);
    stroke(ctx, pts, (u) => S * 0.038 * thin * Math.min(1, u * 5 + 0.2) * Math.min(1, (1 - u) * 6 + 0.05) + 0.4, v.color, v.fade);
    for (let i = 0; i < 3; i++) { const u = clamp(h * (0.3 + i * 0.28), 0, 1), x = lerp(hx, tx, u), r = S * (0.09 + i * 0.03) * (0.4 + thin * 0.6); mark(ctx, sample(16, (q) => [x + Math.cos(q * TAU) * r * 0.35, lerp(hy, cy, u) + Math.sin(q * TAU) * r]), 1.4, v.color, v.fade * thin); }
    return pts;
  },
  // 爪：三道撕裂的抓痕
  claws(ctx, v) {
    const { tx, cy, dir, S } = v, cut = ease((v.k - HIT * 0.7) / 0.28);
    if (cut <= 0) return [];
    const rows = [-1, 0, 1].map((i) => sample(10, (u) => { const s = u * cut; return [tx + dir * (i * S * 0.17 - S * 0.22 + s * S * 0.4 + Math.sin(s * Math.PI) * S * 0.07), cy - S * 0.42 + s * S * 0.8 + Math.abs(i) * S * 0.05]; }));
    rows.forEach((c, i) => stroke(ctx, c, belly(S * (i === 1 ? 0.04 : 0.03)), v.color, v.fade));
    return rows[1];
  },
  // 腿：自下而上的弧，帶一枚靴影與塵土
  heel(ctx, v0) {
    const v = late(v0), { tx, cy, dir, S, k } = v, h = ease(k / 0.5), t = ease((k - 0.35) / 0.65), g = after(v0);
    const pts = sample(16, (u) => { const a = lerp(1.35, -0.75, lerp(t * 0.7, h, u)); return [tx - dir * S * 0.42 + dir * Math.cos(a) * S * 0.62, cy + S * 0.08 + Math.sin(a) * S * 0.55]; });
    if (k <= 0) return [];
    stroke(ctx, pts, (u) => S * 0.06 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)), v.color, v.fade, 2);
    if (g > 0) { for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, r = S * (0.22 + g * 0.4); mark(ctx, [[tx + dir * Math.cos(a) * r, cy - S * 0.08 + Math.sin(a) * r], [tx + dir * Math.cos(a) * r * 1.4, cy - S * 0.08 + Math.sin(a) * r * 1.4]], 2.4 * (1 - g) + 0.6, v.color, v.fade); } }
    return pts;
  },
  // 靈球拖尾飛出，命中擴散成環
  orb(ctx, v) {
    const { fx, tx, cy, dir, k, S, size } = v;
    const p = clamp(k / HIT, 0, 1);
    const pos = (s) => [lerp(fx + dir * size * 0.36, tx, s), cy - Math.sin(Math.PI * s) * size * 0.22];
    const pts = sample(14, (u) => pos(lerp(Math.max(0, p - 0.55), p, u)));
    const [ox, oy] = pos(p);
    if (k < HIT + 0.25) {
      const a = v.fade * (k < HIT ? 1 : 1 - (k - HIT) * 4), r = S * 0.1;
      stroke(ctx, pts, (u) => S * 0.075 * u + 0.3, v.color, a);
      const disc = (R, fill, alpha) => { ctx.globalAlpha = alpha; ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(ox, oy, R, 0, TAU); ctx.fill(); };
      disc(r * 2.6, v.color, a * 0.14); disc(r * 1.7, v.color, a * 0.28); disc(r, v.color, a); disc(r * 0.72, hot(v.color), a); disc(r * 0.45, '#ffffff', a);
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
  // 符：三張黃符先後飛出，貼住後燃起
  paper(ctx, v) {
    const { tx, cy, dir, S, color } = v, [hx, hy] = handOf(v), g = after(v), P = [];
    for (let i = 0; i < 3; i++) {
      const s = ease(clamp((v.k - i * 0.05) / (HIT - 0.1), 0, 1)), ex = tx + (i - 1) * S * 0.24, ey = cy + [0.02, -0.24, 0.12][i] * S;
      const x = lerp(hx, ex, s), y = lerp(hy, ey, s) - Math.sin(s * Math.PI) * S * (0.25 + i * 0.14);
      P.push([x, y]);
      at(ctx, x, y, s < 1 ? Math.sin(v.k * 26 + i * 2) * 0.35 + dir * 0.3 : (i - 1) * 0.16, () => {
        const w = S * 0.085, H = S * 0.2;
        ctx.fillStyle = color; for (const [q, al] of [[7, 0.14], [3.4, 0.3]]) { ctx.globalAlpha = v.fade * al; ctx.fillRect(-w - q, -H - q, (w + q) * 2, (H + q) * 2); } ctx.globalAlpha = v.fade; { const g2 = ctx.createLinearGradient(0, -H, 0, H); g2.addColorStop(0, '#fff3c0'); g2.addColorStop(1, '#d9a848'); ctx.fillStyle = g2; } ctx.fillRect(-w, -H, w * 2, H * 2); ctx.strokeStyle = '#fff8dc'; ctx.lineWidth = 0.8; ctx.strokeRect(-w + 1.4, -H + 1.4, w * 2 - 2.8, H * 2 - 2.8);
        ctx.strokeStyle = '#c23a2c'; ctx.lineWidth = 1.7; line(ctx, [[0, -H * 0.8], [0, H * 0.75]]); ctx.stroke(); line(ctx, [[-w * 0.6, -H * 0.5], [w * 0.6, -H * 0.4], [-w * 0.6, -H * 0.05], [w * 0.6, H * 0.1], [-w * 0.5, H * 0.45], [w * 0.5, H * 0.5]]); ctx.stroke();
      });
      if (g > 0) { const r = S * (0.08 + g * 0.26); mark(ctx, sample(16, (u) => [ex + Math.cos(u * TAU) * r, ey + Math.sin(u * TAU) * r]), 2.6 * (1 - g) + 0.5, color, v.fade * (1 - g * 0.4)); }
    }
    return P;
  },
  // 印：一方大印自高處壓下
  seal(ctx, v) {
    const { tx, S, color, ground, cy } = v, p = clamp(v.k / HIT, 0, 1) ** 2.4, g = after(v), w = S * 0.31;
    const y = lerp(cy - S * 1.05, ground - w * 1.02, p), a = v.fade * clamp(v.k * 9, 0, 1);
    ctx.globalAlpha = a * 0.22; ctx.fillStyle = color; line(ctx, [[tx - w, y - w * 1.1], [tx + w, y - w * 1.1], [tx + w * 1.15, ground], [tx - w * 1.15, ground]]); ctx.closePath(); ctx.fill(); // 落印的光柱
    ctx.fillStyle = color; for (const [q, al] of [[12, 0.12], [6, 0.24]]) { ctx.globalAlpha = a * al; ctx.fillRect(tx - w - q, y - w - q, (w + q) * 2, w * 1.5 + q * 2); }
    ctx.globalAlpha = a; const m = metal('#d9b25c'), jade = { hi: '#ffffff', light: hot(color), fill: color, dark: mix(color, '#0a1638', 0.62) };
    plate(ctx, (c) => c.roundRect(tx - w, y - w, w * 2, w * 1.5, w * 0.08), jade, tx - w, y - w, tx + w, y + w * 0.5, 1); // 玉身
    for (const q of [-1, 0.36]) plate(ctx, (c) => c.roundRect(tx - w * 1.05, y + w * q, w * 2.1, w * 0.16, 2), m, tx - w, 0, tx + w, 0, 0.6); // 金箍
    plate(ctx, (c) => { c.moveTo(tx - w * 0.66, y - w); c.bezierCurveTo(tx - w * 0.8, y - w * 1.5, tx - w * 0.2, y - w * 1.3, tx - w * 0.24, y - w * 1.7); c.quadraticCurveTo(tx, y - w * 1.95, tx + w * 0.24, y - w * 1.7); c.bezierCurveTo(tx + w * 0.2, y - w * 1.3, tx + w * 0.8, y - w * 1.5, tx + w * 0.66, y - w); c.closePath(); }, m, tx - w * 0.6, y - w * 1.8, tx + w * 0.6, y - w, 0.8); gem(ctx, tx, y - w * 1.38, w * 0.13, color); // 獸鈕
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = Math.max(1.4, w * 0.06); line(ctx, [[tx - w * 0.62, y - w * 0.66], [tx + w * 0.62, y - w * 0.66], [tx + w * 0.62, y - w * 0.3], [tx - w * 0.62, y - w * 0.3], [tx - w * 0.62, y + w * 0.12], [tx + w * 0.62, y + w * 0.12]]); ctx.stroke();
    crack(ctx, v, 0.75);
    return [[tx - w, y], [tx, y], [tx + w, y]];
  },
  // 音：古鐘虛影震響，音波一圈圈盪向對手
  chime(ctx, v) {
    const { tx, cy, dir, S, color } = v, [hx, hy0] = handOf(v), hy = hy0 - v.size * 0.36, bw = v.size * 0.17, sw = Math.sin(v.k * 22) * 0.2 * (1 - v.k);
    at(ctx, hx + dir * v.size * 0.06, hy, sw, () => { ctx.globalAlpha = v.fade; ctx.fillStyle = GOLD; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-bw, bw); ctx.quadraticCurveTo(-bw * 0.75, bw * 0.3, -bw * 0.66, -bw * 0.6); ctx.quadraticCurveTo(0, -bw * 1.6, bw * 0.66, -bw * 0.6); ctx.quadraticCurveTo(bw * 0.75, bw * 0.3, bw, bw); ctx.closePath(); inked(ctx); { const g2 = ctx.createLinearGradient(-bw, 0, bw, 0), m = metal('#d9b25c'); [[0, m.dark], [0.25, m.fill], [0.42, m.hi], [0.6, m.fill], [1, m.dark]].forEach(([q, c]) => g2.addColorStop(q, c)); ctx.fillStyle = g2; ctx.fill(); } ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 1.2; line(ctx, [[-bw * 0.74, 0], [bw * 0.74, 0]]); ctx.stroke(); ctx.beginPath(); ctx.arc(0, bw * 1.12, bw * 0.2, 0, TAU); ctx.stroke(); });
    const pts = [];
    for (let i = 0; i < 4; i++) {
      const s = clamp((v.k - i * 0.09) / HIT, 0, 1.25), x = lerp(hx, tx, s), r = S * (0.16 + s * 0.26);
      if (s <= 0 || s >= 1.25) continue;
      stroke(ctx, sample(16, (u) => { const a = lerp(-1.05, 1.05, u); return [x + dir * (Math.cos(a) * r * 0.5 - r * 0.4), lerp(hy, cy, Math.min(1, s)) + Math.sin(a) * r]; }), belly(S * 0.02 + 0.7), color, v.fade * (1 - i * 0.14));
      pts.push([x, lerp(hy, cy, Math.min(1, s))]);
    }
    return pts;
  },
  // 天降：雲渦開處，光柱與流矢連落
  sky(ctx, v) {
    const { tx, cy, S, ground, color, dir } = v, open = ease(fly(v) * 1.3), top = cy - S * 1.05, pts = [];
    for (let i = 0; i < 3; i++) mark(ctx, sample(24, (u) => { const a = u * TAU * 0.8 + v.k * 5 + i * 2; const r = S * (0.2 + i * 0.12) * open; return [tx + Math.cos(a) * r * 1.5, top + Math.sin(a) * r * 0.32]; }), 2, color, v.fade * 0.9);
    for (let i = 0; i < 5; i++) {
      const s = clamp((v.k - 0.16 - i * 0.055) / 0.2, 0, 1); if (s <= 0) continue;
      const x = tx + (((i * 2) % 5) - 2) * S * 0.17, big = i === 2 ? 1.7 : 1, y1 = lerp(top, ground - S * 0.06, s), y0 = lerp(top, ground - S * 0.4, clamp((v.k - 0.3 - i * 0.055) / 0.4, 0, 1));
      const col = sample(6, (u) => [x - dir * (1 - u) * S * 0.12, lerp(y0, y1, u)]); stroke(ctx, col, (u) => S * 0.022 * big * (0.3 + u) + 0.5, color, v.fade); if (i === 2) pts.push(...col);
      if (s >= 1) { const q = clamp((v.k - 0.36 - i * 0.055) / 0.4, 0, 1); ctx.globalAlpha = v.fade * (1 - q); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, ground - 2, S * (0.06 + q * 0.2), S * (0.02 + q * 0.05), 0, 0, TAU); ctx.stroke(); }
    }
    return pts;
  },
  // 飛刃：四枚月牙旋轉著射去
  blades(ctx, v) {
    const { tx, cy, dir, S, color } = v, [hx, hy] = handOf(v), P = [];
    for (let i = 0; i < 4; i++) {
      const s = clamp((v.k - i * 0.06) / (HIT - 0.12), 0, 1), g = clamp((v.k - i * 0.06 - HIT + 0.12) / 0.4, 0, 1); if (g >= 1) continue;
      const x = lerp(hx, tx, s) + dir * g * S * 0.5, y = lerp(hy, cy + (i - 1.5) * S * 0.16, s) - Math.sin(s * Math.PI) * S * (0.34 - i * 0.2), r = S * 0.15;
      P.push([x, y]);
      at(ctx, x, y, dir * v.k * 24 + i, () => { ctx.globalAlpha = v.fade * (1 - g); ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(0, 0, r, -1.9, 1.9); ctx.quadraticCurveTo(r * 0.5, 0, r * Math.cos(-1.9), r * Math.sin(-1.9)); ctx.closePath(); inked(ctx); });
    }
    return P.length > 1 ? P : [[tx - dir * S * 0.2, cy], [tx, cy]];
  },
  // 焰浪、振翅：三股氣流直接捲去，不必有扇
  gale(ctx, v) { return CUTS.fan(ctx, { ...v, bare: true }); },
  // 扇：扇面一揮，捲起三股氣流
  fan(ctx, v) {
    const { tx, cy, dir, S, color, size } = v, [hx, hy] = handOf(v), open = ease(v.k * 5), r = size * 0.34;
    ctx.save(); ctx.translate(hx, hy); ctx.scale(dir, 1); ctx.rotate(lerp(-1.5, 0.15, ease(v.k / 0.36)));
    for (let i = 0; i < 7 && !v.bare; i++) { const a = (i - 3) * 0.2 * open; ctx.globalAlpha = v.fade; ctx.fillStyle = i % 2 ? '#ffffff' : color; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a - 0.1 * open, a + 0.1 * open); ctx.closePath(); inked(ctx); }
    ctx.restore();
    const head = ease((v.k - 0.1) / (HIT - 0.1)), tail = ease((v.k - 0.4) / 0.6), rows = [-1, 0, 1].map((i) => sample(22, (u) => { const s = lerp(tail, head, u); return [lerp(hx + dir * r, tx + dir * S * 0.25, s), lerp(hy, cy + i * S * 0.26, s) + Math.sin(s * 9 + i * 2 + v.k * 6) * S * 0.09]; }));
    if (head > 0) rows.forEach((q, i) => stroke(ctx, q, belly(S * (i === 1 ? 0.042 : 0.028)), color, v.fade));
    return rows[1];
  },
  // 獠牙：上下兩排利齒咬合
  fangs(ctx, v) {
    const { tx, cy, S, color } = v, shut = clamp((v.k - 0.18) / (HIT - 0.18), 0, 1) ** 2, g = after(v), gap = S * lerp(0.42, 0.05, shut) + g * S * 0.1, w = S * 0.32;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = tx + (i - 2) * w * 0.42, big = i === 1 || i === 3 ? 1.35 : 0.9, y = cy + s * gap; ctx.globalAlpha = v.fade * clamp((v.k - 0.16) * 9, 0, 1); ctx.fillStyle = '#f6f0de'; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x - w * 0.17, y + s * S * 0.16 * big); ctx.quadraticCurveTo(x - w * 0.03, y + s * S * 0.05, x, y - s * S * 0.08 * big); ctx.quadraticCurveTo(x + w * 0.06, y + s * S * 0.05, x + w * 0.17, y + s * S * 0.16 * big); ctx.closePath(); inked(ctx); }
    if (g > 0) for (const s of [-1, 1]) mark(ctx, sample(14, (u) => { const a = lerp(0.35, Math.PI - 0.35, u); return [tx + Math.cos(a) * w * (0.9 + g * 0.3), cy + s * Math.sin(a) * S * (0.12 + g * 0.2)]; }), 2.4 * (1 - g) + 0.6, color, v.fade);
    return [[tx - w, cy], [tx, cy], [tx + w, cy]];
  },
  // 御劍：飛劍本身由 swordVolley 畫，這裡只有劍指引出的一縷劍意
  rain(ctx, v) {
    const { tx, cy, S } = v, [hx, hy] = handOf(v), h = ease(fly(v)), t = ease((v.k - 0.2) / 0.5);
    const pts = sample(12, (u) => { const s = lerp(t, h, u); return [lerp(hx, tx, s), lerp(hy, cy, s) - Math.sin(s * Math.PI) * S * 0.16]; });
    mark(ctx, pts, 1.4, v.color, v.fade * 0.8);
    return pts;
  },
};
export const CUT_NAMES = Object.freeze(Object.keys(CUTS));

// ── 兵器揮過的殘影：trail 為 [{ t, x0, y0, x1, y1 }]，t 是經過的毫秒 ──
export function drawTrail(ctx, trail, color, life = 150) {
  if (trail.length < 2) return;
  ctx.save();
  // 把每格的兵器位置平滑成一片光幕：外緣最亮，往握柄處散去
  const fine = (kx, ky) => { const p = trail.map((q) => [q[kx], q[ky]]), out = []; for (let i = 0; i < p.length - 1; i++) { const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]]; for (let k = 0; k < 6; k++) { const t = k / 6, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3))); } } out.push(p[p.length - 1]); return out; };
  const tip = fine('x1', 'y1'), root = fine('x0', 'y0'), n = tip.length - 1, age = Math.max(0, 1 - trail[trail.length - 1].t / life);
  for (const [f, al] of [[0.1, 0.16], [0.45, 0.24], [0.74, 0.4]]) { ctx.globalAlpha = al * age; ctx.fillStyle = f > 0.7 ? hot(color) : color; ctx.beginPath(); tip.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); for (let i = n; i >= 0; i--) { const k = f * (i / n) + (1 - i / n), q = Math.min(1, k); ctx.lineTo(root[i][0] + (tip[i][0] - root[i][0]) * (1 - (1 - q) * (i / n)), root[i][1] + (tip[i][1] - root[i][1]) * (1 - (1 - q) * (i / n))); } ctx.closePath(); ctx.fill(); }
  taper(ctx, tip, 7, color, 0.4 * age); taper(ctx, tip, 2.6, '#ffffff', 0.95 * age);
  ctx.restore();
}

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
    const w = len * 0.06, L = len * 1.15;
    ctx.fillStyle = color; for (const [q, al] of [[4.4, 0.14], [2.5, 0.28]]) { ctx.globalAlpha = alpha * al; ctx.beginPath(); ctx.ellipse(L * 0.1, 0, L * 0.6, w * q, 0, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = alpha; plate(ctx, (c) => { c.moveTo(L * 0.62, 0); c.lineTo(L * 0.44, -w); c.lineTo(-L * 0.2, -w * 0.8); c.lineTo(-L * 0.2, w * 0.8); c.lineTo(L * 0.44, w); c.closePath(); }, { hi: '#ffffff', light: '#ffffff', fill: hot(color), dark: color }, 0, -w, 0, w, 0.5);
    plate(ctx, (c) => { c.moveTo(-L * 0.18, -w * 0.8); c.quadraticCurveTo(-L * 0.2, -w * 3, -L * 0.13, -w * 3.4); c.quadraticCurveTo(-L * 0.16, -w, -L * 0.1, 0); c.quadraticCurveTo(-L * 0.16, w, -L * 0.13, w * 3.4); c.quadraticCurveTo(-L * 0.2, w * 3, -L * 0.18, w * 0.8); c.lineTo(-L * 0.4, w * 0.5); c.lineTo(-L * 0.42, 0); c.lineTo(-L * 0.4, -w * 0.5); c.closePath(); }, metal(GOLD), -L * 0.2, -w * 3, -L * 0.2, w * 3, 0.4);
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
  slim = size < 110;
  const fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
  const h = (i) => { const n = Math.sin(seed * 37.1 + i * 91.7) * 43758.5; return n - Math.floor(n); };
  const v = { fx, hx: fx + (c.dx || 0), tx, cy, ground, dir, size, S, color, seed, fade, k, h, arm: c.arm, hand: c.hand, up: c.move === 'rise' || c.move === 'drag', tilt: Math.sin(seed) * 0.3 };
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (c.t > 0) {
    const pts = (CUTS[c.cut] || CUTS.crescent)(ctx, v);
    if (BURSTS[e.el]) {
      // 附著在軌跡上的屬性碎片：大招多、普攻點到為止
      const n = slim ? (e.big ? 4 : 2) : e.big ? 7 : 3;
      for (let i = 0; i < n && pts.length > 1; i++) {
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
