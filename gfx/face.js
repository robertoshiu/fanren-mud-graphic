// 仙俠面容：四分之三側臉，面向右。座標以臉為準：原點在臉中央，下巴在 y=56、顱頂在 y=-62，臉寬約 80。
// 細節多，只在需要時畫一次存成圖（見 figures-xian.js 的 headSprite）。
import { mix, rgba } from './util.js';
import { curve, gem, hairTone, lock, metal, plate, smooth, taper } from './cloth.js';

const TAU = Math.PI * 2;
const SKINS = { fair: ['#ffeee2', '#f6d2c0', '#d59a8c', '#8f5a58'], warm: ['#f8dcc2', '#e6b796', '#b87e66', '#744638'], pale: ['#eef0ee', '#cfd5d6', '#98a3ad', '#5e6a7a'], jade: ['#c9dccb', '#9fbca6', '#6a8a78', '#3c564c'], ash: ['#d6c8d8', '#a994b2', '#76607f', '#463650'] };
export const skinOf = (k) => SKINS[k] || SKINS.fair;

const outline = (c, F) => {
  // 微側的正臉：右側是遠側，顴骨柔和收向小巧的下巴
  c.moveTo(-37, -30); c.bezierCurveTo(-30, -62, 30, -64, 38, -30);
  c.bezierCurveTo(40, -18, 38.5, -8, 37.5, 0); c.bezierCurveTo(38, 12, 36, 22, F ? 31 : 32, F ? 31 : 33);
  c.bezierCurveTo(F ? 25 : 27, F ? 42 : 45, F ? 17 : 19, F ? 53 : 55, F ? 9 : 9.5, F ? 55 : 58); c.bezierCurveTo(F ? 3 : 1, F ? 55 : 58, F ? -13 : -15, F ? 44 : 48, F ? -25 : -27, F ? 30 : 33);
  c.bezierCurveTo(-34, 20, -38, 2, -37, -30); c.closePath();
};
// 神情：lid 上眼瞼垂下多少（0 睜、1 閉）、brow 眉尾揚起、knit 蹙眉、smile 嘴角、open 張口、gaze 視線
export const MOODS = {
  calm: { lid: 0.2, brow: 0.3, knit: 0, smile: 0.35 }, gentle: { lid: 0.24, brow: -0.2, knit: -0.4, smile: 0.7 }, cold: { lid: 0.4, brow: 0.5, knit: 0.35, smile: -0.12 },
  proud: { lid: 0.34, brow: 0.9, knit: 0.1, smile: 0.75, smirk: 1 }, fierce: { lid: 0.12, brow: 1.2, knit: 1, smile: -0.35, open: 0.25 }, merry: { lid: 0.72, brow: -0.1, knit: -0.5, smile: 1.1, open: 0.5 }, sly: { lid: 0.42, brow: 0.7, knit: 0.5, smile: 0.9, smirk: 1 }, dull: { lid: 0.46, brow: -0.6, knit: 0.2, smile: -0.4 }, sage: { lid: 0.44, brow: -0.3, knit: -0.2, smile: 0.5 },
};
const mood = (f) => (f.moodNow ||= MOODS[f.mood] || MOODS.calm);

