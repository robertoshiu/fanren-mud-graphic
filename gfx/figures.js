// 人物剪影：七種體型，姿態以參數表示，待機、出招、受擊之間可平滑過渡。
// 座標：原點在腳底、面向右、人形約 100 單位高。呼叫端負責平移、縮放與左右翻轉。
import { lerp, mix, rgba } from './util.js';
import { body, REACH, rim, weapon } from './brush.js';
import { LOOK } from './looks.js';
import { drawCreature, speciesOf, SPECIES_HEIGHT } from './creatures.js';
import { dress, drawBack, drawCollar, drawFront, drawHead, outfitOf } from './wardrobe.js';

// 姿態參數：lean 前傾、arm 前手角度（0 垂下、1 平舉向前、2 高舉、負值向後）、step 步幅、crouch 蹲伏、wing 翅／尾、head 頭部俯仰
//          aim 兵器角度（弧度，0 朝前、負值朝上）、off 後手角度（同 arm；長兵器時 1 為雙手握持）、kick 踢腿、hop 離地（占身高）、turn 轉身（1 為背向、2 轉滿一圈）
export const POSES = Object.freeze({
  idle: { lean: 0, arm: 0.12, step: 0.1, crouch: 0, wing: 0.3, head: 0, aim: -1.73, off: 0, kick: 0, hop: 0, turn: 0 },
  attack: { lean: 0.24, arm: 1, step: 1, crouch: 0.1, wing: 1, head: 0.35, aim: -0.1, off: 0.2, kick: 0, hop: 0, turn: 0 },
  hurt: { lean: -0.3, arm: 0.35, step: 0.55, crouch: 0.3, wing: 0.75, head: -0.4, aim: 0.9, off: 0.7, kick: 0, hop: 0.05, turn: 0 },
  parry: { lean: -0.12, arm: 1.1, step: 0.8, crouch: 0.4, wing: 0.6, head: -0.1, aim: -1.35, off: 0.9, kick: 0, hop: 0, turn: 0 },
});
export const poseMix = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], t)]));

const TAU = Math.PI * 2;

// 寬袖：從肩到腕，袖口順著重力垂下
function sleeve(ctx, C, sx, sy, hx, hy) {
  const dx = hx - sx, dy = hy - sy, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const side = ux >= 0 ? 1 : -1, nx = -uy * side, ny = ux * side; // 袖幅永遠在手臂下緣
  body(ctx, C, (c) => {
    c.moveTo(sx, sy); c.lineTo(hx - nx * 2, hy - ny * 2);
    c.quadraticCurveTo(hx + nx * 7, hy + ny * 7 + 3, hx - ux * 7 + nx * 11, hy - uy * 7 + ny * 11 + 4);
    c.quadraticCurveTo(sx + ux * 4 + nx * 9, sy + uy * 4 + 13, sx - 4, sy + 11); c.closePath();
  });
}
// 踢出的腿：褲管與靴
const foot = (kick, cr) => { const a = lerp(1.35, -0.22, kick); return [2 + Math.cos(a) * 42, -38 + cr + Math.sin(a) * 42]; };
function leg(ctx, C, kick, cr) {
  const [fx, fy] = foot(kick, cr), a = Math.atan2(fy + 38 - cr, fx - 2), nx = -Math.sin(a), ny = Math.cos(a);
  body(ctx, C, (c) => { c.moveTo(2 - nx * 7, -40 + cr - ny * 7); c.lineTo(fx - nx * 3.6, fy - ny * 3.6); c.lineTo(fx + nx * 3.6, fy + ny * 3.6); c.lineTo(2 + nx * 8, -38 + cr + ny * 8); c.closePath(); });
  ctx.fillStyle = C.dark; ctx.beginPath(); ctx.moveTo(fx - nx * 4.4, fy - ny * 4.4); ctx.lineTo(fx + nx * 4.4 - Math.cos(a) * 5, fy + ny * 4.4 - Math.sin(a) * 5); ctx.lineTo(fx + nx * 5 + Math.cos(a) * 5, fy + ny * 5 + Math.sin(a) * 5); ctx.lineTo(fx - nx * 10 + Math.cos(a) * 5, fy - ny * 10 + Math.sin(a) * 5); ctx.closePath(); ctx.fill();
}

