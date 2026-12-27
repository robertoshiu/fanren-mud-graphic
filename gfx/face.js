// 仙俠面容：四分之三側臉，面向右。座標以臉為準：原點在臉中央，下巴在 y=56、顱頂在 y=-62，臉寬約 80。
// 細節多，只在需要時畫一次存成圖（見 figures-xian.js 的 headSprite）。
import { mix, rgba } from './util.js';
import { curve, gem, hairTone, lock, metal, plate, smooth, taper } from './cloth.js';

const TAU = Math.PI * 2;
const SKINS = { fair: ['#fbe6d8', '#eec5b0', '#c58d7c', '#8a5650'], warm: ['#f2d2b6', '#dcaa88', '#ad7458', '#734436'], pale: ['#eef0ee', '#cfd5d6', '#98a3ad', '#5e6a7a'], jade: ['#c9dccb', '#9fbca6', '#6a8a78', '#3c564c'], ash: ['#d6c8d8', '#a994b2', '#76607f', '#463650'] };
export const skinOf = (k) => SKINS[k] || SKINS.fair;

const outline = (c, F) => {
  // 右側（遠側）輪廓：額、眉骨凹、顴、頰、下巴；左側（近側）：下顎角到耳前
  c.moveTo(-34, -34); c.bezierCurveTo(-26, -62, 24, -64, 36, -34);
  c.bezierCurveTo(39, -22, 37, -14, 35, -9); c.bezierCurveTo(37.5, 0, 38, 9, 35, 18);
  c.bezierCurveTo(33, 30, F ? 26 : 30, F ? 42 : 41, F ? 19 : 22.5, 52); c.bezierCurveTo(17, F ? 57.5 : 59, 8, F ? 57 : 60, 2.5, F ? 53 : 55);
  c.bezierCurveTo(-8, F ? 45 : 50, F ? -23 : -26, F ? 33 : 42, -31, 15); c.bezierCurveTo(-35, 0, -37, -18, -34, -34); c.closePath();
};
// 眼：cx,cy 眼心，w 眼寬，tilt 上挑，far 遠側眼較窄
function eyeAt(ctx, cx, cy, w, f, far) {
  const h = w * (f.female ? 0.43 : 0.285) * (f.age ? 0.85 : 1), up = f.tilt ?? 2.4, W = w / 2;
  ctx.save(); ctx.translate(cx, cy);
  const lid = (c) => { c.moveTo(-W, 1.6 - up * 0.2); c.bezierCurveTo(-W * 0.55, -h * 0.95, W * 0.35, -h * 1.05, W, -up * (far ? 0.4 : 0.15)); };
  const inside = (c) => { lid(c); c.bezierCurveTo(W * 0.5, h * 0.62, -W * 0.45, h * 0.7, -W, 1.6 - up * 0.2); c.closePath(); };
  // 眼窩陰影與眼影
  ctx.fillStyle = rgba(f.shadow || '#a4584e', f.shadow ? 0.5 : 0.3); ctx.beginPath(); ctx.ellipse(0, -h * 0.35, W * 1.15, h * 1.05, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); inside(ctx); ctx.clip();
  ctx.fillStyle = '#f6f1ee'; ctx.fillRect(-w, -w, w * 2, w * 2);
  const ix = W * 0.1 + (far ? -0.2 : 0.8), iy = -h * 0.12, r = h * (f.female ? 0.86 : 1.02);
  const g = ctx.createRadialGradient(ix, iy + r * 0.4, 0, ix, iy, r); g.addColorStop(0, mix(f.eye, '#ffffff', 0.55)); g.addColorStop(0.55, f.eye); g.addColorStop(1, mix(f.eye, '#05060c', 0.75)); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ix, iy, r * 0.86, r, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#080a12'; ctx.beginPath(); ctx.ellipse(ix, iy - r * 0.05, r * 0.36, r * 0.44, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(30,18,34,.42)'; ctx.beginPath(); ctx.ellipse(0, -h * 0.95, W * 1.2, h * 0.75, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ix - r * 0.32, iy - r * 0.36, r * 0.23, r * 0.28, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(ix + r * 0.34, iy + r * 0.42, r * 0.13, 0, TAU); ctx.fill();
  ctx.restore();
  // 上睫：粗細有變化，眼尾上揚
  ctx.fillStyle = '#1b1018'; ctx.beginPath();
  if (far) { ctx.moveTo(-W, 1.4); ctx.bezierCurveTo(-W * 0.55, -h * 0.98, W * 0.35, -h * 1.08, W + 1.4, -up * 0.6); ctx.bezierCurveTo(W * 0.4, -h * 1.4, -W * 0.5, -h * 1.3, -W, 1.4); } else { ctx.moveTo(-W - 3.4, -up * 0.9); ctx.quadraticCurveTo(-W - 0.6, 0.2, -W + 1, 1.8); ctx.bezierCurveTo(-W * 0.55, -h * 0.86, W * 0.35, -h * 1.0, W, 0.2); ctx.bezierCurveTo(W * 0.4, -h * 1.42, -W * 0.5, -h * 1.42, -W - 3.4, -up * 0.9); }
  ctx.fill();
  if (f.female) for (const [x, y, dx, dy] of far ? [[W * 0.9, -h * 0.35, 3, -2.6]] : [[-W * 1.02, -1, -4.6, -3.4], [-W * 0.86, -h * 0.55, -4, -4]]) taper(ctx, [[x, y], [x + dx * 0.6, y + dy * 0.35], [x + dx, y + dy]], 1.5, '#1b1018');
  // 雙眼皮、下睫
  ctx.strokeStyle = 'rgba(110,56,58,.6)'; ctx.lineWidth = 0.7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-W * 0.9, -h * 0.9); ctx.bezierCurveTo(-W * 0.4, -h * 1.75, W * 0.4, -h * 1.7, W * 0.95, -h * 0.72); ctx.stroke();
  ctx.strokeStyle = 'rgba(84,40,44,.62)'; ctx.lineWidth = 0.65; ctx.beginPath(); ctx.moveTo(-W * 0.92, 1.8); ctx.bezierCurveTo(-W * 0.45, h * 0.76, W * 0.45, h * 0.68, W * 0.94, 0.4); ctx.stroke();
  ctx.restore();
}

