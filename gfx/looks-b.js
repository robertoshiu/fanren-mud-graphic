// 要角剪影（二）：南宮婉、元剎、銀月、紫靈、大衍神君、寶花。
import { lerp, mix, rgba } from './util.js';
import { ink, edge, fill, line, oval, tint, back, pale, stance, head, arm, legs } from './looks-rig.js';

// 南宮婉：素白長裙、垂地大袖、雙環高髻步搖，披帛繞身
export function nangongwan(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o);
  const white = pale(C), shade = pale(C, 0.2), ol = mix(C.fill, C.wash, 0.3);
  // 身後披帛：高過髮髻的大弧
  const k = p.wing, w = sway(0, 3);
  const band = [[-6, -62 + cr], [-42 - k * 12, -66, -34 - k * 8, -100 + cr + w], [-22, -126 + cr - k * 5, 8, -116 + cr], [30, -106 + w, 20, -76 + cr]];
  line(ctx, ol, 5.4, band); line(ctx, C.wash, 3.8, band); line(ctx, C.steel, 1, band);
  const tail = [[-30 - k * 9, -79 + cr], [-42, -48 + w, -30 - st, -32], [-24, -18, -46 - st - k * 6, -14 + w]];
  line(ctx, ol, 5, tail); line(ctx, C.wash, 3.4, tail); line(ctx, C.steel, 1, tail);
  arm(ctx, C, p, -8, -68 + cr, { len: 15, drop: 30, K: shade });
  const skirt = [[-7, -73 + cr], [-12, -55, -8, -47], [-13, -22, -34 - st, 0], [-10, 4, 8, 0], [16 + st, 2, 20 + st, 0], [8, -22, 8, -46], [12, -62, 8, -73 + cr], [0, -77 + cr, -7, -73 + cr]];
  ink(ctx, white, skirt); line(ctx, ol, 1.6, skirt);
  line(ctx, C.wash, 4.5, [[-9, -47], [8, -47]]);
  for (const x of [-1, 3]) line(ctx, C.wash, 1.8, [[x, -45], [x - 3 - p.step * 3, -26, x * 3 - 9, -7]]);
  head(ctx, C, p, 1.5, -82 + cr, {
    under: () => fill(ctx, C.hair, [[-6, -5], [-15, 6, -11 - p.step * 5, 27], [-5, 19, -2, 4]]),
    over: () => {
      ctx.lineWidth = 3.6; ctx.strokeStyle = C.hair;
      for (const [x, y, r] of [[-7, -17, 6.5], [3, -18, 5]]) { ctx.beginPath(); ctx.ellipse(x, y, r * 0.7, r, x * 0.06, 0, Math.PI * 2); ctx.stroke(); }
      oval(ctx, C.hair, -2, -11, 6, 4);
      line(ctx, C.gold, 1.8, [[-2, -12], [13, -17]]);
      line(ctx, C.gold, 1.2, [[12, -17], [13 + sway(1), -6]]); oval(ctx, C.gold, 13 + sway(1), -5, 2.4);
      oval(ctx, C.wash, 2, -12, 2.2);
    },
  });
  const h = arm(ctx, C, p, 3, -69 + cr, { len: 24, drop: 38, K: white });
  line(ctx, C.wash, 2.8, [[h.x - 2, h.y + 4], [h.x - 4, h.y + 38, h.x - 11, h.y + 37], [5, -52 + cr, -2, -61 + cr]]);
  oval(ctx, C.skin, h.x + 1, h.y, 2.8);
}