function human(ctx, base, p, o) {
  const fit = o.fit, C = fit ? dress(base, fit) : base;
  const cr = p.crouch * 9;
  const st = p.step * 15;
  const female = o.female;
  // 袍：後襬拖曳、前襬隨步開合
  const robe = (c) => {
    c.moveTo(-8.5, -74 + cr);
    c.bezierCurveTo(-14, -58 + cr, -9, -48, female ? -11 : -13, -36);
    c.bezierCurveTo(-17 - st * 0.4, -20, -22 - st, -8, -24 - st, 0);
    c.quadraticCurveTo(-12, 2.5, 0, 0.5);
    c.quadraticCurveTo(9, 2.5, 17 + st, 0);
    c.bezierCurveTo(13 + st * 0.6, -14, 8, -30, 8.5, -42);
    c.bezierCurveTo(10, -54, 12, -64 + cr, 8.5, -74 + cr);
    c.quadraticCurveTo(0, -78 + cr, -8.5, -74 + cr);
    c.closePath();
  };
  ctx.save();
  ctx.transform(1, 0, -p.lean * 0.9, 1, 0, 0); // 前傾以斜切表現，腳底不動
  if (fit) drawBack(ctx, C, p, fit, cr, o.t || 0);
  // 飄帶
  ctx.strokeStyle = C.wash; ctx.globalAlpha = 0.75; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7, -42); ctx.bezierCurveTo(-22, -40 - p.step * 8, -30, -26, -40 - st * 0.6, -30 - p.step * 10); ctx.stroke();
  ctx.globalAlpha = 1;
  // 後臂
  // 前手位置先算好：雙手長兵器時後手要握到同一根桿上
  const a = lerp(1.32, -0.06, p.arm); // 手臂角度（弧度，0 為水平向前）
  const hx = 5 + Math.cos(a) * 25, hy = -68 + cr + Math.sin(a) * 25;
  const pole = o.weapon === 'staff' || o.weapon === 'spear';
  const b = lerp(2.05, -0.06, p.off);
  const ox = pole ? hx - Math.cos(p.aim) * 19 : -4 + Math.cos(b) * 24, oy = pole ? hy - Math.sin(p.aim) * 19 : -68 + cr + Math.sin(b) * 24;
  sleeve(ctx, C, -4, -71 + cr, ox, oy);
  rim(ctx, C, (c) => { c.moveTo(-4, -71 + cr); c.lineTo(ox, oy); }, 0.9);
  ctx.fillStyle = C.skin; ctx.beginPath(); ctx.arc(ox, oy, 2.4, 0, TAU); ctx.fill();
  if (p.kick > 0.02) leg(ctx, C, p.kick, cr);
  body(ctx, C, robe);
  // 襟與腰帶
  ctx.strokeStyle = rgba(C.washHex, 0.85); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(5, -74 + cr); ctx.quadraticCurveTo(1, -60, -4, -46); ctx.stroke();
  ctx.fillStyle = C.wash; ctx.fillRect(-11, -46, 19.5, 3.6);
  ctx.beginPath(); ctx.moveTo(-3, -43); ctx.lineTo(-6 - p.step * 3, -20); ctx.lineTo(-1.5, -21); ctx.closePath(); ctx.fill();
  if (fit) drawFront(ctx, C, p, fit, cr);
  // 頭、髮髻
  ctx.save();
  ctx.translate(1.5 + p.head * 3, -82 + cr); ctx.rotate(p.head * 0.35);
  ctx.fillStyle = C.fill; ctx.fillRect(-2.6, 2, 5, 7);
  ctx.fillStyle = C.skin; ctx.beginPath(); ctx.ellipse(1.2, -2, 6, 7.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = C.hair;
  ctx.beginPath(); ctx.moveTo(5.8, -6.4); ctx.quadraticCurveTo(3, -12.5, -3, -10.6); ctx.quadraticCurveTo(-9.5, -7, -7.4, 3); ctx.quadraticCurveTo(-6, 6, -3.6, 4); ctx.quadraticCurveTo(-3.4, -4.6, 5.8, -6.4); ctx.fill();
  if (female || o.longHair) { ctx.beginPath(); ctx.moveTo(-6.6, -4); ctx.bezierCurveTo(-15, 6, -11, 20, -14 - p.step * 5, 34); ctx.bezierCurveTo(-6, 24, -3, 14, -2.6, 3); ctx.fill(); }
  if (!fit || ['knot', 'crown', 'band', 'none'].includes(fit.hat)) { ctx.beginPath(); ctx.ellipse(-2.6, -12.6, 3.6, 3.2, 0, 0, TAU); ctx.fill(); }
  if (!fit || fit.hat === 'knot') { ctx.strokeStyle = C.gold; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-7.4, -12.2); ctx.lineTo(2.6, -13.4); ctx.stroke(); }
  if (fit) drawHead(ctx, C, p, fit, o.t || 0, female);
  ctx.restore();
  // 前臂與寬袖
  if (o.weapon) weapon(ctx, C, o.weapon, hx, hy, p.aim, o.t, o.out);
  if (o.trace) {
    const len = REACH[o.weapon] || 0;
    if (p.kick > 0.5) { const [x, y] = foot(p.kick, cr); o.trace(ctx, x * 0.6, y - 2, x + 6, y); } else if (len) o.trace(ctx, hx + Math.cos(p.aim) * len * 0.35, hy + Math.sin(p.aim) * len * 0.35, hx + Math.cos(p.aim) * len, hy + Math.sin(p.aim) * len);
  }
  sleeve(ctx, C, 3, -73 + cr, hx, hy);
  if (fit) drawCollar(ctx, C, p, fit, cr);
  ctx.fillStyle = C.skin; ctx.beginPath(); ctx.arc(hx, hy, 2.5, 0, TAU); ctx.fill();
  rim(ctx, C, (c) => { c.moveTo(-8.5, -74 + cr); c.bezierCurveTo(-14, -58 + cr, -9, -48, female ? -11 : -13, -36); c.bezierCurveTo(-17 - st * 0.4, -20, -22 - st, -8, -24 - st, 0); });
  ctx.restore();
}

