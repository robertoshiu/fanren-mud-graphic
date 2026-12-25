// 生物圖鑑：依名字認出物種，各畫各的樣子。座標規則同 figures.js（腳底為原點、面向右、人形約 100 單位高）。
// 姿態參數沿用 figures.js 的 POSES，因此撲、咬、甩尾、俯衝等招式直接適用。
import { lerp, mix, rgba } from './util.js';
import { body, rim } from './brush.js';

const TAU = Math.PI * 2;
const { sin, cos, max, abs, PI } = Math;

// 名字 → 物種；依序比對，專指的排前面
const RULES = [
  ['rabbit', /兔/], ['ape', /猿|猴|山魈|狒/], ['cat', /虎|豹|獅|猊|犼|金睛/], ['bear', /熊/], ['fox', /狐|九尾/], ['boar', /豬/], ['ox', /牛|犀|金角/], ['elephant', /象/],
  ['rodent', /鼠|鼬/], ['lizard', /蜥|鱷/], ['turtle', /龜|鱉|玄武/], ['toad', /蟾|蛙/], ['kirin', /麒麟|玉麟|仙獸|劫雲/],
  ['whale', /鯨|鯤|吞舟/], ['fish', /魚|鯊|鯉|鰭/], ['squid', /章|水母/], ['clam', /蚌/],
  ['bat', /蝠/], ['crane', /鶴|鷺/], ['phoenix', /鳳|鸞|孔雀|朱雀|火雀/], ['raptor', /鷹|雕|鵬|鷲|鳶|梟|雷公|禽|羽妖|羽衛/], ['crow', /鴉|雀|鳥/],
  ['centipede', /蜈|蚣/], ['dragon', /蛟|龍/], ['spider', /蛛/], ['scorpion', /蠍/], ['crab', /蟹/], ['moth', /蝶|蛾|蟬|螟/], ['beetle', /蟲|蟻|蝗|蚯/],
  ['wolf', /狼|犬/],
];
const FALLBACK = { beast: 'wolf', bird: 'raptor', serpent: null, insect: null };
export function speciesOf(a) {
  if (!a || a.look || a.shape === 'human' || a.shape === 'golem') return null;
  const hit = RULES.find(([, re]) => re.test(a.name || ''))?.[0];
  // 「魂」「影」「靈」等靈體仍用靈體剪影，除非名字明說是哪種生物
  return hit || FALLBACK[a.shape] || null;
}

// 毛色：名字裡的顏色字；沒有就用物種的本色
const COATS = [[/赤|火|炎|朱|紅|焰/, '#b8492f'], [/血/, '#8f2632'], [/金/, '#c99a3c'], [/銀|霜|雪|白|月/, '#c9d3de'], [/冰|寒/, '#8dbbd6'], [/雷|紫|電/, '#7d63b8'], [/青|碧|翠|木|藤|竹/, '#4f8f6a'], [/黑|墨|玄|影|陰|冥|煞|魔/, '#3a3550'], [/灰|石|岩|礦|鐵/, '#7d8288'], [/黃|土|沙|砂|荒/, '#a8834d'], [/星|虛空|晶|時/, '#5d74b8']];
const NATURAL = { rabbit: '#a99a88', ape: '#6d5138', cat: '#b98139', bear: '#5a4232', fox: '#b8683a', boar: '#5b4a40', ox: '#5f5148', elephant: '#7b7c80', rodent: '#7a6a5a', lizard: '#66774a', turtle: '#55705a', toad: '#6d7f46', kirin: '#b99b4a', whale: '#46607f', fish: '#5c86a0', squid: '#94566a', clam: '#8a93a4', bat: '#4b3b52', crane: '#dfe4e8', phoenix: '#d0603a', raptor: '#6b5236', crow: '#2f3140', centipede: '#7d3a2c', dragon: '#3f7f78', spider: '#46394d', scorpion: '#6e4630', crab: '#a5533a', moth: '#8f83b8', beetle: '#4f5b3f', wolf: '#6e7178' };
export const coatOf = (name, species) => { const own = NATURAL[species] || '#6e7178', dye = COATS.find(([re]) => re.test(name || ''))?.[1]; return dye ? mix(own, dye, 0.62) : own; };

// 站立時的相對高度（人形為 1），排名牌用
export const SPECIES_HEIGHT = { rabbit: 0.42, ape: 0.82, cat: 0.72, bear: 0.86, fox: 0.7, boar: 0.62, ox: 0.86, elephant: 1.12, rodent: 0.38, lizard: 0.44, turtle: 0.54, toad: 0.5, kirin: 0.98, whale: 0.98, fish: 0.74, squid: 0.88, clam: 0.46, bat: 0.96, crane: 0.98, phoenix: 1.05, raptor: 0.98, crow: 0.72, centipede: 0.74, dragon: 1.02, spider: 0.6, scorpion: 0.68, crab: 0.5, moth: 0.88, beetle: 0.5, wolf: 0.74 };

const lit = (C, v, k) => (C.lit ? mix(v, C.lit.color, C.lit.k * k) : v);
const coat = (C, c) => ({ ...C, light: lit(C, mix(c, '#ffffff', 0.12), 0.58), fill: lit(C, mix(C.fill, c, 0.68), 0.24), dark: mix(C.dark, c, 0.3) });
const dim = (C) => ({ ...C, light: C.dark, fill: C.dark });
const eye = (ctx, C, x, y, r = 1.8) => { ctx.fillStyle = C.eye; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.72, 0.2, 0, TAU); ctx.fill(); };
const blob = (ctx, C, x, y, rx, ry, rot = 0, h = 70) => body(ctx, C, (c) => c.ellipse(x, y, rx, ry, rot, 0, TAU), h);
const hair = (ctx, color, w, pts) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((q, i) => (i ? (q.length === 4 ? ctx.quadraticCurveTo(...q) : q.length === 6 ? ctx.bezierCurveTo(...q) : ctx.lineTo(...q)) : ctx.moveTo(...q))); ctx.stroke(); };
const tri = (ctx, color, pts) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };

