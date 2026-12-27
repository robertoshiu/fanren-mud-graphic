// 仙俠面容：四分之三側臉，面向右。座標以臉為準：原點在臉中央，下巴在 y=56、顱頂在 y=-62，臉寬約 80。
// 細節多，只在需要時畫一次存成圖（見 figures-xian.js 的 headSprite）。
import { mix, rgba } from './util.js';
import { visageOf } from './visage.js';
import { curve, gem, hairTone, lock, metal, plate, smooth, taper } from './cloth.js';

const TAU = Math.PI * 2;
let fine = true; // 小圖時略去細髮絲與鬚上的亮暗絲
export const setDetail = (v) => { fine = v; };
// [受光, 本色, 暗部, 深部]：都帶血色，暗部偏暖，不用灰
const SKINS = { fair: ['#fff1e6', '#fbdccb', '#e8ad98', '#a8604f'], warm: ['#fde6cf', '#f1c8a6', '#d09a78', '#86523c'], tan: ['#eec6a4', '#d6a180', '#a86f54', '#653a2a'], wheat: ['#f9ddc4', '#e9bd9e', '#c08c70', '#784836'], pale: ['#fdf0ec', '#f3d9d4', '#d9a7a6', '#93585e'], jade: ['#dfe8d4', '#bccfb4', '#86a088', '#48624f'], ash: ['#f9e6e1', '#e9c8c3', '#c29392', '#764a50'],
  // 魔、鬼、屍的膚色：遠看就不是活人
  blood: ['#d98a78', '#b85a50', '#7e2f34', '#3c1018'], dusk: ['#b9a2c4', '#8f74a4', '#5c4474', '#2a1a3c'], slate: ['#a9b6c8', '#7e8ea6', '#4e5c78', '#222a40'], bone: ['#ddd6c4', '#b8ad96', '#827660', '#40382c'], moss: ['#b4bf9c', '#8a9a74', '#586a4c', '#28341f'], lead: ['#a9b2b4', '#7d898d', '#4c585e', '#20292e'], spirit: ['#d6e6ee', '#aac4d4', '#7090a8', '#34506a'] };
export const skinOf = (k) => SKINS[k] || SKINS.fair;

// 立體基準：五官都在「正臉」座標裡左右對稱地定位，再一起轉到側面。YAW 是側轉的角度
const YAW = 0.24, R = 45, AXIS = R * Math.sin(YAW) * 0.55;
const px = (x) => R * Math.sin(Math.asin(Math.max(-0.98, Math.min(0.98, x / R))) + YAW) - AXIS;
const squeeze = (x) => (px(x + 1) - px(x - 1)) / 2; // 該處的橫向透視縮放
const at = (x, y) => [px(x), y];
const pts = (...q) => q.map(([x, y]) => at(x, y));

// 臉的輪廓：由骨相的顴、顎、下巴算出，左右對稱後隨高度略偏向遠側
const V0 = { cheek: 35, jaw: 25, jy: 34, chin: 9, cy: 54, hollow: 0, square: 0 };
const drift = (y) => 6 * Math.max(0, Math.min(1, (y - 4) / 50)) ** 1.4;
function outline(c, v = V0) {
  const { cheek, jy, chin, cy, hollow, square } = v, mid = (cheek + v.jaw) / 2 + 1.6 - hollow * 1.7, y1 = jy - (9 + jy) / 2 - 2, y2 = (cy - jy) / 2 + 1.4, x2 = (v.jaw + chin) / 2 + 2, full = (mid * y2 + x2 * y1) / (y1 + y2) + 0.9, jaw = Math.max(v.jaw, v.jaw + (full - v.jaw) * (1 - Math.min(0.75, hollow * 0.6))), half = [[36, -20], [Math.max(cheek, 34.6), -4], [cheek, 9], [mid, (9 + jy) / 2 + 2], [jaw, jy]];
  if (square > 0.4) half.push([jaw - 2.4 - 1.6 / square, jy + 7]); else half.push([(jaw + chin) / 2 + 2, (jy + cy) / 2 + 1.4]);
  half.push([chin, cy - 2.2], [0, cy]);
  const P = [...half.map(([x, y]) => [x * (y > 0 ? 0.985 : 1) + drift(y), y]), ...half.slice(0, -1).reverse().map(([x, y]) => [-x + drift(y), y])];
  c.moveTo(-36, -20); c.bezierCurveTo(-37, -59, 37, -59, 36, -20);
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], k = 0.17; c.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, d[0], d[1]); }
  c.closePath();
}
// 神情：lid 上瞼垂下（0 睜、1 閉）、brow 眉尾揚起、knit 眉頭下壓、smile 嘴角、open 張口
export const MOODS = {
  calm: { lid: 0.12, brow: 0.2, knit: 0, smile: 0.6 }, gentle: { lid: 0.16, brow: 0.15, knit: -0.05, smile: 0.95 }, cold: { lid: 0.26, brow: 0.35, knit: 0.25, smile: 0 },
  proud: { lid: 0.22, brow: 0.55, knit: 0.05, smile: 0.9 }, fierce: { lid: 0.08, brow: 0.8, knit: 0.75, smile: -0.25 }, merry: { lid: 0.3, brow: 0.05, knit: -0.45, smile: 1, open: 0.45 }, sly: { lid: 0.28, brow: 0.45, knit: 0.12, smile: 1.1 }, dull: { lid: 0.38, brow: -0.3, knit: 0.1, smile: -0.2 }, sage: { lid: 0.3, brow: 0, knit: -0.05, smile: 0.9 },
};
const mood = (f) => (f.moodNow ||= MOODS[f.mood] || MOODS.calm);
const soft = (ctx, x, y, r, c, a, sx = 1, rot = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, 1); const q = ctx.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, rgba(c, a)); q.addColorStop(0.5, rgba(c, a * 0.5)); q.addColorStop(1, rgba(c, 0)); ctx.fillStyle = q; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore(); };