function beast(ctx, C, p, o) {
  const st = p.step * 13, up = p.lean * 26, cr = p.crouch * 10;
  const leg = (x, dx, back) => body(ctx, back ? { ...C, light: C.dark, fill: C.dark } : C, (c) => {
    c.moveTo(x - 5, -30 + cr); c.quadraticCurveTo(x - 5 + dx * 0.4, -14, x - 3 + dx, -1.5); c.lineTo(x + 5 + dx, 0); c.quadraticCurveTo(x + 3 + dx * 0.6, -14, x + 6, -30 + cr); c.closePath();
  }, 60);
  leg(-23, -st, true); leg(24, st * 1.1, true);
  // 尾
  body(ctx, C, (c) => { c.moveTo(-31, -40 + cr); c.bezierCurveTo(-46, -44 - p.wing * 10, -56, -34 - p.wing * 14, -62, -22 - p.wing * 22); c.bezierCurveTo(-54, -24 - p.wing * 8, -44, -24, -30, -29 + cr); c.closePath(); }, 60);
  // 軀幹、頸、頭
  const hx = 42 + p.lean * 12, hy = -47 + cr - up + p.head * 8;
  const trunk = (c) => {
    c.moveTo(-32, -40 + cr); c.bezierCurveTo(-18, -52 + cr, 4, -50 + cr, 16, -52 + cr - up * 0.4);
    c.quadraticCurveTo(27, -58 + cr - up * 0.7, hx - 6, hy - 9);
    c.lineTo(hx - 5, hy - 19); c.lineTo(hx + 1, hy - 10); c.lineTo(hx + 4, hy - 17); c.lineTo(hx + 7, hy - 7);
    c.quadraticCurveTo(hx + 17, hy - 2, hx + 23, hy + 3); c.lineTo(hx + 20, hy + 7);
    c.lineTo(hx + 8, hy + 7 + p.arm * 2); c.quadraticCurveTo(hx - 4, hy + 13, 28, -30 + cr);
    c.bezierCurveTo(12, -21 + cr, -10, -24 + cr, -24, -24 + cr); c.quadraticCurveTo(-36, -28 + cr, -32, -40 + cr); c.closePath();
  };
  body(ctx, C, trunk, 66);
  // 背鬃
  ctx.strokeStyle = C.dark; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const x = -20 + i * 6.4; const y = -49 + cr - (i > 5 ? up * 0.4 : 0); ctx.beginPath(); ctx.moveTo(x, y + 3); ctx.lineTo(x - 5, y - 4 - p.arm * 3); ctx.stroke(); }
  leg(-19, -st * 0.7 + 3, false); leg(18, st * 1.3, false);
  // 下顎與眼
  if (p.arm > 0.4) { ctx.fillStyle = C.dark; ctx.beginPath(); ctx.moveTo(hx + 9, hy + 6); ctx.lineTo(hx + 19, hy + 12); ctx.lineTo(hx + 7, hy + 12); ctx.fill(); ctx.fillStyle = '#e9e4d2'; ctx.beginPath(); ctx.moveTo(hx + 16, hy + 6); ctx.lineTo(hx + 17.5, hy + 10); ctx.lineTo(hx + 19, hy + 6); ctx.fill(); }
  ctx.fillStyle = C.eye; ctx.beginPath(); ctx.ellipse(hx + 6.5, hy - 1.6, 1.9, 1.1, 0.3, 0, TAU); ctx.fill();
  rim(ctx, C, (c) => { c.moveTo(-32, -40 + cr); c.bezierCurveTo(-18, -52 + cr, 4, -50 + cr, 16, -52 + cr - up * 0.4); c.quadraticCurveTo(27, -58 + cr - up * 0.7, hx - 6, hy - 9); });
}

