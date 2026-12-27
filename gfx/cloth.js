// 仙俠畫法的共用筆觸：布片、髮束、金邊、紋樣。figures-xian.js 與 face.js 都用這裡。
// 布片由左右兩條邊界線構成，衣褶、鑲邊、下襬都由兩邊內插得出，因此怎麼飄都合得上。
import { mix, rgba } from './util.js';

const TAU = Math.PI * 2;
// 貝茲曲線取樣：p 為 [x0,y0, x1,y1, x2,y2, x3,y3]
export function curve(p, n = 9) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; out.push([a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]]); }
  return out;
}
const line = (ctx, pts, first = true) => { pts.forEach(([x, y], i) => (i || !first ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
// 平滑曲線穿過各點
export function smooth(ctx, pts, start = true) {
  if (start) ctx.moveTo(pts[0][0], pts[0][1]); else ctx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i], [X, Y] = pts[i + 1]; ctx.quadraticCurveTo(x, y, (x + X) / 2, (y + Y) / 2); }
  const l = pts[pts.length - 1]; ctx.lineTo(l[0], l[1]);
}
// 兩頭尖、中間寬的筆觸（衣褶、髮絲、眉）
export function taper(ctx, pts, w, color, alpha = 1) {
  const n = pts.length - 1, L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const [x, y] = pts[i], [a, b] = pts[Math.max(0, i - 1)], [c, d] = pts[Math.min(n, i + 1)], l = Math.hypot(c - a, d - b) || 1, k = (w / 2) * Math.sin(Math.PI * (0.06 + 0.94 * (i / n))) ** 0.8;
    L.push([x - ((d - b) / l) * k, y + ((c - a) / l) * k]); R.push([x + ((d - b) / l) * k, y - ((c - a) / l) * k]);
  }
  const g = ctx.globalAlpha; ctx.globalAlpha = g * alpha; ctx.fillStyle = color; ctx.beginPath(); smooth(ctx, L); smooth(ctx, R.reverse(), false); ctx.closePath(); ctx.fill(); ctx.globalAlpha = g;
}

