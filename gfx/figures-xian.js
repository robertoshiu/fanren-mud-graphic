// 仙俠人物：修長身形、層疊衣袍、飄髮飄帶（頸胸肩袖手在 anatomy.js）。座標同 figures.js：腳底為原點、面向右、身高 100。
// 姿態參數沿用 POSES；衣著由 attire.js 給的規格決定。面容細節多，畫一次存成圖。
import { lerp, mix, newCanvas, rgba } from './util.js';
import { weapon } from './brush.js';
import { cloth, curve, gem, hairTone, lock, metal, plate, smooth, strip, taper, tone, wind } from './cloth.js';
import { arm, belt, elbowOf, hand, pauldron, torso } from './anatomy.js';
import { drawCrown, drawFace, drawHairFront, setDetail, skinOf } from './face.js';

const TAU = Math.PI * 2;
const { sin, cos, max, min, PI } = Math;
export const HEAD = 0.122; // 面容座標換算到身體座標
export const ARM = { x: 6.5, y: -77, len: 30 }; // 前手的肩與臂長（moves.js 的 handAt 也用）
const HB = { x: -72, y: -152, w: 144, h: 276 }; // 面容圖的範圍（面容座標）
const heads = new Map();

// 整顆頭（面容座標）。大圖直接描，小圖才先存成圖
function paintHead(x, A, blink, fine = true) {
  setDetail(fine); drawFace(x, A, blink); if (!A.hat || A.hat === 'scarf') drawHairFront(x, A); else if (A.hat !== 'helmet') drawHairFront(x, { ...A, wild: false });
  drawCrown(x, A); if (A.hat) hat(x, A);
}
function headSprite(A, u, blink) {
  const q = max(1, Math.ceil(u * 2) / 2), key = `${A.id}|${q}|${blink}`;
  let c = heads.get(key);
  if (c) return c;
  const s = q * HEAD * (q < 3 ? 1.6 : 1);
  c = newCanvas(Math.ceil(HB.w * s), Math.ceil(HB.h * s));
  const x = c.getContext('2d'); x.scale(s, s); x.translate(-HB.x, -HB.y); x.lineJoin = 'round';
  paintHead(x, A, blink, s > 0.62); // 小圖不畫看不見的髮絲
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

function leg(ctx, A, hip, ft, hq, lift = 0) {
  const c = tone(A.pants || mix(A.main, '#0a0b12', 0.55)), B = A.bulk || 1, a = Math.atan2(ft[1] - hip[1], ft[0] - hip[0]), kn = [lerp(hip[0], ft[0], 0.5) + 2.2, lerp(hip[1], ft[1], 0.5)], [L, R] = strip([hip, kn, [lerp(kn[0], ft[0], 0.86), lerp(kn[1], ft[1], 0.86)]], 9.6 * B, 5.4 * B);
  cloth(ctx, L, R, c, { folds: [[0.35, 0.3, 0.4], [0.7, 0.2, 0.36]], hq });
  ctx.save(); ctx.translate(ft[0], ft[1]); if (lift) ctx.rotate(a - PI / 2 + 0.25); ctx.scale(B, 1); const b = tone(A.boots || '#1b1c26'), g = ctx.createLinearGradient(3, -14, -4, 0); g.addColorStop(0, b.light); g.addColorStop(0.5, b.fill); g.addColorStop(1, b.dark); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-3.4, -15); ctx.lineTo(3.6, -15.6); ctx.quadraticCurveTo(2.8, -7, 3.6, -4.4); ctx.quadraticCurveTo(8.6, -3, 9.8, -0.2); ctx.lineTo(-3.4, 0); ctx.quadraticCurveTo(-2.4, -7, -3.4, -15); ctx.fill(); taper(ctx, [[-3.6, -14.6], [0, -13.6], [3.8, -15.2]], 1.5, A.gold); ctx.restore();
}
export function drawXian(ctx, A, p, o) {
  const t = o.t || 0, u = o.u || 2, hq = u >= 1.35, fine = u >= 2, m = metal(A.gold), c = tone(A.main), i = tone(A.inner), F = A.female, B = A.bulk || 1, cr = p.crouch * 9, st = (o.gesture ? o.gesture.step ?? 0.42 : p.step) * 13, blow = 1.16 + p.step * 0.9 + max(0, p.lean) * 2.4 + sin(t * 0.0019634954 + 0.8) * 0.14 + sin(t * 0.0039269908) * 0.05, hem = -1.5;
  const g = o.gesture, ph = t * 0.0019634954, breath = sin(ph) * 0.5 + 0.5, lean = -p.lean * 0.9, wy = -50 + cr * 0.8, W = (F ? 6.2 : 7.4) * B, sway = (k, a) => sin(t * 0.0019634954 + k) * a, sx = F ? 8.6 : 10.8 * B, top0 = -79.5 + cr;
  const base0 = ctx.getTransform();
  ctx.save(); ctx.transform(1, 0, lean, 1, 0, 0); ctx.lineJoin = 'round'; if (B > 1.15) ctx.translate(0, 0);
  // 重心偏到一腳：胯往旁送，上身反向微傾，肩線斜下，頭再擺回來
  const hip = g ? (g.hip ?? 2) * 1.55 + sin(ph) * 0.5 : 0, bend = g ? (g.bend ?? -0.05) * 1.5 + sin(ph + 0.6) * 0.014 : 0, tilt = g ? (g.tilt ?? 0.09) * 1.25 + sin(ph + 0.3) * 0.01 : 0, nod = g ? (g.nod ?? 0.06) * 1.35 + sin(ph + 1.4) * 0.032 : sin(ph + 1.4) * 0.012, lift = breath * 0.55;
  const upper = () => { ctx.translate(hip, wy); ctx.rotate(bend); ctx.transform(1, tilt, 0, 1, 0, -lift); ctx.translate(0, -wy); };
  const hx0 = 1.6 + p.head * 2.4, hy0 = -89.1 + cr - (B > 1.15 ? 1.6 : 0), hang = p.head * 0.26 + nod * 0.8;
  ctx.save(); upper();
  if (A.back) A.back(ctx, { t, p, u, cr, A });
  // 光輪
  if (A.halo) { const cx = hx0 - 2, cy = hy0 - 1, r = 15; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy, 5, cx, cy, r * 1.7); g.addColorStop(0, rgba(A.halo, 0.42)); g.addColorStop(1, rgba(A.halo, 0)); ctx.fillStyle = g; ctx.fillRect(cx - 27, cy - 27, 54, 54); ctx.strokeStyle = mix(A.halo, '#ffffff', 0.35); for (const [k, w, a] of [[1, 0.8, 0.9], [0.82, 0.35, 0.8], [1.24, 0.4, 0.55]]) { ctx.lineWidth = w; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, TAU); ctx.stroke(); } if (hq) for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; ctx.globalAlpha = 0.75; ctx.lineWidth = k % 2 ? 0.35 : 0.8; ctx.beginPath(); ctx.moveTo(cx + cos(a) * r * (k % 2 ? 0.86 : 1), cy + sin(a) * r * (k % 2 ? 0.86 : 1)); ctx.lineTo(cx + cos(a) * r * (k % 2 ? 1.2 : 1.42), cy + sin(a) * r * (k % 2 ? 1.2 : 1.42)); ctx.stroke(); } ctx.restore(); }
  // 身後飄帶
  if (A.ribbons) for (const [k, y, far, rise] of [[0, -74, 62, -26], [1.7, -66, 54, 6], [3.1, -52, 46, 20]]) { if (!hq && k > 2) continue; const mid = wind(curve([-3, y + cr, -20, y - 12 + cr, -30 * blow, y + rise + 18, -far * (0.7 + blow * 0.3), y + rise + 26], 12), t, k, 10), [L, R] = strip(mid, 2.4, 3.6, 2.6); ctx.globalAlpha = 0.86; cloth(ctx, L, R, tone(A.ribbons), { folds: [[0.5, 0.4, 0.25]], trim: fine ? { color: m.light, w: 0.35, sides: 'LR' } : null, hq }); ctx.globalAlpha = 1; }
  // 披風
  if (A.cape) { const L = wind(curve([-sx + 1, -78 + cr, -24 * blow, -62, -26 * blow, -30, -40 * blow, -5], 10), t, 0.6, 5), R = wind(curve([sx - 3, -79 + cr, 4, -50, -2, -24, -9 - st * 0.5, hem], 10), t, 1.2, 1.6); cloth(ctx, L, R, tone(A.cape), { folds: [[0.18, 0.12, 0.45], [0.38, 0.14, 0.5], [0.6, 0.13, 0.5], [0.8, 0.1, 0.4], [0.28, 0.05, -0.2], [0.5, 0.05, -0.18]], trim: { color: m.fill, w: 0.8, sides: 'LB' }, tip: 3, motif: A.fancy ? { v: 0.82, color: m.fill, w: 0.5, a: 0.5 } : null, hq }); }
  // 後髮
  const H = hairTone(A.hair), HT = { ...H, dark: mix(H.dark, H.fill, 0.7), fill: mix(H.fill, H.light, 0.55) }; // 一束亮一束暗，看得出是髮絲
  if (A.style !== 'bald' && A.hat !== 'helmet') {
    const tail = A.style === 'tail' || !A.style, n = hq ? (A.volume || 11) : 5, base = tail ? [hx0 - 1.6, hy0 - 6.2] : [hx0 + 2.6, hy0 - 4.6], len = A.hairLen || 1;
    for (let k = 0; k < n; k++) { const v = k / (n - 1), j = sin(k * 12.9) * 0.5 + 0.5; let q; if (tail) { const z = v - 0.5; q = [base[0], base[1] + v * 1.8, base[0] - 7 - v * 3, base[1] - 3.4 + v * 9, base[0] - 12 * blow - j * 3, base[1] + 27 + z * 5, base[0] - (17 + j * 11 + z * 5) * (0.45 + blow * 0.55) * len, base[1] + (43 + z * 10 + j * 15) * len]; } else q = [base[0] - v * 2.4, base[1] - 1 + v * 2, base[0] - 7 - v * 5, base[1] + 5 + v * 2, base[0] - 1 - v * 7 * blow, base[1] + 30 * len, base[0] - (10 + v * 20 + j * 6) * (0.45 + blow * 0.55), base[1] + (42 + j * 13) * len]; lock(ctx, wind(curve(q, hq ? 14 : 8), t, k * 0.22, 6.5 + j * 3), hq ? (tail ? 4.4 : 5.2) : 7.4, k % 2 ? H : HT, { hq, root: 0, shine: 0.62 }); }
    // 貼著後頸與肩背的底髮：頭與肩之間不透空
    ctx.fillStyle = H.dark; ctx.beginPath(); ctx.moveTo(hx0, hy0 - 6); ctx.bezierCurveTo(hx0 - 7, hy0 - 5, hx0 - 8.4, hy0 + 12, hx0 - 7.4, hy0 + 19); ctx.lineTo(hx0 + 5.4, hy0 + 18); ctx.bezierCurveTo(hx0 + 6.4, hy0 + 10, hx0 + 6.4, hy0 - 5, hx0, hy0 - 6); ctx.closePath(); ctx.fill();
    for (const [x, e, w] of [[-4.2, -9.4, 4], [-3.4, -7, 3.6], [4, 6.6, 3.4]]) lock(ctx, wind(curve([hx0 + x * 0.1, hy0 - 5, hx0 + x * 1.7, hy0 - 1, hx0 + e, hy0 + 12, hx0 + e, hy0 + 23], 9), t, e, 0.7), w, H, { hq, root: 0 });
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
  if (g && g.behind) arm(ctx, A, [-sx + 3, top0 + 4.2], g.near, t, true, hq, 'rest');
  // 軀幹
  const sk = skinOf(A.skin), top = top0, sf = sx - 1.7;
  if (A.collar) { ctx.lineJoin = 'round'; const q = tone(A.collar), k = ctx.createLinearGradient(8, -94 + cr, -6, -76 + cr); k.addColorStop(0, mix(q.light, A.trim, 0.3)); k.addColorStop(1, q.dark); ctx.fillStyle = k; ctx.beginPath(); ctx.moveTo(-8, top + 3); ctx.quadraticCurveTo(-9.4, top - 6, -13, top - 13); ctx.quadraticCurveTo(-6, top - 10, -3, top - 4); ctx.lineTo(6, top - 4); ctx.quadraticCurveTo(9, top - 9.6, 14.4, top - 12); ctx.quadraticCurveTo(10.4, top - 5, 9.4, top + 3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = m.dark; ctx.lineWidth = 1.1; ctx.stroke(); ctx.strokeStyle = m.fill; ctx.lineWidth = 0.7; ctx.stroke(); }
  const chest = torso(ctx, A, { N: hx0 - 0.1, top, wy, sn: sx, sf, W, hq });
  // 腰：束腰、扣、絛帶與玉佩
  belt(ctx, A, wy, W); {
    // 絛穗
    const tx = -W * 0.55; for (const [x, l, k] of [[tx, 24, 0], [tx + 2.4, 19, 0.7]]) { const q = wind(curve([x, wy + 2, x - 0.6, wy + 8, x - 1.4 - st * 0.2, wy + l * 0.6, x - 2 - st * 0.35, wy + l], 7), t, k, 1.6); ctx.strokeStyle = A.sash || A.trim; ctx.lineWidth = 0.7; ctx.beginPath(); smooth(ctx, q); ctx.stroke(); const e = q[q.length - 1]; gem(ctx, e[0], e[1] - 0.6, 1.2, A.gem || '#58d8c0'); if (hq) for (let n = -2; n <= 2; n++) taper(ctx, [[e[0], e[1]], [e[0] + n * 0.4, e[1] + 4], [e[0] + n * 0.8 + sway(k, 0.6), e[1] + 8]], 0.7, mix(A.sash || A.trim, '#ffffff', 0.25)); } }
  if (A.mid) A.mid(ctx, { t, p, u, cr, wy, A, top });
  // 前手與兵器
  const a = lerp(1.32, -0.06, p.arm), S1 = [sf - 2.6, top + 4.2], pole = o.weapon === 'staff' || o.weapon === 'spear', S0 = [-sx + 3, top + 4.2], b = lerp(1.96, -0.06, p.off);
  const sway1 = sin(ph + 0.5) * 0.5, far = g?.far, hx = far ? far[0] + sway1 * 0.4 : ARM.x + cos(a) * ARM.len, hy = far ? far[1] + sway1 : ARM.y + cr + sin(a) * ARM.len, aim = g?.aim ?? p.aim;
  const ox = g && !g.behind ? g.near[0] + sway1 * 0.3 : pole && !g ? hx - cos(aim) * 19 : S0[0] + cos(b) * 28, oy = g && !g.behind ? g.near[1] - sway1 : pole && !g ? hy - sin(aim) * 19 : S0[1] + sin(b) * 28;
  if (o.weapon && !A.prop && !g?.sheathed) weapon(ctx, { wash: A.glow || A.trim, dark: '#1a1620', gold: A.gold, steel: '#e4eef6' }, o.weapon, hx, hy, aim, t, o.out);
  if (g?.item && g.item !== 'fan' && !A.prop) ITEMS[g.item](ctx, { x: hx, y: hy, t, A, m, hq });
  if (A.prop) A.prop(ctx, { t, p, u, x: hx, y: hy, A });
  arm(ctx, A, S1, [hx, hy], t, false, hq, far ? (o.weapon && !g.sheathed) || g.item === 'fan' ? 'grip' : g.farHand || 'rest' : 'grip', g?.farTurn, g?.tuck, chest);
  if (g?.item === 'fan' && !A.prop) { ITEMS.fan(ctx, { x: hx, y: hy, t, A, m, hq }); hand(ctx, hx, hy, -0.5, sk, 1.08, 'grip'); }
  if (!g?.behind) arm(ctx, A, S0, [ox, oy], t, true, hq, g ? g.nearHand || 'rest' : pole ? 'grip' : 'seal', g?.nearTurn, false, chest);
  if (A.shoulder) { const q = B * (F ? 0.72 : 0.86); pauldron(ctx, A, [S1[0] + 1.9, S1[1] - 0.6], elbowOf(S1, [hx, hy], 1, B, g?.tuck), 1, q, 0.8); pauldron(ctx, A, [S0[0] - 1.8, S0[1] - 0.6], g?.behind ? [S0[0] - 5, S0[1] + 16] : elbowOf(S0, [ox, oy], -1, B), -1, q); }
  // 兩綹長鬢自耳後落到胸前，把頭與肩連成一體
  if (A.style !== 'bald' && A.hat !== 'helmet' && !A.short && !A.vis.up) { const L = A.style === 'loose' || F ? 1.25 : 1; for (const [x, a, b, l, w] of [[-4.2, -6.2, -5, 25, 2.3], [-3.8, -5, -6.6, 20, 1.5], ...(L > 1 ? [[4.7, 6.4, 6.2, 21, 1.9]] : [])]) { const q = wind(curve([hx0 + x * 0.45, hy0 - 2, hx0 + a, hy0 + 4, hx0 + b + 1, hy0 + 14, hx0 + b, hy0 + l * L], 10), t, x, 0.8); ctx.save(); ctx.translate(-0.6, 0.6); taper(ctx, q.slice(4), w * 0.8, '#0a0612', 0.3); ctx.restore(); lock(ctx, q, w, H, { hq, root: 0.5 }); } }
  // 頭
  const beat = (((t - 900) % 3200) + 3200) % 3200, blink = beat > 2500 && beat < 2760 ? (beat < 2570 || beat > 2690 ? 0.55 : 1) : 0, spr = u > 3 ? null : headSprite(A, u, o.still ? 0 : blink); // 頭只轉動、不受身體的斜切影響：先找出頸在畫面上的位置，再回到沒有變形的座標作畫
  { const M = ctx.getTransform(), I = base0.inverse(), q = I.multiply(M), nx = hx0 - 0.6, ny = hy0 + 7.6, X = q.a * nx + q.c * ny + q.e, Y = q.b * nx + q.d * ny + q.f; ctx.save(); ctx.setTransform(base0); ctx.translate(X, Y); ctx.rotate(hang + bend * 0.6 + p.lean * 0.35); ctx.translate(0.6, -7.6); const k = HEAD * (A.headScale || 1) * (A.headBig || 1); // headScale 是孩童比例（連身高一起縮），headBig 只放大頭
    if (spr) ctx.drawImage(spr, HB.x * k, HB.y * k, HB.w * k, HB.h * k); else { ctx.save(); ctx.scale(k, k); ctx.lineJoin = 'round'; paintHead(ctx, A, blink); ctx.restore(); } if (A.crest) A.crest(ctx, { t, A, hx0: 0, hy0: 0 }); ctx.restore(); }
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
