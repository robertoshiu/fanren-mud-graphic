// 人物服裝：依名字裡的身分決定衣色、冠帽、鬍鬚、甲冑與配件；同一個名字永遠同一身。
// 只管 figures.js 的一般人形；十二位要角另有專屬畫法。
import { mix, rgba } from './util.js';
import { body, rim } from './brush.js';

const TAU = Math.PI * 2;
const { sin } = Math;
// 傳統色：衣料主色與相稱的腰帶、襟色
const SILK = [['#3f6f8f', '#d8c48a'], ['#5a7d5c', '#e2d7b0'], ['#7a5b86', '#d9c7e6'], ['#8c5a48', '#ecd2a6'], ['#4c5f7c', '#c9d6e6'], ['#9a7a3e', '#f0e2b8'], ['#547f7f', '#e8dcc0'], ['#6d4f63', '#e3b9b0'], ['#7f8a8f', '#5f86a8'], ['#a56f55', '#f3e0c4']];
const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

// 身分判斷：第一個命中為準
const ROLES = [
  ['corpse', /屍|僵/], ['child', /童|小兒|幼/], ['monk', /僧|佛|禪|羅漢|和尚|方丈|梵/], ['boatman', /船夫|艄公|渡者|漁|擺渡/], ['robber', /匪|劫修|盜|截胡|私販|刺客|殺手|死士|暗/],
  ['guard', /衛|將|卒|兵|騎|甲士|統領|武師|驛|巡|守將|元帥/], ['smith', /匠|爐|鑄|煉器/], ['merchant', /掌櫃|商|販|店|拍賣|行商|管事/], ['demon', /魔|煞|鬼|妖|冥|幽|修羅|陰|血|羅剎|夜叉|邪/],
  ['elder', /老|祖|翁|叟|婆|尊者|道祖|太上|真君|天君/], ['clerk', /執事|判官|說書|教習|教頭|先生|書生|塾/], ['fairy', /仙子|仙姑|聖女|宮主|娘|夫人/], ['daoist', /道人|真人|上人|散人|子$/],
];
const cache = new Map();
export function outfitOf(a) {
  const key = `${a.name}|${a.female ? 1 : 0}|${a.tier ?? ''}`;
  let o = cache.get(key);
  if (o) return o;
  const h = hash(a.name), role = a.kind === 'player' ? 'hero' : ROLES.find(([, re]) => re.test(a.name || ''))?.[0] || (h % 5 ? 'youth' : 'daoist');
  const [silk, trim] = SILK[h % SILK.length];
  o = { role, h, silk, trim, tier: a.tier || 0, white: false, beard: 0, hat: null, armor: false, cape: false };
  const set = { corpse: { silk: '#3c4a4a', trim: '#8c7a4a', hat: 'official' }, child: { hat: 'buns' }, monk: { silk: '#b8742c', trim: '#7d2f22', hat: 'bald', beard: h % 3 === 0 ? 2 : 0, white: h % 3 === 0 }, boatman: { silk: '#6d6248', hat: 'bamboo', straw: true },
    robber: { silk: '#38353c', trim: '#8f2f2a', hat: h % 2 ? 'bamboo' : 'scarf', mask: true }, guard: { silk: mix(silk, '#38414a', 0.45), armor: true, hat: 'helmet', cape: h % 2 === 0 }, smith: { silk: '#6b4a35', trim: '#c99a5a', hat: 'scarf', beard: h % 2 }, merchant: { hat: 'cap', beard: 1, silk: mix(silk, '#a8743c', 0.35), wide: true },
    demon: { silk: ['#4a2238', '#3a2a4e', '#5c1f26', '#2e3a3c'][h % 4], trim: '#c9584a', horn: h % 3 !== 0, collar: true, cape: true, hat: 'none' }, elder: { white: true, beard: a.female ? 0 : 2, hat: 'crown', silk: mix(silk, '#8a8f94', 0.25) }, clerk: { hat: 'official', beard: h % 2 }, fairy: { silk: mix(silk, '#e8dcec', 0.45), ribbon: true, hat: 'pins' }, daoist: { hat: 'crown', beard: h % 2, silk: mix(silk, '#d9dcd6', 0.25) },
    youth: { hat: h % 3 ? 'knot' : 'band' }, hero: { silk: ['#3f6d92', '#35699a', '#2f6fa3', '#5a63a8', '#efe6d2'][Math.min(4, a.tier || 0)], trim: ['#cfe0ec', '#dbe8f0', '#e6c36a', '#f0dca0', '#fff4d0'][Math.min(4, a.tier || 0)], hat: (a.tier || 0) >= 2 ? 'crown' : 'knot', cape: (a.tier || 0) >= 1 } }[role];
  Object.assign(o, set);
  if (a.female && !['monk', 'corpse', 'guard', 'robber'].includes(role)) { o.beard = 0; if (o.hat === 'cap' || o.hat === 'knot' || o.hat === 'band') o.hat = 'pins'; o.ribbon = true; }
  if (/冰|雪|寒|霜/.test(a.name)) o.silk = mix(o.silk, '#a9cfe6', 0.5); else if (/火|炎|焰|赤|朱/.test(a.name)) o.silk = mix(o.silk, '#b8452e', 0.5); else if (/金/.test(a.name)) o.silk = mix(o.silk, '#c9a04a', 0.35); else if (/白/.test(a.name)) o.silk = mix(o.silk, '#e6e6e2', 0.55); else if (/黑|墨|玄/.test(a.name)) o.silk = mix(o.silk, '#22242e', 0.55); else if (/青|碧/.test(a.name)) o.silk = mix(o.silk, '#3f8f78', 0.4);
  cache.set(key, o);
  return o;
}
// 主角的境界層次：0 練氣、1 築基、2 元嬰、3 化神飛昇、4 真仙
export const tierOf = (level) => (level >= 2027 ? 4 : level >= 987 ? 3 : level >= 666 ? 2 : level >= 230 ? 1 : 0);

