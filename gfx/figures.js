// 人物剪影：七種體型，姿態以參數表示，待機、出招、受擊之間可平滑過渡。
// 座標：原點在腳底、面向右、人形約 100 單位高。呼叫端負責平移、縮放與左右翻轉。
import { lerp, mix, rgba } from './util.js';
import { body, rim } from './brush.js';
import { drawXian, GESTURES } from './figures-xian.js';
import { attireOf } from './attire.js';
import { atelierOn, boxOf, show } from './finish.js';
import { REACH } from './brush.js';
import { ARM } from './figures-xian.js';
import { drawCreature, speciesOf, SPECIES_HEIGHT } from './creatures.js';
import { outfitOf } from './wardrobe.js';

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

const human = null; // 人形由 figures-xian.js 畫
const DRAW = { human, beast, bird, serpent, insect, golem, spirit };
// 各體型的相對高度（人形為 1），用來排版名牌與血條
export const HEIGHT = Object.freeze({ human: 1, beast: 0.72, bird: 1.02, serpent: 0.62, insect: 0.58, golem: 1.08, spirit: 1.02 });
export const RANK_SCALE = Object.freeze({ elite: 1.15, boss: 1.55 });

// 用色：墨色為底，靠一點淡彩與受光邊緣和背景分開
// lit：{ color, k } 附近最亮的光，把受光面與輪廓染上顏色
export function figureColors(P, wash, { hostile = false, flash = 0, lit = null, spark = 0 } = {}) {
  const base = P.night ? '#1a2437' : '#18212c';
  const w = (c) => (flash ? mix(c, '#ffffff', flash) : c);
  const glow = (c, k) => (lit ? mix(c, lit.color, lit.k * k) : c);
  return {
    lit, light2: { amb: P.night ? '#16264e' : (P.low || '#dfe6e6'), ambA: P.night ? 0.13 : 0.03, foot: P.night ? 0.5 : 0.36, lit, flash, spark, rim: lit && lit.k > 0.3 ? mix(lit.color, '#ffffff', 0.35) : P.night ? '#a8c8ff' : '#fff2cf', rimA: P.night ? 0.8 : 0.7 }, fill: w(glow(base, 0.22)), dark: w(mix(base, '#04060b', 0.55)), light: w(glow(mix(base, wash, 0.42), 0.6)),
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
    kinds.set(key, (k = { species: odd ? null : speciesOf(a), human: !odd && !DRAW[a.shape], draw: odd || DRAW[a.shape] }));
  }
  return k;
}
export const heightOf = (a) => { if (!a || a.look) return null; const k = kindOf(a); return k.species ? SPECIES_HEIGHT[k.species] : k.human && a.name ? HAT_TOP(outfitOf(a)) : null; };
const HAT_TOP = (f) => (f.role === 'child' ? 0.86 : f.role === 'demon' || ['crown', 'bamboo', 'helmet', 'official', 'pins'].includes(f.hat) ? 1.1 : 1.04);
// 平時不把兵器豎在臉前：劍刀垂在身後，長兵器拄地直立
const REST_AIM = { sword: 2.5, blade: 2.45, staff: -1.5, spear: -1.5 };