function bird(ctx, C, p) {
  const f = lerp(-0.5, 0.95, p.wing), y = -52 - p.lean * 10;
  const wing = (s, back) => body(ctx, back ? { ...C, light: C.dark, fill: C.dark } : C, (c) => {
    c.moveTo(-8, y); c.bezierCurveTo(-16, y - 34 * f, -30, y - 56 * f, -54 * s, y - 52 * f);
    c.lineTo(-44 * s, y - 38 * f); c.lineTo(-46 * s, y - 28 * f); c.lineTo(-33 * s, y - 20 * f); c.lineTo(-32 * s, y - 8 * f); c.quadraticCurveTo(-10, y + 8, 12, y + 2); c.closePath();
  }, 110);
  wing(0.8, true);
  body(ctx, C, (c) => { c.moveTo(-42, y + 10); c.quadraticCurveTo(-14, y - 6, 12, y - 8); c.quadraticCurveTo(24, y - 16, 33, y - 10); c.lineTo(43, y - 5); c.lineTo(33, y - 2); c.quadraticCurveTo(22, y + 12, 0, y + 12); c.lineTo(-38, y + 17); c.closePath(); }, 90);
  wing(1, false);
  ctx.strokeStyle = C.dark; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(4, y + 11); ctx.lineTo(10 + p.step * 8, y + 25); ctx.stroke();
  ctx.fillStyle = C.eye; ctx.beginPath(); ctx.arc(30, y - 8, 1.6, 0, TAU); ctx.fill();
}