// 元剎：尖角長冠、裂翼披風、尖肩長襬，不辨男女的魔界聖祖
export function yuancha(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o, 0.8);
  const k = p.wing, w = sway(0, 2.5), sy = -80 + cr;
  // 裂翼
  const tipX = -40 - k * 30, tipY = -112 - k * 22 + cr + w;
  const wing = [[-6, sy], [-22, sy - 28 - k * 12, tipX, tipY], [tipX + 1, tipY + 24, tipX - 16, tipY + 38 + w], [-38 - k * 14, -68, -34 - k * 20, -58], [-52 - k * 14, -38, -50 - k * 16, -22 + w],
    [-34, -36, -28 - st, -26], [-33 - st, -10, -30 - st, -3], [-18, -22, -6, -40]];
  ink(ctx, tint(C, mix(C.wash, C.fill, 0.35), mix(C.wash, C.fill, 0.65), C.dark), wing, 120);
  edge(ctx, C, wing.slice(0, 6), 1.8);
  for (const [x, y] of [[tipX - 16, tipY + 38], [-34 - k * 20, -58], [-50 - k * 16, -22]]) line(ctx, C.dark, 2.2, [[-8, sy + 2], [(x - 8) / 2, (y + sy) / 2 - 10, x, y]]);
  arm(ctx, back(C), p, -11, sy + 4, { len: 22, drop: 12 });
  const coat = [[-12, sy], [-13, -52, -10, -46], [-18, -28, -22 - st, 0]];
  ink(ctx, C, [...coat, [-11 - st * 0.5, -10], [-5, 0], [1, -16], [9 + st * 0.5, 0], [12, -12], [21 + st, 0], [13, -26, 10, -48], [15, sy]]);
  edge(ctx, C, coat);
  line(ctx, C.wash, 3, [[8, sy], [3, -62, 2, -46], [4, -16]]);
  fill(ctx, C.gold, [[-10, -49], [12, -49], [2, -40]]);
  head(ctx, C, p, 2, -90 + cr, {
    under: () => fill(ctx, C.hair, [[-3, -9], [-20, -4, -19 - p.step * 7, 22 + w], [-11, 14], [-10, 28], [-3, 4]]),
    over: () => {
      const horn = tint(C, C.steel, mix(C.wash, C.steel, 0.3), mix(C.wash, C.fill, 0.5));
      ink(ctx, horn, [[-6, -8], [-22, -11, -20, -33], [-15, -20, -1, -16]], 130);
      ink(ctx, horn, [[1, -10], [15, -15, 15, -34], [8, -23, -2, -16]], 130);
      fill(ctx, C.gold, [[-7, -8], [-3, -16], [0, -10], [3, -18], [6, -8]]);
      line(ctx, C.eye, 2, [[2.5, -2.5], [7, -3.5]]);
    },
  });
  // 尖肩與高領
  for (const [x, d] of [[-10, -1], [12, 1]]) {
    ink(ctx, C, [[x - 8, sy + 9], [x + d * 3 - 3, sy - 3], [x + d * 18, sy - 15], [x + 7, sy + 1], [x + 8, sy + 9]]);
    edge(ctx, C, [[x - 8, sy + 9], [x + d * 3 - 3, sy - 3], [x + d * 18, sy - 15]]);
  }
  const h = arm(ctx, C, p, 8, sy + 6, { len: 27, drop: 14, hand: false });
  for (const d of [-0.5, 0.15, 0.8]) line(ctx, C.skin, 2, [[h.x, h.y], [h.x + Math.cos(h.a + d) * 8, h.y + Math.sin(h.a + d) * 8]]);
  const r = 5 + p.arm * 6, ox = h.x + 8 + p.arm * 7, oy = h.y - 9;
  oval(ctx, rgba(C.wash, 0.45), ox, oy, r + 3 + sway(2, 0.8)); oval(ctx, C.wash, ox, oy, r); oval(ctx, C.dark, ox + 1, oy + 1, r * 0.45);
}