// 兵器尖端（或踢出的腳）這一刻的位置，交給殘影
function trail(ctx, p, weapon, trace) {
  ctx.save(); ctx.transform(1, 0, -p.lean * 0.9, 1, 0, 0);
  const len = REACH[weapon] || 0, cr = p.crouch * 9, a = lerp(1.32, -0.06, p.arm), hx = ARM.x + Math.cos(a) * ARM.len, hy = ARM.y + cr + Math.sin(a) * ARM.len, cx = Math.cos(p.aim), sy = Math.sin(p.aim);
  if (p.kick > 0.5) { const b = lerp(1.35, -0.22, p.kick), x = 2 + Math.cos(b) * 46, y = -46 + cr + Math.sin(b) * 46; trace(ctx, x * 0.6, y - 2, x + 6, y); } else if (len) trace(ctx, hx + cx * len * 0.35, hy + sy * len * 0.35, hx + cx * len, hy + sy * len);
  ctx.restore();
}
// 由一份可傳遞的描述得到畫法；主畫面與背景執行緒共用
export function painter({ a, C, pose, o }) {
  const kind = kindOf(a);
  if (kind.human || a.look) { const A = attireOf(a); return (x, t) => drawXian(x, A, pose, { ...o, t }); }
  return (x, t) => { if (!kind.species || !drawCreature(x, C, pose, { ...o, t }, kind.species)) kind.draw(x, C, pose, { ...o, t }); };
}
// 線上版由原畫接手所有人物：登入頁、頭像、立繪、首領登場、儀式都經過這裡。
// skin 回傳 true 已畫好、'wait' 圖還在路上（先留白）、false 沒有原畫。原畫層啟動前 FANREN_PAINTED 為真，也先留白。
let skin = null;
export const setSkin = (f) => { skin = f; };
// 在 (x, y) 畫一個人物；size 為人形高度（像素），dir 1 朝右、-1 朝左
export function drawFigure(ctx, a, opt) {
  const r = skin ? skin(ctx, a, opt) : globalThis.FANREN_PAINTED ? 'wait' : false;
  if (r) return r;
  if (globalThis.FANREN_PAINTED) globalThis.FANREN_PAINTED.ink = (globalThis.FANREN_PAINTED.ink || 0) + 1; // 線上版應該永遠是 0，測試會查
  drawInk(ctx, a, opt); return false;
}
function drawInk(ctx, a, { x, y, size, dir = 1, pose = POSES.idle, colors, alpha = 1, rot = 0, t = 0, shadow = true, shade = null, max = 0, trace = null, loop = true, sync = false, gesture = null, view = null }) {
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
  const standing = pose === POSES.idle; // 平時站著：用各人自己的站姿
  if (pose === POSES.idle && REST_AIM[a.weapon] != null) pose = { ...pose, aim: REST_AIM[a.weapon] };
  const T = t + (a.phase || 0) * 500, kind = kindOf(a), human = kind.human || !!a.look, face = dir * (spin < 0 ? -1 : 1);
  const L = { ...colors.light2, side: shade && shade.dx > 0 ? -1 : 1 }, m = ctx.getTransform(), px = Math.hypot(m.c, m.d), hq = px >= 1.1;
  const A = human ? attireOf(a) : null, o = { name: a.name, out: a.out, female: a.female, weapon: a.weapon, u: px, hostile: a.hostile };
  const stance = !A || !(standing || gesture) ? '' : gesture || (['staff', 'spear'].includes(a.weapon) && !A.prop ? 'staff' : A.gesture || 'aloof');
  if (stance) o.gesture = GESTURES[stance];
  if (A && A.headScale > 1.1) ctx.scale(0.74, 0.74);
  if (trace && human) trail(ctx, pose, a.weapon, trace);
  if (!human) ctx.scale(1, 1 + Math.sin(T * 0.0019635) * 0.014); // 走獸的呼吸；人物的呼吸畫在胸口
  // 姿態裡的離地與轉身由外層處理，不必分開存
  const { hop, turn, go, fade, ...body } = pose;
  const job = { a: { shape: a.shape, name: a.name, look: a.look, female: a.female, tier: a.tier, kind: a.kind, rank: a.rank }, C: human ? null : { ...colors, lit: null, light2: null }, pose, o };
  show(ctx, L, { id: `${human ? A.id : `${a.shape}|${a.name}|${colors.washHex}`}|${a.weapon || ''}|${a.out ? 1 : 0}|${a.female ? 1 : 0}|${stance}`, who: human ? A.id : `${a.shape}|${a.name}`, ref: a.ref || a.name, max, pose: body, t: T, loop, sync, dir: face, box: view || boxOf(pose), hq, job }, painter(job));
  ctx.restore();
}
