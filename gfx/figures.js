// 人物剪影：七種體型，姿態以參數表示，待機、出招、受擊之間可平滑過渡。
// 座標：原點在腳底、面向右、人形約 100 單位高。呼叫端負責平移、縮放與左右翻轉。
import { lerp, mix, rgba } from './util.js';

// 姿態參數：lean 前傾、arm 手臂角度（0 垂下、1 平舉向前）、step 步幅、crouch 蹲伏、wing 翅／尾、head 頭部俯仰
export const POSES = Object.freeze({
  idle: { lean: 0, arm: 0.12, step: 0.1, crouch: 0, wing: 0.3, head: 0 },
  attack: { lean: 0.24, arm: 1, step: 1, crouch: 0.1, wing: 1, head: 0.35 },
  hurt: { lean: -0.24, arm: 0.55, step: 0.45, crouch: 0.3, wing: 0.75, head: -0.4 },
});
export const poseMix = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], t)]));

const TAU = Math.PI * 2;

function body(ctx, C, path, h = 100) {
  const g = ctx.createLinearGradient(-20, -h, 14, 0);
  g.addColorStop(0, C.light); g.addColorStop(0.42, C.fill); g.addColorStop(1, C.dark);
  ctx.beginPath(); path(ctx); ctx.fillStyle = g; ctx.fill();
}
function rim(ctx, C, path, w = 1.3) {
  ctx.beginPath(); path(ctx); ctx.strokeStyle = C.rim; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke();
}