// 衣料色套進人物配色；受擊閃白時一併變亮
export function dress(C, fit) {
  const c = fit.silk, lit = (v, k) => (C.lit ? mix(v, C.lit.color, C.lit.k * k) : v);
  return { ...C, light: lit(mix(C.light, mix(c, '#ffffff', 0.16), 0.78), 0.58), fill: lit(mix(C.fill, c, 0.6), 0.24), dark: mix(C.dark, c, 0.26), wash: mix(C.wash, fit.trim, 0.55), washHex: mix(C.washHex, fit.trim, 0.45), hair: fit.white ? mix(C.steel, '#ffffff', 0.25) : C.hair, skin: fit.role === 'corpse' ? '#9db09a' : fit.role === 'demon' && fit.h % 2 ? mix(C.skin, '#8a9ab0', 0.4) : C.skin };
}
const poly = (ctx, color, pts) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach((q, i) => (i ? (q.length === 4 ? ctx.quadraticCurveTo(...q) : ctx.lineTo(...q)) : ctx.moveTo(...q))); ctx.closePath(); ctx.fill(); };
const pen = (ctx, color, w, pts) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((q, i) => (i ? (q.length === 4 ? ctx.quadraticCurveTo(...q) : ctx.lineTo(...q)) : ctx.moveTo(...q))); ctx.stroke(); };

