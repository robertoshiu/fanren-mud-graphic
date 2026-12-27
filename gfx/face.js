// 仙俠面容：四分之三側臉，面向右。座標以臉為準：原點在臉中央，下巴在 y=56、顱頂在 y=-62，臉寬約 80。
// 細節多，只在需要時畫一次存成圖（見 figures-xian.js 的 headSprite）。
import { mix, rgba } from './util.js';
import { curve, gem, hairTone, lock, metal, plate, smooth, taper } from './cloth.js';

const TAU = Math.PI * 2;
// [受光, 本色, 暗部, 深部]：都帶血色，暗部偏暖，不用灰
const SKINS = { fair: ['#fff1e6', '#fbdccb', '#e8ad98', '#a8604f'], warm: ['#fde6cf', '#f1c8a6', '#d09a78', '#86523c'], pale: ['#fdf0ec', '#f3d9d4', '#d9a7a6', '#93585e'], jade: ['#dfe8d4', '#bccfb4', '#86a088', '#48624f'], ash: ['#f9e6e1', '#e9c8c3', '#c29392', '#764a50'] };
export const skinOf = (k) => SKINS[k] || SKINS.fair;

// 立體基準：五官都在「正臉」座標裡左右對稱地定位，再一起轉到側面。YAW 是側轉的角度
const YAW = 0.24, R = 45, AXIS = R * Math.sin(YAW) * 0.55;
const px = (x) => R * Math.sin(Math.asin(Math.max(-0.98, Math.min(0.98, x / R))) + YAW) - AXIS;
const squeeze = (x) => (px(x + 1) - px(x - 1)) / 2; // 該處的橫向透視縮放
const at = (x, y) => [px(x), y];
const pts = (...q) => q.map(([x, y]) => at(x, y));

const outline = (c, F) => {
  // 額 → 遠側（右）眉骨、顴、頰 → 下巴 → 近側下顎 → 耳前
  c.moveTo(-36, -18); c.bezierCurveTo(-37, -58, 37, -58, 36.4, -18);
  c.bezierCurveTo(36.6, -10, 35, -5, 35, 1); c.bezierCurveTo(35.8, 9, 35, 17, 32.6, 24);
  if (F) { c.bezierCurveTo(29.4, 34, 21, 45, 14, 50); c.bezierCurveTo(9.6, 53.2, 2.6, 53.4, -2, 50.4); c.bezierCurveTo(-11.6, 44.2, -24, 35.6, -29.4, 22); } else { c.bezierCurveTo(30.6, 34, 26, 43.4, 18.4, 50.2); c.bezierCurveTo(12.6, 55.6, 1, 56, -5.4, 51.4); c.bezierCurveTo(-15.6, 45, -27.6, 37.6, -31.8, 22); }
  c.bezierCurveTo(-34, 13, -35.6, -2, -36, -18); c.closePath();
};
// 神情：lid 上瞼垂下（0 睜、1 閉）、brow 眉尾揚起、knit 眉頭下壓、smile 嘴角、open 張口
export const MOODS = {
  calm: { lid: 0.12, brow: 0.2, knit: 0, smile: 0.6 }, gentle: { lid: 0.16, brow: 0.15, knit: -0.05, smile: 0.95 }, cold: { lid: 0.26, brow: 0.35, knit: 0.25, smile: 0 },
  proud: { lid: 0.22, brow: 0.55, knit: 0.05, smile: 0.9 }, fierce: { lid: 0.08, brow: 0.8, knit: 0.75, smile: -0.25 }, merry: { lid: 0.3, brow: 0.05, knit: -0.45, smile: 1, open: 0.45 }, sly: { lid: 0.28, brow: 0.45, knit: 0.12, smile: 1.1 }, dull: { lid: 0.38, brow: -0.3, knit: 0.1, smile: -0.2 }, sage: { lid: 0.3, brow: 0, knit: -0.05, smile: 0.9 },
};
const mood = (f) => (f.moodNow ||= MOODS[f.mood] || MOODS.calm);
const soft = (ctx, x, y, r, c, a, sx = 1, rot = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, 1); const q = ctx.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, rgba(c, a)); q.addColorStop(0.5, rgba(c, a * 0.5)); q.addColorStop(1, rgba(c, 0)); ctx.fillStyle = q; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore(); };