// 眼：大瞳貼著上瞼，只在兩側露一點眼白；上瞼垂多少決定神情
function eyeAt(ctx, cx, cy, w, f, far, blink) {
  const M = mood(f), F = f.female, W = w / 2, H = w * (F ? 0.58 : 0.43) * (f.age ? 0.8 : 1), lid = blink >= 1 ? 1 : Math.min(1, M.lid + blink), s = far ? 1 : -1, up = (F ? 1.6 : 2.4) + M.brow * 0.7; // s：眼尾方向
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, 1); // 之後 +x 一律是眼尾
  const topY = -H * 0.62 + lid * H * 0.98, yo = -up, yi = 1.6; // 眼尾、眼頭高度
  const upper = (c, dy = 0) => { c.moveTo(-W, yi + dy); c.bezierCurveTo(-W * 0.62, topY * 1.18 + dy, W * 0.34, topY * 1.3 - 0.4 + dy, W, yo * (1 - lid * 0.5) + dy); };
  const lowY = H * 0.42, shutY = lid > 0.94;
  soft(ctx, 0, -H * 0.55, w * 0.62, '#b0606a', 0.3, 1.1); // 眼窩
  if (!shutY) {
    ctx.save(); ctx.beginPath(); upper(ctx); ctx.bezierCurveTo(W * 0.66, lowY * 0.9, -W * 0.42, lowY * 1.35, -W, yi); ctx.closePath(); ctx.clip();
    const g0 = ctx.createLinearGradient(0, topY, 0, lowY); g0.addColorStop(0, '#d9ccd6'); g0.addColorStop(0.4, '#f7f1f2'); g0.addColorStop(1, '#fdf8f6'); ctx.fillStyle = g0; ctx.fillRect(-w, -w, w * 2, w * 2);
    const r = H * (F ? 0.62 : 0.68), gx = (f.gaze ?? 0.4) * s * W * 0.2, ix = gx - W * 0.04, iy = -H * 0.1;
    const g = ctx.createLinearGradient(0, iy - r, 0, iy + r); g.addColorStop(0, mix(f.eye, '#05040c', 0.82)); g.addColorStop(0.42, mix(f.eye, '#0a0a18', 0.28)); g.addColorStop(0.8, mix(f.eye, '#ffffff', 0.34)); g.addColorStop(1, mix(f.eye, '#ffffff', 0.62));
    ctx.fillStyle = mix(f.eye, '#05040c', 0.8); ctx.beginPath(); ctx.ellipse(ix, iy, r * 0.93, r * 1.06, 0, 0, TAU); ctx.fill(); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ix, iy, r * 0.82, r * 0.95, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0a0812'; ctx.beginPath(); ctx.ellipse(ix, iy - r * 0.04, r * 0.36, r * 0.46, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.8; ctx.fillStyle = mix(f.eye, '#ffffff', 0.72); ctx.beginPath(); ctx.ellipse(ix, iy + r * 0.62, r * 0.46, r * 0.2, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(60,36,64,.36)'; ctx.beginPath(); upper(ctx, 0); ctx.lineTo(W, topY + H * 0.34); ctx.quadraticCurveTo(0, topY + H * 0.52, -W, yi + H * 0.1); ctx.closePath(); ctx.fill(); // 瞼影
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ix - r * 0.34 * s, iy - r * 0.3, r * 0.27, r * 0.33, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(ix + r * 0.36 * s, iy + r * 0.34, r * 0.13, 0, TAU); ctx.fill(); // 眼神光
    ctx.restore();
  }
  // 上睫：由細到粗，眼尾輕挑
  const lashY = shutY ? H * 0.34 : 0; ctx.fillStyle = f.lash || '#1f141c'; ctx.beginPath();
  if (shutY) { ctx.moveTo(-W, yi); ctx.quadraticCurveTo(0, yi + H * 0.62, W + 2, yo * 0.2); ctx.quadraticCurveTo(0, yi + H * 0.3, -W, yi); } else { upper(ctx); ctx.lineTo(W + (F ? 3.4 : 2.4), yo * (1 - lid * 0.5) - (F ? 2 : 1.2)); ctx.bezierCurveTo(W * 0.4, topY * 1.3 - (F ? 3.4 : 2.7), -W * 0.5, topY * 1.18 - 1.5, -W, yi); }
  ctx.fill();
  if (F) for (const q of [0.72, 0.98]) taper(ctx, [[W * q, (yo * (1 - lid * 0.5)) * q + lashY], [W * q + 2, yo * q - 1.6 + lashY], [W * q + 3.6, yo * q - 3.8 + lashY]], 1.2, '#1f141c');
  // 雙眼皮與下睫
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(128,70,74,.55)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-W * 0.7, topY * 0.9 - 2.6); ctx.bezierCurveTo(-W * 0.2, topY * 1.3 - 4.2, W * 0.5, topY * 1.25 - 3.6, W * 1.05, yo - 2.8); ctx.stroke();
  if (!shutY) { ctx.strokeStyle = 'rgba(110,58,62,.5)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-W * 0.3, lowY * 1.02); ctx.quadraticCurveTo(W * 0.5, lowY * 1.02, W * 0.98, yo * 0.1); ctx.stroke(); }
  // 眉：眉頭近鼻、眉尾上揚
  const by = -H * 0.62 - (F ? 7.4 : 4.6) + lid * 1.6 + (far ? 0.4 : 0), kn = M.knit * 2.6, br = M.brow * 2.2, bc = f.brow || mix(f.hair, '#2a1c22', 0.45), bw = F ? 2.3 : 3.7;
  taper(ctx, [[-W * 0.98, by + 1.2 + kn], [-W * 0.4, by - 0.8 + kn * 0.4], [W * 0.42, by - 2.6 - br * 0.6], [W * 1.24, by + 0.4 - br]], bw, bc, 0.95); taper(ctx, [[-W * 0.98, by + 1.2 + kn], [-W * 0.6, by + kn * 0.6], [-W * 0.1, by - 1.4]], bw * 0.8, bc, 0.7);
  ctx.restore();
}
const soft = (ctx, x, y, r, c, a, sx = 1, rot = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, 1); const q = ctx.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, rgba(c, a)); q.addColorStop(1, rgba(c, 0)); ctx.fillStyle = q; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore(); };

