// 仙俠人物：修長身形、層疊衣袍、飄髮飄帶。座標同 figures.js：腳底為原點、面向右、身高 100。
// 姿態參數沿用 POSES；衣著由 attire.js 給的規格決定。面容細節多，畫一次存成圖。
import { lerp, mix, newCanvas, rgba } from './util.js';
import { weapon } from './brush.js';
import { cloth, curve, gem, hairTone, lock, metal, plate, smooth, strip, taper, tone, wind } from './cloth.js';
import { drawCrown, drawFace, drawHairFront, skinOf } from './face.js';

const TAU = Math.PI * 2;
const { sin, cos, max, min, PI } = Math;
export const HEAD = 0.122; // 面容座標換算到身體座標
export const ARM = { x: 6.5, y: -77, len: 30 }; // 前手的肩與臂長（moves.js 的 handAt 也用）
const HB = { x: -72, y: -152, w: 144, h: 276 }; // 面容圖的範圍（面容座標）
const heads = new Map();

// 整顆頭（面容座標）。大圖直接描，小圖才先存成圖
function paintHead(x, A, blink) {
  drawFace(x, A, blink); if (!A.hat || A.hat === 'scarf') drawHairFront(x, A); else if (A.hat !== 'helmet') drawHairFront(x, { ...A, wild: false });
  drawCrown(x, A); if (A.hat) hat(x, A);
}
function headSprite(A, u, blink) {
  const q = max(1, Math.ceil(u * 2) / 2), key = `${A.id}|${q}|${blink}`;
  let c = heads.get(key);
  if (c) return c;
  const s = q * HEAD * (q < 3 ? 1.6 : 1);
  c = newCanvas(Math.ceil(HB.w * s), Math.ceil(HB.h * s));
  const x = c.getContext('2d'); x.scale(s, s); x.translate(-HB.x, -HB.y); x.lineJoin = 'round';
  paintHead(x, A, blink);
  if (heads.size > 160) heads.clear();
  heads.set(key, c);
  return c;
}
// 帽類（面容座標）
function hat(x, A) {
  const m = metal(A.gold);
  if (A.hat === 'bamboo') { const c = { hi: '#f3dca2', light: '#dcbc78', fill: '#a98846', dark: '#4e3c1a' }; plate(x, (p) => { p.moveTo(-92, -34); p.quadraticCurveTo(-30, -58, -4, -104); p.quadraticCurveTo(24, -60, 88, -36); p.quadraticCurveTo(0, -16, -92, -34); }, c, 40, -100, -60, -30, 1.4); for (let i = 0; i < 9; i++) taper(x, [[-4, -100], [-36 + i * 9, -64], [-84 + i * 21, -33 + sin(i / 8 * PI) * 9]], 1.6, '#4e3c1a', 0.6); taper(x, [[-88, -35], [0, -21], [84, -37]], 3, m.fill); } else if (A.hat === 'helmet') { const s = metal(A.steel || '#9fb0c2'); plate(x, (p) => { p.moveTo(-40, 44); p.bezierCurveTo(-58, -20, -44, -84, 4, -86); p.bezierCurveTo(42, -86, 46, -44, 41, -20); p.quadraticCurveTo(26, -34, 12, -26); p.quadraticCurveTo(-14, -34, -26, -18); p.lineTo(-27, 40); p.closePath(); }, s, -44, -80, 36, 30, 1.2); plate(x, (p) => { p.moveTo(-42, -24); p.quadraticCurveTo(0, -50, 42, -26); p.lineTo(41, -16); p.quadraticCurveTo(0, -38, -40, -13); p.closePath(); }, m, -40, -40, 40, -20, 0.8); plate(x, (p) => { p.moveTo(6, -34); p.quadraticCurveTo(-4, -62, 10, -92); p.quadraticCurveTo(24, -62, 17, -34); p.closePath(); }, m, 0, -90, 20, -34, 0.8); gem(x, 11, -44, 4, A.gem || '#e0504a'); lock(x, curve([-2, -88, -30, -122, -70, -110, -84, -66]), 24, hairTone(A.plume || '#b8332c'), { root: 0.7 }); } else if (A.hat === 'official') { x.fillStyle = '#12141d'; x.beginPath(); x.moveTo(-44, -30); x.quadraticCurveTo(0, -54, 40, -32); x.lineTo(36, -72); x.lineTo(16, -76); x.lineTo(12, -112); x.lineTo(-34, -108); x.lineTo(-40, -70); x.closePath(); x.fill(); taper(x, [[-42, -36], [0, -56], [38, -38]], 5, m.fill); taper(x, [[-38, -96], [-80, -98], [-104, -84]], 11, '#12141d'); gem(x, 6, -52, 4.4, A.gem || '#58d8c0'); taper(x, [[-30, -104], [-32, -88], [-36, -74]], 3, '#ffffff', 0.18); } else if (A.hat === 'cap') { const c = tone(A.main); const g = x.createLinearGradient(20, -90, -40, -20); g.addColorStop(0, c.light); g.addColorStop(1, c.dark); x.fillStyle = g; x.beginPath(); x.moveTo(-44, -28); x.bezierCurveTo(-46, -92, 44, -96, 41, -30); x.quadraticCurveTo(0, -48, -44, -28); x.fill(); taper(x, [[-44, -30], [0, -50], [41, -32]], 8, m.fill); gem(x, 14, -46, 5, '#58d8c0'); gem(x, 0, -84, 5, '#d8504a'); } else if (A.hat === 'scarf') { x.fillStyle = A.trim; x.beginPath(); x.moveTo(-42, -22); x.bezierCurveTo(-46, -84, 42, -88, 41, -34); x.quadraticCurveTo(0, -54, -42, -22); x.fill(); taper(x, [[-42, -25], [0, -53], [41, -35]], 4, mix(A.trim, '#000000', 0.4)); lock(x, curve([-40, -30, -66, -34, -76, -14, -96, 0]), 13, tone(A.trim) && { ...tone(A.trim), shine: '#ffffff' }); }
  if (A.talisman) { x.save(); x.translate(20, -40); x.rotate(0.04); const g = x.createLinearGradient(0, 0, 0, 78); g.addColorStop(0, '#f2dd8c'); g.addColorStop(1, '#c9a648'); x.fillStyle = g; x.fillRect(-10, 0, 21, 74); x.strokeStyle = '#b3261e'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(0, 6); x.lineTo(0, 66); x.moveTo(-6, 16); x.quadraticCurveTo(8, 20, -5, 30); x.quadraticCurveTo(8, 36, -5, 46); x.quadraticCurveTo(7, 52, 0, 62); x.stroke(); x.restore(); }
}