// 布片：L、R 為左右邊界（點數相同，自上而下）
// c：{ light, fill, dark }；folds：[u, 寬, 深淺]（負為亮褶）；trim：{ color, w, sides:'LRB' }；motif：下襬繡紋
export function cloth(ctx, L, R, c, { folds = [], trim = null, motif = null, hq = true, tip = 0, sheen = 0, line: ink = 0.28 } = {}) {
  const n = L.length - 1, at = (u, i) => [L[i][0] + (R[i][0] - L[i][0]) * u, L[i][1] + (R[i][1] - L[i][1]) * u];
  const shape = () => { ctx.beginPath(); smooth(ctx, L); if (tip) { const [ax, ay] = L[n], [bx, by] = R[n]; ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + tip, bx, by); } smooth(ctx, [...R].reverse(), false); ctx.closePath(); };
  const [x0, y0] = at(0.5, 0), [x1, y1] = at(0.5, n), g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, c.light); g.addColorStop(0.45, c.fill); g.addColorStop(1, c.dark); ctx.fillStyle = g; shape(); ctx.fill();
  if (hq || folds.length < 3) for (const [u, w, k] of folds) {
    const pts = []; for (let i = Math.round(n * (0.06 + (u * 7 % 1) * 0.16)); i <= n; i++) pts.push(at(u + Math.sin(i * 0.9 + u * 20) * 0.012, i));
    const W = Math.hypot(R[n][0] - L[n][0], R[n][1] - L[n][1]) * w, l = pts.length - 1; if (l < 2) continue;
    // 上尖下寬
    ctx.beginPath(); ctx.moveTo(...pts[0]); for (let i = 1; i <= l; i++) ctx.lineTo(pts[i][0] - W * 0.5 * (i / l), pts[i][1]); for (let i = l; i > 0; i--) ctx.lineTo(pts[i][0] + W * 0.5 * (i / l), pts[i][1]); ctx.closePath();
    ctx.fillStyle = k > 0 ? rgba(mix(c.dark, '#05060c', 0.45), k) : rgba(mix(c.light, '#ffffff', 0.35), -k); ctx.fill();
  }
  if (sheen) { const q = []; for (let i = 0; i <= n; i++) q.push(at(0.3, i)); taper(ctx, q, Math.abs(R[n >> 1][0] - L[n >> 1][0]) * 0.22, mix(c.light, '#ffffff', 0.5), sheen); }
  if (ink && hq) { shape(); ctx.lineJoin = 'round'; ctx.strokeStyle = mix(c.fill, '#140c16', 0.72); ctx.lineWidth = ink; ctx.stroke(); } // 與身體同一套勾線
  if (trim) {
    ctx.lineJoin = ctx.lineCap = 'round';
    const edge = (inset) => { ctx.beginPath(); if (trim.sides.includes('L')) line(ctx, L.map((_, i) => at(inset, i))); if (trim.sides.includes('R')) line(ctx, L.map((_, i) => at(1 - inset, i))); if (trim.sides.includes('B')) { const [ax, ay] = at(inset, n), [bx, by] = at(1 - inset, n), up = inset * 14; ctx.moveTo(ax, ay - up); ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + tip - up, bx, by - up); } };
    edge(0.01); ctx.strokeStyle = mix(trim.color, '#1a1208', 0.35); ctx.lineWidth = trim.w * 1.5; ctx.stroke(); ctx.strokeStyle = trim.color; ctx.lineWidth = trim.w; ctx.stroke();
    if (hq) { edge(0.09); ctx.lineWidth = trim.w * 0.35; ctx.globalAlpha *= 0.7; ctx.stroke(); ctx.globalAlpha /= 0.7; }
  }
  if (motif && hq) { // 下襬雲紋：一對回捲
    const v = Math.round(n * (motif.v ?? 0.8)), [cx, cy] = at(0.5, v), [lx, ly] = at(0.14, v), [rx, ry] = at(0.86, v), s = Math.hypot(rx - lx, ry - ly) / 2, a = Math.atan2(ry - ly, rx - lx);
    ctx.save(); shape(); ctx.clip(); ctx.translate(cx, cy); ctx.rotate(a); if (motif.s) ctx.scale(motif.s, motif.s); ctx.strokeStyle = motif.color; ctx.lineWidth = motif.w || s * 0.07; ctx.lineCap = 'round'; ctx.globalAlpha *= motif.a ?? 0.85;
    for (const m of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, s * 0.95); ctx.bezierCurveTo(m * s * 0.35, s * 0.6, m * s, s * 0.45, m * s * 0.86, -s * 0.1); ctx.bezierCurveTo(m * s * 0.7, -s * 0.5, m * s * 0.2, -s * 0.3, m * s * 0.36, s * 0.04); ctx.bezierCurveTo(m * s * 0.46, s * 0.24, m * s * 0.68, s * 0.12, m * s * 0.58, -s * 0.04); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -s * 1.5); ctx.bezierCurveTo(m * s * 0.12, -s * 0.9, m * s * 0.3, -s * 0.7, 0, -s * 0.2); ctx.stroke(); }
    ctx.restore();
  }
}
// 沿中線展開成布片的兩條邊
export function strip(mid, w0, w1, bulge = 0) {
  const n = mid.length - 1, L = [], R = [];
  mid.forEach(([x, y], i) => { const [a, b] = mid[Math.max(0, i - 1)], [c, d] = mid[Math.min(n, i + 1)], l = Math.hypot(c - a, d - b) || 1, t = i / n, k = (w0 + (w1 - w0) * t + bulge * Math.sin(Math.PI * t)) / 2; L.push([x + ((d - b) / l) * k, y - ((c - a) / l) * k]); R.push([x - ((d - b) / l) * k, y + ((c - a) / l) * k]); });
  return [L, R];
}
// 飄帶與髮尾的風：越靠末端擺幅越大
export const wind = (pts, t, k, amp) => pts.map(([x, y], i) => { const v = i / (pts.length - 1); return [x + Math.sin(t * 0.0019634954 + k + v * 3.1) * amp * v * 0.5, y + Math.sin(t * 0.0019634954 + k * 1.7 + v * 4.2) * amp * v]; });