// f：{ female, skin, hair, eye, brow, lip, mark, tilt, age, beard, mask, talisman, hatDraw }
export function drawFace(ctx, f) {
  const [hi, mid, lo, deep] = skinOf(f.skin), F = f.female, H = hairTone(f.hair);
  // 耳
  ctx.fillStyle = mid; ctx.beginPath(); ctx.moveTo(-31, -8); ctx.bezierCurveTo(f.elf ? -46 : -41, f.elf ? -30 : -18, -44, 8, -31, 16); ctx.closePath(); ctx.fill(); ctx.strokeStyle = rgba(deep, 0.6); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-33, -5); ctx.quadraticCurveTo(-40, -6, -36, 7); ctx.stroke();
  // 臉
  const g = ctx.createLinearGradient(30, -40, -30, 40); g.addColorStop(0, hi); g.addColorStop(0.5, mix(hi, mid, 0.45)); g.addColorStop(1, mid); ctx.fillStyle = g; ctx.beginPath(); outline(ctx, F); ctx.fill();
  ctx.save(); ctx.beginPath(); outline(ctx, F); ctx.clip();
  const soft = (x, y, r, c, a, sx = 1, rot = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, 1); const q = ctx.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, rgba(c, a)); q.addColorStop(1, rgba(c, 0)); ctx.fillStyle = q; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore(); };
  soft(-36, 24, 34, lo, 0.85, 0.8, 0.5); soft(-6, 62, 26, lo, 0.6, 1.6); soft(0, -44, 34, lo, 0.62, 1.7); soft(-19, 19, 17, lo, F ? 0.12 : 0.3, 0.9, 0.7);
  soft(-15, 17, 13, '#e0635a', F ? 0.3 : 0.12, 1.3); soft(29, 16, 9, '#e0635a', F ? 0.28 : 0.1, 1); soft(14, 24, 7, lo, 0.4, 1); soft(12, 47, 9, hi, 0.55, 1.2); soft(16, -26, 15, '#ffffff', 0.3, 1.3); soft(-13, 8, 11, '#ffffff', 0.18, 1.3);
  ctx.restore();
  // 鼻：山根暗、鼻梁亮、鼻底影
  taper(ctx, [[11.5, -8], [11, 2], [12, 10], [13, 15]], 2.6, lo, 0.42); taper(ctx, [[16.6, -8], [17.6, 3], [19.6, 13]], 2.2, '#ffffff', 0.6);
  ctx.fillStyle = rgba(deep, 0.62); ctx.beginPath(); ctx.moveTo(12, 19); ctx.quadraticCurveTo(14, 17.6, 16, 19.4); ctx.quadraticCurveTo(19, 21, 22, 18.4); ctx.quadraticCurveTo(19, 22.6, 15.6, 21.2); ctx.quadraticCurveTo(13, 21, 12, 19); ctx.fill();
  taper(ctx, [[20.8, 12], [23, 16], [21.4, 19]], 1, lo, 0.75);
  // 唇
  const lip = f.lip || (F ? '#c9484e' : '#b8736a'), my = 32.5;
  ctx.fillStyle = mix(lip, '#3a1018', 0.18); ctx.beginPath(); ctx.moveTo(5.4, my); ctx.quadraticCurveTo(11, my - 4.4, 14.4, my - 3); ctx.quadraticCurveTo(16.6, my - 3.8, 24, my - 0.4); ctx.quadraticCurveTo(15, my + 1.2, 5.4, my); ctx.fill();
  ctx.fillStyle = lip; ctx.beginPath(); ctx.moveTo(6.6, my + 0.3); ctx.quadraticCurveTo(14.6, my + 1, 23.2, my); ctx.quadraticCurveTo(19, my + (F ? 6 : 4.8), 14.6, my + (F ? 6 : 4.8)); ctx.quadraticCurveTo(9.4, my + 5, 6.6, my + 0.3); ctx.fill();
  taper(ctx, [[5, my + 0.2], [10, my - 0.3], [14.6, my + 0.6], [19, my - 0.4], [24.4, my - 0.6]], 1.1, '#4a1720', 0.95); taper(ctx, [[12, my + 2.6], [15, my + 3], [18.6, my + 2.4]], 1.3, '#ffffff', F ? 0.65 : 0.3); soft(14.6, my + 8.6, 5, lo, 0.5, 1.5);
  if (f.age) { for (const q of [[[-19, 8], [-21, 14], [-19, 20]], [[7, 20], [3, 26], [3, 32]], [[-14, -30], [2, -33], [18, -31]], [[-10, -37], [4, -40], [18, -38]]]) taper(ctx, q, 1.3, lo, 0.75); }
  // 眼與眉
  eyeAt(ctx, -8.6, -1.6, 21, f, false); eyeAt(ctx, 25.4, -1.8, 14.5, f, true);
  const bc = f.brow || mix(f.hair, '#241a22', 0.55), by = F ? -15 : -11, bw = F ? 2.6 : 4.8;
  taper(ctx, F ? [[-24, by - 1.5], [-17, by - 5], [-8, by - 4.4], [3, by + 1]] : [[-25, by - 4.4], [-17, by - 6], [-7, by - 3.4], [4.4, by + 2.4]], bw, bc); taper(ctx, F ? [[17, by + 1], [24, by - 3.6], [30, by - 4], [35, by - 1]] : [[17, by + 2.2], [23, by - 2], [30, by - 4.6], [35.4, by - 3.4]], bw * 0.85, bc);
  if (f.mark) { ctx.save(); ctx.translate(13, -29); ctx.fillStyle = f.mark; ctx.shadowColor = f.mark; ctx.shadowBlur = 7; for (const [r, s] of [[0, 1], [-0.75, 0.66], [0.75, 0.66]]) { ctx.save(); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(0, 5); ctx.quadraticCurveTo(-2.8, -1, 0, -9 * s); ctx.quadraticCurveTo(2.8, -1, 0, 5); ctx.fill(); ctx.restore(); } ctx.restore(); }
  if (f.veins) for (const q of [[[-30, 22], [-22, 12], [-26, 2]], [[-24, 34], [-14, 26], [-18, 17]], [[33, 24], [28, 16], [31, 8]]]) taper(ctx, q, 1.8, f.veins, 0.9);
  // 鬍鬚
  if (f.beard) { const W = f.beard === 2; if (W) for (const [x, X, l, w] of [[-13, -20, 70, 15], [21, 16, 84, 15], [-3, -10, 96, 18], [13, 8, 112, 20], [5, 0, 104, 14]]) lock(ctx, curve([x, 41 + (Math.abs(x - 6) < 9 ? 8 : 0), x - 2, 60, X + 4, l - 20, X, l]), w, H, { root: 0.5 }); else lock(ctx, curve([14, 45, 13, 54, 12, 62, 9, 72]), 9, H, { root: 0.9 }); for (const s of [-1, 1]) taper(ctx, curve([15 + s * 2, 28.5, 15 + s * 9, 28, 15 + s * 13, 34, 15 + s * 13, W ? 52 : 42], 6), W ? 4 : 2.4, W ? H.light : H.fill); }
  if (f.mask) { ctx.fillStyle = f.mask; ctx.beginPath(); ctx.moveTo(-34, 6); ctx.quadraticCurveTo(4, 14, 37, 7); ctx.bezierCurveTo(37, 26, 28, 44, 20, 53); ctx.quadraticCurveTo(10, 62, 2, 54); ctx.bezierCurveTo(-14, 44, -30, 34, -34, 6); ctx.fill(); for (const q of [[[-26, 14], [-6, 26], [10, 46]], [[34, 14], [26, 28], [16, 40]]]) taper(ctx, q, 2.6, '#000000', 0.35); taper(ctx, [[-32, 8], [4, 15], [36, 8.6]], 1.6, '#ffffff', 0.35); }
}

