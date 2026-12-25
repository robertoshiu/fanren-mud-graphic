// 水墨筆法：天空、遠山、皴擦、霧帶、樹石與建築。座標單位為 CSS 像素，呼叫端先設好縮放。
import { clamp, lerp, mix, rgba } from './util.js';

export function sky(ctx, w, h, P) {
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.86);
  g.addColorStop(0, P.top); g.addColorStop(0.55, P.mid); g.addColorStop(1, P.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// 日月：夜晚為月，其餘為淡日；位置隨時辰由東向西
export function luminary(ctx, w, h, P, shichen, R) {
  const t = P.night ? ((shichen + 2) % 12) / 4 : (shichen - 3) / 6;
  const x = lerp(w * 0.86, w * 0.14, clamp(t, 0, 1));
  const y = h * (0.46 - Math.sin(clamp(t, 0, 1) * Math.PI) * 0.28);
  const r = Math.max(9, h * 0.075);
  const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 7);
  halo.addColorStop(0, P.night ? 'rgba(196,212,250,.2)' : 'rgba(255,238,196,.5)');
  halo.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 7, y - r * 7, r * 14, r * 14);
  ctx.fillStyle = P.night ? '#e9eeff' : '#fff0cb';
  ctx.globalAlpha = P.night ? 0.92 : 0.8;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  if (P.night) {
    for (let i = 0; i < 46; i++) {
      ctx.globalAlpha = R.range(0.15, 0.75);
      ctx.fillStyle = '#dfe7ff';
      const s = R.range(0.5, 1.4);
      ctx.fillRect(R() * w, R() * h * 0.55, s, s);
    }
    ctx.globalAlpha = 1;
  }
}

// 山稜：數座尖峰取最大值，再加細碎起伏；回傳 x → y
export function ridgeLine(w, base, height, R, noise, { peaks = 5, sharp = 1.15, rough = 0.12 } = {}) {
  const list = Array.from({ length: peaks }, (_, i) => ({
    x: ((i + R.range(0.1, 0.9)) / peaks) * w * 1.16 - w * 0.08,
    s: w * R.range(0.09, 0.21), k: R.range(0.45, 1), p: sharp * R.range(0.8, 1.25),
  }));
  const f1 = R.range(16, 26), f2 = R.range(60, 90), o = R() * 60;
  return (x) => {
    let m = 0;
    for (const p of list) m = Math.max(m, p.k * Math.max(0, 1 - Math.abs(x - p.x) / p.s) ** p.p);
    const n = (noise((x / w) * f1 + o) - 0.5) * 0.5 + (noise((x / w) * f2 + o) - 0.5) * rough;
    return base - height * Math.max(0.03, m * 0.86 + n * 0.42 + 0.12);
  };
}

export function ridge(ctx, w, h, line, color, { fade = 0.62, cun = 0, R = null, edge = 0 } = {}) {
  let top = h;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 3) { const y = line(x); if (y < top) top = y; ctx.lineTo(x, y); }
  ctx.lineTo(w, h);
  ctx.closePath();
  const bottom = top + (h - top) * fade;
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, rgba(color, 0.96)); g.addColorStop(0.45, rgba(color, 0.7)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fill();
  if (cun && R) {
    // 披麻皴：順坡而下的短筆
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    for (let i = 0; i < cun; i++) {
      const x = R() * w;
      const y = line(x) + R() ** 1.7 * h * 0.34;
      const dir = Math.sign(line(x + 6) - line(x - 6)) || 1;
      const len = R.range(6, 22);
      ctx.globalAlpha = R.range(0.05, 0.26);
      ctx.lineWidth = R.range(0.6, 2.2);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + dir * len * 0.3, y + len * 0.5, x + dir * len * 0.42, y + len);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  if (edge) {
    ctx.strokeStyle = rgba(color, edge);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 3) ctx.lineTo(x, line(x));
    ctx.stroke();
  }
}

