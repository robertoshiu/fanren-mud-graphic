// 仙俠天地：體積雲、雲海、浮空仙山、靈光飄帶、巨月。由 landscape.js 疊進各層，所有戶外地貌共用。
import { mix, rgba } from './util.js';
import { curve, taper } from './cloth.js';

const TAU = Math.PI * 2;
const { sin, cos, PI, max, min } = Math;
export const lightOf = (P) => (P.night ? '#cfe2ff' : '#fff1cf');

// 一朵有明暗的雲：先鋪暗底，再往光的方向疊亮團
export function cloud(ctx, x, y, w, h, P, R, a = 0.8, lit = 1) {
  const base = mix(P.mid, P.low, 0.45), hi = mix(P.low, lightOf(P), P.night ? 0.5 : 0.85), n = 30;
  // 許多扁而大的淡團互相交疊，邊緣自然暈開
  const puffs = Array.from({ length: n }, (_, i) => { const u = (i + R()) / n; return [x + (u - 0.5) * w, y - sin(u * PI) * h * R.range(0.02, 0.5), h * R.range(0.32, 0.62) * (0.4 + sin(u * PI) * 0.8)]; });
  ctx.save();
  for (const [c, dx, dy, k, al] of [[mix(base, P.top, 0.35), 0, 0.2, 1.3, 0.24], [base, 0, 0, 1.15, 0.26], [hi, -0.16 * lit, -0.24, 0.95, 0.2], ['#ffffff', -0.26 * lit, -0.36, 0.66, P.night ? 0.06 : 0.16]]) for (const [px, py, r] of puffs) { const X = px + dx * r, Y = py + dy * r, q = r * k, g = ctx.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, rgba(c, al * a)); g.addColorStop(0.4, rgba(c, al * a * 0.62)); g.addColorStop(0.75, rgba(c, al * a * 0.18)); g.addColorStop(1, rgba(c, 0)); ctx.save(); ctx.translate(X, Y); ctx.scale(1.7, 0.8); ctx.fillStyle = g; ctx.fillRect(-q, -q, q * 2, q * 2); ctx.restore(); }
  ctx.restore();
}
// 雲海：貼著山腳翻湧，也把人物從背景裡托出來
export function cloudSea(ctx, W, h, y, P, R, a = 0.75, k = 1) { for (let i = 0; i < 9 * k; i++) cloud(ctx, W * (i + R()) / (9 * k), y + R.range(-0.03, 0.05) * h, W * R.range(0.2, 0.36), h * R.range(0.13, 0.24), P, R, a * R.range(0.6, 1)); }

