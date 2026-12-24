// 程序化模型：旋轉體、擠出、管、方塊與變形。頂點格式：位置 3、法線 3、顏色 3、發光 1。
import { M4, rgb, V3 } from './core.js';
import { lerp } from '../util.js';

const TAU = Math.PI * 2;
export const paint = (hex, glow = 0) => [...rgb(hex), glow];

function tri(o, a, b, c, col, na, nb, nc) {
  const n = na || V3.norm(V3.cross(V3.sub(b, a), V3.sub(c, a)));
  o.push(...a, ...n, ...col, ...b, ...(nb || n), ...col, ...c, ...(nc || n), ...col);
}
const quad = (o, a, b, c, d, col) => { tri(o, a, b, c, col); tri(o, a, c, d, col); };

// 旋轉體：profile 為 [半徑, 高]，由下往上；col 可為函式 (t) → 顏色；wob(角度, t) 為半徑倍率
export function lathe(profile, col, { seg = 28, wob = null, flat = false } = {}) {
  const o = [];
  const P = (i, j) => { const [r, y] = profile[i], a = (j / seg) * TAU, k = wob ? wob(a, i / (profile.length - 1)) : 1; return [Math.cos(a) * r * k, y, Math.sin(a) * r * k]; };
  const N = (i, j) => { const p = profile[Math.max(0, i - 1)], q = profile[Math.min(profile.length - 1, i + 1)], a = (j / seg) * TAU; return V3.norm([Math.cos(a) * (q[1] - p[1]), p[0] - q[0], Math.sin(a) * (q[1] - p[1])]); };
  for (let i = 0; i < profile.length - 1; i++) for (let j = 0; j < seg; j++) {
    const c = typeof col === 'function' ? col(i / (profile.length - 1), j / seg) : col;
    const [a, b, d, e] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
    if (flat) quad(o, a, b, d, e, c); else { tri(o, a, b, d, c, N(i, j), N(i + 1, j), N(i + 1, j + 1)); tri(o, a, d, e, c, N(i, j), N(i + 1, j + 1), N(i, j + 1)); }
  }
  return o;
}
export const ball = (r, col, opt) => lathe(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI - Math.PI / 2; return [Math.max(0.0001, Math.cos(a) * r), Math.sin(a) * r]; }), col, opt);

// 以控制點內插出平滑曲線（Catmull-Rom）
export function curve(pts, per = 6) {
  const o = [], at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < per; j++) {
    const t = j / per, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    o.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
  }
  return [...o, pts.at(-1)];
}

// 沿路徑的管；radius 可為函式 (t)
export function tube(path, radius, col, seg = 8) {
  const o = [];
  const rings = path.map((p, i) => {
    const d = V3.norm(V3.sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    const u = V3.norm(V3.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = V3.cross(d, u);
    const r = typeof radius === 'function' ? radius(i / (path.length - 1)) : radius;
    return Array.from({ length: seg }, (_, j) => { const a = (j / seg) * TAU; const n = V3.add(V3.mul(u, Math.cos(a)), V3.mul(v, Math.sin(a))); return [V3.add(p, V3.mul(n, r)), n]; });
  });
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
    const k = (j + 1) % seg, [a, na] = rings[i][j], [b, nb] = rings[i + 1][j], [c, nc] = rings[i + 1][k], [d, nd] = rings[i][k];
    const cc = typeof col === 'function' ? col(i / (rings.length - 1)) : col;
    tri(o, a, b, c, cc, na, nb, nc); tri(o, a, c, d, cc, na, nc, nd);
  }
  return o;
}
export const ring = (R, r, col, seg = 64, side = 8) => tube(Array.from({ length: seg + 1 }, (_, i) => [Math.cos((i / seg) * TAU) * R, 0, Math.sin((i / seg) * TAU) * R]), r, col, side);

// 平面輪廓（xy，逆時針）擠出厚度 d；bevel 讓邊緣內收
export function extrude(shape, d, col, side = col, bevel = 0) {
  const o = [], n = shape.length, h = d / 2;
  const c = shape.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
  const inner = shape.map(([x, y]) => [x + (c[0] - x) * bevel, y + (c[1] - y) * bevel]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b, p, q] = [shape[i], shape[j], inner[i], inner[j]];
    tri(o, [...c, h], [...p, h], [...q, h], col); tri(o, [...c, -h], [...q, -h], [...p, -h], col);
    quad(o, [...a, 0], [...b, 0], [...q, h], [...p, h], side); quad(o, [...b, 0], [...a, 0], [...p, -h], [...q, -h], side);
  }
  return o;
}
export function box(w, h, d, col) {
  const [x, y, z] = [w / 2, h / 2, d / 2], o = [];
  const p = (a, b, c) => [a * x, b * y, c * z];
  quad(o, p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), col); quad(o, p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), col);
  quad(o, p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), col); quad(o, p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), col);
  quad(o, p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), col); quad(o, p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), col);
  return o;
}

// 變形後併成一個模型：join([幾何, 矩陣], …)
export function join(...parts) {
  const o = [];
  for (const part of parts) {
    const [g, m] = Array.isArray(part[0]) ? part : [part, null];
    if (!m) { for (const v of g) o.push(v); continue; }
    for (let i = 0; i < g.length; i += 10) {
      const p = M4.apply(m, [g[i], g[i + 1], g[i + 2]]);
      const n = V3.norm([m[0] * g[i + 3] + m[4] * g[i + 4] + m[8] * g[i + 5], m[1] * g[i + 3] + m[5] * g[i + 4] + m[9] * g[i + 5], m[2] * g[i + 3] + m[6] * g[i + 4] + m[10] * g[i + 5]]);
      o.push(p[0], p[1], p[2], n[0], n[1], n[2], g[i + 6], g[i + 7], g[i + 8], g[i + 9]);
    }
  }
  return o;
}