export function mist(ctx, w, y, thick, color, alpha, R, n = 7) {
  for (let i = 0; i < n; i++) {
    const cx = ((i + R()) / n) * w;
    const rx = w * R.range(0.12, 0.28);
    const cy = y + R.range(-0.5, 0.5) * thick;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, (thick * R.range(0.5, 1)) / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(color, alpha)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }
}

// 站立的地面：近景墨色，邊緣不平，帶乾筆
export function ground(ctx, w, h, y, P, R, noise, { bump = 0.05, tint = null } = {}) {
  const o = R() * 60;
  const line = (x) => y + (noise((x / w) * 5 + o) - 0.5) * h * bump * 2 + (noise((x / w) * 46 + o) - 0.5) * h * 0.012;
  const base = tint ? mix(P.ink, tint, 0.22) : P.ink;
  const lit = mix(base, P.low, P.night ? 0.1 : 0.3);
  const g = ctx.createLinearGradient(0, y - h * 0.03, 0, h);
  g.addColorStop(0, rgba(lit, 0.9)); g.addColorStop(0.35, mix(base, lit, 0.35)); g.addColorStop(1, base);
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 4) ctx.lineTo(x, line(x));
  ctx.lineTo(w, h);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = P.ink;
  for (let i = 0; i < w / 7; i++) {
    const x = R() * w;
    const yy = line(x) + R() * (h - y);
    ctx.globalAlpha = R.range(0.08, 0.3);
    ctx.lineWidth = R.range(0.6, 1.8);
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + R.range(8, 34), yy + R.range(-1, 1.5)); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return line;
}

export function grass(ctx, x, y, s, color, R, n = 9) {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = R.range(-0.7, 0.7);
    const l = s * R.range(0.5, 1);
    ctx.lineWidth = R.range(0.7, 1.7);
    ctx.beginPath();
    ctx.moveTo(x + R.range(-s, s) * 0.35, y);
    ctx.quadraticCurveTo(x + a * l * 0.3, y - l * 0.6, x + a * l, y - l);
    ctx.stroke();
  }
}

export function rock(ctx, x, y, s, color, R, light = null) {
  const pts = [[-1, 0], [-0.82, -0.5], [-0.4, -0.86], [0.05, -1], [0.45, -0.72], [0.86, -0.4], [1, 0]].map(([a, b]) => [x + a * s * R.range(0.85, 1.1), y + b * s * 0.72 * R.range(0.8, 1.12)]);
  ctx.beginPath();
  pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.closePath();
  if (light) {
    const g = ctx.createLinearGradient(x - s, y - s, x + s * 0.6, y);
    g.addColorStop(0, light); g.addColorStop(0.55, color); g.addColorStop(1, color);
    ctx.fillStyle = g;
  } else ctx.fillStyle = color;
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = color;
  for (let i = 0; i < 14; i++) {
    ctx.globalAlpha = R.range(0.15, 0.5); ctx.lineWidth = R.range(0.7, 2);
    const a = x + R.range(-0.9, 0.7) * s, b = y - R() * s * 0.7;
    ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + s * R.range(0.1, 0.3), b + s * R.range(0.2, 0.5)); ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}