// f：{ female, skin, hair, eye, brow, mood, gaze, lip, mark, age, beard, mask, talisman }；blink 0 睜、1 閉
export function drawFace(ctx, f, blink = 0) {
  const [hi, mid, lo, deep] = skinOf(f.skin), F = f.female, H = hairTone(f.hair), M = mood(f), shade = mix(lo, '#7a4a78', 0.25);
  // 耳
  ctx.fillStyle = mid; ctx.beginPath(); ctx.moveTo(-34, -6); ctx.bezierCurveTo(f.elf ? -50 : -44, f.elf ? -32 : -16, -47, 10, -33, 18); ctx.closePath(); ctx.fill(); taper(ctx, [[-37, -5], [-41, 1], [-37, 9]], 1.6, lo, 0.8);
  // 臉：暖亮的底，近側壓一塊柔和而有形狀的影
  const g = ctx.createLinearGradient(32, -30, -34, 42); g.addColorStop(0, mix(hi, '#ffffff', 0.25)); g.addColorStop(0.55, hi); g.addColorStop(1, mix(hi, mid, 0.75)); ctx.fillStyle = g; ctx.beginPath(); outline(ctx, F); ctx.fill();
  ctx.save(); ctx.beginPath(); outline(ctx, F); ctx.clip();
  ctx.fillStyle = rgba(shade, 0.34); ctx.beginPath(); ctx.moveTo(-40, -34); ctx.bezierCurveTo(-25, -10, -31, 8, -24, 22); ctx.bezierCurveTo(-18, 36, -4, 45, 6, 60); ctx.lineTo(-44, 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rgba(shade, 0.42); ctx.beginPath(); ctx.moveTo(-40, -60); ctx.lineTo(42, -60); ctx.lineTo(40, -19); ctx.quadraticCurveTo(31, -26, 27, -18); ctx.quadraticCurveTo(20, -30, 13, -22); ctx.quadraticCurveTo(0, -31, -9, -17); ctx.quadraticCurveTo(-20, -25, -40, -4); ctx.closePath(); ctx.fill(); // 瀏海的落影
  soft(ctx, -17, 22, 13, '#e8706a', F ? 0.34 : 0.13, 1.35); soft(ctx, 29, 21, 10, '#e8706a', F ? 0.32 : 0.12, 1.1); soft(ctx, 10, 49, 8, '#ffffff', 0.34, 1.3); soft(ctx, 15, 2, 6, '#ffffff', 0.3, 0.6);
  if (F) for (const x of [-20, -16, -12, 27, 31]) taper(ctx, [[x + 1.4, 18.5], [x, 21], [x - 1.4, 23.4]], 0.8, '#d8605c', 0.4);
  ctx.restore();
  // 鼻：只點鼻尖與鼻翼的影
  taper(ctx, [[8.4, 21.6], [11.4, 23.8], [15.4, 22.4]], 1.7, shade, 0.85); taper(ctx, [[14.6, 9], [15.6, 15], [16.2, 19.4]], 1.6, '#ffffff', 0.7); taper(ctx, [[8.6, 6], [8.4, 11], [9.4, 16]], 1.3, shade, 0.3);
  // 口：嘴角決定情緒
  const mx = 10.4, my = F ? 36 : 37.4, mw = F ? 6.4 : 7.8, c0 = M.smile * 2.6, cL = my - c0 * (M.smirk ? 0.25 : 1), cR = my - c0 * (M.smirk ? 1.5 : 1), dip = my + M.smile * 1.5, lip = f.lip || (F ? '#d8585e' : mix(lo, '#a83c48', 0.4)), op = M.open || 0;
  if (op) { ctx.fillStyle = '#6a2230'; ctx.beginPath(); ctx.moveTo(mx - mw, cL); ctx.quadraticCurveTo(mx, dip - 0.6, mx + mw, cR); ctx.quadraticCurveTo(mx, dip + op * 10, mx - mw, cL); ctx.fill(); ctx.fillStyle = '#fbf6f2'; ctx.beginPath(); ctx.moveTo(mx - mw * 0.8, cL + 0.5); ctx.quadraticCurveTo(mx, dip, mx + mw * 0.8, cR + 0.5); ctx.quadraticCurveTo(mx, dip + 2.4, mx - mw * 0.8, cL + 0.5); ctx.fill(); }
  else if (F) { ctx.fillStyle = lip; ctx.beginPath(); ctx.moveTo(mx - mw * 0.86, cL + 0.2); ctx.quadraticCurveTo(mx - 2.4, my - 3.2, mx, my - 1.7); ctx.quadraticCurveTo(mx + 2.4, my - 3.2, mx + mw * 0.86, cR + 0.2); ctx.quadraticCurveTo(mx + 1, dip + 5, mx - mw * 0.86, cL + 0.2); ctx.fill(); soft(ctx, mx + 0.6, dip + 1.6, 2.4, '#ffffff', 0.7, 1.4); }
  taper(ctx, [[mx - mw, cL], [mx - mw * 0.4, dip - 0.2], [mx + mw * 0.3, dip - 0.2], [mx + mw, cR]], F ? 1.2 : 1.7, mix(deep, '#4a1420', 0.5), 0.95);
  if (!F && !op) { taper(ctx, [[mx - 3.4, dip + 3.6], [mx, dip + 4.4], [mx + 3.4, dip + 3.4]], 1.3, shade, 0.6); }
  if (f.age) for (const q of [[[-27, 9], [-31, 12], [-34, 17]], [[-26, 12], [-29, 16], [-30, 21]], [[0, 25], [-3.4, 31], [-3, 37]], [[20.4, 25], [23.4, 31], [22.6, 36]]]) taper(ctx, q, 1.3, shade, 0.7);
  eyeAt(ctx, -12.5, 5.6, 23, f, false, blink); eyeAt(ctx, 24, 5.4, F ? 18.5 : 18, f, true, blink);
  if (f.mark) { ctx.save(); ctx.translate(9.5, -24); ctx.fillStyle = f.mark; ctx.shadowColor = f.mark; ctx.shadowBlur = 6; for (const [r, s] of [[0, 1], [-0.75, 0.62], [0.75, 0.62]]) { ctx.save(); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(0, 4.4); ctx.quadraticCurveTo(-2.4, -1, 0, -8.4 * s); ctx.quadraticCurveTo(2.4, -1, 0, 4.4); ctx.fill(); ctx.restore(); } ctx.restore(); }
  if (f.veins) for (const q of [[[-33, 28], [-26, 19], [-30, 9]], [[-26, 38], [-17, 31], [-21, 23]], [[34, 26], [30, 19], [33, 11]]]) taper(ctx, q, 1.7, f.veins, 0.85);
  // 鬍鬚：自下巴柔順垂下
  if (f.beard) { const W = f.beard === 2, D = (p, w, o) => lock(ctx, curve(p, 9), w, H, { root: 0.3, ...o });
    if (W) for (const [x, X, l, w] of [[-20, -22, 70, 13], [28, 30, 70, 12], [-12, -15, 86, 16], [23, 24, 88, 15], [-3, -8, 104, 18], [16, 17, 106, 18], [7, 3, 126, 22], [1, -3, 98, 13], [12, 11, 114, 14]]) D([x, 53 - Math.abs(x - 8) * 0.55, x - 2 + (X - x) * 0.3, 64, X + 6, l - 22, X, l], w, { root: 0.1 }); else D([10, 47, 10, 55, 9, 62, 5, 71], 8);
    for (const s of [-1, 1]) D([mx + s * 1.6, 31.4, mx + s * 9, 30, mx + s * 14, 38, mx + s * (W ? 15 : 13), W ? 60 : 45], W ? 5 : 2.8); }
  if (f.mask) { ctx.fillStyle = f.mask; ctx.beginPath(); ctx.moveTo(-37, 14); ctx.quadraticCurveTo(4, 24, 37.6, 14); ctx.bezierCurveTo(37, 32, 26, 48, 18, 55); ctx.quadraticCurveTo(9, 62, 2, 57); ctx.bezierCurveTo(-16, 48, -32, 38, -37, 14); ctx.fill(); for (const q of [[[-29, 20], [-8, 32], [6, 50]], [[34, 20], [24, 34], [13, 46]], [[-24, 32], [-10, 42], [2, 54]]]) taper(ctx, q, 2.6, '#000000', 0.32); taper(ctx, [[-35, 15.6], [4, 25], [36, 15.6]], 1.7, '#ffffff', 0.35); }
}

// 前髮：中分垂瀏海，兩側長鬢甩出弧度。style：tail 高馬尾、loose 半披、bald 光頭
export function drawHairFront(ctx, f) {
  const H = hairTone(f.hair), F = f.female, style = f.style || 'tail';
  if (style === 'bald') { const [hi, mid] = skinOf(f.skin); const g = ctx.createRadialGradient(10, -50, 2, 0, -30, 50); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, hi); g.addColorStop(1, mid); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-38, -14); ctx.bezierCurveTo(-47, -76, 44, -80, 39, -18); ctx.bezierCurveTo(26, -24, -20, -26, -38, -14); ctx.fill(); ctx.fillStyle = '#8c4a36'; for (const [x, y] of [[0, -56], [10, -58], [20, -56], [5, -49], [15, -49]]) { ctx.beginPath(); ctx.arc(x, y, 1.7, 0, TAU); ctx.fill(); } return; }
  const L = (p, w, o) => lock(ctx, curve(p, 11), w, H, { root: 0.5, ...o });
  // 顱頂蓬起的髮量
  const g = ctx.createLinearGradient(24, -84, -36, 6); g.addColorStop(0, H.light); g.addColorStop(0.32, H.fill); g.addColorStop(1, H.dark); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-37, 24); ctx.bezierCurveTo(-62, -14, -58, -84, 4, -87); ctx.bezierCurveTo(48, -86, 53, -44, 43, 2); ctx.bezierCurveTo(41, -18, 38, -34, 17, -48); ctx.bezierCurveTo(-4, -46, -26, -34, -31, -8); ctx.quadraticCurveTo(-34, 8, -37, 24); ctx.fill();
  for (let i = 0; i < 12; i++) { const u = i / 11, x0 = 18, y0 = -50; const a = -2.95 + u * 2.7, R = 42 + Math.sin(u * 3) * 5; taper(ctx, curve([x0, y0, x0 + Math.cos(a) * R * 0.4 - 4, y0 - 24 + Math.sin(a) * 6, x0 + Math.cos(a) * R - 16, y0 + Math.sin(a) * 14 - 8, x0 + Math.cos(a) * R * 1.05 - 18, y0 + 14 + (1 - Math.abs(u - 0.5) * 2) * -34], 8), 2 + (i % 3), i % 2 ? H.dark : H.shine, i % 2 ? 0.5 : 0.3); }
  taper(ctx, curve([36, -58, 14, -80, -20, -74, -42, -40], 9), 9, H.shine, 0.22);
  // 瀏海：自分線往兩側撥開，髮尾翹起
  const T = f.bangs || 0; // 不同人的分線與濃密
  L([19, -57, 36, -60, 49, -34, 41, F ? 22 : 12], 15); L([17, -58, 30, -48, 38, -30, 29, -9], 9);
  L([18, -58, -6, -62, -34, -44, -31, F ? 6 : -2], 17); L([18, -58, 2, -54, -17, -38, -20, -13], 10); L([18, -57, 11, -46, 1, -32, 3, -14], T ? 9 : 6);
  if (f.wild) { L([16, -60, 20, -40, 17, -24, 9, -8], 7); L([8, -80, 26, -104, 50, -90, 56, -66], 8); L([-8, -80, -30, -106, -56, -90, -66, -60], 9); L([22, -56, 40, -44, 52, -20, 56, -2], 5); }
  // 長鬢：近側一大束貼著臉頰甩向前，再兩縷細絲
  const sl = f.side ?? (F ? 128 : 104);
  L([-30, -40, -50, 8, -20, sl * 0.55, -40, sl], 15, { root: 0 }); L([-34, -28, -44, 20, -30, sl * 0.45, -24, sl * 0.78], 7, { root: 0 }); L([-37, -20, -54, 14, -46, sl * 0.4, -58, sl * 0.66], 5, { root: 0 });
  L([39, -42, 52, 2, 34, 36, 45, sl * 0.72], 9, { root: 0 }); L([42, -30, 50, 10, 43, 30, 53, sl * 0.5], 4.4, { root: 0 });
}
// 束髮冠、簪、額飾
export function drawCrown(ctx, f) {
  const m = metal(f.gold || '#d9b25c');
  if (f.crown === 'guan') { // 束髮冠：髻外一只鏤金冠，長簪橫貫
    lock(ctx, curve([-12, -66, -14, -84, -6, -98, 4, -92]), 26, hairTone(f.hair), { root: 1 });
    plate(ctx, (c) => { c.moveTo(-25, -70); c.quadraticCurveTo(-9, -80, 9, -73); c.lineTo(8, -88); c.quadraticCurveTo(14, -94, 7, -102); c.quadraticCurveTo(-2, -98, -7, -112); c.quadraticCurveTo(-13, -98, -23, -100); c.quadraticCurveTo(-28, -92, -23, -86); c.closePath(); }, m, -26, -100, 12, -72, 1); gem(ctx, -8, -86, 4.4, f.gem || '#58d8c0'); taper(ctx, [[-50, -76], [-10, -82], [34, -90]], 4, m.light); gem(ctx, 35, -90, 3, f.gem || '#58d8c0');
  } else if (f.crown === 'high') { // 尊者高冠
    lock(ctx, curve([-14, -66, -16, -84, -6, -96, 4, -90]), 28, hairTone(f.hair), { root: 1 });
    plate(ctx, (c) => { c.moveTo(-26, -70); c.quadraticCurveTo(-8, -80, 12, -72); c.lineTo(15, -96); c.quadraticCurveTo(24, -112, 12, -128); c.quadraticCurveTo(8, -118, -4, -140); c.quadraticCurveTo(-14, -118, -24, -124); c.quadraticCurveTo(-34, -108, -25, -94); c.closePath(); }, m, -30, -130, 16, -72, 1); taper(ctx, [[-24, -95], [-6, -101], [15, -97]], 2.4, m.dark); taper(ctx, [[-4, -134], [-5, -116], [-5, -104]], 2, m.dark); gem(ctx, -5, -86, 5, f.gem || '#e0504a');
    taper(ctx, [[-58, -72], [-8, -82], [44, -92]], 4.6, m.light); gem(ctx, 45, -92, 3.4, f.gem || '#e0504a'); for (const s of [-1, 1]) taper(ctx, curve([s * 14 - 6, -126, s * 30 - 6, -128, s * 40 - 6, -104, s * 30 - 6, -70], 8), 3, m.fill);
  } else if (f.crown === 'pins') { // 步搖
    for (const [x, y, r] of [[-22, -74, 13], [2, -82, 15]]) lock(ctx, curve([x - 8, y + 12, x - r, y - r, x + r, y - r, x + 8, y + 10]), r * 1.25, hairTone(f.hair), { root: 1 });
    taper(ctx, [[-52, -58], [-14, -74], [26, -84]], 3.4, m.light); for (const [x, y, s] of [[20, -78, 1], [-34, -64, 0.8]]) { for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(x, y); ctx.rotate(i * TAU / 5); ctx.fillStyle = f.flower || '#f3c3d4'; ctx.beginPath(); ctx.ellipse(0, -6 * s, 3.6 * s, 6 * s, 0, 0, TAU); ctx.fill(); ctx.restore(); } gem(ctx, x, y, 2.8 * s, m.light); }
    for (const [x, y] of [[-40, -58], [-34, -56]]) { ctx.strokeStyle = m.light; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 1, y + 26); ctx.stroke(); gem(ctx, x - 1, y + 27, 2.4, f.gem || '#7fd8ff'); }
  } else if (f.crown === 'cord') { ctx.strokeStyle = f.cord || '#c8d6e6'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-30, -66); ctx.quadraticCurveTo(-22, -78, -10, -78); ctx.stroke(); }
  if (f.band) { taper(ctx, curve([-33, -28, -14, -42, 18, -46, 38, -32], 9), 5, m.fill); taper(ctx, curve([-33, -29, -14, -43, 18, -47, 38, -33], 9), 1.6, m.hi, 0.9); gem(ctx, 14, -42, 4.6, f.gem || '#58d8c0'); }
  if (f.horns) for (const s of [-1, 1]) { const x = s < 0 ? -22 : 24; lock(ctx, curve([x, -58, x + s * 18, -78, x + s * 26, -104, x + s * 8, -132]), 15, { dark: '#120a10', fill: '#3a2430', light: f.horns, shine: '#ffe0c0', tip: f.horns }, { root: 1 }); }
}