function serpent(ctx, C, p) {
  const pts = [];
  const rise = 46 + p.lean * 16 - p.crouch * 12, reach = 20 + p.arm * 26;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = -56 + t * 72 + (t > 0.62 ? (t - 0.62) * 2.6 * (reach - 16) : 0);
    const y = t < 0.62 ? -5 - Math.abs(Math.sin(t * 13 + p.wing)) * 9 : -8 - Math.sin(((t - 0.62) / 0.38) * Math.PI * 0.5) * rise;
    pts.push([x, y, (t < 0.12 ? t / 0.12 : 1) * lerp(6, 8, t) * (t > 0.92 ? 1.25 : 1)]);
  }
  for (const [col, k] of [[C.dark, 1.18], [C.fill, 1]]) { ctx.fillStyle = col; for (const [x, y, r] of pts) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, TAU); ctx.fill(); } }
  ctx.strokeStyle = C.wash; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.4;
  for (let i = 4; i < 38; i += 2) { const [x, y, r] = pts[i]; ctx.beginPath(); ctx.arc(x, y, r * 0.75, 0.6, 2.3); ctx.stroke(); }
  ctx.globalAlpha = 1;
  const [hx, hy] = pts[40];
  body(ctx, C, (c) => { c.moveTo(hx - 9, hy - 7); c.quadraticCurveTo(hx + 6, hy - 14, hx + 20, hy - 1); c.lineTo(hx + 18, hy + 3); c.quadraticCurveTo(hx + 4, hy + 11, hx - 9, hy + 6); c.closePath(); }, 70);
  ctx.strokeStyle = '#d0584e'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx + 19, hy + 1); ctx.lineTo(hx + 28, hy + 3); ctx.moveTo(hx + 25, hy + 2.4); ctx.lineTo(hx + 29, hy - 0.5); ctx.stroke();
  ctx.fillStyle = C.eye; ctx.beginPath(); ctx.arc(hx + 8, hy - 4, 1.7, 0, TAU); ctx.fill();
}

function insect(ctx, C, p) {
  const y = -34 - p.lean * 8;
  ctx.strokeStyle = C.dark; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) for (const s of [0, 4]) { const x = i * 13 + 4 + s; ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x + i * 7 + 4, y - 4); ctx.lineTo(x + i * 14 + p.step * 6, 0); ctx.stroke(); }
  ctx.fillStyle = rgba(C.washHex, 0.35);
  for (const s of [-0.5, -0.95]) { ctx.save(); ctx.translate(0, y - 8); ctx.rotate(-s + p.wing * 0.5); ctx.beginPath(); ctx.ellipse(-24, 0, 26, 7, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  body(ctx, C, (c) => c.ellipse(-22, y, 21, 12.5, -0.12, 0, TAU), 60);
  ctx.strokeStyle = C.wash; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-14 - i * 7, y, 10 - i, -1.2, 1.2); ctx.stroke(); }
  body(ctx, C, (c) => c.ellipse(5, y - 2, 11, 9.5, 0, 0, TAU), 60);
  body(ctx, C, (c) => c.ellipse(20 + p.arm * 4, y - 1, 8, 7.5, 0, 0, TAU), 60);
  ctx.strokeStyle = C.dark; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(26, y - 5); ctx.quadraticCurveTo(38, y - 18, 44, y - 12); ctx.moveTo(26, y + 4); ctx.lineTo(35 + p.arm * 6, y + 8); ctx.stroke();
  ctx.fillStyle = C.eye; ctx.beginPath(); ctx.arc(23 + p.arm * 4, y - 3, 1.9, 0, TAU); ctx.fill();
}

function golem(ctx, C, p, o) {
  const cr = p.crouch * 8, st = p.step * 9;
  ctx.save(); ctx.transform(1, 0, -p.lean * 0.7, 1, 0, 0);
  const slab = (pts, k = C) => { body(ctx, k, (c) => { pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }); };
  slab([[-15, -44], [-19 - st, 0], [-6 - st, 0], [-3, -42]], { ...C, light: C.dark, fill: C.dark });
  slab([[3, -42], [5 + st, 0], [19 + st, 0], [14, -44]]);
  slab([[-24, -84 + cr], [-26, -66 + cr], [-16, -40], [16, -40], [25, -64 + cr], [23, -84 + cr], [8, -90 + cr], [-10, -90 + cr]]);
  slab([[-7, -104 + cr], [-9, -90 + cr], [9, -90 + cr], [9, -103 + cr], [1, -107 + cr]]);
  const a = lerp(1.35, 0.05, p.arm);
  const hx = 18 + Math.cos(a) * 32, hy = -78 + cr + Math.sin(a) * 32;
  slab([[14, -86 + cr], [27, -82 + cr], [hx + 7, hy - 5], [hx + 6, hy + 9], [hx - 7, hy + 8], [15, -66 + cr]]);
  // 符籙與眼光
  ctx.fillStyle = C.wash; ctx.globalAlpha = 0.9; ctx.fillRect(-4, -78 + cr, 8, 19); ctx.globalAlpha = 1;
  ctx.strokeStyle = C.dark; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -76 + cr); ctx.lineTo(0, -61 + cr); ctx.moveTo(-2.5, -72 + cr); ctx.lineTo(2.5, -70 + cr); ctx.moveTo(-2.5, -67 + cr); ctx.lineTo(2.5, -65 + cr); ctx.stroke();
  ctx.fillStyle = C.eye; ctx.fillRect(2, -99 + cr, 5, 2);
  rim(ctx, C, (c) => { c.moveTo(-10, -90 + cr); c.lineTo(-24, -84 + cr); c.lineTo(-26, -66 + cr); c.lineTo(-16, -40); });
  ctx.restore();
}