// 松：曲幹加一叢叢扇形松針
export function pine(ctx, x, y, s, color, R, dir = 1, leaf = null) {
  const pts = [[0, 0], [dir * 0.1, -0.32], [-dir * 0.05, -0.58], [dir * 0.22, -0.92]];
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = s * 0.075 * (1 - i * 0.25);
    ctx.beginPath(); ctx.moveTo(x + pts[i][0] * s, y + pts[i][1] * s);
    ctx.quadraticCurveTo(x + (pts[i][0] + pts[i + 1][0]) * 0.5 * s + s * 0.05 * dir, y + (pts[i][1] + pts[i + 1][1]) * 0.5 * s, x + pts[i + 1][0] * s, y + pts[i + 1][1] * s);
    ctx.stroke();
  }
  const pads = [[0.24, -0.96, 0.3], [0.5, -0.74, 0.27], [-0.32, -0.66, 0.24], [0.34, -0.52, 0.22], [-0.16, -0.84, 0.22], [0.66, -0.58, 0.17]];
  for (const [px, py, pr] of pads) {
    const cx = x + px * dir * s, cy = y + py * s, r = pr * s;
    ctx.lineWidth = s * 0.018;
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.moveTo(x + dir * 0.08 * s, y + (py + 0.16) * s); ctx.lineTo(cx, cy + r * 0.12); ctx.stroke();
    ctx.fillStyle = leaf || color;
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.34, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = leaf || color;
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + (i / 25) * Math.PI;
      const l = r * R.range(0.72, 1.12);
      ctx.globalAlpha = R.range(0.35, 0.95); ctx.lineWidth = Math.max(0.6, s * 0.012);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.2, cy); ctx.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l * 0.5 + r * 0.05); ctx.stroke();
    }
    ctx.strokeStyle = color;
  }
  ctx.globalAlpha = 1;
}

export function bamboo(ctx, x, y, s, color, R) {
  ctx.strokeStyle = color; ctx.lineCap = 'butt';
  const lean = R.range(-0.12, 0.12) * s;
  ctx.lineWidth = Math.max(1.2, s * 0.028);
  for (let i = 0; i < 7; i++) {
    const a = i / 7, b = (i + 0.92) / 7;
    ctx.beginPath(); ctx.moveTo(x + lean * a * a, y - s * a); ctx.lineTo(x + lean * b * b, y - s * b); ctx.stroke();
  }
  ctx.fillStyle = color;
  for (let i = 0; i < 18; i++) {
    const t = R.range(0.4, 1);
    const px = x + lean * t * t, py = y - s * t;
    const a = R.pick([-1, 1]) * R.range(0.2, 1.1) + Math.PI / 2;
    const l = s * R.range(0.09, 0.17);
    ctx.globalAlpha = R.range(0.5, 0.95);
    ctx.save(); ctx.translate(px, py); ctx.rotate(a - Math.PI / 2 + (Math.cos(a) > 0 ? 0.9 : 2.2));
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.5, -l * 0.14, l, 0); ctx.quadraticCurveTo(l * 0.5, l * 0.14, 0, 0); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// 歇山頂：中央高、兩側起翹
export function roof(ctx, cx, y, halfW, rise, color, { gold = null, lift = 0.32 } = {}) {
  const up = rise * lift;
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.44, y - rise);
  ctx.lineTo(cx + halfW * 0.44, y - rise);
  ctx.bezierCurveTo(cx + halfW * 0.56, y - rise * 0.35, cx + halfW * 0.78, y - rise * 0.02, cx + halfW * 1.08, y - up);
  ctx.quadraticCurveTo(cx + halfW * 0.96, y + rise * 0.14, cx + halfW * 0.8, y + rise * 0.12);
  ctx.quadraticCurveTo(cx, y + rise * 0.02, cx - halfW * 0.8, y + rise * 0.12);
  ctx.quadraticCurveTo(cx - halfW * 0.96, y + rise * 0.14, cx - halfW * 1.08, y - up);
  ctx.bezierCurveTo(cx - halfW * 0.78, y - rise * 0.02, cx - halfW * 0.56, y - rise * 0.35, cx - halfW * 0.44, y - rise);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  // 瓦壟
  ctx.save(); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 0.8;
  for (let i = -9; i <= 9; i++) { ctx.beginPath(); ctx.moveTo(cx + (i / 9) * halfW * 0.44, y - rise); ctx.quadraticCurveTo(cx + (i / 9) * halfW * 0.6, y - rise * 0.3, cx + (i / 9) * halfW, y + rise * 0.14); ctx.stroke(); }
  ctx.restore();
  // 正脊與鴟吻
  ctx.fillStyle = gold || color;
  ctx.fillRect(cx - halfW * 0.46, y - rise * 1.08, halfW * 0.92, Math.max(1.2, rise * 0.1));
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(cx + s * halfW * 0.4, y - rise); ctx.lineTo(cx + s * halfW * 0.5, y - rise * 1.3); ctx.lineTo(cx + s * halfW * 0.48, y - rise); ctx.fill();
  }
}