// 眼：左右眼是同一個形狀鏡射，再依透視縮放寬度。s 為眼尾方向（-1 近側、1 遠側）
function eyeAt(ctx, s, f, blink) {
  const M = mood(f), F = f.female, X = 17.4, cx = px(s * X), cy = 5, W = (F ? 9.7 : 9.3) * squeeze(s * X), H = (F ? 10.8 : 8) * (f.age ? 0.86 : 1), lid = Math.min(1, M.lid + blink), shut = lid > 0.93;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, 1); // 之後 +x 一律是眼尾
  const top = -H * 0.6 + lid * H * 0.92, low = H * 0.47, yi = 1.1, yo = -1.2 - M.brow * 0.5; // 眼頭略低、眼尾略高
  const upper = (c) => { c.moveTo(-W, yi); c.bezierCurveTo(-W * 0.66, top * 1.05, -W * 0.12, top * 1.36, W * 0.3, top * 1.2); c.quadraticCurveTo(W * 0.78, top * 0.86, W, yo); };
  const lower = (c) => { c.bezierCurveTo(W * 0.7, low * 0.92, W * 0.1, low * 1.32, -W * 0.44, low * 0.96); c.quadraticCurveTo(-W * 0.8, low * 0.62, -W, yi); };
  soft(ctx, W * 0.1, -H * 0.5, W * 1.25, skinOf(f.skin)[2], 0.4, 1.1); // 眼窩
  if (!shut) {
    ctx.save(); ctx.beginPath(); upper(ctx); lower(ctx); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#fffaf6'; ctx.fillRect(-W - 2, -H, W * 2 + 4, H * 2);
    const r = H * (F ? 0.62 : 0.68), ix = (f.gaze ?? 0.3) * s * 1.1 - 0.2, iy = -H * 0.14 + lid * H * 0.12, dark = mix(f.eye, '#120c18', 0.72);
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(ix, iy, r * 0.94, r * 1.04, 0, 0, TAU); ctx.fill();
    const g = ctx.createLinearGradient(0, iy - r, 0, iy + r); g.addColorStop(0, dark); g.addColorStop(0.45, f.eye); g.addColorStop(1, mix(f.eye, '#ffffff', 0.55)); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ix, iy, r * 0.8, r * 0.9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#150e18'; ctx.beginPath(); ctx.ellipse(ix, iy - r * 0.02, r * 0.36, r * 0.42, 0, 0, TAU); ctx.fill();
    { const q = ctx.createLinearGradient(0, top, 0, top + H * 0.5); q.addColorStop(0, 'rgba(96,52,60,.42)'); q.addColorStop(1, 'rgba(96,52,60,0)'); ctx.fillStyle = q; ctx.fillRect(-W, -H, W * 2, H * 2); } // 上瞼的落影
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ix - r * 0.3 * s, iy - r * 0.34, r * 0.26, r * 0.3, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(ix + r * 0.3 * s, iy + r * 0.4, r * 0.13, 0, TAU); ctx.fill();
    ctx.restore();
  }
  const ink = f.lash || '#33202a'; ctx.fillStyle = ink; ctx.beginPath();
  if (shut) { ctx.moveTo(-W, yi); ctx.quadraticCurveTo(W * 0.1, yi + H * 0.5, W + 1, yo + 1); ctx.quadraticCurveTo(W * 0.1, yi + H * 0.26, -W, yi); } else { const th = F ? 2.5 : 2.1; upper(ctx); ctx.lineTo(W + (F ? 2.6 : 1.7), yo - (F ? 1.7 : 0.9)); ctx.bezierCurveTo(W * 0.8, top * 0.92 - th * 0.8, W * 0.34, top * 1.22 - th, -W * 0.1, top * 1.34 - th * 0.72); ctx.quadraticCurveTo(-W * 0.66, top * 1.08 - th * 0.3, -W, yi); }
  ctx.fill();
  if (F && !shut) taper(ctx, [[W * 0.7, top * 0.8], [W + 0.6, top * 0.72 - 1], [W + 2.4, top * 0.8 - 2.6]], 1.1, ink);
  ctx.lineCap = 'round'; if (!shut) { ctx.strokeStyle = rgba(skinOf(f.skin)[3], 0.55); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-W * 0.72, top * 0.9 - 2); ctx.bezierCurveTo(-W * 0.2, top * 1.3 - 3.2, W * 0.5, top * 1.24 - 3.3, W * 1.04, yo - 2.7); ctx.stroke(); ctx.strokeStyle = rgba(ink, 0.42); ctx.lineWidth = 0.65; ctx.beginPath(); ctx.moveTo(-W * 0.1, low * 1.16); ctx.quadraticCurveTo(W * 0.6, low * 1.02, W * 0.96, yo + 0.6); ctx.stroke(); } // 雙眼皮、下睫
  // 眉：與眼同軸，眉頭在眼頭上方
  const y0 = -H * 0.6 - (F ? 6.2 : 3.7) + M.knit * 1.6, y1 = -H * 0.6 - (F ? 8.4 : 6.6) - M.brow * 0.7, y2 = -H * 0.6 - (F ? 5.4 : 4.4) - M.brow * 1.4, bc = f.brow || mix(f.hair, '#3a2830', 0.4), bw = F ? 1.9 : 3.7;
  taper(ctx, [[-W * 1.02, y0], [-W * 0.3, (y0 + y1) / 2 - 0.4], [W * 0.46, y1], [W * 1.3, y2]], bw, bc, 0.92); taper(ctx, [[-W * 1.06, y0 + 0.5], [-W * 0.7, y0 - 0.3], [W * 0.1, (y0 + y1) / 2 - 0.2]], bw * 0.7, bc, 0.45);
  ctx.restore();
}