// 天幕：雲氣、星河、巨大日月與光暈
export function heavens(ctx, W, h, P, R, orb) {
  if (P.night) { ctx.save(); ctx.translate(W * 0.55, h * 0.1); ctx.rotate(-0.24); for (let i = 0; i < 34; i++) { const x = R.range(-0.7, 0.7) * W, r = h * R.range(0.1, 0.32), g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba(R.pick(['#4f7fd0', '#6f5fc0', '#3f9fb8', '#8fa8e8']), 0.11)); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.translate(x, R.range(-0.08, 0.1) * h); ctx.scale(1.8, 0.7); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore(); } ctx.restore(); for (let i = 0; i < W * 0.12; i++) { ctx.globalAlpha = R() ** 3 * 0.9; ctx.fillStyle = R() < 0.2 ? '#ffe6b0' : '#e6f0ff'; const s = R.range(0.5, 1.5); ctx.fillRect(R() * W, R() * h * 0.6, s, s); } ctx.globalAlpha = 1; }
  if (orb) { const c = lightOf(P), r = h * (P.night ? 0.17 : 0.12); ctx.save(); ctx.globalCompositeOperation = P.night ? 'lighter' : 'source-over'; for (const [k, a] of [[7, 0.2], [3.4, 0.3], [1.7, 0.42]]) { const g = ctx.createRadialGradient(orb.x, orb.y, r * 0.5, orb.x, orb.y, r * k); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, h); } ctx.restore(); const g = ctx.createRadialGradient(orb.x - r * 0.3, orb.y - r * 0.3, r * 0.1, orb.x, orb.y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, mix(c, '#ffffff', 0.4)); g.addColorStop(1, c); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(orb.x, orb.y, r, 0, TAU); ctx.fill(); if (P.night) { ctx.save(); ctx.clip(); for (let i = 0; i < 9; i++) { const q = r * R.range(0.14, 0.4), X = orb.x + R.range(-0.8, 0.8) * r, Y = orb.y + R.range(-0.8, 0.8) * r, m = ctx.createRadialGradient(X, Y, 0, X, Y, q); m.addColorStop(0, 'rgba(120,140,190,.28)'); m.addColorStop(1, 'rgba(120,140,190,0)'); ctx.fillStyle = m; ctx.fillRect(X - q, Y - q, q * 2, q * 2); } ctx.restore(); } }
  for (let i = 0; i < 6; i++) cloud(ctx, R() * W, h * R.range(0.1, 0.42), W * R.range(0.18, 0.38), h * R.range(0.1, 0.2), P, R, P.night ? 0.42 : 0.62);
}
// 浮空仙山：山體、松影、殿閣、垂瀑
export function isle(ctx, x, y, s, P, R, far) {
  const c = mix(P.depth(0.62), P.low, far), lit = mix(c, lightOf(P), 0.32), dk = mix(c, P.top, 0.45);
  const top = [], bot = [], n = 9; for (let i = 0; i <= n; i++) { const u = i / n; top.push([x + (u - 0.5) * s, y - sin(u * PI) * s * R.range(0.02, 0.16)]); bot.push([x + (u - 0.5) * s * 0.96, y + sin(u * PI) ** 1.6 * s * R.range(0.34, 0.62)]); }
  const g = ctx.createLinearGradient(x - s * 0.4, y - s * 0.1, x + s * 0.3, y + s * 0.6); g.addColorStop(0, lit); g.addColorStop(0.4, c); g.addColorStop(1, dk); ctx.fillStyle = g; ctx.beginPath(); top.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); [...bot].reverse().forEach(([a, b]) => ctx.lineTo(a, b)); ctx.closePath(); ctx.fill();
  for (let i = 1; i < n; i++) taper(ctx, [top[i], [(top[i][0] + bot[i][0]) / 2 + s * 0.02, (top[i][1] + bot[i][1]) / 2], bot[i]], s * 0.05, i % 2 ? dk : lit, 0.5);
  // 殿閣
  const roof = (rx, ry, w, k) => { ctx.fillStyle = dk; ctx.fillRect(rx - w * 0.34, ry - w * 0.34, w * 0.68, w * 0.36); if (P.night) { ctx.fillStyle = '#ffd690'; for (const q of [-0.2, 0, 0.2]) ctx.fillRect(rx + q * w - w * 0.05, ry - w * 0.24, w * 0.1, w * 0.18); } ctx.fillStyle = mix(dk, P.ink, 0.35); ctx.beginPath(); ctx.moveTo(rx - w * 0.62, ry - w * 0.3); ctx.quadraticCurveTo(rx - w * 0.24, ry - w * 0.38, rx - w * 0.16, ry - w * 0.62); ctx.lineTo(rx + w * 0.16, ry - w * 0.62); ctx.quadraticCurveTo(rx + w * 0.24, ry - w * 0.38, rx + w * 0.62, ry - w * 0.3); ctx.closePath(); ctx.fill(); taper(ctx, [[rx - w * 0.62, ry - w * 0.31], [rx - w * 0.2, ry - w * 0.4], [rx - w * 0.14, ry - w * 0.62]], w * 0.045, '#e8c878', 0.8 - far * 0.6); if (k) roof(rx, ry - w * 0.42, w * 0.66, k - 1); };
  roof(x - s * 0.08, y - s * 0.09, s * 0.24, 2); roof(x + s * 0.2, y - s * 0.07, s * 0.14, 0);
  for (let i = 0; i < 5; i++) { const px = x + R.range(-0.42, 0.42) * s, py = y - s * 0.05; ctx.fillStyle = mix(dk, '#1f4a44', 0.4); ctx.beginPath(); ctx.ellipse(px, py - s * 0.05, s * 0.05, s * 0.03, 0, 0, TAU); ctx.ellipse(px + s * 0.03, py - s * 0.08, s * 0.035, s * 0.022, 0, 0, TAU); ctx.fill(); }
  for (const u of [0.32, 0.68]) { const wx = x + (u - 0.5) * s, wy = y - s * 0.02, l = s * 0.95, q = ctx.createLinearGradient(0, wy, 0, wy + l); q.addColorStop(0, rgba(lightOf(P), 0.75 - far * 0.4)); q.addColorStop(1, rgba(lightOf(P), 0)); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(wx - s * 0.012, wy); ctx.lineTo(wx + s * 0.012, wy); ctx.lineTo(wx + s * 0.03, wy + l); ctx.lineTo(wx - s * 0.03, wy + l); ctx.fill(); }
}
// 靈光飄帶：天際流動的青金色光紋
export function qi(ctx, W, h, P, R) {
  ctx.save(); ctx.globalCompositeOperation = P.night ? 'lighter' : 'source-over';
  for (let i = 0; i < 3; i++) { const y = h * R.range(0.14, 0.44), d = R() < 0.5 ? 1 : -1, c = i === 1 ? '#ffdf9a' : P.night ? '#5fd0f0' : '#ffffff', q = curve([W * R.range(-0.1, 0.2), y + d * h * 0.2, W * 0.35, y - d * h * 0.35, W * 0.6, y + d * h * 0.35, W * R.range(0.85, 1.1), y - d * h * 0.16], 26); for (const [w, a] of [[h * 0.1, 0.1], [h * 0.035, 0.18], [h * 0.007, 0.5]]) taper(ctx, q, w, c, a * (P.night ? 1 : 0.7)); for (let k = 0; k < 12; k++) { const [x, Y] = q[Math.floor(R() * 26)]; ctx.fillStyle = c; ctx.globalAlpha = R() * 0.8; ctx.beginPath(); ctx.arc(x + R.range(-9, 9), Y + R.range(-9, 9), R.range(0.5, 1.6), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.restore();
}
// 前景暗角的枝葉，邊緣描金
export function frame(ctx, W, h, P, R) {
  for (const s of [-1, 1]) { const x0 = s < 0 ? -6 : W + 6; for (let b = 0; b < 2; b++) { const q = curve([x0, h * (0.02 + b * 0.1), x0 - s * W * 0.05, h * (0.06 + b * 0.05), x0 - s * W * 0.1, h * (0.02 + b * 0.12), x0 - s * W * (0.13 + b * 0.03), h * (0.12 + b * 0.1)], 9); ctx.save(); taper(ctx, q, h * 0.022, P.ink); for (let i = 2; i < 10; i++) for (let k = 0; k < 4; k++) { const [x, y] = q[i], a = R.range(0.2, 2.9), l = h * R.range(0.05, 0.11); taper(ctx, [[x, y], [x + cos(a) * l * 0.5, y + sin(a) * l * 0.55], [x + cos(a) * l, y + sin(a) * l]], h * 0.018, k ? mix(P.ink, P.mid, 0.16) : mix(P.ink, '#d9b25c', 0.34)); } ctx.restore(); } }
}