// 殿宇：tiers 層屋頂、柱列、台基；窗內燈火夜晚較亮
export function hall(ctx, cx, base, W, H, P, { tiers = 1, color, gold, glow = 0 } = {}) {
  const plinth = H * 0.12;
  ctx.fillStyle = mix(color, P.low, 0.2);
  ctx.fillRect(cx - W * 0.56, base - plinth, W * 1.12, plinth);
  ctx.fillStyle = color;
  ctx.fillRect(cx - W * 0.6, base - plinth * 0.4, W * 1.2, plinth * 0.4);
  let y = base - plinth;
  let half = W * 0.5;
  const storey = (H - plinth) / (tiers + 0.55);
  for (let i = 0; i < tiers; i++) {
    const bodyH = storey * (i ? 0.46 : 0.6);
    const bw = half * 0.82;
    ctx.fillStyle = mix(color, P.low, 0.12);
    ctx.fillRect(cx - bw, y - bodyH, bw * 2, bodyH);
    if (glow > 0) {
      const g = ctx.createLinearGradient(0, y - bodyH, 0, y);
      g.addColorStop(0, rgba(P.accent, 0.12 * glow)); g.addColorStop(1, rgba(P.accent, 0.72 * glow));
      ctx.fillStyle = g;
      ctx.fillRect(cx - bw * 0.9, y - bodyH * 0.92, bw * 1.8, bodyH * 0.92);
    }
    ctx.fillStyle = color;
    const cols = Math.max(4, Math.round(bw / 9));
    for (let c = 0; c <= cols; c++) ctx.fillRect(cx - bw + (c / cols) * bw * 2 - 0.9, y - bodyH, 1.9, bodyH);
    ctx.fillRect(cx - bw, y - bodyH * 0.45, bw * 2, 0.9);
    y -= bodyH;
    roof(ctx, cx, y, half, storey * 0.42, color, { gold });
    y -= storey * 0.34;
    half *= 0.74;
  }
}

// 山門（牌坊）
export function paifang(ctx, cx, base, W, H, P, color, gold) {
  ctx.fillStyle = color;
  for (const [dx, k] of [[-0.46, 0.72], [-0.2, 1], [0.2, 1], [0.46, 0.72]]) {
    ctx.fillRect(cx + dx * W - W * 0.018, base - H * 0.66 * k, W * 0.036, H * 0.66 * k);
    ctx.fillRect(cx + dx * W - W * 0.034, base - H * 0.06, W * 0.068, H * 0.06);
  }
  ctx.fillRect(cx - W * 0.24, base - H * 0.62, W * 0.48, H * 0.05);
  ctx.fillRect(cx - W * 0.48, base - H * 0.45, W * 0.96, H * 0.04);
  ctx.fillStyle = mix(color, P.accent, 0.5);
  ctx.fillRect(cx - W * 0.1, base - H * 0.575, W * 0.2, H * 0.085);
  roof(ctx, cx, base - H * 0.66, W * 0.27, H * 0.17, color, { gold });
  roof(ctx, cx - W * 0.36, base - H * 0.47, W * 0.16, H * 0.11, color, { gold });
  roof(ctx, cx + W * 0.36, base - H * 0.47, W * 0.16, H * 0.11, color, { gold });
}