// 銀月：狼耳大尾、及腰銀髮、身後月輪，短裙長靴的輕捷裝束
export function yinyue(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o);
  const silver = pale(C, 0.05), w = sway(0, 3), k = p.wing;
  // 月輪
  const mx = -6 + p.head * 4, my = -88 + cr;
  ctx.beginPath(); ctx.arc(mx, my, 24, 1.75, 5.9); ctx.quadraticCurveTo(mx - 31, my - 8, mx - 4, my + 23.6);
  ctx.fillStyle = C.gold; ctx.fill();
  // 蓬尾
  const tail = [[-8, -44], [-30, -36, -40, -52 - k * 8], [-48 - k * 6, -66 - k * 8, -36 - k * 14, -82 - k * 10 + w], [-62 - k * 14, -76 + w, -62 - k * 10, -52],
    [-60, -28], [-50, -30], [-50, -20], [-34, -18, -8, -32]];
  ink(ctx, silver, tail);
  line(ctx, mix(C.fill, C.wash, 0.3), 1.6, tail);
  fill(ctx, C.wash, [[-36 - k * 14, -82 - k * 10 + w], [-50 - k * 13, -79 + w, -56 - k * 12, -70], [-48 - k * 8, -72], [-46 - k * 8, -67], [-42 - k * 10, -74, -36 - k * 14, -82 - k * 10 + w]]);
  legs(ctx, C, p, st, -36 + cr * 0.5, 3.6);
  for (const d of [-1, 1]) line(ctx, C.wash, 2.4, [[d * (5 + st * 0.7) - 4, -17], [d * (5 + st * 0.7) + 5, -18]]);
  ink(ctx, C, [[-7, -73 + cr], [-10, -56, -7, -48], [-18 - st * 0.4, -26 + w], [-9, -29], [-4, -22], [2, -29], [9, -23], [17 + st * 0.4, -28], [7, -48], [10, -62, 8, -73 + cr]]);
  line(ctx, C.wash, 3.6, [[-8, -47], [8, -47]]);
  line(ctx, C.wash, 2, [[5, -73 + cr], [0, -60, -4, -48]]);
  head(ctx, C, p, 1.5, -82 + cr, {
    hair: silver.fill,
    under: () => {
      const locks = [[0, -10], [-20, -8, -15, 14], [-18 - p.step * 7, 30, -28 - p.step * 9, 36 + w], [-12, 36, -7, 24], [-7, 30], [-2, 16, -1, 3]];
      ink(ctx, silver, locks); line(ctx, mix(C.fill, C.wash, 0.3), 1.2, locks);
    },
    over: () => {
      for (const [a, b, c] of [[[-9, -5], [-11, -24], [-1, -11]], [[-1, -10], [8, -23], [7, -6]]]) {
        fill(ctx, silver.fill, [a, b, c]); line(ctx, C.fill, 1.2, [a, b, c]);
        fill(ctx, C.wash, [[(a[0] + b[0]) / 2 + 2, (a[1] + b[1]) / 2 + 1], [b[0] * 0.9, b[1] + 5], [(c[0] + b[0]) / 2 - 1, (c[1] + b[1]) / 2]]);
      }
      fill(ctx, C.gold, [[2, -7], [4.5, -10], [7, -7], [4.5, -5]]);
    },
  });
  const h = arm(ctx, C, p, 3, -69 + cr, { len: 25, drop: 11 });
  line(ctx, C.wash, 2.6, [[h.x - 4, h.y - 4], [h.x - 3, h.y + 4]]);
}

// 一朵五瓣花
function bloom(ctx, color, heart, x, y, r, turn = 0) {
  for (let i = 0; i < 5; i++) { const a = turn + i * 1.2566; oval(ctx, color, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.62, r * 0.44, a); }
  oval(ctx, heart, x, y, r * 0.34);
}

// 紫靈：面紗花飾、懷抱琵琶、長裙曳地
export function ziling(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o);
  const w = sway(0, 2.5), gauze = rgba(mix(C.wash, C.steel, 0.35), 0.8);
  const train = [[-7, -73 + cr], [-12, -55, -8, -47], [-14, -16, -42 - st, -9 + w], [-58 - st, -3, -62 - st, 0]];
  ink(ctx, tint(C, C.light, mix(C.fill, C.wash, 0.25), C.dark), [...train, [-20, 4, 2, 0], [12, 3, 19 + st, 0], [8, -24, 8, -46], [12, -62, 8, -73 + cr]]);
  edge(ctx, C, train, 1.6);
  line(ctx, C.wash, 3, [[-58 - st, -1], [-22, 1, 0, -3], [18 + st, -2]]);
  line(ctx, C.wash, 4, [[-9, -47], [8, -47]]);
  arm(ctx, back(C), p, -6, -67 + cr, { len: 20, drop: 18 });
  head(ctx, C, p, 1.5, -83 + cr, {
    under: () => {
      fill(ctx, gauze, [[-2, -12], [-22, -8, -20 - p.step * 6, 14 + w], [-25 - p.step * 8, 30, -38 - p.step * 9, 34 + w], [-18, 40, -8, 22], [-2, 10, 0, -4]]);
      fill(ctx, C.hair, [[-6, -6], [-14, 6, -11, 22], [-4, 18, -2, 4]]);
    },
    over: () => {
      oval(ctx, C.hair, -4, -12, 5.5, 4.5);
      fill(ctx, mix(C.wash, C.steel, 0.3), [[0, -1], [10, -1], [13, 8, 9 + w * 0.4, 17], [3, 12, -2, 6]]); // 面紗
      line(ctx, C.gold, 1.4, [[-4, -3], [0, -1], [10, -1]]);
      bloom(ctx, C.wash, C.gold, -10, -13, 8, -0.3);
      bloom(ctx, C.steel, C.gold, -1, -17, 4.5, 0.4);
    },
  });
  // 琵琶：出招時抬起橫撥
  ctx.save();
  ctx.translate(13 + p.arm * 8, -49 + cr - p.arm * 7); ctx.rotate(lerp(-1.15, -0.5, p.arm));
  const wood = tint(C, mix(C.gold, C.steel, 0.3), mix(C.gold, C.wash, 0.3), mix(C.gold, C.fill, 0.5));
  line(ctx, wood.fill, 5.5, [[10, 0], [38, 0]]);
  line(ctx, wood.fill, 4, [[37, 0], [44, 0, 45, -7]]);
  for (const x of [31, 37]) line(ctx, C.gold, 2.2, [[x, -6], [x, 6]]);
  const pear = [[18, -3], [6, -5, -2, -14], [-17, -17, -18, 0], [-17, 17, -2, 14], [6, 5, 18, 3]];
  ink(ctx, wood, pear, 30); line(ctx, C.dark, 1.5, [...pear, [18, -3]]);
  for (const y of [-2, 2]) line(ctx, C.dark, 0.8, [[-11, y], [36, y * 0.5]]);
  line(ctx, C.dark, 2.6, [[-10, -5], [-10, 5]]);
  ctx.restore();
  const h = arm(ctx, C, p, 2, -68 + cr, { len: 16, drop: 24, lift: -0.15 });
  if (p.arm > 0.35) {
    const a = (p.arm - 0.35) / 0.65;
    for (const r of [13, 22, 31]) { ctx.beginPath(); ctx.arc(h.x + 16, h.y - 6, r, -0.7, 0.7); ctx.strokeStyle = rgba(C.wash, a * (1 - r / 50)); ctx.lineWidth = 2.6; ctx.stroke(); }
  }
}