// 一束頭髮：中線＋寬度，尾端收尖；帶一道亮絲與暗絲
export function lock(ctx, mid, w, c, { hq = true, shine = 0.5, root = 0.7 } = {}) {
  const n = mid.length - 1, L = [], R = [];
  mid.forEach(([x, y], i) => { const [a, b] = mid[Math.max(0, i - 1)], [p, q] = mid[Math.min(n, i + 1)], l = Math.hypot(p - a, q - b) || 1, t = i / n, k = (w / 2) * (root >= 1 ? 1 : 0.12 + 0.88 * Math.sin(Math.min(1, (t + root * 0.25) * 2.2) * Math.PI / 2)) * (1 - t ** 2.4); L.push([x + ((q - b) / l) * k, y - ((p - a) / l) * k]); R.push([x - ((q - b) / l) * k, y + ((p - a) / l) * k]); });
  const g = ctx.createLinearGradient(mid[0][0], mid[0][1], mid[n][0], mid[n][1]); g.addColorStop(0, c.dark); g.addColorStop(0.28, c.fill); g.addColorStop(0.55, c.light); g.addColorStop(1, c.tip || c.fill);
  ctx.fillStyle = g; ctx.beginPath(); smooth(ctx, L); smooth(ctx, R.reverse(), false); ctx.closePath(); ctx.fill();
  if (!hq) return;
  R.reverse(); const mids = (u) => L.map(([x, y], i) => [x + (R[i][0] - x) * u, y + (R[i][1] - y) * u]);
  taper(ctx, mids(0.3), w * 0.16, c.shine, shine); taper(ctx, mids(0.68), w * 0.12, c.dark, 0.55); taper(ctx, mids(0.5), w * 0.05, c.shine, shine * 0.8);
}
export const hairTone = (hex) => { const v = [1, 3, 5].reduce((s, i) => s + parseInt(hex.slice(i, i + 2), 16), 0) / 765; return v > 0.6 ? { dark: mix(hex, '#3a3a5c', 0.62), fill: mix(hex, '#8f90b4', 0.32), light: mix(hex, '#ffffff', 0.35), shine: '#ffffff', tip: mix(hex, '#a9b4e6', 0.3) } : { dark: mix(hex, '#020308', 0.6), fill: hex, light: mix(hex, '#8fa4d8', 0.24), shine: mix(hex, '#cfe0ff', 0.6), tip: mix(hex, '#5f78b8', 0.22) }; };
export const metal = (hex = '#d9b25c') => ({ hi: mix(hex, '#fffbe6', 0.72), light: mix(hex, '#fff0c0', 0.3), fill: hex, dark: mix(hex, '#3a2208', 0.62) });
export const tone = (hex) => ({ light: mix(hex, '#ffffff', 0.17), fill: hex, dark: mix(hex, '#05060f', 0.55) });
// 金屬片：三段式反光
export function plate(ctx, path, m, x0, y0, x1, y1, w = 0.5) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, m.light); g.addColorStop(0.22, m.hi); g.addColorStop(0.42, m.fill); g.addColorStop(0.72, m.dark); g.addColorStop(0.9, m.fill); g.addColorStop(1, m.light);
  ctx.beginPath(); path(ctx); ctx.fillStyle = g; ctx.fill(); if (w) { ctx.strokeStyle = m.dark; ctx.lineWidth = w; ctx.stroke(); }
}
export function gem(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, mix(color, '#ffffff', 0.35)); g.addColorStop(0.75, color); g.addColorStop(1, mix(color, '#02050a', 0.6)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