// 宣紙纖維：重複貼圖
export function paperTile(R) {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const x = c.getContext('2d');
  for (let i = 0; i < 900; i++) {
    x.globalAlpha = R.range(0.02, 0.1);
    x.fillStyle = R() < 0.5 ? '#fff' : '#000';
    x.fillRect(R() * 160, R() * 160, R.range(0.5, 2), R.range(0.5, 1.4));
  }
  x.lineWidth = 0.5;
  for (let i = 0; i < 60; i++) {
    x.globalAlpha = R.range(0.03, 0.1);
    x.strokeStyle = R() < 0.6 ? '#fff' : '#000';
    const a = R() * 160, b = R() * 160;
    x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + R.range(-9, 9), b + R.range(-9, 9), a + R.range(-16, 16), b + R.range(-6, 6)); x.stroke();
  }
  return c;
}

// 光暈：燈火、熔岩、裂隙、靈光
// 畫風景時登記每一團光，供 lights.js 使用
let sink = null;
export function collectLights(fn) { const got = []; sink = got; try { fn(); } finally { sink = null; } return got; }
export function halo(ctx, x, y, r, color, alpha = 0.5, sy = 1) {
  if (sink) { const m = ctx.getTransform(); sink.push({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f, r: r * Math.hypot(m.a, m.b), color, a: alpha }); }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, sy);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, rgba(color, alpha)); g.addColorStop(0.4, rgba(color, alpha * 0.4)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

// 依點列填色（多邊形）
export function shape(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// 上下兩色的漸層
export function fade(ctx, y0, y1, c0, c1, a0 = 1, a1 = 1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, rgba(c0, a0)); g.addColorStop(1, rgba(c1, a1));
  return g;
}

// 枯樹與虬幹：遞迴分枝；tips 收集枝梢位置，供加葉
export function branch(ctx, x, y, len, angle, width, color, R, depth = 4, tips = null) {
  const bend = R.range(-0.35, 0.35);
  const mx = x + Math.cos(angle + bend) * len * 0.55, my = y + Math.sin(angle + bend) * len * 0.55;
  const ex = x + Math.cos(angle) * len, ey = y + Math.sin(angle) * len;
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(0.6, width);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
  if (depth <= 0) { tips?.push([ex, ey]); return; }
  const n = R() < 0.35 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const a = angle + (i - (n - 1) / 2) * R.range(0.55, 1) + R.range(-0.25, 0.25);
    branch(ctx, ex, ey, len * R.range(0.62, 0.8), lerp(a, -Math.PI / 2, 0.12), width * 0.62, color, R, depth - 1, tips);
  }
}

// 把折線打碎成岩石般的毛邊（中點位移）
export function crag(pts, R, amp = 0.16, depth = 3) {
  let list = pts;
  for (let d = 0; d < depth; d++) {
    const out = [list[0]];
    for (let i = 1; i < list.length; i++) {
      const [a, b] = list[i - 1], [c, e] = list[i];
      const k = R.range(-amp, amp);
      out.push([(a + c) / 2 - (e - b) * k, (b + e) / 2 + (c - a) * k], [c, e]);
    }
    list = out;
  }
  return list;
}

// 填一個（橢）圓
export function oval(ctx, x, y, rx, ry = rx, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
}

// 描一條折線：seg(ctx, x1, y1, x2, y2, …)
export function seg(ctx, ...p) {
  ctx.beginPath(); ctx.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
  ctx.stroke();
}

// 依 seed 決定左右鏡射：at(0..1) 回傳水平座標
export function mirror(R, w) {
  const side = R() < 0.5 ? 0 : 1;
  return { side, at: (t) => (side ? 1 - t : t) * w };
}

export const pale = (c, k) => mix(c, '#ffffff', k);

// 填一個矩形
export function box(ctx, color, x, y, w, h) {
  ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
}

// 設定筆色與線寬
export function pen(ctx, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
}

// 描一段二次曲線
export function quad(ctx, x0, y0, cx, cy, x, y) {
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x, y); ctx.stroke();
}

// 描一個橢圓
export function ring(ctx, x, y, rx, ry, rot = 0, a0 = 0, a1 = Math.PI * 2) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, a0, a1); ctx.stroke();
}