// 頭頂與前髮（蓋在臉上）。style：tail 高馬尾、loose 半披、bun 髮髻、bald 光頭
export function drawHairFront(ctx, f) {
  const H = hairTone(f.hair), F = f.female, style = f.style || 'tail';
  if (style === 'bald') { const [hi, mid] = skinOf(f.skin); const g = ctx.createRadialGradient(8, -52, 2, 0, -34, 46); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, hi); g.addColorStop(1, mid); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-35, -18); ctx.bezierCurveTo(-44, -76, 40, -80, 37, -24); ctx.bezierCurveTo(24, -36, -18, -38, -35, -18); ctx.fill(); ctx.fillStyle = '#8c4a36'; for (const [x, y] of [[2, -57], [12, -58], [22, -55], [7, -50], [17, -50]]) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, TAU); ctx.fill(); } return; }
  // 髮帽：顱頂到兩鬢
  const g = ctx.createLinearGradient(20, -70, -34, 6); g.addColorStop(0, H.light); g.addColorStop(0.3, H.fill); g.addColorStop(1, H.dark); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-32, 20); ctx.bezierCurveTo(-54, -14, -52, -76, 4, -78); ctx.bezierCurveTo(40, -78, 46, -46, 39, -16); ctx.bezierCurveTo(37, -30, 32, -40, 17, -44); ctx.bezierCurveTo(-2, -42, -20, -36, -26, -14); ctx.quadraticCurveTo(-28, 2, -32, 20); ctx.fill();
  // 梳向後方的髮流
  for (let i = 0; i < 11; i++) { const u = i / 10, x = 34 - u * 56, y = -38 - Math.sin(u * 2.6) * 7; taper(ctx, curve([x, y, x - 6, y - 22 + u * 8, -20 - u * 10, -66 + u * 18, -38 - u * 5, -46 + u * 34], 7), 2.4 + (i % 3), i % 2 ? H.dark : H.shine, i % 2 ? 0.55 : 0.34); }
  // 高光帶
  taper(ctx, curve([30, -58, 12, -72, -18, -66, -36, -40], 8), 8, H.shine, 0.24);
  // 額前髮縷：中分略偏，露出額頭
  const L = (p, w, o) => lock(ctx, curve(p, 9), w, H, { root: 0.55, ...o });
  if (style !== 'neat') {
    L([14, -58, 30, -62, 45, -40, 39, F ? 14 : -2], 11); L([12, -60, 26, -50, 36, -34, 30, -14], 7); L([10, -62, -10, -56, -30, -34, -27, -6], 12); L([14, -60, 2, -50, -12, -38, -14, -20], 6.5);
    if (f.wild) { L([12, -62, 22, -44, 20, -26, 12, -10], 6); L([4, -64, 24, -84, 42, -72, 48, -52], 7); L([-10, -66, -30, -86, -48, -70, -56, -44], 8); }
  }
  // 鬢髮：近側長垂過肩，遠側貼臉
  const long = f.side ?? (F ? 96 : 74);
  L([-29, -26, -42, 6, -30, 40, -36, long], 11); L([-26, -20, -34, 10, -24, 34, -27, long * 0.72], 6); L([38, -30, 46, 0, 37, 30, 40, long * 0.62], 6.5);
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