// f：{ female, skin, hair, eye, brow, mood, gaze, lip, mark, age, beard, mask, talisman }；blink 0 睜、1 閉
export function drawFace(ctx, f, blink = 0) {
  const [hi, mid, lo, deep] = skinOf(f.skin), F = f.female, H = hairTone(f.hair), M = mood(f);
  // 耳（多半被鬢髮遮住）
  ctx.fillStyle = mid; ctx.beginPath(); ctx.moveTo(-34, -6); ctx.bezierCurveTo(-42, f.elf ? -30 : -14, -44, 8, -33, 15); ctx.closePath(); ctx.fill(); taper(ctx, [[-36.5, -4], [-39.6, 1], [-36, 8]], 1.3, lo, 0.8);
  // 臉：整體受光均勻，只在輪廓邊與顎下柔和轉暗
  ctx.save(); ctx.beginPath(); outline(ctx, F); ctx.fillStyle = hi; ctx.fill(); ctx.clip();
  const g = ctx.createLinearGradient(-38, 10, 38, -6); g.addColorStop(0, rgba(mid, 0.95)); g.addColorStop(0.34, rgba(mid, 0.25)); g.addColorStop(0.75, rgba(mid, 0)); g.addColorStop(1, rgba(mid, 0.5)); ctx.fillStyle = g; ctx.fillRect(-50, -70, 100, 140);
  soft(ctx, -38, 22, 24, lo, 0.42, 0.8, 0.4); soft(ctx, px(0), 62, 20, lo, 0.5, 1.7); soft(ctx, px(0), -44, 26, lo, 0.42, 2); // 顎、下巴、髮際
  for (const s of [-1, 1]) soft(ctx, px(s * 21), 21, 11, '#f2857a', F ? 0.3 : 0.09, 1.3 * squeeze(s * 21)); // 血色
  soft(ctx, px(0), -20, 14, '#ffffff', 0.35, 1.3); soft(ctx, px(1), 47, 6, '#ffffff', 0.3, 1.3);
  // 瀏海落在額上的影子：就是瀏海自己的形狀往下錯開一點
  if (f.style !== 'bald' && f.hat !== 'helmet') { ctx.globalAlpha = 0.3; ctx.translate(1.2, 3.6); const S = { dark: lo, fill: lo, light: lo, tip: lo, shine: lo }; for (const [p, w] of fringe(f)) lock(ctx, curve(p, 11), w, S, { hq: false, root: 0.5 }); }
  ctx.restore();
  ctx.beginPath(); outline(ctx, F); ctx.strokeStyle = rgba(mix(deep, '#3a1c20', 0.35), 0.62); ctx.lineWidth = 1.3; ctx.stroke(); // 與身體同一套勾線
  // 鼻：遠側一道極淡的鼻梁線，鼻尖下一抹影
  taper(ctx, pts([3.4, -3], [3.9, 6], [4.5, 14], [4.4, 19.4]), F ? 1.1 : 1.6, lo, F ? 0.45 : 0.62); if (!F) for (const s of [-1, 1]) soft(ctx, px(s * 25), 30, 10, lo, 0.26, 0.6, s * 0.5); taper(ctx, pts([0.4, 2], [0.7, 10], [0.8, 17.4]), 2, '#ffffff', 0.7);
  taper(ctx, pts([-4, 21.4], [-1.6, 23.4], [1, 24], [4.2, 21.8]), 1.3, mix(lo, deep, 0.4), 0.85); for (const s of [-1, 1]) taper(ctx, pts([s * 4.6, 18.6], [s * 6, 20.6], [s * 5, 22.4]), 0.9, lo, 0.8); soft(ctx, px(0), 26, 5, lo, 0.4, 1.4);
  // 口：左右同高，由同一條曲線決定
  const mw = F ? 7.6 : 8.6, my = F ? 35.4 : 37, up = M.smile * 2.1, dip = M.smile * 1.1, op = M.open || 0, lip = f.lip || (F ? '#dd6a6c' : mix(mid, '#b8655c', 0.45)), line = mix(deep, '#5a2028', 0.55);
  const [xl, xc, xr] = [px(-mw), px(0), px(mw)], yc = my + dip, ye = my - up;
  if (op) { ctx.fillStyle = '#7c2f36'; ctx.beginPath(); ctx.moveTo(xl, ye); ctx.quadraticCurveTo(xc, yc - 0.4, xr, ye); ctx.quadraticCurveTo(xc, yc + op * 13, xl, ye); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(xl + 1.2, ye + 0.4); ctx.quadraticCurveTo(xc, yc, xr - 1.2, ye + 0.4); ctx.quadraticCurveTo(xc, yc + 3.4, xl + 1.2, ye + 0.4); ctx.fill(); } else {
    ctx.globalAlpha = F ? 0.9 : 0.4; ctx.fillStyle = lip; ctx.beginPath(); ctx.moveTo(xl + 0.2, ye); ctx.quadraticCurveTo(px(-3), my - 2.5, px(-1), my - 1.9); ctx.quadraticCurveTo(xc, my - 1.3, px(1), my - 1.9); ctx.quadraticCurveTo(px(3), my - 2.5, xr - 0.2, ye); ctx.quadraticCurveTo(px(4.6), yc + (F ? 3.7 : 3.2), xc, yc + (F ? 3.7 : 3.2)); ctx.quadraticCurveTo(px(-4.6), yc + (F ? 3.7 : 3.2), xl + 0.2, ye); ctx.fill(); ctx.globalAlpha = 1; soft(ctx, xc, yc + 2.2, 2.4, '#ffffff', F ? 0.6 : 0.25, 1.5); }
  taper(ctx, curve([xl, ye, px(-mw * 0.4), yc + 0.3, px(mw * 0.4), yc + 0.3, xr, ye], 8), F ? 1 : 1.25, line, 0.95);
  soft(ctx, xc, yc + (F ? 7.4 : 7.2), 4.4, lo, 0.5, 1.6);
  if (f.age) for (const s of [-1, 1]) { taper(ctx, pts([s * 28, 6], [s * 31, 9], [s * 33, 14]), 1, lo, 0.8); taper(ctx, pts([s * 9.6, 22], [s * 12.4, 28], [s * 12.6, 34]), 1.2, lo, 0.75); }
  eyeAt(ctx, -1, f, blink); eyeAt(ctx, 1, f, blink);
  if (f.mark) { ctx.save(); ctx.translate(px(0), -21); ctx.fillStyle = f.mark; for (const [r, q] of [[0, 1], [-0.7, 0.62], [0.7, 0.62]]) { ctx.save(); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(0, 3.6); ctx.quadraticCurveTo(-2, -1, 0, -7 * q); ctx.quadraticCurveTo(2, -1, 0, 3.6); ctx.fill(); ctx.restore(); } ctx.restore(); }
  if (f.veins) for (const s of [-1, 1]) for (const q of [[[31, 25], [26, 18], [29, 10]], [[25, 34], [19, 28], [22, 20]]]) taper(ctx, q.map(([x, y]) => at(s * x, y)), 1.2, f.veins, 0.6);
  // 鬍鬚：左右對稱生長
  if (f.beard) { const W2 = f.beard === 2, D = (p, w, o) => lock(ctx, curve(p, 9), w, H, { root: 0.1, ...o }), c = px(0);
    if (W2) for (const [x, l, w] of [[-20, 70, 12], [20, 70, 12], [-14, 86, 15], [14, 86, 15], [-7.5, 102, 17], [7.5, 102, 17], [0, 120, 20], [-4, 96, 12], [4, 108, 13]]) D([px(x), 52 - Math.abs(x) * 0.62, c + x * 1.05, 64, c + x * 0.7, l - 20, c + x * 0.35 - 2, l], w); else D([c, 47, c + 0.6, 55, c, 62, c - 1, 70], 7.4);
    for (const s of [-1, 1]) D([px(s * 1.4), 30.6, px(s * 7), 29.4, px(s * 11), 35, px(s * 12), W2 ? 56 : 43], W2 ? 4.6 : 2.4); }
  if (f.mask) { ctx.save(); ctx.beginPath(); outline(ctx, F); ctx.clip(); ctx.fillStyle = f.mask; ctx.beginPath(); ctx.moveTo(-40, 15); ctx.quadraticCurveTo(px(0), 22, 40, 15); ctx.lineTo(40, 62); ctx.lineTo(-40, 62); ctx.closePath(); ctx.fill(); for (const q of [[[-30, 20], [-10, 32], [4, 50]], [[34, 20], [24, 34], [12, 48]]]) taper(ctx, q, 2.4, '#000000', 0.26); taper(ctx, [[-36, 16], [px(0), 21.6], [36, 16]], 1.6, '#ffffff', 0.4); ctx.restore(); }
}