// 手。kind：grip 握、rest 自然垂、seal 劍指、palm 托掌、flat 併掌
function hand(ctx, x, y, a, sk, s = 1, kind = 'grip', flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s * flip);
  const g = ctx.createLinearGradient(0, -2.4, 0, 2.6); g.addColorStop(0, sk[0]); g.addColorStop(0.6, sk[1]); g.addColorStop(1, sk[2]); ctx.fillStyle = g; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const finger = (p, w, c = g) => { ctx.strokeStyle = sk[2]; ctx.lineWidth = w + 0.35; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(p[2], p[3], p[4], p[5]); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
  const palm = (w = 1) => { ctx.beginPath(); ctx.moveTo(-1.8, -1.3); ctx.quadraticCurveTo(1, -2.2 * w, 3.4, -1.7 * w); ctx.quadraticCurveTo(4.4, 0, 3.2, 1.8 * w); ctx.quadraticCurveTo(0.6, 2.2 * w, -1.8, 1.4); ctx.closePath(); ctx.fill(); };
  if (kind === 'seal') { finger([2.6, 1.2, 4.6, 1.6, 3, 2.5], 1.05); finger([2.6, 0.5, 5, 0.9, 3.4, 2], 1.05); palm(); finger([2.8, -1.1, 6, -1.4, 9.6, -1], 1.15); finger([2.9, -0.1, 6, -0.2, 9.2, 0], 1.15); finger([0.6, 1.4, 2.4, 2.6, 4.2, 1.5], 1.1); } else if (kind === 'palm') { for (const [p, e] of [[-1.3, -3.4], [-0.4, -2.7], [0.5, -1.9], [1.3, -0.8]]) finger([2.6, p, 5.4, p + 0.2, 7.2 - Math.abs(p) * 0.6, p + e * 0.45], 1.05); palm(1.05); finger([0.4, -1.2, 1.4, -3, 3, -3.6], 1.1); } else if (kind === 'flat') { palm(); for (const p of [1.1, 0.4, -0.3, -1]) finger([2.8, p, 6, p * 0.8, 8.8 - Math.abs(p) * 0.5, p * 0.4], 1.05); finger([0.4, -1.3, 2.4, -2.6, 4.6, -2], 1.05); } else if (kind === 'rest') { for (const [p, l, c] of [[1.2, 5.6, 2.2], [0.5, 6.6, 1.7], [-0.3, 6.9, 1], [-1, 6.4, 0.2]]) finger([2.6, p, l * 0.75, p + 0.1, l, p + c * 0.8], 1.05); palm(); finger([0.6, -1.3, 2.6, -2.3, 4.6, -1.2], 1.1); } else { palm(1.1); for (const p of [-1.2, -0.3, 0.6, 1.4]) finger([3.2, p, 4.8, p + 0.2, 3.1, p + 0.9], 1.05); finger([1, -1.5, 3, -2.4, 4.2, -0.9], 1.1); }
  ctx.restore();
}
// 兩節手臂：由肩與手的位置求手肘。side：-1 近側（肘往左下）、1 遠側（肘往右下）
const elbowOf = (S, H, side, B = 1, tuck = false) => { const a = 16.5 * B, b = 16 * B, dx = H[0] - S[0], dy = H[1] - S[1], d = max(0.1, min(a + b - 0.05, Math.hypot(dx, dy))), l = Math.hypot(dx, dy) || 1, m = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(max(0, a * a - m * m)), px = S[0] + (dx / l) * m, py = S[1] + (dy / l) * m, c = [[px - (dy / l) * h, py + (dx / l) * h], [px + (dy / l) * h, py - (dx / l) * h]]; const wy = tuck ? 3 : 1.5; return c[0][1] * wy + side * c[0][0] > c[1][1] * wy + side * c[1][0] ? c[0] : c[1]; };