// 身後：披風、光輪、飄帶、蓑衣
export function drawBack(ctx, C, p, fit, cr, t) {
  const sway = (k, a = 3) => sin(t * 0.0022 + k) * a;
  if (fit.tier >= 3 && fit.role === 'hero') { // 化神以上：腦後光輪；真仙再加一圈
    const n = fit.tier >= 4 ? 2 : 1;
    for (let i = 0; i < n; i++) { ctx.globalAlpha = 0.55 - i * 0.2; ctx.strokeStyle = C.gold; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(-1, -84 + cr, 19 + i * 5, 0, TAU); ctx.stroke(); for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU + t * 0.0003 * (i ? -1 : 1); ctx.beginPath(); ctx.moveTo(-1 + Math.cos(a) * (19 + i * 5), -84 + cr + sin(a) * (19 + i * 5)); ctx.lineTo(-1 + Math.cos(a) * (22.5 + i * 5), -84 + cr + sin(a) * (22.5 + i * 5)); ctx.stroke(); } }
    ctx.globalAlpha = 1;
  }
  if (fit.cape) {
    const K = { ...C, light: mix(C.fill, fit.trim, fit.role === 'hero' ? 0.25 : 0.12), fill: C.dark, dark: C.dark };
    body(ctx, K, (c) => { c.moveTo(-6, -75 + cr); c.bezierCurveTo(-20 - p.step * 5, -62, -20 - p.step * 12, -30, -31 - p.step * 17 + sway(0), -9 + sway(1, 2)); c.quadraticCurveTo(-18 - p.step * 7, -5 + sway(2, 2), -6, -8); c.lineTo(5, -72 + cr); c.closePath(); });
    rim(ctx, C, (c) => { c.moveTo(-6, -75 + cr); c.bezierCurveTo(-20 - p.step * 5, -62, -20 - p.step * 12, -30, -31 - p.step * 17 + sway(0), -9 + sway(1, 2)); }, 1);
  }
  if (fit.ribbon) for (const s of [0, 1]) pen(ctx, rgba(fit.trim, 0.85), 2.4 - s * 0.6, [[-6, -64 + cr + s * 4], [-28 - p.step * 6, -72 + s * 16 + sway(s), -34 - p.step * 10, -48 + s * 10], [-46 - p.step * 14, -34 + s * 13 + sway(s + 2), -58 - p.step * 12, -46 + s * 18 + sway(s + 1, 5)]]);
  if (fit.straw) for (let i = 0; i < 7; i++) pen(ctx, i % 2 ? '#8a7648' : '#6d5c38', 3, [[-9 + i * 1.4, -73 + cr], [-19 + i * 2.6, -52], [-23 + i * 4.4, -40 + sway(i, 1)]]);
}
// 身前：甲冑、領口、下襬繡邊、圍裙
export function drawFront(ctx, C, p, fit, cr) {
  const st = p.step * 15;
  if (fit.armor) {
    const S = { ...C, light: mix(C.steel, fit.silk, 0.25), fill: mix(C.steel, C.fill, 0.55), dark: C.dark };
    body(ctx, S, (c) => { c.moveTo(-9, -73 + cr); c.lineTo(9, -73 + cr); c.lineTo(9.5, -50); c.quadraticCurveTo(0, -45, -10.5, -50); c.closePath(); });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { ctx.strokeStyle = rgba('#0a0e14', 0.5); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(-6 + i * 4.4 + (r % 2) * 2, -66 + cr + r * 6, 2.6, 0.2, Math.PI - 0.2); ctx.stroke(); }
    for (const [x0, x1] of [[-11, -1], [1, 11]]) body(ctx, S, (c) => { c.moveTo(x0 + 1, -44); c.lineTo(x1, -44); c.lineTo(x1 + (x0 > 0 ? 2 + st * 0.3 : 0), -25); c.lineTo(x0 - (x0 < 0 ? 2 + st * 0.3 : 0), -25); c.closePath(); });
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(0, -58 + cr, 2.6, 0, TAU); ctx.fill();
  } else {
    // 下襬繡邊與衣褶
    pen(ctx, rgba(fit.trim, 0.65), 1.7, [[-22 - st, -5], [-8, 0, 0, -2], [9, 0, 15 + st, -3]]);
    ctx.globalAlpha *= 0.4; for (const x of [-7, 0, 6]) pen(ctx, C.dark, 1.2, [[x * 0.6, -40], [x * 1.1 - st * 0.2, -22, x * 1.6 + (x > 0 ? st * 0.5 : -st * 0.6), -7]]); ctx.globalAlpha /= 0.4;
  }
  if (fit.role === 'smith') poly(ctx, '#8d6a42', [[-7, -60 + cr], [7, -60 + cr], [10, -24], [-8, -24]]);
  if (fit.role === 'monk') { pen(ctx, mix(fit.trim, '#ffffff', 0.12), 6, [[8, -73 + cr], [0, -60, -10, -45]]); for (let i = 0; i < 8; i++) { ctx.fillStyle = '#5a3420'; ctx.beginPath(); ctx.arc(-5 + i * 1.6, -68 + cr + sin((i / 7) * Math.PI) * 13, 1.5, 0, TAU); ctx.fill(); } }
  if (fit.role === 'merchant') { poly(ctx, C.gold, [[7, -44], [13, -42], [12, -33], [6, -34]]); pen(ctx, C.dark, 0.8, [[7, -40], [12, -39]]); }
  if (fit.role === 'hero' && fit.tier >= 2) { ctx.fillStyle = '#9fe0c8'; ctx.beginPath(); ctx.ellipse(5, -37, 2.4, 3.2, 0, 0, TAU); ctx.fill(); pen(ctx, C.gold, 1, [[5, -34], [5, -26]]); }
}
// 領口與肩（蓋在前袖之後）
export function drawCollar(ctx, C, p, fit, cr) {
  if (fit.collar) for (const [x, a] of [[-9, -1], [8, 1]]) poly(ctx, C.dark, [[x - 4, -70 + cr], [x + a * 5, -88 + cr], [x + 5, -70 + cr]]);
  if (fit.armor) { body(ctx, { ...C, light: C.steel, fill: mix(C.steel, C.fill, 0.5), dark: C.dark }, (c) => c.ellipse(4, -71 + cr, 8.5, 5.6, 0.25, 0, TAU)); ctx.strokeStyle = C.gold; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(4, -71 + cr, 8.5, 5.6, 0.25, 0.2, 2.9); ctx.stroke(); }
}
// 頭部：原點在臉中心，與 human() 的頭部座標相同
export function drawHead(ctx, C, p, fit, t, female) {
  const sway = sin(t * 0.0022) * 1.5;
  if (fit.beard) { const w = fit.beard === 2; poly(ctx, w ? mix(C.steel, '#ffffff', 0.3) : C.hair, w ? [[2, 3], [8, 2.4], [10 + sway * 0.5, 12, 5 + sway, 24], [2, 14, -1, 5]] : [[2.6, 3.6], [7.4, 3], [7.4, 8, 4.4, 11], [2.4, 8, 1.4, 4.4]]); }
  // 五官：眉、眼、（女）唇
  pen(ctx, fit.white ? '#cfd6dc' : '#1c1820', 1, [[2.4, -5], [6.6, -5.2]]); ctx.fillStyle = fit.role === 'demon' ? '#ff7a5c' : '#17141c'; ctx.beginPath(); ctx.ellipse(4.8, -2.7, 1.1, 0.8, 0, 0, TAU); ctx.fill();
  if (female) { ctx.fillStyle = '#c2504a'; ctx.fillRect(4.6, 2, 2, 1); }
  if (fit.mask) poly(ctx, fit.trim, [[-5, -0.6], [7.8, -0.6], [7, 6], [0, 7.6], [-5, 5]]);
  const h = fit.hat;
  if (h === 'bald') { ctx.fillStyle = C.skin; ctx.beginPath(); ctx.ellipse(0, -5, 8, 8.4, 0, 0, TAU); ctx.fill(); for (const x of [0, 3.4]) { ctx.fillStyle = '#8c4a36'; ctx.beginPath(); ctx.arc(x, -11, 0.8, 0, TAU); ctx.fill(); } pen(ctx, '#2a2024', 1, [[2.4, -5], [6.6, -5.2]]); ctx.fillStyle = '#17141c'; ctx.beginPath(); ctx.ellipse(4.8, -2.7, 1.1, 0.8, 0, 0, TAU); ctx.fill(); }
  else if (h === 'bamboo') { body(ctx, { ...C, light: '#c9ac6a', fill: '#94783e', dark: '#4c3c1e' }, (c) => { c.moveTo(-19, -4); c.quadraticCurveTo(-3, -11, 0, -22); c.quadraticCurveTo(4, -11, 21, -4); c.quadraticCurveTo(0, 0, -19, -4); c.closePath(); }, 30); for (const x of [-9, 0, 9]) pen(ctx, rgba('#3a2c14', 0.6), 0.8, [[0.4, -20], [x, -4]]); }
  else if (h === 'helmet') { const S = { ...C, light: C.steel, fill: mix(C.steel, C.fill, 0.5), dark: C.dark }; body(ctx, S, (c) => { c.moveTo(-9, 4); c.bezierCurveTo(-12, -14, 8, -18, 8, -5); c.lineTo(-1, -4.6); c.lineTo(-2, 6); c.closePath(); }, 24); ctx.fillStyle = C.gold; ctx.fillRect(-7, -6.6, 15, 1.8); pen(ctx, C.gold, 1.6, [[-1, -14], [-1, -20]]); poly(ctx, '#c23f32', [[-1, -19], [-8, -25, -17 - p.step * 4, -15 + sway], [-9, -18, -1, -16]]); }
  else if (h === 'cap') { body(ctx, { ...C, light: mix(fit.silk, '#000000', 0.2), fill: mix(fit.silk, '#000000', 0.45), dark: C.dark }, (c) => { c.moveTo(-9, -6); c.quadraticCurveTo(-8, -17, 0, -17); c.quadraticCurveTo(8, -16, 7.4, -6.4); c.closePath(); }, 24); ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(0, -17.4, 2, 0, TAU); ctx.fill(); ctx.fillStyle = '#7fd1ae'; ctx.beginPath(); ctx.arc(5.6, -8.6, 1.5, 0, TAU); ctx.fill(); }
  else if (h === 'official') { ctx.fillStyle = '#15161d'; ctx.beginPath(); ctx.moveTo(-9, -5.4); ctx.lineTo(-8.4, -13); ctx.lineTo(-3, -13); ctx.lineTo(-4, -20); ctx.lineTo(4, -20); ctx.lineTo(7.4, -6.4); ctx.closePath(); ctx.fill(); pen(ctx, '#15161d', 2.4, [[-8, -10], [-20, -9 + sway * 0.6]]); ctx.fillStyle = C.gold; ctx.fillRect(-8.6, -7.6, 16, 1.4); if (fit.role === 'corpse') { ctx.fillStyle = '#eed88e'; ctx.fillRect(3, -8, 4.6, 14); pen(ctx, '#b8392c', 1, [[5.3, -6], [5.3, 4]]); } }
  else if (h === 'crown') { pen(ctx, C.gold, 1.3, [[-9.5, -14], [5, -15.4]]); poly(ctx, C.gold, [[-6.6, -12], [-7, -18.6], [-3.6, -15.6], [-2, -21], [0, -15.8], [2.4, -18.8], [1.4, -12.4]]); ctx.fillStyle = '#7fd1ae'; ctx.beginPath(); ctx.arc(-2.4, -14.6, 1.4, 0, TAU); ctx.fill(); }
  else if (h === 'pins') { ctx.fillStyle = C.hair; for (const x of [-7, 1]) { ctx.beginPath(); ctx.ellipse(x, -14.4, 3.7, 4.6, x * 0.06, 0, TAU); ctx.fill(); } pen(ctx, C.gold, 1.2, [[-10, -16], [5, -17]]); for (const i of [0, 1, 2]) { ctx.fillStyle = i ? C.gold : '#f2a3b5'; ctx.beginPath(); ctx.arc(5.4 + (i ? 1 : 0), -16 + i * 3.4 + (i ? sway * 0.3 : 0), i ? 0.9 : 2.2, 0, TAU); ctx.fill(); } }
  else if (h === 'buns') { ctx.fillStyle = C.hair; for (const x of [-7.4, 3]) { ctx.beginPath(); ctx.arc(x, -12, 4, 0, TAU); ctx.fill(); } pen(ctx, '#d0584e', 1.4, [[-9.6, -9], [-5, -9]]); pen(ctx, '#d0584e', 1.4, [[1, -9.4], [5, -9.6]]); }
  else if (h === 'scarf') { poly(ctx, mix(fit.trim, '#000000', 0.15), [[-9, -4], [-9, -12, 0, -13], [7.6, -11, 7.4, -6]]); poly(ctx, fit.trim, [[-8.4, -7], [-15 - p.step * 3, -8 + sway], [-13, -2 + sway], [-8, -4]]); }
  else if (h === 'band') { pen(ctx, fit.trim, 2.2, [[-7.6, -6.6], [6, -8]]); pen(ctx, fit.trim, 1.6, [[-7.6, -6.4], [-16 - p.step * 5, -3 + sway * 1.4]]); }
  if (fit.horn) for (const [x, d] of [[-5, -1], [4, 1]]) pen(ctx, '#d8c7a6', 2.6, [[x, -11], [x + d * 1.6, -19, x + d * 6 + (d > 0 ? 1 : -2), -23]]);
}