// 大衍神君：下身化霧的殘魂老者，雙手牽絲操控懸空小傀儡
export function dayan(ctx, C, p, o) {
  const { cr, sway } = stance(ctx, p, o, 0.9);
  const soul = tint(C, mix(C.wash, C.steel, 0.2), mix(C.wash, C.fill, 0.55), mix(C.wash, C.fill, 0.75));
  const w = sway(0, 3), y = cr + sway(1, 1.5);
  // 霧尾與散霧
  const mist = [[-13, -60 + y], [-18, -34, -4 + w, -24], [8 - w, -13, -12, -7], [-28, 1, -44 - p.step * 10, -16 + w], [-34 - p.step * 6, 6, -10, 2], [20, -2, 14 + w, -18], [-2 + w, -30, 10, -38], [16, -50, 12, -60 + y]];
  ink(ctx, soul, mist, 70); edge(ctx, C, mist.slice(0, 5));
  for (const [x, my, r] of [[14, -5, 6], [-48, -30, 4.5], [-30, -38, 3], [26, -10, 3.5]]) oval(ctx, rgba(C.wash, 0.65), x + sway(x, 3) - p.step * 6, my, r * 1.5, r);
  const torso = [[-10, -81 + y], [-22, -72, -17, -56], [-20, -46, -13, -44]];
  ink(ctx, soul, [...torso, [0, -52, 12, -56 + y], [15, -68, 10, -81 + y], [0, -86 + y, -10, -81 + y]]);
  edge(ctx, C, torso);
  line(ctx, C.wash, 2.4, [[6, -81 + y], [0, -68, -10, -54]]);
  const far = arm(ctx, C, p, -7, -74 + y, { len: 28, drop: 15, lift: 0.75, K: back(soul) });
  head(ctx, C, p, 0, -90 + y, {
    hair: C.steel,
    under: () => fill(ctx, C.steel, [[0, -11], [-22, -12, -22 - p.step * 5, 8 + w], [-28, 20, -40 - p.step * 8, 22 + w], [-20, 25, -10, 13], [-3, 8, -2, 2]]),
    over: () => {
      oval(ctx, C.steel, -3, -13, 4.5, 4);
      line(ctx, C.gold, 1.8, [[-10, -14], [5, -13]]);
      fill(ctx, C.steel, [[0, 2], [9, 1], [11, 12, 6 + w, 30], [3, 17, -1, 7]]);
      line(ctx, C.steel, 2, [[5, 2], [15, 4, 15 - w, 15]]);
      line(ctx, C.eye, 2, [[2, -2.5], [6.5, -2.5]]);
    },
  });
  const h = arm(ctx, C, p, 6, -73 + y, { len: 27, drop: 17, lift: 0.4, K: soul });
  // 小傀儡與絲線
  const px = 36 + p.arm * 20 + p.lean * 8, py = -36 - p.arm * 18 + sway(2, 2), s = p.arm;
  const limbs = [[[px - 4, py - 3], [px - 13, py + 1 - s * 8]], [[px + 4, py - 3], [px + 13, py - 1 - s * 10]], [[px - 2, py + 6], [px - 6 - s * 5, py + 19]], [[px + 2, py + 6], [px + 6 + s * 6, py + 17]]];
  for (const [from, to] of [[h, [px, py - 14]], [h, limbs[1][1]], [far, limbs[0][1]]]) line(ctx, C.gold, 1.1, [[from.x, from.y], to]);
  const wood = mix(C.gold, C.fill, 0.2);
  for (const l of limbs) line(ctx, wood, 3.4, l);
  fill(ctx, wood, [[px - 6, py - 6], [px + 6, py - 6], [px + 4, py + 7], [px - 4, py + 7]]);
  oval(ctx, wood, px, py - 11, 5);
  line(ctx, C.dark, 1.4, [[px - 2.5, py - 11], [px + 3.5, py - 11]]);
  oval(ctx, C.wash, px, py, 2.2);
}