// 手臂與袖：sh 肩、h 手
function arm(ctx, A, sh, h, t, near, hq, kind = 'grip', turn = null, tuck = false) {
  const c = tone(near ? A.main : mix(A.main, '#05060f', 0.12)), i = tone(A.inner), m = metal(A.gold), dx = h[0] - sh[0], dy = h[1] - sh[1], sag = (dx >= 0 ? 1 : -1);
  const B = A.bulk || 1, el = elbowOf(sh, h, near ? -1 : 1, B, tuck), sk = skinOf(A.skin), fx = h[0] - el[0], fy = h[1] - el[1], fl = Math.hypot(fx, fy) || 1, fang = turn ?? Math.atan2(fy, fx), flip = kind === 'seal' && near ? -1 : 1;
  if (A.sleeves === 'wide') {
    // 廣袖分兩段：上臂的袖管，與自前臂垂下的喇叭袖口。垂手、平伸、抬手三種狀態各有垂墜的方向，依角度調和
    const out = near ? -1 : 1, down = max(0, fy / fl), flat = Math.abs(fx) / fl, rise = max(0, -fy / fl), sum = down + flat + rise || 1, D = down / sum, L0 = flat / sum, U = rise / sum, dirx = Math.sign(fx) || 1, sw = sin(t * 0.0019634954 + (near ? 0 : 1.6)) * 1.7, drop = 17 + sin(t * 0.0039269908 + (near ? 1 : 2.4)) * 0.8;
    const cuff = [lerp(h[0], el[0], 0.1 + U * 0.42), lerp(h[1], el[1], 0.1 + U * 0.42)];
    const le = [cuff[0] + out * (D * 4.8 + U * 2.6), cuff[1] + D * 2.4 - L0 * 2.2], re = [cuff[0] - out * D * 7.4 - dirx * L0 * 4 - out * U * 1.5 + sw, cuff[1] + D * 6 + (L0 + U) * drop], ls = [el[0] + out * 3.2, el[1] - 1.6 - L0 * 1.6], rs = [el[0] - out * 4.4 * (D + 0.3), el[1] + 2 + L0 * 6.5 + U * 3.4];
    { const [P, Q] = strip([[sh[0] - out * 0.6, sh[1] - 0.6], [lerp(sh[0], el[0], 0.5) + out * 0.8, lerp(sh[1], el[1], 0.5)], el], 9.4 * B, 9.8 * B, 1.8); ctx.fillStyle = c.fill; ctx.beginPath(); ctx.arc(el[0], el[1], 4.8 * B, 0, TAU); ctx.fill(); cloth(ctx, P, Q, { light: c.light, fill: c.fill, dark: mix(c.fill, c.dark, 0.5) }, { folds: [[0.3, 0.2, 0.36], [0.64, 0.22, 0.4]], hq }); }
    // 袖口內裡，再蓋上外層
    cloth(ctx, curve([cuff[0], cuff[1], lerp(cuff[0], le[0], 0.5), lerp(cuff[1], le[1], 0.5), lerp(le[0], re[0], 0.4) + dirx * L0 * 2.4, lerp(le[1], re[1], 0.4) + D * 3, re[0], re[1]], 8), curve([cuff[0] - out, cuff[1] + 1, cuff[0] - out * 2, cuff[1] + 2, lerp(le[0], re[0], 0.6) - dirx * L0 * 2, lerp(le[1], re[1], 0.6), re[0], re[1]], 8), { light: i.light, fill: i.fill, dark: i.dark }, { hq: false });
    cloth(ctx, curve([ls[0], ls[1], lerp(ls[0], le[0], 0.35), lerp(ls[1], le[1], 0.35), lerp(ls[0], le[0], 0.7), lerp(ls[1], le[1], 0.7), le[0], le[1]], 10), curve([rs[0], rs[1], lerp(rs[0], re[0], 0.3) - out * D * 1.4, lerp(rs[1], re[1], 0.45), lerp(rs[0], re[0], 0.72), lerp(rs[1], re[1], 0.86), re[0], re[1]], 10), c, { folds: [[0.24, 0.13, 0.4], [0.46, 0.16, 0.44], [0.7, 0.16, 0.42], [0.35, 0.06, -0.28], [0.58, 0.06, -0.24]], trim: { color: m.fill, w: hq ? 0.8 : 0.9, sides: 'B' }, motif: A.fancy ? { v: 0.84, color: m.light, w: 0.4, a: 0.55, s: 0.6 } : null, hq });
    hand(ctx, h[0], h[1], fang, sk, 1.08, kind, flip);
  } else {
    // 窄袖：上臂短袖、前臂護腕
    const [L, R] = strip([sh, [(sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2], el, [(h[0] + el[0]) / 2, (h[1] + el[1]) / 2], h], 8.4 * B, 4.6 * B, 0.6); const s = tone(A.bare ? sk[1] : A.under || A.inner); cloth(ctx, L, R, A.bare ? { light: sk[0], fill: sk[1], dark: sk[2] } : s, { folds: [[0.4, 0.3, 0.4], [0.7, 0.2, 0.3]], hq });
    const w = [el[0] + fx * 0.2, el[1] + fy * 0.2], [P, Q] = strip([w, [el[0] + fx * 0.55, el[1] + fy * 0.55], [el[0] + fx * 0.88, el[1] + fy * 0.88]], 7 * B, 4.9 * B); const v = A.bracer === 'gold' ? m : metal(mix(A.main, '#20222c', 0.5));
    plate(ctx, (q) => { smooth(q, P); smooth(q, [...Q].reverse(), false); q.closePath(); }, v, P[0][0], P[0][1], Q[0][0], Q[0][1], 0.35); ctx.strokeStyle = m.light; ctx.lineWidth = 0.7; for (const k of [0, 2]) { ctx.beginPath(); ctx.moveTo(...P[k]); ctx.lineTo(...Q[k]); ctx.stroke(); }
    const e2 = [lerp(sh[0], el[0], 0.9), lerp(sh[1], el[1], 0.9)], sw = sin(t * 0.0019634954 + (near ? 1 : 2)) * 1.2, [U, V] = strip([[sh[0] - (near ? -0.6 : 0.6), sh[1] - 0.4], [(sh[0] + e2[0]) / 2 + (near ? -0.7 : 0.7), (sh[1] + e2[1]) / 2], [e2[0], e2[1] + sw * 0.3]], 7.6 * B, 12 * B, 2.6);
    { const q = ctx.createRadialGradient(sh[0] + 1.6, sh[1] - 2.4, 0, sh[0], sh[1], 6 * B); q.addColorStop(0, c.light); q.addColorStop(1, c.fill); ctx.fillStyle = q; ctx.beginPath(); ctx.ellipse(sh[0], sh[1] + 0.6, 4.7 * B, 4.6 * B, 0, 0, TAU); ctx.fill(); } // 圓的肩頭
    cloth(ctx, U, V, c, { folds: [[0.3, 0.2, 0.42], [0.62, 0.24, 0.46], [0.46, 0.08, -0.24]], trim: { color: m.fill, w: 0.8, sides: 'B' }, hq });
    hand(ctx, h[0], h[1], fang, sk, 1.08 * B, kind, flip);
  }
}
function leg(ctx, A, hip, ft, hq, lift = 0) {
  const c = tone(A.pants || mix(A.main, '#0a0b12', 0.55)), B = A.bulk || 1, a = Math.atan2(ft[1] - hip[1], ft[0] - hip[0]), kn = [lerp(hip[0], ft[0], 0.5) + 2.2, lerp(hip[1], ft[1], 0.5)], [L, R] = strip([hip, kn, [lerp(kn[0], ft[0], 0.86), lerp(kn[1], ft[1], 0.86)]], 9.6 * B, 5.4 * B);
  cloth(ctx, L, R, c, { folds: [[0.35, 0.3, 0.4], [0.7, 0.2, 0.36]], hq });
  ctx.save(); ctx.translate(ft[0], ft[1]); if (lift) ctx.rotate(a - PI / 2 + 0.25); ctx.scale(B, 1); const b = tone(A.boots || '#1b1c26'), g = ctx.createLinearGradient(3, -14, -4, 0); g.addColorStop(0, b.light); g.addColorStop(0.5, b.fill); g.addColorStop(1, b.dark); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-3.4, -15); ctx.lineTo(3.6, -15.6); ctx.quadraticCurveTo(2.8, -7, 3.6, -4.4); ctx.quadraticCurveTo(8.6, -3, 9.8, -0.2); ctx.lineTo(-3.4, 0); ctx.quadraticCurveTo(-2.4, -7, -3.4, -15); ctx.fill(); taper(ctx, [[-3.6, -14.6], [0, -13.6], [3.8, -15.2]], 1.5, A.gold); ctx.restore();
}
// 肩甲：2 為獸首飛翼、1 為雲肩
function pauldron(ctx, A, x, y, s, dir) {
  const m = metal(A.gold); ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  if (A.shoulder >= 2) { plate(ctx, (c) => { c.moveTo(-5, -1); c.quadraticCurveTo(0, -7.4, 9, -7); c.quadraticCurveTo(15, -9, 19, -14); c.quadraticCurveTo(18, -6, 13, -2); c.quadraticCurveTo(15, 2, 12.6, 7); c.quadraticCurveTo(8, 2.4, 3, 4.6); c.quadraticCurveTo(-3, 4, -5, -1); c.closePath(); }, m, -4, -9, 13, 8, 0.4); plate(ctx, (c) => { c.moveTo(-3, 1.4); c.quadraticCurveTo(4, -3.4, 10.6, -2.4); c.quadraticCurveTo(12, 3.4, 9.4, 8.4); c.quadraticCurveTo(5, 4.4, 0.6, 6.8); c.closePath(); }, metal(A.plateTone || mix(A.gold, '#3b2a18', 0.25)), 10, -4, 0, 8, 0.3); ctx.strokeStyle = m.hi; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -2.4); ctx.bezierCurveTo(5, -7, 9, -5, 8, -2); ctx.bezierCurveTo(7, 0, 4.6, -1, 5.6, -2.8); ctx.stroke(); gem(ctx, 3, 1.4, 1.5, A.gem || '#58d8c0'); } else { const c = tone(mix(A.main, A.trim, 0.18)); cloth(ctx, curve([-5, -3, -4, -2, -4, 3, -5.4, 6]), curve([6, -4, 10, -2, 11, 3, 10, 7]), c, { folds: [[0.5, 0.2, 0.35]], trim: { color: m.fill, w: 0.7, sides: 'RB' }, tip: 3 }); }
  ctx.restore();
}