// ── 四足獸骨架 ──
// len 身長、h 背高、deep 胸深、leg 腿粗、neck 頸長、rise 抬頭、skull 頭大小、muz 吻長、ear 耳形、tail 尾形
function quad(ctx, C, p, k, o) {
  const L = k.len / 2, cr = p.crouch * k.h * 0.2, st = p.step * k.len * 0.17, up = p.lean * k.len * 0.32, t = o.t || 0;
  const y = -k.h + cr, bob = sin(t * 0.0025) * 0.8;
  const leg = (x, dx, K, front) => body(ctx, K, (c) => {
    const w = k.leg, top = y + k.deep * 0.55, kx = x + dx * 0.35 + (front ? w * 0.3 : -w * 0.7), ky = top * 0.46;
    c.moveTo(x - w * 1.25, top); c.quadraticCurveTo(kx - w * 0.9, ky, x + dx - w * 0.55, -2.4); c.lineTo(x + dx - w * 0.6, 0); c.lineTo(x + dx + w * 1.25, 0); c.lineTo(x + dx + w * 0.55, -3.4);
    c.quadraticCurveTo(kx + w * 0.95, ky, x + w * 1.35, top); c.closePath();
  }, k.h);
  // 尾在最後面
  const tx = -L + 2, ty = y + k.deep * 0.2, wag = p.wing * 12 + sin(t * 0.004) * 2;
  if (k.tail === 'bush') for (let i = 0; i < (k.tails || 1); i++) { const a = k.tails ? (i - (k.tails - 1) / 2) * 13 : 0; body(ctx, i % 2 ? dim(C) : C, (c) => { c.moveTo(tx + 4, ty); c.bezierCurveTo(tx - 14, ty - 10 - wag - a, tx - 30, ty - 6 - wag - a * 1.6, tx - 34 - abs(a) * 0.2, ty + 2 - wag * 1.4 - a * 2); c.bezierCurveTo(tx - 26, ty + 13 - wag * 0.5 - a, tx - 12, ty + 13, tx + 4, ty + 9); c.closePath(); }, k.h); if (k.tip) blob(ctx, { ...C, light: '#efe6d8', fill: '#d9cbb8', dark: '#a3947f' }, tx - 31 - abs(a) * 0.2, ty + 3 - wag * 1.3 - a * 1.9, 4.6, 4.2); }
  else if (k.tail === 'long') hair(ctx, C.fill, k.leg * 0.55, [[tx + 3, ty + 3], [tx - 16, ty + 8 - wag * 0.4, tx - 24, ty - 6 - wag, tx - 33, ty - 14 - wag]]);
  else if (k.tail === 'thin') hair(ctx, C.fill, 1.8, [[tx + 3, ty + 5], [tx - 10, ty + 14, tx - 22, ty + 8 - wag * 0.4, tx - 34, ty + 13 - wag * 0.5]]);
  else if (k.tail === 'scale') body(ctx, C, (c) => { c.moveTo(tx + 8, ty - 2); c.quadraticCurveTo(tx - 22, ty + 3 - wag * 0.3, tx - 46, ty + k.deep * 0.75 - wag); c.quadraticCurveTo(tx - 20, ty + k.deep, tx + 8, ty + k.deep * 0.85); c.closePath(); }, k.h);
  else if (k.tail === 'short') blob(ctx, C, tx - 1, ty, k.leg * 0.7, k.leg * 0.7);
  leg(-L * 0.62, -st, dim(C)); leg(L * 0.72, st * 1.1, dim(C), true);
  // 軀幹
  const hump = k.hump || 0, hx = L + k.neck * 0.7 + p.lean * k.len * 0.14, hy = y - k.rise - up + p.head * k.skull * 0.8 + bob;
  const back = (c) => { c.moveTo(-L, y + k.deep * 0.35); c.bezierCurveTo(-L * 0.9, y - 2, -L * 0.2, y + 2 - hump * 0.3, L * 0.45, y - 1 - hump - up * 0.4); c.quadraticCurveTo(L * 0.85, y - hump * 0.7 - up * 0.7, hx - k.skull * 0.4, hy - k.skull * 0.72); };
  body(ctx, C, (c) => { back(c); c.lineTo(hx + k.skull * 0.2, hy + k.skull * 0.7); c.quadraticCurveTo(L * 1.05, y + k.deep * 0.75, L * 0.62, y + k.deep); c.bezierCurveTo(L * 0.1, y + k.deep * 0.92, -L * 0.4, y + k.deep * 0.72, -L * 0.7, y + k.deep * 0.85); c.quadraticCurveTo(-L * 1.12, y + k.deep * 0.8, -L, y + k.deep * 0.35); c.closePath(); }, k.h);
  // 紋路
  if (k.stripes) for (let i = 0; i < 6; i++) { const x = lerp(-L * 0.8, L * 0.5, i / 5); hair(ctx, rgba('#120c0a', 0.62), 2.2, [[x, y + 1 - hump * (i / 7)], [x - 3, y + k.deep * 0.3, x + 1, y + k.deep * 0.52]]); }
  if (k.spots) for (let i = 0; i < 11; i++) { ctx.strokeStyle = rgba('#120c0a', 0.6); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(lerp(-L * 0.85, L * 0.7, (i * 0.37) % 1), y + k.deep * (0.18 + ((i * 0.61) % 1) * 0.42), 1.9, 0.4, 5.4); ctx.stroke(); }
  if (k.bristle) for (let i = 0; i < 10; i++) { const x = lerp(-L * 0.6, L * 0.85, i / 9); hair(ctx, C.dark, 1.5, [[x, y + 1 - hump * (i / 10) - up * (i / 14)], [x - 4, y - 5 - p.arm * 3 - hump * (i / 10) - up * (i / 14)]]); }
  if (k.scales) for (let i = 0; i < 9; i++) { ctx.strokeStyle = rgba(mix(C.washHex, '#ffffff', 0.4), 0.45); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(lerp(-L * 0.8, L * 0.7, i / 8), y + k.deep * (i % 2 ? 0.32 : 0.5), 4, 0.4, 2.7); ctx.stroke(); }
  leg(-L * 0.78, -st * 0.7 + 3, C); leg(L * 0.56, st * 1.25, C, true);
  // 鬃毛在頭後
  if (k.mane) { const m = coat(C, k.mane); for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.52; blob(ctx, m, hx - k.skull * 0.35 + cos(a) * k.skull * 0.85, hy + sin(a) * k.skull * 0.95, k.skull * 0.52, k.skull * 0.34, a, k.h * 1.2); } }
  // 頭
  const s = k.skull, jaw = max(0, p.arm - 0.3) * s * 0.42;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(p.head * 0.35);
  const earAt = (ex, ey, K) => { if (k.ear === 'point') body(ctx, K, (c) => { c.moveTo(ex - s * 0.3, ey + s * 0.25); c.lineTo(ex - s * 0.12, ey - s * 0.72); c.lineTo(ex + s * 0.28, ey + s * 0.12); c.closePath(); }); else if (k.ear === 'round') blob(ctx, K, ex, ey, s * 0.3, s * 0.3); else if (k.ear === 'long') blob(ctx, K, ex - s * 0.5, ey - s * 0.62 + p.lean * 3, s * 0.2, s * 0.95, -0.55 - p.lean * 0.6); else if (k.ear === 'flap') blob(ctx, K, ex - s * 0.55, ey + s * 0.75, s * 0.62, s * 0.86, 0.15 + sin(t * 0.002) * 0.08); };
  if (k.ear !== 'flap') earAt(-s * 0.1, -s * 0.72, dim(C));
  if (k.horn === 'back') for (const [d, K] of [[2, C.dark], [0, C.gold]]) hair(ctx, K, 2.6, [[-s * 0.1 + d, -s * 0.7], [-s * 0.7 + d, -s * 1.3, -s * 0.5 + d, -s * 1.9]]);
  blob(ctx, C, 0, 0, s, s * 0.86, 0, s * 3);
  body(ctx, C, (c) => { c.moveTo(s * 0.2, -s * 0.55); c.quadraticCurveTo(s * 0.7 + k.muz * 0.6, -s * 0.42, s * 0.75 + k.muz, -s * 0.02 + (k.droop || 0)); c.lineTo(s * 0.68 + k.muz, s * 0.24 + (k.droop || 0)); c.lineTo(s * 0.1, s * 0.62); c.closePath(); }, s * 3);
  body(ctx, dim(C), (c) => { c.moveTo(s * 0.1, s * 0.5); c.lineTo(s * 0.6 + k.muz * 0.85, s * 0.3 + jaw + (k.droop || 0)); c.lineTo(s * 0.5 + k.muz * 0.6, s * 0.5 + jaw + (k.droop || 0)); c.lineTo(-s * 0.1, s * 0.78); c.closePath(); }, s * 3);
  if (jaw > 1) for (const x of [0.35, 0.62]) tri(ctx, '#f1ead8', [[s * x + k.muz * 0.6, s * 0.2], [s * x + k.muz * 0.6 + 2, s * 0.2], [s * x + k.muz * 0.6 + 1, s * 0.2 + 3 + jaw * 0.3]]);
  if (k.tusk) hair(ctx, '#efe6cf', k.tusk, [[s * 0.55 + k.muz * 0.5, s * 0.36], [s * 0.95 + k.muz * 0.8, s * 0.5, s * 1.05 + k.muz * 0.9, -s * 0.12]]);
  if (k.horn === 'nose') tri(ctx, '#e4d9bf', [[s * 0.5 + k.muz * 0.6, -s * 0.36], [s * 0.72 + k.muz * 0.95, -s * 1.15], [s * 0.7 + k.muz * 0.85, -s * 0.14]]);
  if (k.horn === 'side') for (const d of [-0.25, 0.15]) hair(ctx, '#d8ccb0', 3.2, [[s * d, -s * 0.7], [s * (d + 0.35), -s * 1.35, s * (d + 1), -s * 1.35]]);
  if (k.trunk) { const c0 = [[s * 0.75, -s * 0.05], [s * 1.7 + p.arm * 9, s * 0.4 - p.arm * 8, s * 1.0 + p.arm * 6, s * 1.6 - p.arm * 13, s * 1.75 + p.arm * 9, s * 2.0 - p.arm * 22]]; hair(ctx, C.dark, 9.6, c0); hair(ctx, C.fill, 7.6, c0); }
  if (k.ear === 'flap' || k.ear !== 'none') earAt(k.ear === 'flap' ? 0 : -s * 0.42, k.ear === 'flap' ? -s * 0.5 : -s * 0.62, C);
  tri(ctx, '#0d0a0c', [[s * 0.66 + k.muz, -s * 0.1 + (k.droop || 0)], [s * 0.82 + k.muz, -s * 0.02 + (k.droop || 0)], [s * 0.68 + k.muz, s * 0.12 + (k.droop || 0)]]);
  if (k.brow) hair(ctx, rgba('#120c0a', 0.6), 1.3, [[-s * 0.2, -s * 0.62], [s * 0.1, -s * 0.44]]);
  eye(ctx, C, s * 0.36, -s * 0.2, s * 0.16);
  ctx.restore();
  rim(ctx, C, back);
}
const Q = {
  wolf: { len: 66, h: 46, deep: 23, leg: 5, neck: 15, rise: 12, skull: 10, muz: 9, ear: 'point', tail: 'bush', bristle: true },
  fox: { len: 54, h: 36, deep: 16, leg: 3.8, neck: 13, rise: 10, skull: 9, muz: 8, ear: 'point', tail: 'bush', tip: true },
  cat: { len: 76, h: 47, deep: 24, leg: 6.6, neck: 13, rise: 8, skull: 13, muz: 3, ear: 'round', tail: 'long', stripes: true, brow: true },
  bear: { len: 74, h: 60, deep: 36, leg: 8.6, neck: 12, rise: 3, skull: 14, muz: 6, ear: 'round', tail: 'short', hump: 6 },
  boar: { len: 66, h: 45, deep: 29, leg: 5, neck: 10, rise: -5, skull: 13, muz: 11, ear: 'point', tail: 'thin', bristle: true, tusk: 2.6, droop: 3, hump: 5 },
  ox: { len: 86, h: 62, deep: 36, leg: 7, neck: 14, rise: 1, skull: 14, muz: 9, ear: 'round', tail: 'thin', horn: 'side', hump: 7, droop: 4 },
  elephant: { len: 82, h: 78, deep: 52, leg: 11, neck: 12, rise: 0, skull: 21, muz: 0, ear: 'flap', tail: 'thin', trunk: true, tusk: 4, hump: 3 },
  rodent: { len: 40, h: 23, deep: 15, leg: 2.8, neck: 7, rise: 1, skull: 8, muz: 6, ear: 'round', tail: 'thin' },
  lizard: { len: 72, h: 23, deep: 15, leg: 5, neck: 14, rise: 1, skull: 9, muz: 15, ear: 'none', tail: 'scale', scales: true },
  kirin: { len: 70, h: 60, deep: 25, leg: 5, neck: 20, rise: 22, skull: 11, muz: 9, ear: 'point', tail: 'bush', mane: '#e3b85c', horn: 'back', scales: true },
};