function spirit(ctx, C, p, o) {
  const t = o.t || 0;
  const sway = (k) => Math.sin(t * 0.0022 + k) * 3;
  ctx.save(); ctx.globalAlpha *= 0.86; ctx.transform(1, 0, -p.lean, 1, 0, 0);
  const glow = ctx.createRadialGradient(2, -58, 4, 2, -58, 52);
  glow.addColorStop(0, rgba(C.washHex, 0.5)); glow.addColorStop(1, rgba(C.washHex, 0));
  ctx.fillStyle = glow; ctx.fillRect(-54, -112, 110, 110);
  body(ctx, C, (c) => {
    c.moveTo(2, -100 + sway(0)); c.bezierCurveTo(20, -88, 24, -66, 18, -48);
    c.bezierCurveTo(16, -32, 24, -20, 12 + sway(1), -4); c.quadraticCurveTo(8, -18, 0 + sway(2), -1); c.quadraticCurveTo(-4, -20, -15 + sway(3), -7);
    c.bezierCurveTo(-20, -26, -12, -34, -17, -52); c.bezierCurveTo(-22, -72, -14, -90, 2, -100 + sway(0)); c.closePath();
  });
  body(ctx, C, (c) => { c.moveTo(10, -66); c.quadraticCurveTo(24 + p.arm * 18, -66 + (1 - p.arm) * 16, 32 + p.arm * 20, -56 + (1 - p.arm) * 22); c.quadraticCurveTo(20, -48, 8, -52); c.closePath(); });
  ctx.fillStyle = C.eye; for (const x of [1, 10]) { ctx.beginPath(); ctx.ellipse(x, -78, 2.4, 1.4, 0.2, 0, TAU); ctx.fill(); }
  ctx.restore();
}

const DRAW = { human, beast, bird, serpent, insect, golem, spirit };
// 各體型的相對高度（人形為 1），用來排版名牌與血條
export const HEIGHT = Object.freeze({ human: 1, beast: 0.72, bird: 1.02, serpent: 0.62, insect: 0.58, golem: 1.08, spirit: 1.02 });
export const RANK_SCALE = Object.freeze({ elite: 1.15, boss: 1.55 });

// 用色：墨色為底，靠一點淡彩與受光邊緣和背景分開
// lit：{ color, k } 附近最亮的光，把受光面與輪廓染上顏色
export function figureColors(P, wash, { hostile = false, flash = 0, lit = null } = {}) {
  const base = P.night ? '#1a2437' : '#18212c';
  const w = (c) => (flash ? mix(c, '#ffffff', flash) : c);
  const glow = (c, k) => (lit ? mix(c, lit.color, lit.k * k) : c);
  return {
    lit, fill: w(glow(base, 0.22)), dark: w(mix(base, '#04060b', 0.55)), light: w(glow(mix(base, wash, 0.42), 0.6)),
    wash: w(wash), washHex: wash, rim: rgba(w(glow(mix(wash, P.night ? '#bcd0f0' : '#fff3d6', 0.45), 0.85)), P.night ? 0.95 : 0.7),
    skin: w(glow(P.night ? '#c9b59c' : '#e2cbaa', 0.22)), hair: w('#0a0d14'), gold: w('#d9b56d'), steel: w(P.night ? '#c5d6ea' : '#e8eef2'),
    eye: hostile ? '#ff7a5c' : '#ffe3a0',
  };
}