function weapon(ctx, C, kind, x, y, ang) {
  if (!kind || kind === 'unarmed') return;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.lineCap = 'round';
  if (kind === 'whip') {
    ctx.strokeStyle = C.steel; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(18, -16, 30, 14, 52, -4); ctx.stroke();
  } else if (kind === 'staff') {
    ctx.strokeStyle = C.steel; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(50, 0); ctx.stroke();
  } else {
    const blade = kind === 'blade';
    ctx.fillStyle = C.gold; ctx.fillRect(-8, -1.3, 9, 2.6); ctx.fillRect(0, -3.6, 1.8, 7.2);
    ctx.fillStyle = C.steel;
    ctx.beginPath(); ctx.moveTo(2, -1.7);
    if (blade) { ctx.quadraticCurveTo(28, -6.5, 46, -9); ctx.quadraticCurveTo(38, 3, 2, 2.2); } else { ctx.lineTo(48, -1); ctx.lineTo(53, 0); ctx.lineTo(48, 1); ctx.lineTo(2, 1.7); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function human(ctx, C, p, o) {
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
  // 飄帶
  ctx.strokeStyle = C.wash; ctx.globalAlpha = 0.75; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7, -42); ctx.bezierCurveTo(-22, -40 - p.step * 8, -30, -26, -40 - st * 0.6, -30 - p.step * 10); ctx.stroke();
  ctx.globalAlpha = 1;
  // 後臂
  body(ctx, C, (c) => { c.moveTo(-5, -71 + cr); c.quadraticCurveTo(-19, -58, -18 - p.arm * 8, -42 + p.arm * -10); c.quadraticCurveTo(-10, -40, -3, -52); c.closePath(); });
  body(ctx, C, robe);
  // 襟與腰帶
  ctx.strokeStyle = rgba(C.washHex, 0.85); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(5, -74 + cr); ctx.quadraticCurveTo(1, -60, -4, -46); ctx.stroke();
  ctx.fillStyle = C.wash; ctx.fillRect(-11, -46, 19.5, 3.6);
  ctx.beginPath(); ctx.moveTo(-3, -43); ctx.lineTo(-6 - p.step * 3, -20); ctx.lineTo(-1.5, -21); ctx.closePath(); ctx.fill();
  // 頭、髮髻
  ctx.save();
  ctx.translate(1.5 + p.head * 3, -82 + cr); ctx.rotate(p.head * 0.35);
  ctx.fillStyle = C.fill; ctx.fillRect(-2.6, 2, 5, 7);
  ctx.fillStyle = C.skin; ctx.beginPath(); ctx.ellipse(1.2, -2, 6, 7.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = C.hair;
  ctx.beginPath(); ctx.moveTo(5.8, -6.4); ctx.quadraticCurveTo(3, -12.5, -3, -10.6); ctx.quadraticCurveTo(-9.5, -7, -7.4, 3); ctx.quadraticCurveTo(-6, 6, -3.6, 4); ctx.quadraticCurveTo(-3.4, -4.6, 5.8, -6.4); ctx.fill();
  if (female || o.longHair) { ctx.beginPath(); ctx.moveTo(-6.6, -4); ctx.bezierCurveTo(-15, 6, -11, 20, -14 - p.step * 5, 34); ctx.bezierCurveTo(-6, 24, -3, 14, -2.6, 3); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(-2.6, -12.6, 3.6, 3.2, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-7.4, -12.2); ctx.lineTo(2.6, -13.4); ctx.stroke();
  ctx.restore();
  // 前臂與寬袖
  const a = lerp(1.32, -0.06, p.arm); // 手臂角度（弧度，0 為水平向前）
  const hx = 5 + Math.cos(a) * 25, hy = -68 + cr + Math.sin(a) * 25;
  const nx = -Math.sin(a), ny = Math.cos(a);
  if (o.weapon) weapon(ctx, C, o.weapon, hx, hy, lerp(-1.95, -0.1, p.arm));
  body(ctx, C, (c) => {
    c.moveTo(3, -73 + cr); c.lineTo(hx + nx * -2, hy + ny * -2);
    c.quadraticCurveTo(hx + nx * 9, hy + ny * 9, hx - Math.cos(a) * 7 + nx * 14, hy - Math.sin(a) * 7 + ny * 14);
    c.quadraticCurveTo(4 + nx * 8, -60 + cr, -1, -62 + cr); c.closePath();
  });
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
export const RANK_SCALE = Object.freeze({ elite: 1.15, boss: 1.4 });

// 用色：墨色為底，靠一點淡彩與受光邊緣和背景分開
export function figureColors(P, wash, { hostile = false, flash = 0 } = {}) {
  const base = P.night ? '#1a2437' : '#18212c';
  const w = (c) => (flash ? mix(c, '#ffffff', flash) : c);
  return {
    fill: w(base), dark: w(mix(base, '#04060b', 0.55)), light: w(mix(base, wash, 0.42)),
    wash: w(wash), washHex: wash, rim: rgba(w(mix(wash, P.night ? '#bcd0f0' : '#fff3d6', 0.45)), P.night ? 0.95 : 0.7),
    skin: w(P.night ? '#c9b59c' : '#e2cbaa'), hair: w('#0a0d14'), gold: w('#d9b56d'), steel: w(P.night ? '#c5d6ea' : '#e8eef2'),
    eye: hostile ? '#ff7a5c' : '#ffe3a0',
  };
}

// 在 (x, y) 畫一個人物；size 為人形高度（像素），dir 1 朝右、-1 朝左
export function drawFigure(ctx, a, { x, y, size, dir = 1, pose = POSES.idle, colors, alpha = 1, rot = 0, t = 0, shadow = true }) {
  const s = (size / 100) * (RANK_SCALE[a.rank] || 1);
  if (shadow) {
    ctx.save();
    ctx.globalAlpha = 0.4 * alpha; ctx.fillStyle = '#04060b';
    ctx.beginPath(); ctx.ellipse(x, y + 1, 30 * s * (a.shape === 'beast' ? 1.5 : 1), 5 * s, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s * dir, s);
  const breathe = Math.sin(t * 0.0021 + (a.phase || 0)) * 0.012;
  ctx.scale(1, 1 + breathe);
  (DRAW[a.shape] || human)(ctx, colors, pose, { female: a.female, weapon: a.weapon, t: t + (a.phase || 0) * 500 });
  ctx.restore();
}