export function drawXian(ctx, A, p, o) {
  const t = o.t || 0, u = o.u || 2, hq = u >= 1.35, fine = u >= 2, m = metal(A.gold), c = tone(A.main), i = tone(A.inner), F = A.female, B = A.bulk || 1, cr = p.crouch * 9, st = (o.gesture ? o.gesture.step ?? 0.42 : p.step) * 13, blow = 1.16 + p.step * 0.9 + max(0, p.lean) * 2.4 + sin(t * 0.0019634954 + 0.8) * 0.14 + sin(t * 0.0039269908) * 0.05, hem = -1.5;
  const g = o.gesture, ph = t * 0.0019634954, breath = sin(ph) * 0.5 + 0.5, lean = -p.lean * 0.9, wy = -50 + cr * 0.8, W = (F ? 6.2 : 7.4) * B, sway = (k, a) => sin(t * 0.0019634954 + k) * a, sx = F ? 8.6 : 10.8 * B, top0 = -79.5 + cr;
  const base0 = ctx.getTransform();
  ctx.save(); ctx.transform(1, 0, lean, 1, 0, 0); ctx.lineJoin = 'round'; if (B > 1.15) ctx.translate(0, 0);
  // 重心偏到一腳：胯往旁送，上身反向微傾，肩線斜下，頭再擺回來
  const hip = g ? (g.hip ?? 2) * 1.55 + sin(ph) * 0.5 : 0, bend = g ? (g.bend ?? -0.05) * 1.5 + sin(ph + 0.6) * 0.014 : 0, tilt = g ? (g.tilt ?? 0.09) * 1.25 + sin(ph + 0.3) * 0.01 : 0, nod = g ? (g.nod ?? 0.06) * 1.35 + sin(ph + 1.4) * 0.032 : sin(ph + 1.4) * 0.012, lift = breath * 0.55;
  const upper = () => { ctx.translate(hip, wy); ctx.rotate(bend); ctx.transform(1, tilt, 0, 1, 0, -lift); ctx.translate(0, -wy); };
  const hx0 = 1.6 + p.head * 2.4, hy0 = -89.6 + cr - (B > 1.15 ? 3 : 0), hang = p.head * 0.26 + nod * 0.8;
  ctx.save(); upper();
  if (A.back) A.back(ctx, { t, p, u, cr, A });
  // 光輪
  if (A.halo) { const cx = hx0 - 2, cy = hy0 - 1, r = 15; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy, 5, cx, cy, r * 1.7); g.addColorStop(0, rgba(A.halo, 0.42)); g.addColorStop(1, rgba(A.halo, 0)); ctx.fillStyle = g; ctx.fillRect(cx - 27, cy - 27, 54, 54); ctx.strokeStyle = mix(A.halo, '#ffffff', 0.35); for (const [k, w, a] of [[1, 0.8, 0.9], [0.82, 0.35, 0.8], [1.24, 0.4, 0.55]]) { ctx.lineWidth = w; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, TAU); ctx.stroke(); } if (hq) for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; ctx.globalAlpha = 0.75; ctx.lineWidth = k % 2 ? 0.35 : 0.8; ctx.beginPath(); ctx.moveTo(cx + cos(a) * r * (k % 2 ? 0.86 : 1), cy + sin(a) * r * (k % 2 ? 0.86 : 1)); ctx.lineTo(cx + cos(a) * r * (k % 2 ? 1.2 : 1.42), cy + sin(a) * r * (k % 2 ? 1.2 : 1.42)); ctx.stroke(); } ctx.restore(); }
  // 身後飄帶
  if (A.ribbons) for (const [k, y, far, rise] of [[0, -74, 62, -26], [1.7, -66, 54, 6], [3.1, -52, 46, 20]]) { if (!hq && k > 2) continue; const mid = wind(curve([-3, y + cr, -20, y - 12 + cr, -30 * blow, y + rise + 18, -far * (0.7 + blow * 0.3), y + rise + 26], 12), t, k, 10), [L, R] = strip(mid, 2.4, 3.6, 2.6); ctx.globalAlpha = 0.86; cloth(ctx, L, R, tone(A.ribbons), { folds: [[0.5, 0.4, 0.25]], trim: fine ? { color: m.light, w: 0.35, sides: 'LR' } : null, hq }); ctx.globalAlpha = 1; }
  // 披風
  if (A.cape) { const L = wind(curve([-sx + 1, -78 + cr, -24 * blow, -62, -26 * blow, -30, -40 * blow, -5], 10), t, 0.6, 5), R = wind(curve([sx - 3, -79 + cr, 4, -50, -2, -24, -9 - st * 0.5, hem], 10), t, 1.2, 1.6); cloth(ctx, L, R, tone(A.cape), { folds: [[0.18, 0.12, 0.45], [0.38, 0.14, 0.5], [0.6, 0.13, 0.5], [0.8, 0.1, 0.4], [0.28, 0.05, -0.2], [0.5, 0.05, -0.18]], trim: { color: m.fill, w: 0.8, sides: 'LB' }, tip: 3, motif: A.fancy ? { v: 0.82, color: m.fill, w: 0.5, a: 0.5 } : null, hq }); }
  // 後髮
  const H = hairTone(A.hair); if (A.style !== 'bald' && A.hat !== 'helmet') {
    const tail = A.style === 'tail' || !A.style, n = hq ? (A.volume || 11) : 5, base = tail ? [hx0 - 1.6, hy0 - 6.2] : [hx0 - 1.2, hy0 - 3.6], len = A.hairLen || 1;
    for (let k = 0; k < n; k++) { const v = k / (n - 1), j = sin(k * 12.9) * 0.5 + 0.5; let q; if (tail) { const z = v - 0.5; q = [base[0], base[1] + v * 1.8, base[0] - 12 - v * 3, base[1] - 15 + v * 13, base[0] - 17 * blow - j * 3, base[1] + 30 + z * 10, base[0] - (31 + j * 13 - Math.abs(z) * 8) * (0.55 + blow * 0.45) * len, base[1] + (22 + z * 34 + j * 6) * len]; } else q = [base[0] - v * 1.8 + 1, base[1] - 4 + v * 3, base[0] - 9 - v * 5, base[1] + 14, base[0] - 1 - v * 7 * blow, base[1] + 30 * len, base[0] - (10 + v * 20 + j * 6) * (0.45 + blow * 0.55), base[1] + (42 + j * 13) * len]; lock(ctx, wind(curve(q, hq ? 14 : 8), t, k * 0.22, 6.5 + j * 3), hq ? 5.2 : 7.4, H, { hq, root: 0 }); }
  }
  ctx.restore();
  ctx.save(); ctx.translate(hip, wy); if (g) ctx.transform(1, 0, -0.085 + sin(ph + 1) * 0.022, 1, 0, 0); ctx.translate(0, -wy); // 胯以下：衣襬順風往一側盪
  // 外袍後襬
  const drift = sway(0.3, 1.5);
  if (!A.short) cloth(ctx, wind(curve([-W, wy, -W - 5, wy + 14, -19 - st * 0.7, -20, -23 - st - (blow - 1) * 6, hem], 9), t, 0.2, 2), curve([W, wy, W + 3, wy + 14, 12 + st * 0.5, -20, 15 + st * 0.72, hem], 9), { light: c.fill, fill: c.dark, dark: mix(c.dark, '#000000', 0.35) }, { folds: [[0.3, 0.1, 0.4], [0.6, 0.1, 0.4]], trim: { color: m.dark, w: 0.6, sides: 'B' }, tip: 2, hq });
  // 腿
  const kick = p.kick > 0.02, foot = kick ? (() => { const a = lerp(1.35, -0.22, p.kick); return [2 + cos(a) * 46, -46 + cr + sin(a) * 46]; })() : [4 + st * 0.95, 0];
  leg(ctx, A, [-2.6 * B, wy + 3], [-5 - st * 0.95 - hip * 0.7, 0], hq); if (!kick) leg(ctx, A, [2.8 * B, wy + 3], foot, hq);
  // 內裙與前襟
  if (!A.short) {
    cloth(ctx, wind(curve([-W + 0.6, wy, -W - 2, wy + 14, -13 - st * 0.62, -20, -17 - st * 0.86 + drift, hem + 0.6], 9), t, 0.9, 1.6), curve([0, wy, -1.6, wy + 16, -4 - st * 0.34, -20, -5.4 - st * 0.42 + drift * 0.6, hem], 9), i, { folds: [[0.2, 0.14, 0.36], [0.45, 0.18, 0.42], [0.72, 0.16, 0.4], [0.33, 0.07, -0.3], [0.6, 0.06, -0.26]], trim: fine ? { color: A.trim, w: 0.45, sides: 'B' } : null, tip: 1.4, hq });
    cloth(ctx, curve([0.4, wy, 1, wy + 16, 2 + st * 0.2, -20, 2.4 + st * 0.3 + drift * 0.6, hem], 9), wind(curve([W - 0.8, wy, W + 1.6, wy + 14, 9 + st * 0.56, -20, 12 + st * 0.76 + drift, hem], 9), t, 1.4, 1.2), i, { folds: [[0.26, 0.16, 0.4], [0.55, 0.18, 0.42], [0.8, 0.14, 0.4], [0.4, 0.07, -0.3]], trim: fine ? { color: A.trim, w: 0.45, sides: 'B' } : null, tip: 1.4, hq });
    cloth(ctx, wind(curve([-W - 0.6, wy - 1, -W - 6, wy + 12, -19 - st * 0.8, -24, -25 - st - (blow - 1) * 8 + drift, hem + 0.8], 10), t, 0.5, 2.6), wind(curve([-W + 3.6, wy - 1, -W + 1, wy + 14, -9 - st * 0.55, -22, -13 - st * 0.7 + drift, hem], 10), t, 0.8, 1.4), c, { folds: [[0.28, 0.16, 0.42], [0.58, 0.18, 0.46], [0.44, 0.06, -0.24], [0.8, 0.1, 0.36]], trim: { color: m.fill, w: 0.85, sides: 'RB' }, tip: 2.4, motif: A.fancy ? { v: 0.78, color: m.light, w: 0.45, a: 0.75 } : null, hq, sheen: 0.12 });
    cloth(ctx, wind(curve([W - 3.4, wy - 1, W - 1.6, wy + 14, 6 + st * 0.4, -22, 8 + st * 0.52 + drift, hem], 10), t, 1.1, 1.2), wind(curve([W + 0.6, wy - 1, W + 4, wy + 12, 14 + st * 0.62, -24, 18 + st * 0.84 + drift, hem + 0.6], 10), t, 1.5, 1.8), c, { folds: [[0.34, 0.18, 0.44], [0.66, 0.18, 0.46], [0.5, 0.06, -0.22]], trim: { color: m.fill, w: 0.85, sides: 'LB' }, tip: 2, hq });
  } else for (const [x0, x1, k] of [[-W, -0.4, -1], [0.4, W, 1]]) cloth(ctx, curve([x0, wy, x0 + k * 1.4, wy + 8, x0 + k * (3 + st * 0.3), wy + 15, x0 + k * (3 + st * 0.35), wy + 22]), curve([x1, wy, x1 + k, wy + 8, x1 + k * (2 + st * 0.2), wy + 15, x1 + k * (2 + st * 0.3), wy + 21]), c, { folds: [[0.35, 0.2, 0.42], [0.7, 0.18, 0.42]], trim: { color: m.fill, w: 0.7, sides: 'B' }, tip: 2, hq });
  if (kick) leg(ctx, A, [2.8 * B, wy + 4], foot, hq, 1);
  if (A.tabard) cloth(ctx, curve([-3.2, wy, -3.6, wy + 14, -4.2 - st * 0.1, -26, -4.6 + drift, -13], 9), curve([3.6, wy, 4, wy + 14, 4.4 + st * 0.2, -26, 4.4 + st * 0.24 + drift, -13], 9), tone(A.tabard), { folds: [[0.25, 0.1, 0.25], [0.75, 0.1, 0.25]], trim: { color: m.fill, w: 0.7, sides: 'LRB' }, tip: 6, motif: { v: 0.72, color: m.fill, w: 0.62, a: 0.95 }, hq });
  ctx.restore(); ctx.save(); upper();
  if (g && g.behind) arm(ctx, A, [-sx + 3, top0 + 3.6], g.near, t, true, hq, 'rest');
  // 軀幹
  const sk = skinOf(A.skin), top = top0;
  ctx.fillStyle = mix(sk[1], sk[2], 0.5); ctx.beginPath(); ctx.moveTo(-2.7 * B, -84.6 + cr); ctx.lineTo(3.5 * B, -84.6 + cr); ctx.lineTo(4.6 * B, top + 2); ctx.lineTo(-4.6 * B, top + 2); ctx.closePath(); ctx.fill(); { const g = ctx.createLinearGradient(-3, 0, 5, 0); g.addColorStop(0, mix(sk[1], sk[2], 0.7)); g.addColorStop(0.5, mix(sk[1], sk[2], 0.3)); g.addColorStop(1, sk[1]); ctx.fillStyle = g; ctx.fillRect(-3.1 * B, -84 + cr, 7 * B, 7); }
  const bust = F ? 1.5 : 0.7, path = (q) => { q.moveTo(-4.4, top - 1.6); q.quadraticCurveTo(-8, top + 0.4, -sx, top + 3); q.bezierCurveTo(-sx - 0.6, top + 11, -W - 2.2, wy - 14, -W, wy + 1); q.lineTo(W, wy + 1); q.bezierCurveTo(W + 1.6, wy - 13, sx + 0.8 + bust, top + 13, sx, top + 3); q.quadraticCurveTo(8, top + 0.4, 5, top - 1.2); q.closePath(); };
  { const g = ctx.createLinearGradient(sx, top, -sx, wy); g.addColorStop(0, c.light); g.addColorStop(0.45, c.fill); g.addColorStop(1, c.dark); ctx.fillStyle = g; ctx.beginPath(); path(ctx); ctx.fill(); }
  ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
  // 內襟與領口
  const vy = A.open ? wy + 1 : top + (F ? 13 : 15); ctx.fillStyle = A.open ? sk[1] : i.fill; ctx.beginPath(); ctx.moveTo(-4, top - 3); ctx.quadraticCurveTo(-3, top + 8, 1.6, vy); ctx.quadraticCurveTo(4.8, top + 9, 5, top - 3); ctx.closePath(); ctx.fill();
  if (A.open) { taper(ctx, [[1.6, top + 2], [2, top + 14], [2.2, wy]], 1.2, sk[2], 0.8); taper(ctx, [[-4, top + 9], [0, top + 12], [2, top + 10.6]], 1.6, sk[2], 0.7); taper(ctx, [[2, top + 10.6], [5, top + 12], [8, top + 9]], 1.6, sk[2], 0.7); for (const y of [16, 20.4, 24.6]) taper(ctx, [[-2, top + y], [2, top + y + 0.8], [5, top + y]], 0.9, sk[2], 0.6); if (A.tattoo && hq) for (const q of [[[-3, top + 6], [-1, top + 12], [-3, top + 18]], [[4, top + 5], [6, top + 11], [4, top + 17]]]) taper(ctx, q, 1.2, A.tattoo, 0.85); } else { ctx.fillStyle = sk[1]; ctx.beginPath(); ctx.moveTo(-4, top - 3); ctx.quadraticCurveTo(-2.2, top + 4, 1.8, top + (F ? 8.6 : 7.4)); ctx.quadraticCurveTo(4.6, top + 4, 5.2, top - 3); ctx.fill(); if (hq) { taper(ctx, [[-3.4, top - 1.6], [0, top + 0.8], [1.2, top + 3]], 1.3, sk[2], 0.75); taper(ctx, [[4.8, top - 1.6], [2.8, top + 0.8], [2, top + 3]], 1.2, sk[2], 0.6); } if (hq) { taper(ctx, [[-2.6, top - 0.4], [0.4, top + 7], [4.4, top + 11]], 1.5, mix(A.inner, '#ffffff', 0.45)); taper(ctx, [[4.8, top - 0.6], [3.4, top + 5], [-0.4, top + 10.4]], 1.5, mix(A.inner, '#ffffff', 0.6)); } }
  // 交領：左衽壓右衽，鑲邊
  const lapel = (q, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.bezierCurveTo(...q.slice(2)); ctx.stroke(); };
  const lr = [6.4, top - 3, 6.4, top + 8, 2, top + 16, A.open ? 5 : -5, wy], ll = [-5.8, top - 3, -5.2, top + 8, 0, top + 16, A.open ? -2.6 : 6.4, wy];
  for (const q of [lr, ll]) { lapel(q, 4, mix(A.lapel || A.trim, '#05060f', 0.35)); lapel(q, 3, A.lapel || A.trim); lapel([q[0] + 1.6, ...q.slice(1, 6), q[6] + 1.6, q[7]], 0.55, m.light); lapel([q[0] - 1.6, ...q.slice(1, 6), q[6] - 1.6, q[7]], 0.55, m.fill); }
  // 陰影與胸前光
  if (hq) { for (const [q, w, a] of [[[[-sx + 1, top + 7], [-7, top + 16], [-4, wy]], 2.4, 0.4], [[[-9, top + 12], [-7.4, top + 20], [-6, wy]], 1.8, 0.45], [[[sx, top + 9], [7.6, top + 18], [5.4, wy]], 2, 0.4]]) taper(ctx, q, w, '#04050c', a); taper(ctx, [[7.6, top + 3], [8.4, top + 10], [6.6, top + 18]], 1.8, c.light, 0.55); if (F) { taper(ctx, [[-5, top + 13], [0, top + 16.4], [5, top + 13.4]], 2, '#04050c', 0.35); } }
  const sh = ctx.createLinearGradient(0, top - 2, 0, top + 8); sh.addColorStop(0, rgba(sk[3], 0.34)); sh.addColorStop(1, rgba(sk[3], 0)); ctx.fillStyle = sh; ctx.fillRect(-7, top - 3, 14, 11); ctx.restore();
  // 立起的衣領貼著頸側
  for (const [q, w] of [[[-3.2, top - 4.6, -4.4, top - 1.6, -4.8, top + 1, -4.2, top + 5], 2.2], [[4.4, top - 4, 5.4, top - 1, 5.6, top + 1, 4.8, top + 5], 1.9]]) { lapel(q, w + 0.9, mix(A.lapel || A.trim, '#05060f', 0.4)); lapel(q, w, A.lapel || A.trim); lapel([q[0], ...q.slice(1)], 0.5, m.light); }
  if (A.emblem && fine) { ctx.save(); ctx.translate(-5.4, top + 9); ctx.strokeStyle = m.light; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -2.6); ctx.bezierCurveTo(2.4, -1.6, -2.4, 1.6, 0, 2.6); ctx.stroke(); ctx.restore(); }
  // 腰：寬束腰、金屬扣、絛帶與玉佩
  { const g = ctx.createLinearGradient(0, wy - 5, 0, wy + 3); const b = tone(A.belt || mix(A.main, '#0a0b12', 0.5)); g.addColorStop(0, b.light); g.addColorStop(0.5, b.fill); g.addColorStop(1, b.dark); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-W - 0.4, wy - 5.4); ctx.quadraticCurveTo(0, wy - 3.2, W + 0.4, wy - 5.6); ctx.lineTo(W + 1, wy + 2.2); ctx.quadraticCurveTo(0, wy + 4.8, -W - 1, wy + 2.4); ctx.closePath(); ctx.fill(); for (const [y, w] of [[-5, 0.8], [2, 0.8]]) { ctx.strokeStyle = m.fill; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-W - 0.8, wy + y); ctx.quadraticCurveTo(0, wy + y + 2.3, W + 0.8, wy + y - 0.2); ctx.stroke(); }
    const s = F ? 0.8 : 1; plate(ctx, (q) => { q.moveTo(1.6, wy - 6.4 * s); q.quadraticCurveTo(4, wy - 4.6 * s, 7.6 * s, wy - 4.4 * s); q.quadraticCurveTo(5.4, wy - 1, 6.6 * s, wy + 2 * s); q.quadraticCurveTo(3.4, wy + 2.4 * s, 1.6, wy + 5.4 * s); q.quadraticCurveTo(-0.4, wy + 2.4 * s, -3.6 * s, wy + 2 * s); q.quadraticCurveTo(-2.4, wy - 1, -4.6 * s, wy - 4.4 * s); q.quadraticCurveTo(-0.8, wy - 4.6 * s, 1.6, wy - 6.4 * s); q.closePath(); }, m, -4, wy - 6, 6, wy + 5, 0.35); gem(ctx, 1.6, wy - 1, 1.7, A.gem || '#58d8c0');
    // 絛穗
    const tx = -W * 0.55; for (const [x, l, k] of [[tx, 24, 0], [tx + 2.4, 19, 0.7]]) { const q = wind(curve([x, wy + 2, x - 0.6, wy + 8, x - 1.4 - st * 0.2, wy + l * 0.6, x - 2 - st * 0.35, wy + l], 7), t, k, 1.6); ctx.strokeStyle = A.sash || A.trim; ctx.lineWidth = 0.7; ctx.beginPath(); smooth(ctx, q); ctx.stroke(); const e = q[q.length - 1]; gem(ctx, e[0], e[1] - 0.6, 1.2, A.gem || '#58d8c0'); if (hq) for (let n = -2; n <= 2; n++) taper(ctx, [[e[0], e[1]], [e[0] + n * 0.4, e[1] + 4], [e[0] + n * 0.8 + sway(k, 0.6), e[1] + 8]], 0.7, mix(A.sash || A.trim, '#ffffff', 0.25)); } }
  if (A.mid) A.mid(ctx, { t, p, u, cr, wy, A, top });
  // 前手與兵器
  const a = lerp(1.32, -0.06, p.arm), S1 = [sx - 3.2, top + 3.4], pole = o.weapon === 'staff' || o.weapon === 'spear', S0 = [-sx + 3, top + 3.6], b = lerp(1.96, -0.06, p.off);
  const sway1 = sin(ph + 0.5) * 0.5, far = g?.far, hx = far ? far[0] + sway1 * 0.4 : ARM.x + cos(a) * ARM.len, hy = far ? far[1] + sway1 : ARM.y + cr + sin(a) * ARM.len, aim = g?.aim ?? p.aim;
  const ox = g && !g.behind ? g.near[0] + sway1 * 0.3 : pole && !g ? hx - cos(aim) * 19 : S0[0] + cos(b) * 28, oy = g && !g.behind ? g.near[1] - sway1 : pole && !g ? hy - sin(aim) * 19 : S0[1] + sin(b) * 28;
  if (o.weapon && !A.prop && !g?.sheathed) weapon(ctx, { wash: A.glow || A.trim, dark: '#1a1620', gold: A.gold, steel: '#e4eef6' }, o.weapon, hx, hy, aim, t, o.out);
  if (g?.item && g.item !== 'fan' && !A.prop) ITEMS[g.item](ctx, { x: hx, y: hy, t, A, m, hq });
  if (A.prop) A.prop(ctx, { t, p, u, x: hx, y: hy, A });
  arm(ctx, A, S1, [hx, hy], t, false, hq, far ? (o.weapon && !g.sheathed) || g.item === 'fan' ? 'grip' : g.farHand || 'rest' : 'grip', g?.farTurn, g?.tuck);
  if (g?.item === 'fan' && !A.prop) { ITEMS.fan(ctx, { x: hx, y: hy, t, A, m, hq }); hand(ctx, hx, hy, -0.5, sk, 1.08, 'grip'); }
  if (!g?.behind) arm(ctx, A, S0, [ox, oy], t, true, hq, g ? g.nearHand || 'rest' : pole ? 'grip' : 'seal', g?.nearTurn);
  if (A.shoulder) { pauldron(ctx, A, sx - 2.6, top + 2.4, 0.66 * B * (F ? 0.8 : 1), 1); pauldron(ctx, A, -sx + 2.6, top + 2.6, 0.76 * B * (F ? 0.8 : 1), -1); }
  if (A.collar) for (const s of [-1, 1]) cloth(ctx, curve([s * 3, top + 1.4, s * 5, top - 3, s * 8, top - 7, s * 9.6, top - 11.6], 6), curve([s * 8.6, top + 3, s * 10, top - 1, s * 11, top - 5, s * 9.8, top - 11.4], 6), tone(A.collar), { trim: { color: m.fill, w: 0.6, sides: 'R' }, hq });
  // 頭
  const beat = (((t - 900) % 3200) + 3200) % 3200, blink = beat > 2500 && beat < 2760 ? (beat < 2570 || beat > 2690 ? 0.55 : 1) : 0, spr = u > 3 ? null : headSprite(A, u, o.still ? 0 : blink); // 頭只轉動、不受身體的斜切影響：先找出頸在畫面上的位置，再回到沒有變形的座標作畫
  { const M = ctx.getTransform(), I = base0.inverse(), q = I.multiply(M), nx = hx0 - 0.6, ny = hy0 + 7.6, X = q.a * nx + q.c * ny + q.e, Y = q.b * nx + q.d * ny + q.f; ctx.save(); ctx.setTransform(base0); ctx.translate(X, Y); ctx.rotate(hang + bend * 0.6 + p.lean * 0.35); ctx.translate(0.6, -7.6); const k = HEAD * (A.headScale || 1); if (spr) ctx.drawImage(spr, HB.x * k, HB.y * k, HB.w * k, HB.h * k); else { ctx.save(); ctx.scale(k, k); ctx.lineJoin = 'round'; paintHead(ctx, A, blink); ctx.restore(); } if (A.crest) A.crest(ctx, { t, A, hx0: 0, hy0: 0 }); ctx.restore(); }
  if (A.front) A.front(ctx, { t, p, u, cr, wy, A, top, hx, hy, hx0, hy0 });
  ctx.restore(); ctx.restore();
}