// 瀏海：自中分線往兩側自然垂落。[曲線, 寬]
function fringe(f) {
  const F = f.female, o = px(0) + 3.5, e = F ? 12 : 5, L = [];
  // 兩道主束沿額角撥開、貼著太陽穴收尾；裡側各一縷較短，中間只留一兩根碎髮
  L.push([[o, -58, o - 17, -60, -33, -40, -35, e], 17], [[o + 1, -58, o + 15, -59, 36, -40, 36.6, e], 14]);
  L.push([[o - 1, -58, o - 9, -52, -25, -42, -31, -7], 11], [[o + 2, -58, o + 9, -52, 28, -42, 33, -8], 9]);
  L.push([[o - 1, -57, o - 5, -49, o - 12, -40, o - 21, -18], 7.4], [[o + 2, -57, o + 6, -49, o + 12, -40, o + 18, -21], 6]);
  L.push(f.wild ? [[o, -57, o + 1, -44, o - 9, -32, o - 6, -11], 4.6] : [[o, -57, o - 1, -47, o - 8, -38, o - 10, -24], 3.6]);
  if (f.wild) L.push([[o + 1, -57, o + 4, -46, o + 10, -34, o + 7, -17], 3.8]);
  return L;
}
// 前髮。style：tail 高馬尾、loose 半披、bald 光頭
export function drawHairFront(ctx, f) {
  const H = hairTone(f.hair), F = f.female, style = f.style || 'tail';
  if (style === 'bald') { const [hi, mid] = skinOf(f.skin); const g = ctx.createRadialGradient(8, -46, 2, 0, -24, 48); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, hi); g.addColorStop(1, mid); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-36.4, -14); ctx.bezierCurveTo(-42, -74, 42, -74, 36.6, -14); ctx.bezierCurveTo(26, -20, -26, -20, -36.4, -14); ctx.fill(); ctx.fillStyle = '#b06a50'; for (const x of [-9, 0, 9]) for (const y of [-52, -45]) { ctx.beginPath(); ctx.arc(px(x), y, 1.4, 0, TAU); ctx.fill(); } return; }
  const L = (p, w, o) => lock(ctx, curve(p, 12), w, H, { root: 0.5, ...o }), o = px(0) + 3;
  // 顱頂：飽滿的弧，髮際線沿著額角
  const g = ctx.createLinearGradient(18, -80, -30, 4); g.addColorStop(0, H.light); g.addColorStop(0.34, H.fill); g.addColorStop(1, H.dark); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-35, 18); ctx.bezierCurveTo(-50, -14, -49, -78, 3, -80); ctx.bezierCurveTo(48, -78, 47, -30, 38, 4); ctx.bezierCurveTo(37, -14, 33, -34, o + 1, -47); ctx.bezierCurveTo(-20, -40, -30, -24, -33, -4); ctx.quadraticCurveTo(-34, 8, -35, 18); ctx.fill();
  for (let i = 0; i < 13; i++) { const u = i / 12, a = Math.PI * (1.04 + u * 0.94), rx = 40, ry = 29; taper(ctx, curve([o, -50, o + Math.cos(a) * rx * 0.4, -52 + Math.sin(a) * ry * 0.72, Math.cos(a) * rx * 0.85, -46 + Math.sin(a) * ry, Math.cos(a) * rx, -34 + Math.sin(a) * ry * 0.7 + (Math.abs(u - 0.5) * 2) ** 3 * 16], 8), 1.6 + (i % 3) * 0.7, i % 2 ? H.dark : H.shine, i % 2 ? 0.42 : 0.28); }
  taper(ctx, curve([-30, -48, -14, -72, 18, -72, 34, -46], 10), 7, H.shine, 0.2); // 天使圈
  for (const [p, w] of fringe(f)) L(p, w);
  if (f.wild) { L([o - 8, -76, -20, -96, -38, -88, -46, -66], 7, { root: 0 }); L([o + 8, -76, 26, -94, 42, -84, 48, -62], 6, { root: 0 }); }
  // 鬢髮：貼著兩頰順下，尾端微捲
  const sl = f.side ?? (F ? 122 : 98);
  L([-33, -28, -43, 6, -31, sl * 0.55, -38, sl], 12, { root: 0 }); L([-35, -20, -45, 14, -38, sl * 0.45, -29, sl * 0.8], 6, { root: 0 }); L([36, -28, 45, 4, 36, 38, 42, sl * 0.72], 8, { root: 0 }); L([38, -16, 46, 10, 41, 30, 48, sl * 0.52], 4, { root: 0 });
}
// 束髮冠、簪、額飾
export function drawCrown(ctx, f) {
  const m = metal(f.gold || '#d9b25c');
  if (f.crown === 'guan') { // 束髮冠：髻外一只鏤金冠，長簪橫貫
    lock(ctx, curve([-10, -60, -15, -82, -6, -98, 4, -92]), 26, hairTone(f.hair), { root: 0.2 });
    plate(ctx, (c) => { c.moveTo(-25, -70); c.quadraticCurveTo(-9, -80, 9, -73); c.lineTo(8, -88); c.quadraticCurveTo(14, -94, 7, -102); c.quadraticCurveTo(-2, -98, -7, -112); c.quadraticCurveTo(-13, -98, -23, -100); c.quadraticCurveTo(-28, -92, -23, -86); c.closePath(); }, m, -26, -100, 12, -72, 1); gem(ctx, -8, -86, 4.4, f.gem || '#58d8c0'); taper(ctx, [[-50, -76], [-10, -82], [34, -90]], 4, m.light); gem(ctx, 35, -90, 3, f.gem || '#58d8c0');
  } else if (f.crown === 'high') { // 尊者高冠
    lock(ctx, curve([-12, -60, -16, -82, -6, -96, 4, -90]), 28, hairTone(f.hair), { root: 0.2 });
    plate(ctx, (c) => { c.moveTo(-26, -70); c.quadraticCurveTo(-8, -80, 12, -72); c.lineTo(15, -96); c.quadraticCurveTo(24, -112, 12, -128); c.quadraticCurveTo(8, -118, -4, -140); c.quadraticCurveTo(-14, -118, -24, -124); c.quadraticCurveTo(-34, -108, -25, -94); c.closePath(); }, m, -30, -130, 16, -72, 1); taper(ctx, [[-24, -95], [-6, -101], [15, -97]], 2.4, m.dark); taper(ctx, [[-4, -134], [-5, -116], [-5, -104]], 2, m.dark); gem(ctx, -5, -86, 5, f.gem || '#e0504a');
    taper(ctx, [[-58, -72], [-8, -82], [44, -92]], 4.6, m.light); gem(ctx, 45, -92, 3.4, f.gem || '#e0504a'); for (const s of [-1, 1]) taper(ctx, curve([s * 14 - 6, -126, s * 30 - 6, -128, s * 40 - 6, -104, s * 30 - 6, -70], 8), 3, m.fill);
  } else if (f.crown === 'pins') { // 步搖
    for (const [x, y, r] of [[-22, -74, 13], [2, -82, 15]]) lock(ctx, curve([x - 8, y + 12, x - r, y - r, x + r, y - r, x + 8, y + 10]), r * 1.25, hairTone(f.hair), { root: 1 });
    taper(ctx, [[-52, -58], [-14, -74], [26, -84]], 3.4, m.light); for (const [x, y, s] of [[20, -78, 1], [-34, -64, 0.8]]) { for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(x, y); ctx.rotate(i * TAU / 5); ctx.fillStyle = f.flower || '#f3c3d4'; ctx.beginPath(); ctx.ellipse(0, -6 * s, 3.6 * s, 6 * s, 0, 0, TAU); ctx.fill(); ctx.restore(); } gem(ctx, x, y, 2.8 * s, m.light); }
    for (const [x, y] of [[-40, -58], [-34, -56]]) { ctx.strokeStyle = m.light; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 1, y + 26); ctx.stroke(); gem(ctx, x - 1, y + 27, 2.4, f.gem || '#7fd8ff'); }
  } else if (f.crown === 'cord') { // 布帶束髻
    const c = f.cord || '#c8d6e6'; for (const q of [[-18, -78, -34, -84, -44, -66, -58, -58], [-18, -76, -30, -74, -36, -56, -48, -44]]) lock(ctx, curve(q, 8), 7, { dark: mix(c, '#101828', 0.45), fill: c, light: mix(c, '#ffffff', 0.3), shine: '#ffffff' }, { hq: false, root: 0.8 });
    lock(ctx, curve([-10, -62, -20, -82, -8, -100, 6, -88]), 25, hairTone(f.hair), { root: 0.3 }); for (const [w, k] of [[8, mix(c, '#101828', 0.55)], [6, c]]) { ctx.strokeStyle = k; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-22, -78); ctx.quadraticCurveTo(-10, -71, 1, -78); ctx.stroke(); } }
  if (f.band) { taper(ctx, curve([-33, -28, -14, -42, 18, -46, 38, -32], 9), 5, m.fill); taper(ctx, curve([-33, -29, -14, -43, 18, -47, 38, -33], 9), 1.6, m.hi, 0.9); gem(ctx, 14, -42, 4.6, f.gem || '#58d8c0'); }
  if (f.horns) for (const s of [-1, 1]) { const x = s < 0 ? -22 : 24; lock(ctx, curve([x, -58, x + s * 18, -78, x + s * 26, -104, x + s * 8, -132]), 15, { dark: '#120a10', fill: '#3a2430', light: f.horns, shine: '#ffe0c0', tip: f.horns }, { root: 1 }); }
}