// 山石：旋轉體加上隨高度收斂的起伏，平面著色呈現岩面
export function crag(R, r, h, col, { seg = 11, rows = 7, rough = 0.28 } = {}) {
  const phase = Array.from({ length: 5 }, () => R() * TAU);
  const jit = Array.from({ length: (rows + 1) * seg }, () => 1 + (R() - 0.5) * rough);
  const profile = Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows; return [Math.max(0.001, r * (1 - t) ** 1.25 * (1 + 0.1 * Math.sin(t * 9 + phase[0]))), t * h]; });
  return lathe(profile, col, { seg, flat: true, wob: (a, t) => (1 + 0.22 * Math.sin(a * 2 + phase[1]) + 0.14 * Math.sin(a * 3 + phase[2])) * jit[Math.round(t * rows) * seg + (Math.round((a / TAU) * seg) % seg)] });
}

// 浮島：上平下尖
export function islet(R, r, col, grass, depth = 1.3) {
  const top = lathe([[0.001, 0.05], [r * 0.6, 0.06], [r, 0]].reverse(), grass, { seg: 13, flat: true });
  const under = crag(R, r, r * depth, col, { seg: 13, rough: 0.34 });
  return join([top, M4.id()], [under, M4.rotX(Math.PI)]);
}

// 折線閃電：兩片交叉薄帶，供疊加發光用
export function bolt(R, from, to, { width = 0.05, jag = 0.55, forks = 3 } = {}) {
  const o = [], col = [1, 1, 1, 1];
  const strand = (a, b, n, w, j) => {
    const pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = t > 0 && t < 1 ? j * (0.35 + 0.65 * Math.sin(t * Math.PI)) : 0; return [a[0] + (b[0] - a[0]) * t + (R() - 0.5) * k, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + (R() - 0.5) * k]; });
    for (let i = 0; i < n; i++) { const [p, q] = [pts[i], pts[i + 1]], s = w * (1 - (i / n) * 0.55); for (const d of [[s, 0, 0], [0, 0, s]]) quad(o, V3.sub(p, d), V3.sub(q, d), V3.add(q, d), V3.add(p, d), col); }
    return pts;
  };
  const main = strand(from, to, 26, width, jag);
  for (let i = 0; i < forks; i++) { const p = main[13 + Math.floor(R() * 11)]; strand(p, [p[0] + (R() < 0.5 ? -1 : 1) * (0.7 + R() * 1.2), p[1] - 0.4 - R() * 1.1, p[2] + (R() - 0.5)], 8, width * 0.45, jag * 0.5); }
  o.path = main;
  return o;
}

// 水墨山稜：一整片朝向 +z 的剪影，上緣是峰巒，頂點色帶皴紋；多片由遠到近疊出層次
export function ridgeSheet(R, width, height, hex, { peaks = 7, step = 220, sharp = 1.5 } = {}) {
  const base = rgb(hex), o = [];
  const tops = Array.from({ length: peaks }, (_, i) => ({ x: (i + 0.5 + (R() - 0.5) * 0.7) / peaks, h: 0.45 + R() * 0.55, w: (0.5 + R() * 0.7) / peaks }));
  const wob = Array.from({ length: 6 }, () => [R() * TAU, 9 + R() * 60]);
  const top = (t) => {
    let y = 0.1;
    for (const p of tops) { const d = Math.abs(t - p.x) / p.w; if (d < 1.6) y = Math.max(y, p.h * Math.exp(-(d ** sharp) * 1.5)); }
    return (y + wob.reduce((s, [a, f], i) => s + Math.sin(t * f * TAU * 0.35 + a) * 0.018 / (1 + i * 0.35), 0)) * height;
  };
  // 皴紋：粗細不一的筆觸，不是等寬條紋
  const cun = []; let run = 0, tone = 1;
  for (let i = 0; i <= step; i++) { if (run-- <= 0) { run = R() < 0.6 ? 0 : Math.floor(R() * 9); tone = R() < 0.3 ? 0.72 + R() * 0.16 : 0.94 + R() * 0.12; } cun.push(tone); }
  for (let i = 0; i < step; i++) {
    const [a, b] = [i / step, (i + 1) / step], [xa, xb] = [(a - 0.5) * width, (b - 0.5) * width], [ya, yb] = [top(a), top(b)];
    const lit = 1 + clampSlope((yb - ya) * step / width) * 0.22;
    const shade = (j, r) => [...base.map((v) => v * lerp(cun[j], 1, r * 0.45) * lit * (0.86 + r * 0.1)), 0]; // 峰頂濃、山腳淡
    const rows = [1, 0.72, 0.35, -1.2];
    for (let r = 0; r < 3; r++) { const [h, l] = [rows[r], rows[r + 1]]; tri(o, [xa, ya * l, 0], [xb, yb * l, 0], [xb, yb * h, 0], shade(i, r), [0, 0.3, 1], [0, 0.3, 1], [0, 0.3, 1]); tri(o, [xa, ya * l, 0], [xb, yb * h, 0], [xa, ya * h, 0], shade(i, r), [0, 0.3, 1], [0, 0.3, 1], [0, 0.3, 1]); }
  }
  return o;
}
const clampSlope = (v) => Math.max(-1, Math.min(1, v * 0.5));