// 物種與體型：名字說得出是哪種生物就照物種畫；歸在走獸裡的鬼物、骨衛、木人樁改用相稱的剪影
const kinds = new Map();
function kindOf(a) {
  const key = `${a.shape}|${a.name}`;
  let k = kinds.get(key);
  if (!k) {
    const odd = a.shape === 'beast' && !/獸/.test(a.name || '') ? (/鬼|魄|叉|魂/.test(a.name) ? spirit : /樁|骨衛|石靈|石魔|鱗衛|仙衛|血衛|芝仙|貓/.test(a.name) ? golem : null) : null;
    kinds.set(key, (k = { species: odd ? null : speciesOf(a), draw: odd || DRAW[a.shape] || human }));
  }
  return k;
}
export const heightOf = (a) => { if (!a || a.look) return null; const s = kindOf(a).species; return s ? SPECIES_HEIGHT[s] : a.shape === 'human' && a.name ? HAT_TOP(outfitOf(a)) : null; };
const HAT_TOP = (f) => (f.role === 'child' ? 0.82 : f.horn || ['crown', 'bamboo', 'helmet', 'official', 'pins'].includes(f.hat) ? 1.1 : 1.02);
// 平時不把兵器豎在臉前：劍刀垂在身後，長兵器拄地直立
const REST_AIM = { sword: 2.5, blade: 2.45, staff: -1.5, spear: -1.5 };

// 在 (x, y) 畫一個人物；size 為人形高度（像素），dir 1 朝右、-1 朝左
export function drawFigure(ctx, a, { x, y, size, dir = 1, pose = POSES.idle, colors, alpha = 1, rot = 0, t = 0, shadow = true, shade = null, trace = null }) {
  const s = (size / 100) * (RANK_SCALE[a.rank] || 1);
  if (shadow) {
    ctx.save();
    const near = 1 - Math.min(0.6, Math.max(0, pose.hop || 0)); // 跳得越高，影子越小越淡
    ctx.globalAlpha = 0.4 * alpha * near; ctx.fillStyle = '#04060b';
    const sh = shade || { dx: 0, len: 1 };
    ctx.beginPath(); ctx.ellipse(x + sh.dx * 16 * s, y + 1, 30 * s * near * sh.len * (a.shape === 'beast' ? 1.5 : 1), 5 * s * near, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  const spin = Math.cos((pose.turn || 0) * Math.PI); // 轉身以左右壓扁再翻面表現
  ctx.translate(x, y - (pose.hop || 0) * size); ctx.rotate(rot); ctx.scale(s * dir * (Math.abs(spin) < 0.18 ? 0.18 * (spin < 0 ? -1 : 1) : spin), s);
  const breathe = Math.sin(t * 0.0021 + (a.phase || 0)) * 0.012;
  ctx.scale(1, 1 + breathe);
  // 要角各有自己的手持物，手臂只在平常的範圍內擺動
  const special = LOOK[a.look];
  if (pose === POSES.idle && REST_AIM[a.weapon] != null) pose = { ...pose, aim: REST_AIM[a.weapon] };
  const p = special ? { ...pose, arm: Math.max(0, Math.min(1.2, pose.arm)) } : pose;
  const kind = special ? null : kindOf(a);
  const o = { name: a.name, fit: !special && kind.draw === human && a.name ? outfitOf(a) : null, trace, out: a.out, female: a.female, weapon: a.weapon, t: t + (a.phase || 0) * 500 };
  if (o.fit?.role === 'child') ctx.scale(0.74, 0.74);
  if (special) special(ctx, colors, p, o);
  else if (!kind.species || !drawCreature(ctx, colors, p, o, kind.species)) kind.draw(ctx, colors, p, o);
  ctx.restore();
}