// 眼：左右眼是同一個形狀鏡射，再依透視縮放寬度。s 為眼尾方向（-1 近側、1 遠側）
function eyeAt(ctx, s, f, v, blink) {
  const M = mood(f), F = f.female, [, , lo, deep] = skinOf(f.skin), cx = px(s * v.ex), odd = v.odd && s > 0 ? 0.72 : 1, W = v.ew * squeeze(s * v.ex) * (v.odd && s > 0 ? 0.86 : 1), H = v.eh * odd, un = v.kind !== 'human' && v.kind !== 'slit', lid = Math.min(1, (un ? M.lid * 0.35 : M.lid) + blink), shut = lid > 0.93;
  ctx.save(); ctx.translate(cx, v.ey); ctx.scale(s, 1); // 之後 +x 一律是眼尾
  const top = -H * 0.6 + lid * H * 0.92, low = H * 0.47, yi = 1.1 + Math.max(0, v.tilt) * 0.3, yo = -1.2 - M.brow * 0.5 - v.tilt, pk = v.peak;
  const upper = (c) => { c.moveTo(-W, yi); c.bezierCurveTo(-W * 0.66, top * 1.05, W * (pk - 0.42), top * 1.36, W * pk, top * 1.2 - v.tilt * 0.25); c.quadraticCurveTo(W * (0.6 + pk * 0.6), top * 0.86 - v.tilt * 0.5, W, yo); };
  const lower = (c) => { c.bezierCurveTo(W * 0.7, low * 0.92 - v.tilt * 0.3, W * 0.1, low * 1.32, -W * 0.44, low * 0.96); c.quadraticCurveTo(-W * 0.8, low * 0.62, -W, yi); };
  if (v.kind === 'dead' || v.kind === 'void') { // 眼窩整個陷下去
    soft(ctx, 0, -1, W * 1.9, '#140a10', 0.72, 1.05); ctx.fillStyle = rgba(mix(deep, '#08040a', 0.6), 0.75); ctx.beginPath(); ctx.ellipse(0, -0.6, W * 1.12, H * 0.86, 0, 0, TAU); ctx.fill();
  } else if (v.kind === 'demon') { soft(ctx, W * 0.2, -H * 0.3, W * 1.8, mix(deep, '#10040a', 0.4), 0.7, 1.2, -0.25); } else soft(ctx, W * 0.1, -H * 0.5, W * 1.25, lo, 0.4, 1.1);
  if (v.bag) { soft(ctx, 0, H * 0.62 + 2, W, mix(lo, deep, 0.5), 0.42 * v.bag, 1.2); ctx.strokeStyle = rgba(deep, 0.5); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-W * 0.7, low + 2); ctx.quadraticCurveTo(W * 0.1, low + 5.4, W * 0.9, low + 0.6); ctx.stroke(); }
  if (!shut) {
    ctx.save(); ctx.beginPath(); upper(ctx); lower(ctx); ctx.closePath(); ctx.clip();
    const box = (c) => { ctx.fillStyle = c; ctx.fillRect(-W - 2, -H - 4, W * 2 + 4, H * 2 + 8); }, dot = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, TAU); ctx.fill(); }, gz = (f.gaze ?? 0.3) * s * 1.1 - 0.2, iy = -H * 0.14 + lid * H * 0.12;
    if (v.kind === 'dead') { // 灰白無神，瞳孔縮成一點
      box('#d9d6be'); soft(ctx, 0, 0, W * 1.1, '#ffffff', 0.5); soft(ctx, W * 0.6, H * 0.2, W * 0.7, '#8a4a3a', 0.35); dot(rgba(mix(f.eye, '#ece8d0', 0.55), 0.9), gz, iy, H * 0.36, H * 0.38); dot('#1a1214', gz, iy, H * 0.12, H * 0.13); for (const [a, b] of [[-0.9, -0.2], [0.9, 0.1], [0.7, 0.36]]) taper(ctx, [[W * a, H * b], [W * a * 0.7, H * b * 0.7 + 0.5], [W * a * 0.42, H * b * 0.5]], 0.5, '#a0403a', 0.75);
    } else if (v.kind === 'void') { // 空洞，只剩一點幽光
      box('#07040a'); soft(ctx, gz, iy, H * 0.85, f.eye, 0.85); dot(mix(f.eye, '#ffffff', 0.65), gz, iy, H * 0.17, H * 0.19);
    } else if (v.kind === 'demon') { // 黑睛豎瞳
      box('#170810'); const r = H * 0.72; soft(ctx, gz, iy, r * 1.9, f.eye, 0.7); const g = ctx.createRadialGradient(gz, iy, 0, gz, iy, r); g.addColorStop(0, mix(f.eye, '#fff2b0', 0.75)); g.addColorStop(0.6, f.eye); g.addColorStop(1, mix(f.eye, '#200408', 0.6)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gz, iy, r, 0, TAU); ctx.fill(); dot('#0c0408', gz, iy, r * 0.17, r * 0.92); dot('#ffffff', gz - r * 0.36 * s, iy - r * 0.34, r * 0.14, r * 0.16);
    } else {
      box('#fffaf6'); const r = Math.min(H * v.iris, W * 0.66), dark = mix(f.eye, '#120c18', 0.72); dot(dark, gz, iy, r * 0.94, r * 1.04);
      const g = ctx.createLinearGradient(0, iy - r, 0, iy + r); g.addColorStop(0, dark); g.addColorStop(0.45, f.eye); g.addColorStop(1, mix(f.eye, '#ffffff', 0.55)); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(gz, iy, r * 0.8, r * 0.9, 0, 0, TAU); ctx.fill();
      if (v.kind === 'slit') dot('#150e18', gz, iy, r * 0.15, r * 0.76); else dot('#150e18', gz, iy, r * 0.36, r * 0.42);
      { const q = ctx.createLinearGradient(0, top, 0, top + H * 0.5); q.addColorStop(0, 'rgba(96,52,60,.42)'); q.addColorStop(1, 'rgba(96,52,60,0)'); ctx.fillStyle = q; ctx.fillRect(-W, -H - 4, W * 2, H * 2 + 4); } // 上瞼的落影
      dot('#ffffff', gz - r * 0.3 * s, iy - r * 0.34, r * 0.26, r * 0.3); ctx.globalAlpha = 0.85; dot('#ffffff', gz + r * 0.3 * s, iy + r * 0.4, r * 0.13, r * 0.13);
    }
    ctx.restore();
  }
  const ink = f.lash || (un ? '#12080c' : '#33202a'); ctx.fillStyle = ink; ctx.beginPath();
  if (shut) { ctx.moveTo(-W, yi); ctx.quadraticCurveTo(W * 0.1, yi + H * 0.5, W + 1, yo + 1); ctx.quadraticCurveTo(W * 0.1, yi + H * 0.26, -W, yi); } else { const th = v.kind === 'dead' ? 1.2 : F ? 2.5 : v.kind === 'demon' ? 2.8 : 2.1; upper(ctx); ctx.lineTo(W + (F || v.kind === 'demon' ? 2.8 : 1.7), yo - (F ? 1.7 : 0.9) - Math.max(0, v.tilt) * 0.3); ctx.bezierCurveTo(W * 0.8, top * 0.92 - th * 0.8 - v.tilt * 0.45, W * (pk + 0.04), top * 1.22 - th - v.tilt * 0.25, W * (pk - 0.4), top * 1.34 - th * 0.72); ctx.quadraticCurveTo(-W * 0.66, top * 1.08 - th * 0.3, -W, yi); }
  ctx.fill();
  if (F && !shut) taper(ctx, [[W * 0.7, top * 0.8 - v.tilt * 0.5], [W + 0.6, top * 0.72 - 1 - v.tilt * 0.8], [W + 2.4, top * 0.8 - 2.6 - v.tilt]], 1.1, ink);
  ctx.lineCap = 'round'; if (!shut && !un) { if (v.fold) { ctx.strokeStyle = rgba(deep, 0.55 * v.fold); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-W * 0.72, top * 0.9 - 2); ctx.bezierCurveTo(-W * 0.2, top * 1.3 - 3.2, W * 0.5, top * 1.24 - 3.3 - v.tilt * 0.5, W * 1.04, yo - 2.7); ctx.stroke(); } ctx.strokeStyle = rgba(ink, 0.42); ctx.lineWidth = 0.65; ctx.beginPath(); ctx.moveTo(-W * 0.1, low * 1.16); ctx.quadraticCurveTo(W * 0.6, low * 1.02 - v.tilt * 0.3, W * 0.96, yo + 0.6); ctx.stroke(); }
  // 眉
  const e0 = -Math.min(H, 9.4) * 0.6 - 3.7 - v.by, y0 = e0 + M.knit * 1.6 + Math.max(0, v.bt) * 0.25, y1 = e0 - 2.9 - v.arch - M.brow * 0.7 - v.bt * 0.4, y2 = e0 - 0.7 - M.brow * 1.4 - v.bt, bc = f.brow || mix(f.hair, '#3a2830', 0.4), bw = v.bw, B = 9.4 * squeeze(s * v.ex), be = B * (0.3 + v.bl);
  if (v.bk === 'ridge') { // 隆起的眉骨：沒有眉毛，是骨頭
    const q = [[-B * 1.3, y0 + 3.4], [-B * 0.4, y0 - 0.4], [B * 0.6, y1 - 0.6], [be + 2, y2 - 1.6]]; taper(ctx, q.map(([x, y]) => [x, y + 2.4]), bw * 1.7, mix(deep, '#0a0408', 0.35), 0.85); taper(ctx, q, bw * 1.35, skinOf(f.skin)[1], 1); taper(ctx, q.map(([x, y]) => [x, y - bw * 0.3]), bw * 0.5, skinOf(f.skin)[0], 0.9); taper(ctx, q.map(([x, y]) => [x, y + 1.2]), bw * 0.42, bc, 0.75);
  } else if (v.bk === 'thin') taper(ctx, [[-B * 0.8, y0 + 1], [B * 0.2, y1 + 1.4], [B * 1.1, y2 + 1]], bw, bc, 0.6); else {
    taper(ctx, [[-B * 1.02, y0], [-B * 0.3, (y0 + y1) / 2 - 0.4], [B * 0.46, y1], [be, y2]], bw, bc, 0.92); taper(ctx, [[-B * 1.06, y0 + 0.5], [-B * 0.7, y0 - 0.3], [B * 0.1, (y0 + y1) / 2 - 0.2]], bw * 0.7, bc, 0.45);
    if (v.bk === 'bushy') for (let i = 0; i < 7; i++) { const k = i / 6, x = -B * 0.95 + k * (be + B * 0.95), y = y0 + (y1 - y0) * Math.min(1, k * 1.5) + (k > 0.66 ? (y2 - y1) * (k - 0.66) * 3 : 0); taper(ctx, [[x, y + bw * 0.3], [x + 1.6, y - bw * 0.35], [x + 4.4, y - bw * 0.75]], 1.5, bc, 0.85); }
    if (v.bk === 'flame') for (const [k, l] of [[0.2, 4], [0.6, 6]]) taper(ctx, [[B * k, y1 + 0.4], [B * k + 2.6, y1 - l * 0.4], [B * k + 5.4, y1 - l]], 1.9, bc, 0.9);
    if (v.bk === 'long') for (const [d, l] of [[0, 17], [-1.6, 12]]) taper(ctx, curve([be - 4, y2 - 0.6, be + 4 + d, y2 - 1, be + 5 + d, y2 + l * 0.5, be + 2.4 + d, y2 + l], 8), bw * 0.62, bc, 0.92);
  }
  ctx.restore();
}
// 臉上的紋與傷
function marks(ctx, f, v) {
  const [, , lo, deep] = skinOf(f.skin), P = f.tattoo || f.lip || '#8a1a2a', both = (l, w, c, a) => { for (const s of [-1, 1]) for (const q of l) taper(ctx, q.map(([x, y]) => at(s * x, y)), w, c, a); };
  if (v.paint === 'streak') both([[[24, 13], [23, 24], [18, 36]], [[29, 12], [29, 21], [26, 30]]], 2.6, P, 0.85);
  if (v.paint === 'tear') both([[[17, 12], [16.4, 28], [17.4, 44]], [[13, 12], [12.4, 20], [13, 28]]], 2.2, v.kind === 'void' ? '#1a1420' : P, 0.75);
  if (v.paint === 'lord') { both([[[9, -14], [16, -28], [12, -44]], [[34, 14], [24, 20], [15, 33]], [[33, 23], [26, 29], [20, 41]], [[4, -12], [6, -22], [3, -34]]], 3.4, P, 0.9); taper(ctx, pts([0, 47], [0.4, 53], [0, 60]), 3, P, 0.85); }
  if (v.paint === 'third') { both([[[26, 12], [30, 24], [22, 44]], [[8, -10], [20, -20], [30, -34]]], 2.6, P, 0.88); ctx.save(); ctx.translate(px(0), -24); soft(ctx, 0, 0, 12, f.eye, 0.7); ctx.fillStyle = '#14060c'; ctx.beginPath(); ctx.moveTo(0, -9.4); ctx.quadraticCurveTo(6, 0, 0, 9.4); ctx.quadraticCurveTo(-6, 0, 0, -9.4); ctx.fill(); ctx.fillStyle = f.eye; ctx.beginPath(); ctx.ellipse(0, 0, 2.5, 4.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#0a0306'; ctx.beginPath(); ctx.ellipse(0, 0, 0.7, 3.8, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  if (v.paint === 'wing') both([[[12, 10], [24, 9], [35, -6]], [[20, 12], [27, 13], [33, 6]], [[24, 15], [25, 22], [22, 29]]], 2.7, P, 0.85);
  if (v.paint === 'stripe') both([[[35, 12], [28, 15], [22, 16]], [[35, 19], [28, 21.6], [21, 21.4]], [[33, 26], [27, 27.4], [22, 26.6]], [[6, -14], [8, -24], [6, -34]]], 2.8, P, 0.8);
  if (v.paint === 'fox') both([[[33, 15], [27, 17.6], [21, 17.4]], [[32, 21], [26, 22.4], [21, 21.4]]], 1.7, f.mark || P, 0.75);
  if (v.paint === 'petal') both([[[25, 11], [28, 6], [33, 3]], [[26, 13], [30, 11], [34, 9.4]]], 2.8, f.mark || P, 0.75);
  if (v.scar) { taper(ctx, pts([-28, -2], [-23, 12], [-19, 28]), 1.9, mix(lo, '#b0484a', 0.45), 0.95); for (const y of [2, 9, 16]) taper(ctx, pts([-28 + y * 0.3, y + 1], [-24.4 + y * 0.3, y], [-21.6 + y * 0.3, y - 1]), 0.8, deep, 0.6); }
  if (v.mole) { ctx.fillStyle = '#4a2a26'; ctx.beginPath(); ctx.arc(px(v.mole[0]), v.mole[1], 1.15, 0, TAU); ctx.fill(); }
  if (v.freckle) { ctx.fillStyle = rgba('#b8704a', 0.55); for (const s of [-1, 1]) for (const [x, y] of [[13, 18], [17, 16.4], [20.4, 19], [15.4, 21.4], [23, 17]]) { ctx.beginPath(); ctx.arc(px(s * x), y, 0.75, 0, TAU); ctx.fill(); } }
  if (v.smudge) taper(ctx, pts([-29, 24], [-22, 26], [-15, 23]), 3.4, '#1c1a24', 0.62);
  if (v.rot === 'crack') { for (const q of [[[-31, -8], [-24, -14], [-20, -24], [-13, -30]], [[-24, -14], [-19, -13], [-15, -16]], [[30, 18], [24, 24], [25, 32], [19, 38]], [[-28, 24], [-22, 30], [-23, 38]]]) taper(ctx, pts(...q), 1.5, mix(deep, '#0a0608', 0.5), 0.85); soft(ctx, px(22), 26, 9, '#4a2030', 0.45); soft(ctx, px(-20), -20, 9, '#3a2838', 0.4); }
  if (v.rot === 'stitch') for (const [a, b, n] of [[[-24, -34], [-8, 14], 6], [[31, 20], [13, 30], 4]]) { const A = at(...a), B = at(...b), ux = B[0] - A[0], uy = B[1] - A[1], l = Math.hypot(ux, uy); taper(ctx, [A, [(A[0] + B[0]) / 2 + 1.4, (A[1] + B[1]) / 2], B], 1.8, mix(deep, '#200a10', 0.5), 0.95); for (let i = 0; i < n; i++) { const k = (i + 0.6) / n, x = A[0] + ux * k, y = A[1] + uy * k, nx = (-uy / l) * 3.6, ny = (ux / l) * 3.6; taper(ctx, [[x - nx, y - ny], [x, y], [x + nx, y + ny]], 1.1, '#1a1014', 0.95); } }
}
function nose(ctx, f, v) {
  const [hi, , lo, deep] = skinOf(f.skin), F = f.female, w = v.nw, t = 22 + v.ny, dk = mix(lo, deep, 0.45), k = v.nk;
  if (k === 'gone') { // 塌陷，剩兩個鼻孔
    soft(ctx, px(0), t - 5, 10, deep, 0.5, 0.7); for (const s of [-1, 1]) { ctx.fillStyle = mix(deep, '#080408', 0.6); ctx.beginPath(); ctx.moveTo(px(s * 0.7), t - 7); ctx.quadraticCurveTo(px(s * 4.6 * w), t - 1, px(s * 3.2 * w), t + 2); ctx.quadraticCurveTo(px(s * 1.2), t + 0.4, px(s * 0.7), t - 7); ctx.fill(); } taper(ctx, pts([0, -2], [0.2, 6], [0, t - 8]), 2, hi, 0.5); return; }
  const strong = { hook: 1, long: 0.8, brute: 1.2, flat: 0.5, bulb: 0.4, button: 0.15 }[k] ?? 0.6, bump = k === 'hook' ? 2.2 : 0;
  taper(ctx, pts([3.4 * w, -4], [3.7 * w + bump, 5], [4.2 * w + bump * 0.4, t - 8], [4.4 * w, t - 2.6]), F ? 1.1 : 1.3 + strong * 0.9, lo, (F ? 0.3 : 0.4) + strong * 0.3);
  taper(ctx, pts([0.3, 1], [0.6, t * 0.5], [0.8, t - 4.4]), k === 'flat' || k === 'brute' ? 3.2 : 2, '#ffffff', k === 'brute' ? 0.3 : 0.62);
  if (k === 'bulb') { soft(ctx, px(0), t - 2, 6.6 * w, '#f08a70', 0.32); ctx.strokeStyle = dk; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(px(0), t - 2, 4.2 * w, 0.35, Math.PI - 0.35); ctx.stroke(); soft(ctx, px(1), t - 3.6, 2.6 * w, '#ffffff', 0.75); } else if (k === 'hook') taper(ctx, pts([-3.4 * w, t - 2.4], [-1, t + 1.6], [0.8, t + 2.8], [3.8 * w, t - 2]), 1.6, dk, 0.95); else if (k === 'button') taper(ctx, pts([-2.6, t - 1.4], [0, t], [2.8, t - 1.4]), 1.1, dk, 0.8); else taper(ctx, pts([-4 * w, t - 0.7], [-1.6 * w, t + 1.4], [1, t + 2], [4.2 * w, t - 0.3]), k === 'brute' ? 2.2 : 1.3, dk, 0.9);
  if (k !== 'button') for (const s of [-1, 1]) { taper(ctx, pts([s * 4.6 * w, t - 3.8], [s * 6.2 * w, t - 1.4], [s * 5 * w, t + 0.6]), k === 'brute' || k === 'flat' ? 1.5 : 0.9, k === 'brute' ? dk : lo, 0.85); if (k === 'brute' || k === 'bulb') { ctx.fillStyle = rgba(deep, 0.75); ctx.beginPath(); ctx.ellipse(px(s * 2.9 * w), t + 0.4, 1.5, 0.9, 0, 0, TAU); ctx.fill(); } }
  if (k === 'brute') for (const y of [-1, 3]) taper(ctx, pts([-4, y + 1], [0, y - 0.6], [4, y + 1]), 1.1, dk, 0.7);
  soft(ctx, px(0), t + 4, 5, lo, 0.4, 1.4);
}
function mouth(ctx, f, v) {
  const M = mood(f), F = f.female, [, mid, lo, deep] = skinOf(f.skin), mw = v.mw, my = v.my, line = mix(deep, '#5a2028', 0.45), xl = px(-mw), xc = px(0), xr = px(mw), tooth = '#f2ead2';
  const spike = (x, y, w, l) => { ctx.fillStyle = tooth; ctx.strokeStyle = rgba('#3a2420', 0.7); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(px(x - w), y); ctx.quadraticCurveTo(px(x - w * 0.3), y + l * 0.6, px(x), y + l); ctx.quadraticCurveTo(px(x + w * 0.8), y + l * 0.5, px(x + w), y); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  if (v.mk === 'wail') { ctx.fillStyle = '#0a060c'; ctx.beginPath(); ctx.ellipse(xc, my, mw * 0.72, 8.6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(deep, 0.8); ctx.lineWidth = 1.2; ctx.stroke(); soft(ctx, xc, my + 3, 7, f.eye, 0.28); return; }
  if (v.mk === 'stitch') { taper(ctx, pts([-mw, my - 1], [-3, my + 1], [4, my + 0.4], [mw, my - 1.6]), 2.2, mix(deep, '#100408', 0.6), 1); for (let i = 0; i < 6; i++) { const x = -mw * 0.82 + i * mw * 0.33; taper(ctx, pts([x - 0.5, my - 4.4], [x, my], [x + 0.6, my + 4.4]), 1.2, '#181014', 0.95); } if (v.fangs || v.tusks) for (const s of [-1, 1]) spike(s * mw * 0.6, my, 1.5, 4); return; }
  if (v.mk === 'teeth' || v.mk === 'snarl') { // 唇縮露齒：整排牙，尖牙突出
    const hgt = v.mk === 'teeth' ? 4.6 : 3.8, cu = v.mk === 'snarl' ? 2 : 0; ctx.fillStyle = v.mk === 'teeth' ? '#2a0e14' : '#3a0a12'; ctx.beginPath(); ctx.moveTo(xl, my + cu); ctx.quadraticCurveTo(px(-mw * 0.5), my - hgt, xc, my - hgt + 1); ctx.quadraticCurveTo(px(mw * 0.5), my - hgt, xr, my + cu); ctx.quadraticCurveTo(px(mw * 0.5), my + hgt, xc, my + hgt); ctx.quadraticCurveTo(px(-mw * 0.5), my + hgt, xl, my + cu); ctx.closePath(); ctx.fill(); ctx.save(); ctx.clip();
    for (const [y0, y1] of [[my - hgt - 1, my - 0.3], [my + 0.7, my + hgt + 1]]) for (let i = -5; i <= 5; i++) { const x = i * mw * 0.18; ctx.fillStyle = mix(tooth, v.mk === 'teeth' ? '#8a7a4a' : '#c8b890', 0.3 + (Math.abs(i) % 3) * 0.12); ctx.fillRect(px(x) - mw * 0.078, y0, mw * 0.156, y1 - y0); } ctx.restore(); ctx.strokeStyle = mix(deep, '#200810', 0.5); ctx.lineWidth = 1.3; ctx.stroke();
    for (const s of [-1, 1]) { if (v.fangs || !v.tusks) spike(s * mw * 0.5, my - 2.6, 1.7, 5.4 * (v.fangs || 1)); if (v.tusks) spike(s * mw * 0.66, my + 1.6, 2.1, -7.4 * v.tusks); taper(ctx, pts([s * (mw + 1), my + cu - 1], [s * (mw + 3), my - 5], [s * (mw - 1), my - 12]), 1.7, mix(lo, deep, 0.5), 0.8); } soft(ctx, xc, my + 9, 5, lo, 0.5, 1.6); return; }
  const up = M.smile * 2.1, dip = M.smile * 1.1, op = M.open || 0, lip = f.lip || (F ? '#dd6a6c' : mix(mid, '#b8655c', 0.45)), yc = my + dip, ye = my - up, lu = 2.5 * v.lu, ll = (F ? 3.4 : 3.2) * v.ll;
  if (op) { ctx.fillStyle = '#7c2f36'; ctx.beginPath(); ctx.moveTo(xl, ye); ctx.quadraticCurveTo(xc, yc - 0.4, xr, ye); ctx.quadraticCurveTo(xc, yc + op * 13, xl, ye); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(xl + 1.2, ye + 0.4); ctx.quadraticCurveTo(xc, yc, xr - 1.2, ye + 0.4); ctx.quadraticCurveTo(xc, yc + 3.4, xl + 1.2, ye + 0.4); ctx.fill(); } else {
    ctx.globalAlpha = F ? 0.9 : f.lip ? 0.8 : 0.3 + 0.14 * v.ll; ctx.fillStyle = lip; ctx.beginPath(); ctx.moveTo(xl + 0.2, ye); ctx.quadraticCurveTo(px(-mw * 0.38), my - lu, px(-1), my - lu * 0.76); ctx.quadraticCurveTo(xc, my - lu * 0.5, px(1), my - lu * 0.76); ctx.quadraticCurveTo(px(mw * 0.38), my - lu, xr - 0.2, ye); ctx.quadraticCurveTo(px(mw * 0.58), yc + ll, xc, yc + ll); ctx.quadraticCurveTo(px(-mw * 0.58), yc + ll, xl + 0.2, ye); ctx.fill(); ctx.globalAlpha = 1; soft(ctx, xc, yc + ll * 0.6, 2.4, '#ffffff', F ? 0.6 : 0.2, 1.5); }
  taper(ctx, curve([xl, ye, px(-mw * 0.4), yc + 0.3, px(mw * 0.4), yc + 0.3, xr, ye], 8), F ? 1 : 1.25, line, 0.95);
  if (v.fangs) for (const s of [-1, 1]) spike(s * mw * 0.52, yc - 0.6, 1.1, 4 * v.fangs);
  soft(ctx, xc, yc + ll + 4, 4.4, lo, 0.5, 1.6);
}
// 鬚。1 山羊鬚、2 長白鬚、3 絡腮短鬚、4 兩撇鼠鬚、5 三綹長鬚、6 魔君的垂顎長鬚
function whiskers(ctx, f, v, kind) {
  const H = hairTone(f.beardHair || f.hair), D = (p, w, o) => lock(ctx, curve(p, fine ? 9 : 6), w, H, { root: 0.1, hq: fine, ...o }), c = px(0), y = v.my, b = v.cy, m = (x0, x1, l, w, dy = 0) => { for (const s of [-1, 1]) D([px(s * 1.2), y - 5.6 + dy, px(s * x0), y - 7 + dy, px(s * x1), y - 1.6, px(s * (x1 + 0.6)), y + l], w); };
  if (kind === 2) { for (const [x, l, w] of [[-20, 16, 12], [20, 16, 12], [-14, 32, 15], [14, 32, 15], [-7.5, 48, 17], [7.5, 48, 17], [0, 66, 20], [-4, 42, 12], [4, 54, 13]]) D([px(x * v.jaw / 25), b - 2 - Math.abs(x) * 0.62, c + x * 1.05 * v.jaw / 25, b + 10, c + x * 0.7, b + l - 20, c + x * 0.35 - 2, b + l], w); m(7, 11, 19, 4.6); } else if (kind === 3) {
    ctx.save(); ctx.beginPath(); outline(ctx, v); ctx.clip(); ctx.fillStyle = rgba(H.dark, 0.5); ctx.beginPath(); ctx.moveTo(-44, 16); ctx.quadraticCurveTo(px(-v.jaw * 0.9), y - 3, px(-v.mw - 3), y - 6); ctx.quadraticCurveTo(px(0), y - 10, px(v.mw + 3), y - 6); ctx.quadraticCurveTo(px(v.jaw * 0.9), y - 3, 44, 16); ctx.lineTo(44, 80); ctx.lineTo(-44, 80); ctx.closePath(); ctx.ellipse(px(0), y + 1, v.mw + 1.4, 5, 0, 0, TAU, true); ctx.fill('evenodd'); ctx.restore();
    for (let i = -8; i <= 8; i++) { const k = i / 8, x = k * v.jaw * 1.02, yy = b - 4 - Math.abs(k) ** 1.7 * (b - v.jy + 2); D([px(x) + (i ? 0 : 0.4), yy - 4, px(x) + k * 3, yy + 2, px(x) + k * 4, yy + 5, px(x) + k * 3 - 0.6, yy + 11 - Math.abs(k) * 4], 6.4); } m(6, v.mw + 1, 5, 4.4); } else if (kind === 4) { for (const s of [-1, 1]) D([px(s * 1.6), y - 5, px(s * 6), y - 6, px(s * 11), y - 3, px(s * 16), y + 3.4], 2.2); D([c, b - 6, c + 0.4, b - 2, c, b + 3, c - 0.6, b + 8], 4); } else if (kind === 5) { for (const s of [-1, 1]) D([px(s * 2), y - 5.4, px(s * 9), y - 5, px(s * 12), y + 8, px(s * 10.6), b + 17], 4.2); D([c - 1, b - 7, c + 1.4, b + 6, c, b + 18, c - 1.4, b + 34], 9.6); D([c + 2, b - 6, c + 3, b + 6, c + 2, b + 14, c + 1, b + 24], 5); } else if (kind === 6) { for (const s of [-1, 1]) { D([px(s * v.jaw * 0.95), v.jy - 14, px(s * v.jaw * 1.16), v.jy, px(s * v.jaw), b, px(s * v.jaw * 0.72), b + 12], 8); D([px(s * 3.4), b - 4, px(s * 6), b + 5, px(s * 4), b + 14, px(s * 2), b + 25], 6.4); } D([c, b - 5, c + 0.6, b + 8, c, b + 20, c - 1, b + 33], 9); } else { D([c, b - 7, c + 0.6, b + 1, c, b + 8, c - 1, b + 16], 7.4); m(7, 11, 6, 2.4); }
}

// f：{ female, skin, hair, eye, brow, mood, gaze, lip, mark, age, beard, mask, vis }；blink 0 睜、1 閉
export function drawFace(ctx, f, blink = 0) {
  const v = f.vis || DEFAULT, [hi, mid, lo, deep] = skinOf(f.skin), F = f.female;
  // 耳：魔與妖的耳尖
  for (const s of v.ear === 'human' ? [-1] : [-1, 1]) { const X = (x) => (s < 0 ? x : -x + 1.6), tip = { human: -14, point: -26, demon: -36 }[v.ear], ox = { human: -42, point: -46, demon: -58 }[v.ear]; ctx.fillStyle = mid; ctx.beginPath(); ctx.moveTo(X(-34), -6); if (v.ear === 'human') ctx.bezierCurveTo(X(ox), tip, X(-44), 8, X(-33), 15); else { ctx.quadraticCurveTo(X(-40), -16, X(ox), tip); ctx.quadraticCurveTo(X(-46), 2, X(-33), 15); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = rgba(deep, 0.7); ctx.lineWidth = 1.1; ctx.stroke(); taper(ctx, [[X(-36.5), -4], [X(v.ear === 'human' ? -39.6 : -44), v.ear === 'human' ? 1 : -14], [X(-36), 8]], 1.6, lo, 0.8); }
  ctx.save(); ctx.beginPath(); outline(ctx, v); ctx.fillStyle = hi; ctx.fill(); ctx.clip();
  const g = ctx.createLinearGradient(-38, 10, 38, -6); g.addColorStop(0, rgba(mid, 0.95)); g.addColorStop(0.34, rgba(mid, 0.25)); g.addColorStop(0.75, rgba(mid, 0)); g.addColorStop(1, rgba(mid, 0.5)); ctx.fillStyle = g; ctx.fillRect(-50, -70, 100, 150);
  soft(ctx, -38, 22, 24, lo, 0.42, 0.8, 0.4); soft(ctx, px(0), v.cy + 8, 20, lo, 0.5, 1.7); soft(ctx, px(0), -44, 26, lo, 0.42, 2); // 顎、下巴、髮際
  if (v.hollow) for (const s of [-1, 1]) { const c = mix(lo, deep, 0.3 * Math.min(1.4, v.hollow)), a = 0.42 * Math.min(1.6, v.hollow); soft(ctx, px(s * (v.cheek - 9)), 26, 11, c, a, 0.7, s * 0.5); soft(ctx, px(s * (v.cheek - 14)), 33, 9, c, a * 0.8, 0.7, s * 0.5); soft(ctx, px(s * (v.cheek - 9)), 14, 8, '#ffffff', 0.2, 1.4); } // 顴骨下的凹陷
  if (v.blush) for (const s of [-1, 1]) soft(ctx, px(s * 21), 21, 11, '#f2857a', Math.min(0.55, 0.28 * v.blush), 1.3 * squeeze(s * 21));
  soft(ctx, px(0), -20, 14, '#ffffff', 0.35, 1.3); soft(ctx, px(1), v.cy - 6, 6, '#ffffff', 0.3, 1.3);
  if (v.wrinkle) for (const y of [-15, -20.4, -26]) taper(ctx, pts([-15, y + 1.2], [-5, y - 0.6], [5, y - 0.6], [15, y + 1.2]), 1, lo, 0.62 * Math.min(1, v.wrinkle));
  // 瀏海落在額上的影子：就是瀏海自己的形狀往下錯開一點
  if (fine && f.style !== 'bald' && f.hat !== 'helmet') { ctx.globalAlpha = 0.3; ctx.translate(1.2, 3.6); const S = { dark: lo, fill: lo, light: lo, tip: lo, shine: lo }; for (const [p, w] of fringe(f, v)) lock(ctx, curve(p, 11), w, S, { hq: false, root: 0.5 }); }
  ctx.restore();
  marks(ctx, f, v);
  ctx.beginPath(); outline(ctx, v); ctx.strokeStyle = rgba(mix(deep, '#3a1c20', 0.35), 0.62); ctx.lineWidth = 1.3; ctx.stroke(); // 與身體同一套勾線
  nose(ctx, f, v);
  if (f.age || v.wrinkle) for (const s of [-1, 1]) { taper(ctx, pts([s * (v.ex + v.ew + 2), 6], [s * (v.ex + v.ew + 5), 9], [s * (v.ex + v.ew + 6.6), 14]), 1, lo, 0.8); taper(ctx, pts([s * 9.6 * Math.max(1, v.nw * 0.9), 22 + v.ny], [s * (v.mw + 4), 29], [s * (v.mw + 4.4), v.my - 1]), 1.3, mix(lo, deep, 0.2), 0.8); }
  const wk = v.whisk ?? 0, bd = F ? 0 : f.beard ? wk || f.beard : wk === 3 || wk === 6 ? wk : 0;
  if (bd && bd !== 4) whiskers(ctx, f, v, bd);
  mouth(ctx, f, v); if (bd === 4) whiskers(ctx, f, v, 4);
  eyeAt(ctx, -1, f, v, blink); eyeAt(ctx, 1, f, v, blink);
  if (f.mark && !['lord', 'third'].includes(v.paint)) { ctx.save(); ctx.translate(px(0), -21); ctx.fillStyle = f.mark; for (const [r, q] of [[0, 1], [-0.7, 0.62], [0.7, 0.62]]) { ctx.save(); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(0, 3.6); ctx.quadraticCurveTo(-2, -1, 0, -7 * q); ctx.quadraticCurveTo(2, -1, 0, 3.6); ctx.fill(); ctx.restore(); } ctx.restore(); }
  if (f.veins) for (const s of [-1, 1]) for (const q of [[[31, 25], [26, 18], [29, 10]], [[25, 34], [19, 28], [22, 20]]]) taper(ctx, q.map(([x, y]) => at(s * x, y)), 1.2, f.veins, 0.6);
  if (f.mask) { ctx.save(); ctx.beginPath(); outline(ctx, v); ctx.clip(); ctx.fillStyle = f.mask; ctx.beginPath(); ctx.moveTo(-44, 15); ctx.quadraticCurveTo(px(0), 22, 44, 15); ctx.lineTo(44, 70); ctx.lineTo(-44, 70); ctx.closePath(); ctx.fill(); for (const q of [[[-30, 20], [-10, 32], [4, 50]], [[34, 20], [24, 34], [12, 48]]]) taper(ctx, q, 2.4, '#000000', 0.26); taper(ctx, [[-36, 16], [px(0), 21.6], [36, 16]], 1.6, '#ffffff', 0.4); ctx.restore(); }
}
const DEFAULT = visageOf({ name: '' }, 'hero', 0);

// 瀏海。part 中分、side 斜撥、back 全往後梳、bangs 齊瀏海、messy 亂髮。[曲線, 寬]
function fringe(f, v) {
  const e = f.female ? 12 : 5, o = px(0) + 3.5;
  if (v.fringe === 'back') return [[[o - 2, -58, o - 20, -58, -35, -44, -36, e - 6], 9], [[o + 2, -58, o + 18, -58, 37, -44, 37, e - 6], 8]];
  if (v.fringe === 'bangs') { const L = [[[o, -58, o - 20, -60, -36, -38, -35, 10], 14], [[o, -58, o + 18, -60, 38, -38, 36.6, 10], 13]]; for (let i = 0; i < 9; i++) { const x = -29 + i * 7.5; L.push([[o + (i - 4) * 1.6, -58, o + (x - o) * 0.7, -52, x + 1, -36, x + 1.6, -13 + (i % 2) * 3 + Math.abs(i - 4) * 0.6], 10]); } return L; }
  if (v.fringe === 'side') { const p = o + 11; return [[[p, -58, p + 8, -57, 37, -42, 36.6, e], 13], [[p, -58, p + 5, -50, 32, -42, 31, -14], 7], [[p, -59, p - 26, -62, -36, -42, -35, e], 17], [[p - 1, -58, p - 20, -54, -26, -42, -31, -8], 13], [[p - 1, -57, p - 14, -50, -14, -40, -24, -14], 11], [[p, -56, p - 8, -47, -2, -38, -12, -19], 9]]; }
  if (v.fringe === 'messy') { const L = [[[o, -58, o - 17, -62, -36, -42, -37, e - 2], 16], [[o, -58, o + 16, -62, 39, -42, 38, e - 2], 14]]; for (const [x, y, w] of [[-29, -8, 9], [-19, -16, 9], [-11, -9, 6.4], [-1, -20, 7.4], [9, -11, 6.4], [18, -19, 8], [28, -9, 8]]) L.push([[o + x * 0.12, -58, o + x * 0.45, -52, x + (x > 0 ? 5 : -5), -34, x, y], w]); return L; }
  const L = [[[o, -58, o - 17, -60, -33, -40, -35, e], 17], [[o + 1, -58, o + 15, -59, 36, -40, 36.6, e], 14], [[o - 1, -58, o - 9, -52, -25, -42, -31, -7], 11], [[o + 2, -58, o + 9, -52, 28, -42, 33, -8], 9], [[o - 1, -57, o - 5, -49, o - 12, -40, o - 21, -18], 7.4], [[o + 2, -57, o + 6, -49, o + 12, -40, o + 18, -21], 6]];
  L.push(f.wild ? [[o, -57, o + 1, -44, o - 9, -32, o - 6, -11], 4.6] : [[o, -57, o - 1, -47, o - 8, -38, o - 10, -24], 3.6]); if (f.wild) L.push([[o + 1, -57, o + 4, -46, o + 10, -34, o + 7, -17], 3.8]);
  return L;
}
// 前髮。style：tail 高馬尾、loose 半披、bald 光頭
export function drawHairFront(ctx, f) {
  const H = hairTone(f.hair), F = f.female, style = f.style || 'tail', v = f.vis || DEFAULT;
  if (style === 'bald') { const [hi, mid] = skinOf(f.skin); const g = ctx.createRadialGradient(8, -46, 2, 0, -24, 48); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, hi); g.addColorStop(1, mid); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-36.4, -14); ctx.bezierCurveTo(-42, -74, 42, -74, 36.6, -14); ctx.bezierCurveTo(26, -20, -26, -20, -36.4, -14); ctx.fill(); ctx.fillStyle = '#b06a50'; if (!f.ghoul) for (const x of [-9, 0, 9]) for (const y of [-52, -45]) { ctx.beginPath(); ctx.arc(px(x), y, 1.4, 0, TAU); ctx.fill(); } return; }
  const L = (p, w, o) => lock(ctx, curve(p, fine ? 12 : 7), w, H, { root: 0.5, hq: fine || w > 12, ...o }), o = px(0) + 3;
  // 顱頂：飽滿的弧，髮際線沿著額角
  const g = ctx.createLinearGradient(18, -80, -30, 4); g.addColorStop(0, H.light); g.addColorStop(0.34, H.fill); g.addColorStop(1, H.dark); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-35, 18); ctx.bezierCurveTo(-50, -14, -49, -78, 3, -80); ctx.bezierCurveTo(48, -78, 47, -30, 38, 4); ctx.bezierCurveTo(37, -14, 33, -34, o + 1, -47); ctx.bezierCurveTo(-20, -40, -30, -24, -33, -4); ctx.quadraticCurveTo(-34, 8, -35, 18); ctx.fill();
  if (fine) for (let i = 0; i < 13; i++) { const u = i / 12, a = Math.PI * (1.04 + u * 0.94), rx = 40, ry = 29; taper(ctx, curve([o, -50, o + Math.cos(a) * rx * 0.4, -52 + Math.sin(a) * ry * 0.72, Math.cos(a) * rx * 0.85, -46 + Math.sin(a) * ry, Math.cos(a) * rx, -34 + Math.sin(a) * ry * 0.7 + (Math.abs(u - 0.5) * 2) ** 3 * 16], 8), 1.6 + (i % 3) * 0.7, i % 2 ? H.dark : H.shine, i % 2 ? 0.42 : 0.28); }
  taper(ctx, curve([-30, -48, -14, -72, 18, -72, 34, -46], 10), 7, H.shine, 0.2); // 天使圈
  for (const [p, w] of fringe(f, v)) L(p, w);
  if (f.wild) { L([o - 8, -76, -20, -96, -38, -88, -46, -66], 7, { root: 0 }); L([o + 8, -76, 26, -94, 42, -84, 48, -62], 6, { root: 0 }); }
  // 鬢髮：貼著兩頰順下，尾端微捲；束起的人只留短鬢，露出耳朵與臉型
  if (v.up) { L([-34, -30, -40, -14, -36, 4, -34, 20], 6, { root: 0.2 }); L([37, -30, 42, -14, 38, 2, 36, 16], 5, { root: 0.2 }); return; }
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
  const H = hairTone(f.hair), petalAt = (x, y, s, c = f.flower || '#f3c3d4') => { for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(x, y); ctx.rotate(i * TAU / 5); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -6 * s, 3.8 * s, 6 * s, 0, 0, TAU); ctx.fill(); ctx.restore(); } gem(ctx, x, y, 2.8 * s, m.light); };
  const ball = (x, y, r) => { const g = ctx.createRadialGradient(x + r * 0.3, y - r * 0.4, 0, x, y, r * 1.1); g.addColorStop(0, H.light); g.addColorStop(0.5, H.fill); g.addColorStop(1, H.dark); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); for (let i = 0; i < 4; i++) taper(ctx, curve([x - r * 0.9, y + r * 0.2, x - r * (0.6 - i * 0.2), y - r * (0.7 - i * 0.35), x + r * (0.3 + i * 0.1), y - r * (0.7 - i * 0.35), x + r * 0.9, y + r * 0.1], 8), 1.6, i % 2 ? H.shine : H.dark, 0.4); };
  if (f.crown === 'bun') { ball(-6, -86, 19); taper(ctx, [[-40, -80], [-6, -86], [30, -96]], 4, m.light); gem(ctx, 31, -96, 3.8, f.gem || '#7fd8ff'); taper(ctx, curve([-22, -74, -10, -68, 4, -68, 14, -75], 8), 5, f.flower || m.fill); petalAt(17, -74, 0.9); } // 單髻
  else if (f.crown === 'twin') { for (const s of [-1, 1]) { const x = s < 0 ? -27 : 31; ball(x, -66, 14.5); lock(ctx, curve([x + s * 4, -56, x + s * 15, -42, x + s * 9, -20, x + s * 14, 2], 9), 5, H, { root: 0.3 }); taper(ctx, curve([x - 11, -55, x - 4, -51, x + 5, -51, x + 11, -56], 7), 4.6, f.ribbons || f.flower || '#e88aa0'); petalAt(x + s * 2, -56, 0.62); } } // 雙髻
  else if (f.crown === 'phoenix') { for (const [x, y, r] of [[-14, -80, 15], [6, -84, 15]]) ball(x, y, r); plate(ctx, (c) => { c.moveTo(-30, -58); c.quadraticCurveTo(4, -78, 38, -56); c.quadraticCurveTo(34, -72, 26, -78); c.quadraticCurveTo(22, -72, 16, -88); c.quadraticCurveTo(10, -78, 4, -104); c.quadraticCurveTo(-2, -78, -8, -88); c.quadraticCurveTo(-14, -72, -20, -78); c.quadraticCurveTo(-27, -72, -30, -58); c.closePath(); }, m, 30, -100, -26, -58, 1); gem(ctx, 4, -80, 4.4, f.gem || '#e0506a'); for (const x of [-15, 22]) gem(ctx, x, -70, 2.6, f.gem || '#e0506a'); for (const x of [-32, 40]) for (const d of [0, 5]) { ctx.strokeStyle = m.light; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + d * 0.6, -56); ctx.lineTo(x + d * 0.6, -30 + d * 2); ctx.stroke(); gem(ctx, x + d * 0.6, -29 + d * 2, 2.2, f.gem || '#e0506a'); } } // 鳳冠
  else if (f.crown === 'ribbon') { const c = f.ribbons || f.flower || '#e8a0b4', C = { dark: mix(c, '#201020', 0.4), fill: c, light: mix(c, '#ffffff', 0.35), shine: '#ffffff' }; for (const s of [-1, 1]) lock(ctx, curve([-14, -74, -14 + s * 16, -96, -14 + s * 30, -84, -14 + s * 6, -70], 9), 12, C, { hq: false, root: 0.4 }); for (const e of [-52, -40]) lock(ctx, curve([-16, -72, -30, -66, e + 6, -46, e, -18], 9), 6.4, C, { hq: false, root: 0.5 }); gem(ctx, -14, -74, 4, m.light); } // 半束緞帶
  else if (f.crown === 'side') { ball(-30, -58, 15); lock(ctx, curve([-34, -50, -50, -30, -36, 10, -46, 46], 10), 13, H, { root: 0.4 }); petalAt(-22, -68, 1.15); petalAt(-36, -70, 0.75, mix(f.flower || '#f3c3d4', '#ffffff', 0.4)); } // 側髻
  else if (f.crown === 'pin') { ball(-6, -82, 14); taper(ctx, [[-36, -76], [-6, -82], [26, -92]], 4.4, '#8a5a34'); taper(ctx, [[-34, -77], [-6, -83], [24, -92]], 1.4, '#d8a878', 0.8); } // 木簪
  if (f.band) { taper(ctx, curve([-33, -28, -14, -42, 18, -46, 38, -32], 9), 5, m.fill); taper(ctx, curve([-33, -29, -14, -43, 18, -47, 38, -33], 9), 1.6, m.hi, 0.9); gem(ctx, 14, -42, 4.6, f.gem || '#58d8c0'); }
  if (f.horns) for (const s of [-1, 1]) { const x = s < 0 ? -22 : 24; lock(ctx, curve([x, -58, x + s * 18, -78, x + s * 26, -104, x + s * 8, -132]), 15, { dark: '#120a10', fill: '#3a2430', light: f.horns, shine: '#ffe0c0', tip: f.horns }, { root: 1 }); }
}