// 手裡的東西
const ITEMS = {
  // 摺扇
  fan(ctx, { x, y, t, A, m }) { ctx.save(); ctx.translate(x + 1, y); ctx.rotate(-0.72 + sin(t * 0.0039269908) * 0.09); for (let i = 0; i < 13; i++) { const a = -PI / 2 - 1.05 + i * 0.175; ctx.fillStyle = i % 2 ? '#f6efdf' : '#dfd3bb'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cos(a - 0.088) * 23, sin(a - 0.088) * 23); ctx.lineTo(cos(a + 0.088) * 23, sin(a + 0.088) * 23); ctx.closePath(); ctx.fill(); } ctx.strokeStyle = mix(A.main, '#0a1020', 0.2); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, 0, 15, -PI / 2 - 0.7, -PI / 2 + 0.5); ctx.stroke(); taper(ctx, [[-6, -19], [0, -15], [5, -19]], 1.2, '#20242e', 0.7); for (const a of [-PI / 2 - 1.14, -PI / 2 + 1.14]) { ctx.strokeStyle = '#5a3420'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cos(a) * 23.6, sin(a) * 23.6); ctx.stroke(); } gem(ctx, 0, 0, 1.2, m.light); ctx.restore(); },
  // 掌上靈光
  orb(ctx, { x, y, t, A }) { const c = A.glow || '#8fd0ff', Y = y - 10 + sin(t * 0.0039269908) * 1.3, X = x + 4; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [r, a] of [[17, 0.4], [8, 0.6]]) { const g = ctx.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(X - r, Y - r, r * 2, r * 2); } for (let i = 0; i < 3; i++) { const a = t * 0.0039269908 + i * 2.0944, q = []; for (let k = 0; k <= 9; k++) { const v = a + k * 0.24; q.push([X + cos(v) * (10 - i * 1.6), Y + sin(v) * (3.4 + i * 1.6) + cos(v) * (i - 1) * 3]); } taper(ctx, q, 1.6, i ? c : '#ffffff', 0.9); } for (let i = 0; i < 7; i++) { const v = ((t / 3200) * 2 + i / 7) % 1; ctx.globalAlpha = (1 - v) * 0.9; ctx.fillStyle = i % 2 ? '#ffffff' : c; ctx.beginPath(); ctx.arc(X + sin(i * 2.4 + v * 5) * 6, Y - v * 20, 0.8 * (1 - v) + 0.2, 0, TAU); ctx.fill(); } ctx.restore(); gem(ctx, X, Y, 3.2, c); },
  // 茶盞
  cup(ctx, { x, y, t }) { const X = x + 4, Y = y - 4; ctx.fillStyle = '#eef2f0'; ctx.beginPath(); ctx.moveTo(X - 4, Y - 2); ctx.quadraticCurveTo(X - 3, Y + 3.4, X, Y + 3.4); ctx.quadraticCurveTo(X + 3, Y + 3.4, X + 4, Y - 2); ctx.closePath(); ctx.fill(); taper(ctx, [[X - 4, Y - 2], [X, Y - 1.2], [X + 4, Y - 2]], 1.4, '#7fa8a0'); for (const k of [-1, 1.4]) taper(ctx, wind(curve([X + k, Y - 3, X + k + 2, Y - 7, X + k - 2, Y - 11, X + k + 1, Y - 16], 6), t, k, 1.4), 1.5, '#ffffff', 0.4); },
};
// 站姿。hip 送胯、bend 上身傾、tilt 肩線、nod 側首；near／far 兩手位置（上身座標）；behind 近側手負在身後
export const GESTURES = {
  seal: { hip: 2.4, bend: -0.06, tilt: 0.12, nod: 0.09, step: 0.5, near: [0.5, -66], nearHand: 'seal', nearTurn: -1.32, far: [19, -51], aim: 2.35, farHand: 'rest' }, // 劍指當胸
  aloof: { hip: 1.8, bend: -0.05, tilt: 0.07, nod: 0.08, step: 0.35, near: [-7, -50], behind: true, far: [17.5, -50], aim: 2.4 }, // 負手而立
  carry: { hip: 2.8, bend: -0.07, tilt: 0.15, nod: 0.1, step: 0.55, near: [-10.6, -51], nearHand: 'grip', nearTurn: 0.5, far: [12, -64], aim: -2.42 }, // 兵器扛肩、手叉腰
  folded: { hip: 1, bend: 0.03, tilt: 0.04, nod: 0.09, step: 0.2, near: [4.5, -61], far: [8.5, -60.5], nearHand: 'rest', farHand: 'rest', sheathed: true }, // 攏袖
  salute: { hip: 0.8, bend: 0.06, tilt: 0.04, nod: 0.12, step: 0.3, near: [7.4, -66], far: [10.4, -65.5], nearHand: 'flat', nearTurn: -0.5, farHand: 'grip', sheathed: true }, // 抱拳
  pray: { hip: 0.6, bend: 0.04, tilt: 0.02, nod: 0.12, step: 0.15, near: [6, -66], far: [7.6, -66], nearHand: 'flat', nearTurn: -1.45, farHand: 'flat', farTurn: -1.5, sheathed: true }, // 合十
  fan: { hip: 2.6, bend: -0.05, tilt: 0.11, nod: 0.11, step: 0.45, near: [-7, -50], behind: true, far: [17, -60], tuck: true, item: 'fan', sheathed: true },
  orb: { hip: 2.6, bend: -0.07, tilt: 0.12, nod: 0.08, step: 0.5, near: [-10, -50], nearHand: 'rest', far: [23, -63], farHand: 'palm', farTurn: -0.12, item: 'orb', sheathed: true },
  tea: { hip: 1.6, bend: -0.02, tilt: 0.07, nod: 0.1, step: 0.3, near: [-8, -51], nearHand: 'rest', far: [20, -60], tuck: true, farHand: 'palm', farTurn: -0.2, item: 'cup', sheathed: true },
  grace: { hip: 3, bend: -0.05, tilt: 0.13, nod: 0.13, step: 0.45, near: [2, -72], nearHand: 'palm', nearTurn: -0.9, far: [17, -53], farHand: 'rest', aim: 2.4 }, // 拈袖
  akimbo: { hip: 3.2, bend: -0.06, tilt: 0.13, nod: 0.1, step: 0.55, near: [-10.6, -51], nearHand: 'grip', nearTurn: 0.5, far: [18, -52], farHand: 'rest', aim: 2.3 },
  undead: { hip: 0.6, bend: 0.03, tilt: 0.03, nod: 0.2, step: 0.2, near: [18, -72], nearHand: 'rest', nearTurn: 0.35, far: [31, -72], farHand: 'rest', farTurn: 0.4, sheathed: true }, // 殭屍平舉
  menace: { hip: 2.2, bend: 0.05, tilt: 0.12, nod: 0.14, step: 0.7, near: [-15, -56], nearHand: 'rest', nearTurn: 1.9, far: [22, -58], farHand: 'palm', farTurn: 0.35, aim: 2.2 },
  wave: { hip: 1.6, bend: -0.05, tilt: 0.1, nod: 0.14, step: 0.3, near: [-10, -52], nearHand: 'rest', far: [15, -90], farHand: 'flat', farTurn: -1.2, sheathed: true },
  staff: { hip: 1.6, bend: 0.02, tilt: 0.06, nod: 0.08, step: 0.35, near: [-7, -50], behind: true, far: [17, -58], aim: -1.5 },
  hold: { hip: 1.8, bend: -0.03, tilt: 0.08, nod: 0.09, step: 0.35, near: [-7, -50], behind: true, far: [16.5, -58] }, // 手持專屬物件
};