// 一片尖花瓣：從 (x, y) 沿角度 a 伸出
function petal(ctx, K, C, x, y, a, len, wide) {
  const c = Math.cos(a), s = Math.sin(a);
  const at = (l, q) => [x + c * l - s * q, y + s * l + c * q];
  const shape = [[x, y], [...at(len * 0.25, -wide), ...at(len * 0.8, -wide * 0.9), ...at(len, 0)], [...at(len * 0.8, wide * 0.9), ...at(len * 0.25, wide), x, y]];
  ink(ctx, K, shape, 120);
  line(ctx, C.rim, 1.2, shape);
}

// 寶花：花冠、層瓣長裙，身後一朵盛放的大花
export function baohua(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o);
  const bud = tint(C, mix(C.wash, C.steel, 0.4), C.wash, mix(C.wash, C.fill, 0.4));
  const deep = tint(C, C.wash, mix(C.wash, C.fill, 0.35), mix(C.wash, C.fill, 0.65));
  const open = p.wing;
  for (let i = 0; i < 6; i++) {
    const a = -3.62 + i * 0.5 * (0.8 + open * 0.3) + sway(0, 0.025);
    petal(ctx, i % 2 ? bud : deep, C, -7, -70 + cr, a, 40 + open * 9 + (i % 2) * 5, 13);
  }
  arm(ctx, back(C), p, -8, -68 + cr, { len: 20, drop: 18 });
  ink(ctx, C, [[-7, -74 + cr], [-12, -55, -7, -48], [-14, -20, -18 - st, 0], [20 + st, 0], [10, -20, 8, -48], [11, -62, 8, -74 + cr]]);
  // 三層花瓣裙
  for (const [y, len, spread, K] of [[-42, 43, 0.6, deep], [-47, 31, 0.72, bud], [-50, 18, 0.85, deep]]) {
    for (const d of [-1, 1, 0]) petal(ctx, K, C, d * 4, y + cr * 0.4, Math.PI / 2 - d * (spread + d * p.step * 0.12), len + (d ? st * 0.35 : 0) - (d ? 0 : 3), len * 0.27);
  }
  line(ctx, C.gold, 3.6, [[-8, -48], [8, -48]]);
  head(ctx, C, p, 1.5, -83 + cr, {
    under: () => fill(ctx, C.hair, [[-5, -7], [-16, 5, -11 - p.step * 5, 26], [-4, 18, -2, 3]]),
    over: () => {
      for (const [a, len] of [[-2.75, 15], [-2.15, 19], [-1.55, 21], [-0.95, 17]]) petal(ctx, pale(C), C, -2, -8, a, len, 5.5);
      bloom(ctx, C.steel, C.gold, -1, -10, 5.5, 0.2);
      line(ctx, C.gold, 1.2, [[-7, -5], [-8 + sway(1), 8]]); oval(ctx, C.gold, -8 + sway(1), 9, 2);
    },
  });
  const h = arm(ctx, C, p, 4, -69 + cr, { len: 25, drop: 22 });
  bloom(ctx, C.steel, C.gold, h.x + 5, h.y - 6, 6 + p.arm * 3, sway(2, 0.2));
  if (p.arm > 0.3) for (const [dx, dy, a] of [[20, -12, 0.3], [34, 4, -0.5], [28, 20, 0.9]]) oval(ctx, rgba(C.wash, (p.arm - 0.3) / 0.7), h.x + dx, h.y + dy, 5.5, 3, a);
}