const DRAW = {
  // 兔：長耳、圓臀、短尾
  rabbit(ctx, C, p, o) {
    const cr = p.crouch * 5, st = p.step * 7, y = -17 + cr, tw = sin((o.t || 0) * 0.006) * 0.06;
    blob(ctx, { ...C, light: '#f4efe6', fill: '#ddd4c6', dark: '#a89c8c' }, -19, y + 1, 5, 4.6);
    blob(ctx, dim(C), -9 - st * 0.4, -4, 10, 3.6, 0.1); blob(ctx, C, -7, y, 15, 13); blob(ctx, C, 8, y - 1, 11, 9.5);
    blob(ctx, C, -9 - st * 0.7, -7, 8.6, 6.4, -0.5); blob(ctx, C, -4 - st * 0.8, -2.2, 8, 2.6); blob(ctx, C, 13 + st, -5, 2.8, 6, -0.3);
    const hx = 18 + p.lean * 6, hy = y - 11 + p.head * 5;
    for (const [d, K] of [[-3, dim(C)], [1, C]]) { ctx.save(); ctx.translate(hx + d - 1, hy - 5); ctx.rotate(-0.28 - p.lean * 0.9 + d * 0.05 + tw); blob(ctx, K, 0, -10, 2.9, 11); if (K === C) blob(ctx, { ...C, light: '#e6b3a8', fill: '#c98f86', dark: '#a0655f' }, 0.4, -9.5, 1.4, 8); ctx.restore(); }
    blob(ctx, C, hx, hy, 8.2, 7); blob(ctx, C, hx + 6, hy + 2, 4, 3.4); eye(ctx, C, hx + 3, hy - 1.6, 1.5); tri(ctx, '#c4736c', [[hx + 9, hy], [hx + 10.6, hy + 0.6], [hx + 9.2, hy + 2]]);
  },
  // 猿猴：弓背長臂，直立撲打
  ape(ctx, C, p, o) {
    const cr = p.crouch * 8, st = p.step * 9; ctx.save(); ctx.transform(1, 0, -p.lean * 0.6, 1, 0, 0);
    const skin = { ...C, light: '#d9ac8a', fill: '#b98566', dark: '#7d5540' };
    hair(ctx, C.fill, 4, [[-14, -26], [-34, -24 - p.wing * 10, -36, -44 - p.wing * 12, -28, -54 - p.wing * 10]]);
    const limb = (K, x0, y0, x1, y1, x2, y2, w) => { hair(ctx, K, w, [[x0, y0], [x1, y1, x2, y2]]); };
    limb(C.dark, -4, -30 + cr, -20 - st, -20, -12 - st, -3, 9); blob(ctx, dim(C), -8 - st, -2, 8, 3);
    limb(C.dark, 4, -62 + cr, 20 + p.arm * 16, -50 - p.arm * 6, 22 + p.arm * 22, -26 - p.arm * 34, 7);
    body(ctx, C, (c) => { c.moveTo(-14, -24 + cr); c.bezierCurveTo(-28, -44 + cr, -22, -70 + cr, 2, -73 + cr); c.bezierCurveTo(22, -72 + cr, 22, -46 + cr, 12, -24 + cr); c.closePath(); });
    blob(ctx, skin, 9, -46 + cr, 7, 13, -0.1);
    limb(C.fill, 4, -28 + cr, 22 + st, -20, 14 + st, -3, 10); blob(ctx, C, 19 + st, -2, 8.5, 3);
    const a = lerp(1.25, -0.5, p.arm), ex = 0 + cos(a) * 17, ey = -60 + cr + sin(a) * 17, hx = ex + cos(a + 0.35 - p.arm * 0.3) * 23, hy = ey + sin(a + 0.35 - p.arm * 0.3) * 23;
    hair(ctx, C.fill, 9.5, [[-2, -62 + cr], [ex, ey], [hx, hy]]); blob(ctx, skin, hx, hy, 4.6, 4.2);
    const x = 17 + p.head * 3, y = -73 + cr + sin((o.t || 0) * 0.0025);
    blob(ctx, C, x - 2, y, 12.5, 12); blob(ctx, skin, x - 7, y + 1, 3.4, 4); blob(ctx, skin, x + 4, y + 2, 8, 8.6); blob(ctx, skin, x + 8, y + 6, 6, 4.4);
    hair(ctx, C.dark, 2, [[x + 1, y - 3.4], [x + 6, y - 4.6, x + 11, y - 3]]); eye(ctx, C, x + 7, y - 0.6, 1.8); hair(ctx, '#40211a', 1.3, [[x + 5, y + 8], [x + 9, y + 8.6 + p.arm * 2, x + 13, y + 6.6]]);
    ctx.restore();
  },
  // 龜：高背甲與龜紋，探頭
  turtle(ctx, C, p, o) {
    const cr = p.crouch * 4, st = p.step * 6, y = -20 + cr, reach = p.arm * 12 + sin((o.t || 0) * 0.0015) * 1.5, skin = coat(C, mix(C.washHex, '#8a9a5a', 0.5));
    for (const [x, K, d] of [[-20, dim(skin), -st], [16, dim(skin), st], [-26, skin, -st], [22, skin, st]]) { blob(ctx, K, x + d * 0.5, -7, 7, 8.4); blob(ctx, K, x + d * 0.6 + 2, -2, 7, 2.6); }
    tri(ctx, skin.fill, [[-34, y + 6], [-48, y + 14], [-32, y + 14]]);
    hair(ctx, skin.dark, 12.5, [[26, y + 4], [36 + reach * 0.6, y + 4, 40 + reach, y - 9]]); hair(ctx, skin.fill, 10.5, [[26, y + 4], [36 + reach * 0.6, y + 4, 40 + reach, y - 9]]);
    const hx = 44 + reach, hy = y - 13 + p.head * 4; blob(ctx, skin, hx, hy, 9.5, 7.4); tri(ctx, skin.dark, [[hx + 8, hy - 3], [hx + 14, hy + 2], [hx + 7, hy + 4]]); eye(ctx, C, hx + 4, hy - 2, 1.7);
    body(ctx, C, (c) => { c.moveTo(-37, y + 8); c.bezierCurveTo(-36, y - 32, 30, -57 + cr, 34, y + 8); c.quadraticCurveTo(0, y + 16, -37, y + 8); c.closePath(); }, 60);
    ctx.strokeStyle = rgba('#0d1210', 0.6); ctx.lineWidth = 1.7;
    for (const [x, q, r] of [[-15, -8, 9], [3, -13, 10], [20, -6, 8]]) { ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(x + cos(i * PI / 3) * r, y + q + sin(i * PI / 3) * r * 0.8); ctx.stroke(); }
    hair(ctx, C.gold, 2, [[-36, y + 7], [0, y + 14, 33, y + 7]]); rim(ctx, C, (c) => { c.moveTo(-37, y + 8); c.bezierCurveTo(-36, y - 32, 30, -57 + cr, 34, y + 8); });
  },
  // 蟾：闊口、鼓腮、背疣
  toad(ctx, C, p, o) {
    const cr = p.crouch * 5, st = p.step * 8, y = -18 + cr, puff = 1 + sin((o.t || 0) * 0.003) * 0.12 + p.arm * 0.25;
    blob(ctx, C, -24 - st * 0.4, -10, 14, 9, -0.5); blob(ctx, dim(C), -24 - st, -2, 13, 3); blob(ctx, dim(C), 20 + st, -7, 4.5, 8);
    body(ctx, C, (c) => { c.moveTo(-32, -6); c.bezierCurveTo(-34, y - 20, -4, y - 27, 14, y - 22); c.bezierCurveTo(30, y - 18, 36, y - 2, 30, y + 6); c.bezierCurveTo(20, -1, -20, 0, -32, -6); c.closePath(); }, 50);
    blob(ctx, { ...C, light: '#efe4b8', fill: '#c9bb84', dark: '#8d8056' }, 21, y + 6, 12 * puff, 9 * puff);
    for (const [x, q, r] of [[-20, -9, 3], [-11, -17, 3.6], [0, -20, 2.8], [-4, -9, 3.2], [8, -13, 2.4]]) blob(ctx, { ...C, light: mix(C.light, '#ffffff', 0.3) }, x, y + q, r, r * 0.8);
    blob(ctx, C, 17, y - 22, 6.4, 6); eye(ctx, C, 19, y - 22.5, 3.2); ctx.fillStyle = '#0a0a0a'; ctx.fillRect(17.4, y - 23, 4, 1.2);
    hair(ctx, '#1a1410', 1.6, [[8, y - 6], [22, y - 2 + p.arm * 5, 35, y - 6]]); if (p.arm > 0.7) hair(ctx, '#d0584e', 3, [[32, y - 4], [44 + p.arm * 10, y - 12, 54 + p.arm * 14, y - 4]]);
    blob(ctx, C, 13 + st * 0.6, -6, 4.6, 8, 0.2); blob(ctx, C, 17 + st * 0.6, -1.6, 7, 2.2);
  },
  // 鯨鯤：懸空巨軀，腹溝與尾鰭
  whale(ctx, C, p, o) {
    const y = -52 + sin((o.t || 0) * 0.0016) * 4 - p.lean * 8, f = sin((o.t || 0) * 0.002) * 6 + p.wing * 10;
    body(ctx, C, (c) => { c.moveTo(-44, y); c.quadraticCurveTo(-60, y - 4, -72, y - 22 - f); c.quadraticCurveTo(-60, y - 16 - f * 0.5, -56, y - 8); c.quadraticCurveTo(-66, y + 4, -74, y + 2 + f * 0.5); c.quadraticCurveTo(-60, y + 10, -42, y + 8); c.closePath(); });
    const top = (c) => { c.moveTo(-50, y + 2); c.bezierCurveTo(-30, y - 28, 20, y - 36, 48, y - 14); c.quadraticCurveTo(60, y - 4, 54, y + 6); };
    body(ctx, C, (c) => { top(c); c.bezierCurveTo(30, y + 30, -20, y + 24, -50, y + 2); c.closePath(); }, 90);
    body(ctx, { ...C, light: '#dfe6ea', fill: '#a9b8c4', dark: '#6b7c8c' }, (c) => { c.moveTo(54, y + 5); c.bezierCurveTo(30, y + 30, -8, y + 25, -28, y + 13); c.quadraticCurveTo(14, y + 14, 54, y + 5); c.closePath(); }, 60);
    for (let i = 0; i < 5; i++) hair(ctx, rgba('#3d4a58', 0.6), 0.9, [[50 - i * 3, y + 7 + i * 2.6], [24, y + 14 + i * 2.8, -6 + i * 2, y + 14 + i * 1.8]]);
    body(ctx, dim(C), (c) => { c.moveTo(16, y + 14); c.quadraticCurveTo(6, y + 34 + f, -14, y + 38 + f); c.quadraticCurveTo(-4, y + 22, 2, y + 13); c.closePath(); });
    eye(ctx, C, 41, y, 2.2); rim(ctx, C, top); for (let i = 0; i < 6; i++) blob(ctx, { ...C, light: C.wash, fill: C.wash, dark: C.wash }, -28 + i * 12, y - 12 - sin(i) * 4, 1.4, 1.4);
  },
  fish(ctx, C, p, o) {
    const y = -44 + sin((o.t || 0) * 0.002) * 3, f = sin((o.t || 0) * 0.006) * 5 + p.wing * 7, shark = /鯊/.test(o.name || '');
    body(ctx, dim(C), (c) => { c.moveTo(-28, y); c.lineTo(-54, y - 18 - f); c.quadraticCurveTo(-44, y, -50, y + 15 - f); c.closePath(); });
    body(ctx, C, (c) => { c.moveTo(-2, y - 12); c.lineTo(shark ? -8 : -14, y - (shark ? 32 : 24)); c.lineTo(shark ? -14 : -24, y - 8); c.closePath(); });
    const top = (c) => { c.moveTo(-34, y); c.bezierCurveTo(-14, y - 20, 22, y - 18, 44, y - 2); };
    body(ctx, C, (c) => { top(c); c.bezierCurveTo(24, y + 18, -14, y + 16, -34, y); c.closePath(); }, 70);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { ctx.strokeStyle = rgba('#ffffff', 0.18); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(-18 + i * 7 + (r % 2) * 3.5, y - 5 + r * 5, 3.6, 0.6, 2.6); ctx.stroke(); }
    body(ctx, dim(C), (c) => { c.moveTo(12, y + 6); c.lineTo(-4, y + 22 + f * 0.5); c.lineTo(2, y + 6); c.closePath(); });
    if (p.arm > 0.4 || shark) tri(ctx, '#2a0f10', [[43, y], [30, y + 3], [38, y + 6 + p.arm * 4]]); eye(ctx, C, 31, y - 5, 2.2); hair(ctx, C.dark, 1.2, [[22, y - 7], [18, y, 22, y + 7]]); rim(ctx, C, top);
  },
  squid(ctx, C, p, o) {
    const y = -58 + sin((o.t || 0) * 0.002) * 3, t = o.t || 0;
    for (let i = 0; i < 8; i++) { const s = i - 3.5, w = sin(t * 0.004 + i) * 6, r = p.arm * 18; hair(ctx, i % 2 ? C.fill : C.dark, 5 - abs(s) * 0.4, [[s * 4, y + 12], [s * 9 + w + r * 0.6, y + 32, s * 6 - w + r, y + 44, s * 10 + w + r * 1.6, y + 56 - abs(s) * 2 - r * 0.7]]); }
    body(ctx, C, (c) => { c.moveTo(-18, y + 14); c.bezierCurveTo(-30, y - 34, 26, y - 38, 20, y + 14); c.quadraticCurveTo(0, y + 22, -18, y + 14); c.closePath(); }); eye(ctx, C, 9, y + 5, 3.4); eye(ctx, C, -4, y + 6, 2.8);
  },
  clam(ctx, C, p, o) {
    const open = 0.18 + p.arm * 0.5 + sin((o.t || 0) * 0.002) * 0.05;
    const shell = (s, K) => { ctx.save(); ctx.translate(-22, -13); ctx.rotate(s < 0 ? -open : 0.06); body(ctx, K, (c) => { c.moveTo(0, 0); c.bezierCurveTo(6, s * 30, 44, s * 32, 52, 0); c.closePath(); }, 40); for (let i = 1; i < 6; i++) hair(ctx, rgba('#ffffff', 0.25), 1.1, [[0, 0], [i * 7, s * 16, i * 9.6, s * (22 - abs(i - 3) * 3.4)]]); ctx.restore(); };
    shell(1, dim(C)); const g = ctx.createRadialGradient(8, -17, 0, 8, -17, 15); g.addColorStop(0, '#fffbe8'); g.addColorStop(0.35, '#ffeec0'); g.addColorStop(1, 'rgba(255,238,190,0)'); ctx.fillStyle = g; ctx.fillRect(-8, -33, 32, 32); shell(-1, C);
  },
  bat(ctx, C, p, o) {
    const y = -58 - p.lean * 8 + sin((o.t || 0) * 0.004) * 3, f = lerp(-0.35, 0.95, p.wing) + sin((o.t || 0) * 0.009) * 0.14;
    for (const [s, K] of [[0.82, dim(C)], [-1, C]]) body(ctx, K, (c) => { c.moveTo(0, y - 3); c.quadraticCurveTo(s * 16, y - 34 * f - 8, s * 46, y - 30 * f - 6); c.quadraticCurveTo(s * 45, y - 8 * f, s * 40, y + 12); c.quadraticCurveTo(s * 33, y - 1, s * 27, y + 14); c.quadraticCurveTo(s * 20, y + 1, s * 13, y + 15); c.quadraticCurveTo(s * 7, y + 6, 0, y + 9); c.closePath(); }, 110);
    blob(ctx, C, 0, y + 2, 8, 12); blob(ctx, C, 7, y - 9, 8.4, 7.6); for (const x of [2, 9]) tri(ctx, C.fill, [[x - 3, y - 13], [x, y - 26], [x + 4, y - 14]]); eye(ctx, C, 10, y - 10, 1.9); for (const x of [10, 13]) tri(ctx, '#f1ead8', [[x, y - 5], [x + 2, y - 5], [x + 1, y - 1]]);
  },
  crane(ctx, C, p, o) {
    const y = -48 + p.crouch * 6, f = lerp(0, 1, max(0, p.wing - 0.3)), n = sin((o.t || 0) * 0.0018) * 2;
    for (const [x, d] of [[-3, -p.step * 6], [5, p.step * 7]]) { hair(ctx, '#3a3c44', 2, [[x, y + 10], [x + d - 2, y + 26], [x + d + 1, -1], [x + d + 8, 0]]); }
    if (f > 0.05) body(ctx, dim(C), (c) => { c.moveTo(-6, y); c.quadraticCurveTo(-18, y - 40 * f, -40, y - 48 * f); c.quadraticCurveTo(-34, y - 14, 10, y + 4); c.closePath(); }, 110);
    body(ctx, C, (c) => { c.moveTo(20, y - 6); c.bezierCurveTo(6, y - 14, -20, y - 10, -34, y + 8); c.quadraticCurveTo(-10, y + 16, 8, y + 11); c.quadraticCurveTo(20, y + 6, 20, y - 6); c.closePath(); }, 80);
    body(ctx, { ...C, light: '#3c3e4a', fill: '#23242e', dark: '#101018' }, (c) => { c.moveTo(-14, y + 1); c.quadraticCurveTo(-34, y, -46, y + 18); c.quadraticCurveTo(-26, y + 16, -10, y + 9); c.closePath(); });
    if (f > 0.05) body(ctx, C, (c) => { c.moveTo(2, y - 4); c.quadraticCurveTo(-6, y - 44 * f, -30, y - 58 * f); c.quadraticCurveTo(-26, y - 18 * f, -16, y + 4); c.closePath(); }, 120);
    const hx = 34 + p.arm * 14, hy = y - 42 + p.arm * 20 + n; hair(ctx, C.light, 5.4, [[16, y - 3], [32, y - 8, 14 + p.arm * 12, y - 30 + p.arm * 12, hx - 3, hy]]); hair(ctx, '#20222c', 3.4, [[19 + p.arm * 6, y - 26 + p.arm * 8], [21 + p.arm * 8, y - 36 + p.arm * 14, hx - 4, hy + 1]]);
    blob(ctx, C, hx, hy, 5.6, 4.8); blob(ctx, { ...C, light: '#e0513e', fill: '#c23a2c', dark: '#8c2218' }, hx - 1, hy - 3.8, 3.4, 1.9); tri(ctx, '#d8b06a', [[hx + 4, hy - 2], [hx + 21, hy + 2], [hx + 4, hy + 2]]); eye(ctx, C, hx + 2, hy - 0.6, 1.2);
  },
  // 鳳：冠羽與長尾翎
  phoenix(ctx, C, p, o) {
    const y = -58 - p.lean * 8 + sin((o.t || 0) * 0.003) * 2, f = lerp(-0.2, 1, p.wing), t = o.t || 0, hot = coat(C, mix(C.washHex, '#ffd27a', 0.5));
    for (let i = 0; i < 5; i++) { const w = sin(t * 0.003 + i) * 5, ex = -62 - (i % 3) * 7, ey = y + 4 + i * 11 + w; hair(ctx, i % 2 ? C.fill : hot.fill, 4.4 - i * 0.4, [[-16, y + 6], [-36, y - 4 + i * 6, -42, y + 18 + i * 8 - w, ex, ey]]); blob(ctx, hot, ex, ey, 5, 3.4, 0.4); blob(ctx, { ...C, light: '#6fd8c8', fill: '#3aa79a', dark: '#1f6a68' }, ex, ey, 2.2, 1.8); }
    const wing = (s, K) => { body(ctx, K, (c) => { c.moveTo(6, y - 2); c.bezierCurveTo(-6, y - 34 * f, -20 * s, y - 60 * f, -46 * s, y - 60 * f); for (let i = 1; i <= 5; i++) { c.lineTo((-44 + i * 8) * s, y - (56 - i * 10) * f); c.lineTo((-46 + i * 9) * s, y - (44 - i * 9) * f + 4); } c.closePath(); }, 120); };
    wing(0.7, dim(hot)); body(ctx, C, (c) => { c.moveTo(-24, y + 6); c.quadraticCurveTo(-4, y - 12, 16, y - 10); c.bezierCurveTo(24, y - 14, 22, y - 26, 30, y - 30); c.lineTo(36, y - 24); c.bezierCurveTo(32, y - 8, 22, y + 12, 2, y + 13); c.closePath(); }, 100); wing(1, hot);
    blob(ctx, C, 34, y - 30, 6.6, 6); tri(ctx, C.gold, [[39, y - 32], [50, y - 28], [39, y - 26]]); for (let i = 0; i < 3; i++) { hair(ctx, C.gold, 1.5, [[31, y - 35], [27 - i * 5, y - 44 - i, 22 - i * 7, y - 46 + i * 3]]); blob(ctx, hot, 22 - i * 7, y - 46 + i * 3, 2, 2); } eye(ctx, C, 36, y - 31, 1.6);
    hair(ctx, C.gold, 1.8, [[4, y + 12], [8 + p.step * 8, y + 25]]);
  },
  raptor(ctx, C, p, o, small = 1) {
    const flap = sin((o.t || 0) * 0.005) * 0.12, f = lerp(-0.42, 0.98, p.wing) + flap, y = -54 - p.lean * 10;
    ctx.save(); ctx.translate(0, y * (1 - small)); ctx.scale(small, small);
    const wing = (s, K) => body(ctx, K, (c) => { c.moveTo(-2, y - 2); c.bezierCurveTo(-10, y - 30 * f - 6, -26 * s, y - 56 * f - 4, -56 * s, y - 50 * f); for (let i = 1; i <= 6; i++) { c.lineTo((-56 + i * 7) * s, y - (44 - i * 6) * f + i * 1.4); c.lineTo((-53 + i * 7.4) * s, y - (50 - i * 7.6) * f + i * 0.6); } c.quadraticCurveTo(2, y + 8, 14, y + 2); c.closePath(); }, 120);
    wing(0.74, dim(C)); body(ctx, C, (c) => { c.moveTo(-24, y + 5); c.lineTo(-48, y + 6); c.lineTo(-46, y + 13); c.lineTo(-50, y + 18); c.lineTo(-22, y + 14); c.closePath(); });
    body(ctx, C, (c) => { c.moveTo(-28, y + 8); c.quadraticCurveTo(-4, y - 10, 18, y - 9); c.quadraticCurveTo(28, y - 15, 36, y - 9); c.lineTo(36, y - 2); c.quadraticCurveTo(24, y + 15, -4, y + 14); c.closePath(); }, 100); wing(1, C);
    blob(ctx, small < 1 ? C : coat(C, '#d9cdb8'), 32, y - 8, 7.6, 6.6); tri(ctx, '#d9a441', [[37, y - 11], [47, y - 6], [44, y - 1], [42, y - 4], [36, y - 4]]); eye(ctx, C, 34, y - 9, 1.7); hair(ctx, C.dark, 1.4, [[30, y - 12.4], [37, y - 11]]);
    for (const x of [0, 9]) { hair(ctx, '#c9973f', 2.4, [[x, y + 12], [x + 4 + p.step * 9, y + 22]]); for (const d of [-3, 0, 3.4]) hair(ctx, '#c9973f', 1.4, [[x + 4 + p.step * 9, y + 22], [x + 6 + p.step * 9 + d, y + 27]]); }
    ctx.restore();
  },
  crow(ctx, C, p, o) { DRAW.raptor(ctx, C, p, o, 0.7); },
  // 蛟龍：盤身、鬃、角、爪、鬚
  dragon(ctx, C, p, o) {
    const t = o.t || 0, pts = [], rise = 62 + p.lean * 14 - p.crouch * 12, reach = 14 + p.arm * 26;
    for (let i = 0; i <= 54; i++) { const u = i / 54; const a = u < 0.62; const x = a ? -58 + u * 104 : 6.5 + sin((u - 0.62) * 8.2) * 13 + ((u - 0.62) / 0.38) * reach; const y = a ? -9 - abs(sin(u * 10 + 0.5 + t * 0.0008)) * 15 - u * 6 : -14 - ((u - 0.62) / 0.38) ** 0.9 * rise; pts.push([x, y, lerp(2, 10.5, Math.min(1, u * 2.2)) * (u > 0.86 ? 0.86 : 1)]); }
    const mane = coat(C, '#e0b45a'); for (let i = 4; i < 54; i += 2) { const [x, y, r] = pts[i], [X, Y] = pts[i - 2], a = Math.atan2(y - Y, x - X) - PI / 2; tri(ctx, mane.fill, [[x + cos(a) * r * 0.7 - 3, y + sin(a) * r * 0.7], [x + cos(a) * (r + 7) - 5, y + sin(a) * (r + 7)], [x + cos(a) * r * 0.7 + 3, y + sin(a) * r * 0.7]]); }
    for (const [col, k] of [[C.dark, 1.14], [C.fill, 1]]) { ctx.fillStyle = col; for (const [x, y, r] of pts) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, TAU); ctx.fill(); } }
    for (let i = 6; i < 52; i += 2) { const [x, y, r] = pts[i]; ctx.strokeStyle = rgba(mix(C.washHex, '#ffffff', 0.45), 0.5); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0.4, 2.4); ctx.stroke(); }
    for (const [i, d] of [[18, -1], [36, 1]]) { const [x, y] = pts[i]; hair(ctx, C.fill, 5, [[x, y + 4], [x + 8 * d + p.step * 5, y + 12], [x + 14 + p.step * 7, y + 9]]); for (const q of [-4, 0, 4]) hair(ctx, C.gold, 1.6, [[x + 14 + p.step * 7, y + 9], [x + 20 + p.step * 8, y + 10 + q]]); }
    const [hx, hy] = pts[54], jaw = 3 + p.arm * 6; ctx.save(); ctx.translate(hx + 2, hy - 2); ctx.rotate(p.head * 0.35);
    for (const [a, K] of [[-2, C.dark], [1, C.gold]]) { hair(ctx, K, 2.6, [[-3 + a, -8], [-14 + a, -16, -15 + a, -27]]); hair(ctx, K, 2, [[-11 + a, -17], [-20 + a, -19]]); }
    for (let i = 0; i < 5; i++) hair(ctx, mane.fill, 3, [[-7, -6 + i * 3.6], [-17, -6 + i * 4, -25 - i * 1.4, 0 + i * 5 + sin(t * 0.003 + i) * 2]]);
    body(ctx, C, (c) => { c.moveTo(-9, -9); c.quadraticCurveTo(4, -13, 11, -6); c.quadraticCurveTo(20, -8, 27, -3); c.lineTo(28, 2); c.lineTo(10, 4); c.lineTo(-8, 9); c.closePath(); }, 30); body(ctx, dim(C), (c) => { c.moveTo(-6, 6); c.lineTo(11, 5); c.lineTo(25, 2 + jaw); c.lineTo(18, 6 + jaw); c.quadraticCurveTo(4, 14, -8, 10); c.closePath(); }, 30);
    for (const x of [16, 21, 25]) tri(ctx, '#f1ead8', [[x, 2], [x + 2.4, 2], [x + 1.2, 5.4]]); hair(ctx, C.gold, 1.2, [[24, -3], [36, -2, 32, 10, 42, 12 + sin(t * 0.004) * 4]]); eye(ctx, C, 6, -5, 2.4); ctx.restore();
  },
  centipede(ctx, C, p, o) {
    const t = o.t || 0, rise = 40 + p.lean * 14; for (let i = 0; i <= 15; i++) { const u = i / 15, x = -52 + u * 84 + p.arm * u * u * 14, y = -9 - max(0, u - 0.55) ** 1.4 * rise * 2.6 + sin(u * 9 + t * 0.005) * 1.6, r = lerp(5, 8.4, u); for (const s of [-1, 1]) hair(ctx, s < 0 ? C.dark : C.gold, 1.7, [[x, y], [x + s * 3 + 2, y + 7], [x + s * 6 + sin(t * 0.012 + i) * 3, Math.min(0, y + 15)]]); blob(ctx, i % 2 ? C : dim(C), x, y, r, r * 0.86); }
    const u = 1, x = 34 + p.arm * 14, y = -9 - 0.45 ** 1.4 * rise * 2.6; blob(ctx, C, x + 3, y, 9, 7.6); for (const s of [-1, 1]) hair(ctx, C.gold, 1.6, [[x + 7, y - 4], [x + 18, y - 12 + s * 5, x + 27 * u, y - 7 + s * 9]]); for (const s of [0, 4]) hair(ctx, C.gold, 2.4, [[x + 9, y + 2 + s], [x + 17 + p.arm * 3, y + 6 + s, x + 13, y + 10 + s * 0.4]]); eye(ctx, C, x + 6, y - 2, 2);
  },
  spider(ctx, C, p, o) {
    const y = -26 - p.lean * 6 + p.crouch * 5, t = o.t || 0; const legs = (K, d) => { for (let i = 0; i < 4; i++) { const s = i - 1.5, x = 8 + s * 5, k = sin(t * 0.005 + i * 1.4 + d) * 1.5, f = i > 1 ? p.arm * 12 : 0; hair(ctx, K, 3, [[x, y], [x + s * 13 + f * 0.6, y - 24 + d * 3 - f + k], [x + s * 25 + p.step * 6 + f, f ? -f * 1.4 : 0]]); } };
    legs(C.dark, 1); blob(ctx, C, -20, y - 4, 20, 16.5, -0.15); tri(ctx, C.wash, [[-22, y - 13], [-15, y - 4], [-22, y + 5], [-29, y - 4]]); blob(ctx, C, 7, y, 11.5, 9.4); legs(C.fill, 0);
    for (const s of [0, 4]) hair(ctx, '#efe6cf', 2.2, [[15, y + 3 + s * 0.4], [21 + p.arm * 3, y + 7, 17 + p.arm * 3, y + 12]]); for (const [a, b] of [[13, -4], [16, -2], [12, 0], [15.4, 1.4]]) eye(ctx, C, a, y + b, 1.3);
  },
  scorpion(ctx, C, p, o) {
    const y = -15 + p.crouch * 3, t = o.t || 0, w = p.wing * 14 + sin(t * 0.003) * 2; for (let i = 0; i < 4; i++) hair(ctx, C.dark, 2.4, [[-10 + i * 7, y], [-14 + i * 9, y - 9], [-18 + i * 11 + p.step * 4, 0]]);
    const seg = [[-24, y - 3], [-34, y - 13], [-37, y - 26], [-31, y - 39], [-19 + w * 0.6, y - 46 + w * 0.2]]; hair(ctx, C.dark, 9, [[-16, y], [-34, y - 4, -37, y - 26], [-36, y - 44, -19 + w * 0.6, y - 46 + w * 0.2]]); seg.forEach(([x, q], i) => blob(ctx, i % 2 ? dim(C) : C, x, q, 7.4 - i * 0.7, 6.6 - i * 0.6)); hair(ctx, C.gold, 2.6, [[-17 + w * 0.7, y - 48 + w * 0.3], [-4 + w, y - 48 + w * 0.5, -2 + w * 1.1, y - 37 + w * 0.7]]);
    for (let i = 0; i < 4; i++) blob(ctx, i % 2 ? C : dim(C), -16 + i * 9, y - 1, 9, 7.8); for (const [K, d] of [[dim(C), -5], [C, 3]]) { const r = p.arm * 12; hair(ctx, K.fill, 5, [[16, y + d * 0.4], [27 + r * 0.5, y - 10 + d], [36 + r, y - 5 + d]]); body(ctx, K, (c) => { const x = 40 + r, q = y - 6 + d; c.moveTo(x - 6, q); c.quadraticCurveTo(x + 2, q - 12, x + 15, q - 7); c.lineTo(x + 7, q - 2); c.lineTo(x + 15, q + 3); c.quadraticCurveTo(x + 2, q + 8, x - 6, q); c.closePath(); }, 40); } eye(ctx, C, 16, y - 4, 1.8);
  },
  crab(ctx, C, p, o) {
    const y = -20 + p.crouch * 3, t = o.t || 0; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) hair(ctx, C.dark, 3, [[s * 18, y + 3], [s * (30 + i * 4), y - 5 + i * 5], [s * (34 + i * 5) + sin(t * 0.005 + i) * 1.5, 0]]);
    body(ctx, C, (c) => { c.moveTo(-28, y); c.quadraticCurveTo(-22, y - 18, 0, y - 18); c.quadraticCurveTo(22, y - 18, 28, y); c.quadraticCurveTo(16, y + 13, 0, y + 13); c.quadraticCurveTo(-16, y + 13, -28, y); c.closePath(); }, 45); for (const x of [-12, 0, 12]) blob(ctx, { ...C, light: mix(C.light, '#ffffff', 0.3) }, x, y - 8, 3, 2);
    for (const s of [-1, 1]) { const r = s > 0 ? p.arm * 16 : p.arm * 4; hair(ctx, C.fill, 6, [[s * 20, y - 6], [s * 34, y - 16 - r * 0.3], [s * 33 + r, y - 26 - r * 0.2]]); body(ctx, C, (c) => { const x = s * 33 + r, q = y - 31 - r * 0.2; c.moveTo(x - 9, q + 8); c.quadraticCurveTo(x - 14, q - 9, x - 1, q - 13); c.lineTo(x - 1, q - 1); c.lineTo(x + 6, q - 12); c.quadraticCurveTo(x + 14, q - 2, x + 6, q + 8); c.closePath(); }, 60); hair(ctx, C.fill, 2, [[s * 6, y - 16], [s * 7, y - 24]]); eye(ctx, C, s * 7, y - 25, 2.6); }
  },
  moth(ctx, C, p, o) {
    const y = -54 + sin((o.t || 0) * 0.003) * 4 - p.lean * 6, f = 0.72 + sin((o.t || 0) * 0.011) * 0.24 + p.wing * 0.12, hot = coat(C, mix(C.washHex, '#ffffff', 0.35));
    for (const [s, K] of [[-0.7, dim(hot)], [1, hot]]) { ctx.save(); ctx.translate(-2, y); ctx.scale(f * (s < 0 ? 0.8 : 1), 1); body(ctx, K, (c) => { c.moveTo(0, -2); c.bezierCurveTo(-10, -42, -48, -42, -44, -12); c.quadraticCurveTo(-34, 2, 0, 2); c.closePath(); }, 60); body(ctx, K === hot ? C : dim(C), (c) => { c.moveTo(0, 2); c.bezierCurveTo(-26, 2, -40, 20, -28, 32); c.bezierCurveTo(-18, 34, -4, 20, 0, 6); c.closePath(); }, 60); if (s > 0) { blob(ctx, { ...C, light: C.gold, fill: C.gold, dark: C.gold }, -29, -20, 6, 6); blob(ctx, dim(C), -29, -20, 3, 3); blob(ctx, { ...C, light: C.gold, fill: C.gold, dark: C.gold }, -22, 19, 3.4, 3.4); } ctx.restore(); }
    blob(ctx, C, 0, y + 6, 4.6, 14, 0.12); blob(ctx, C, 4, y - 9, 5.4, 5.2); for (const s of [0, 5]) hair(ctx, C.gold, 1.3, [[6, y - 13], [12 + s, y - 24, 18 + s, y - 24]]); eye(ctx, C, 6.4, y - 10, 1.7);
  },
  beetle(ctx, C, p, o) {
    const y = -20 + p.crouch * 3, t = o.t || 0; for (let i = 0; i < 3; i++) for (const K of [C.dark, C.fill]) { const d = K === C.dark ? 4 : 0; hair(ctx, K, 2.6, [[-12 + i * 12 + d, y + 4], [-19 + i * 17 + d, y - 3], [-22 + i * 20 + d + p.step * 5 + sin(t * 0.006 + i) * 1.2, 0]]); }
    blob(ctx, C, -9, y - 3, 24, 16.5, -0.06, 45); hair(ctx, rgba('#0a0c0a', 0.7), 1.6, [[-30, y - 7], [-8, y - 13, 13, y - 4]]); for (const x of [-22, -12, -2]) hair(ctx, rgba('#ffffff', 0.2), 1.4, [[x, y - 15], [x + 5, y - 10, x + 4, y - 4]]); blob(ctx, dim(C), 14, y - 1, 9.6, 9); blob(ctx, C, 23 + p.arm * 3, y + 1, 7, 6.4);
    hair(ctx, C.gold, 3, [[25, y - 3], [36 + p.arm * 4, y - 14, 42 + p.arm * 6, y - 22]]); hair(ctx, C.gold, 2.4, [[28 + p.arm * 3, y + 4], [37 + p.arm * 4, y + 4, 38 + p.arm * 4, y - 3]]); eye(ctx, C, 25 + p.arm * 3, y - 1, 1.8);
  },
};

// 畫一隻生物；認不出物種時回傳 false，由呼叫端用一般體型
export function drawCreature(ctx, C, p, o, species) {
  const K = coat(C, coatOf(o.name, species));
  if (Q[species]) {
    const k = { ...Q[species] };
    if (species === 'cat') { if (/豹/.test(o.name)) Object.assign(k, { stripes: false, spots: true, skull: 11 }); else if (/獅|猊|犼|金睛/.test(o.name)) Object.assign(k, { stripes: false, mane: '#8a5426' }); }
    if (species === 'fox' && /九尾/.test(o.name)) k.tails = 5;
    if (species === 'ox' && /犀|金角/.test(o.name)) k.horn = 'nose';
    if (species === 'lizard' && /鱷/.test(o.name)) Object.assign(k, { len: 84, muz: 23, deep: 18, h: 25 });
    if (species === 'wolf' && /犬/.test(o.name)) Object.assign(k, { bristle: false, h: 41, tail: 'long' });
    quad(ctx, K, p, k, o);
    return true;
  }
  if (!DRAW[species]) return false;
  DRAW[species](ctx, K, p, o);
  return true;
}
export const SPECIES = Object.freeze([...Object.keys(Q), ...Object.keys(DRAW)]);
