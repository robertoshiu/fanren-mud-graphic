// 要角剪影（一）：韓立、墨居仁、曲魂、李化元、向之禮、馬良。
import { lerp, mix, rgba } from './util.js';
import { TAU, ink, edge, fill, line, oval, tint, back, stance, head, arm, legs } from './looks-rig.js';

// 韓立：挺直身形、短披風、及膝青衫，背後懸四口青竹小劍，腰懸小瓶
export function hanli(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o, 0.75);
  const aim = Math.max(0, p.wing - 0.3); // 出招時劍尖轉向前方
  [[-22, -102], [-34, -88], [-41, -68], [-40, -47]].forEach(([x, y], i) => {
    ctx.save();
    ctx.translate(x - aim * 8, y + cr + sway(i * 1.7, 1.6) - aim * (9 - i * 3));
    ctx.rotate(lerp(-1.95 - i * 0.09, -0.12, aim * 1.35));
    fill(ctx, mix(C.wash, C.steel, 0.15), [[-5, -2.8], [15, -2.8], [23, 0], [15, 2.8], [-5, 2.8]]);
    line(ctx, C.dark, 1.3, [[-4, 0], [17, 0]]);
    line(ctx, C.dark, 1.6, [[5, -2.8], [5, 2.8]]);
    fill(ctx, C.gold, [[-7, -4.5], [-4.5, -4.5], [-4.5, 4.5], [-7, 4.5]]);
    line(ctx, C.gold, 2.6, [[-7, 0], [-13, 0]]);
    ctx.restore();
  });
  legs(ctx, C, p, st, -34 + cr * 0.5);
  // 短披風
  const cape = [[-7, -75 + cr], [-19, -68 + cr, -17 - st * 0.3, -50, -23 - st * 0.8, -31 + sway(1)]];
  ink(ctx, back(C), [...cape, [-14, -36], [-9, -30], [2, -70 + cr]]);
  edge(ctx, C, cape);
  ink(ctx, C, [[-8, -74 + cr], [-12, -58 + cr, -8, -46], [-14 - st * 0.4, -22], [0, -19, 13 + st * 0.4, -23], [8, -46], [11, -62, 8, -74 + cr], [0, -78 + cr, -8, -74 + cr]]);
  line(ctx, C.wash, 2, [[5, -74 + cr], [1, -60, -4, -46]]);
  line(ctx, C.wash, 4, [[-9, -45], [8, -45]]);
  // 腰間小瓶
  line(ctx, C.gold, 1.2, [[7, -45], [12, -39]]);
  oval(ctx, C.wash, 12.5, -32, 5.4); oval(ctx, C.wash, 12.5, -38.5, 3); oval(ctx, C.gold, 12.5, -42.5, 2.2, 1.8);
  oval(ctx, C.steel, 10.8, -33.5, 1.4);
  head(ctx, C, p, 1.5, -83 + cr, {
    over: () => {
      oval(ctx, C.hair, -3, -12, 3.6, 3.4);
      fill(ctx, C.hair, [[-5, -12], [-13, -12, -15 - p.step * 4, 3 + sway(2)], [-9, -5, -4, -8]]);
      line(ctx, C.wash, 2.4, [[-6.5, -10.5], [0, -11.5]]);
    },
  });
  const h = arm(ctx, C, p, 3, -70 + cr, { drop: 7, len: 26 });
  line(ctx, C.skin, 2, [[h.x, h.y], [h.x + 7, h.y - 1 - p.arm * 2]]); // 劍指
}

// 墨居仁：駝背老醫者，尖頂裹巾、背藥箱、拄曲杖
export function mojuren(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o, 0.8);
  const wood = mix(C.gold, C.fill, 0.45);
  // 藥箱與箱頂草藥
  ctx.save();
  ctx.translate(-26 - p.lean * 3, -62 + cr); ctx.rotate(0.14 - p.lean * 0.3 + p.crouch * 0.2);
  for (const [x, y] of [[-12, -35], [-4, -39], [5, -33]]) { line(ctx, C.wash, 2.2, [[x * 0.4, -19], [x * 0.7, -28, x + sway(x, 1), y]]); oval(ctx, C.wash, x + sway(x, 1), y, 3, 4.5, x * 0.05); }
  ink(ctx, tint(C, wood, mix(wood, C.fill, 0.4), C.dark), [[-17, -20], [13, -20], [13, 23], [-17, 23]], 60);
  fill(ctx, C.dark, [[-20, -25], [16, -25], [14, -19], [-18, -19]]);
  for (const y of [-6, 8]) line(ctx, C.dark, 1.6, [[-17, y], [13, y]]);
  for (const y of [-13, 1, 15]) oval(ctx, C.gold, -3, y, 2.2);
  edge(ctx, C, [[13, -20], [-17, -20], [-17, 23]]);
  ctx.restore();
  legs(ctx, C, p, st * 0.6, -26 + cr * 0.5);
  const hump = [[5, -68 + cr], [-8, -86 + cr, -18, -70 + cr], [-23, -54, -14, -36], [-17 - st * 0.5, -10]];
  ink(ctx, C, [...hump, [0, -6, 13 + st * 0.5, -10], [8, -30, 10, -45], [18, -60, 14, -66 + cr]]);
  edge(ctx, C, hump);
  line(ctx, C.wash, 3.6, [[-15, -40], [9, -43]]);
  line(ctx, C.wash, 2, [[12, -66 + cr], [3, -55, -2, -43]]);
  head(ctx, C, p, 13, -72 + cr, {
    over: () => {
      // 尖頂裹巾
      ink(ctx, tint(C, C.wash, mix(C.wash, C.fill, 0.45)), [[7, -6], [2, -13, -5, -24], [-13, -31, -19 - p.step * 3, -23 + sway(3)], [-10, -19, -10, 1], [-6, -6, 7, -6]]);
      line(ctx, C.gold, 1.8, [[7, -6], [-2, -8, -9, -3]]);
      fill(ctx, C.steel, [[2, 3], [8, 2], [10, 8, 7, 19 + sway(1, 1)], [5, 9, 1, 5]]);
      line(ctx, C.dark, 1.3, [[2, -3.5], [7.5, -4]]);
    },
  });
  const h = arm(ctx, C, p, 6, -61 + cr, { len: 22, drop: 9, hand: false, lift: 0.1 });
  ctx.save();
  ctx.translate(h.x, h.y); ctx.rotate(lerp(0.05, 1.15, p.arm));
  const top = -34, tail = lerp(Math.min(44, -h.y - 1.5), 11, p.arm); // 舉杖時握得靠尾端
  line(ctx, wood, 3.6, [[1, tail], [-2, 8, 0, -8], [2, -22, -1, top]]);
  line(ctx, wood, 3.6, [[-1, top], [-3, top - 13, 8, top - 12], [15, top - 9, 11, top - 2]]);
  line(ctx, C.gold, 1.1, [[10, top - 10], [13 + sway(2), top + 5]]);
  oval(ctx, C.gold, 13 + sway(2), top + 13, 4.8, 5.4); oval(ctx, C.gold, 13 + sway(2), top + 6.5, 2.6);
  ctx.restore();
  oval(ctx, C.skin, h.x, h.y, 2.8);
}

// 鐵鏈：沿二次曲線排列的大鏈環
function chain(ctx, C, [x0, y0], [cx, cy], [x1, y1], n = 9) {
  ctx.lineWidth = 2.4; ctx.strokeStyle = mix(C.steel, C.fill, 0.3);
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const ang = Math.atan2(u * (cy - y0) + t * (y1 - cy), u * (cx - x0) + t * (x1 - cx));
    ctx.beginPath(); ctx.ellipse(x, y, 3.8, i % 2 ? 1 : 2.8, ang, 0, TAU); ctx.stroke();
  }
}

// 曲魂：高大鐵屍，厚肩尖甲、粗臂利爪、鎖鏈纏身、額貼長符
export function quhun(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o, 0.6);
  const iron = tint(C, mix(C.light, C.steel, 0.25), C.fill, C.dark);
  const limb = (K, sx, sy, a) => {
    const ex = sx + Math.cos(a + 0.35) * 25, ey = sy + Math.sin(a + 0.35) * 25;
    const hx = ex + Math.cos(a - 0.2) * 24, hy = ey + Math.sin(a - 0.2) * 24;
    const bar = (x0, y0, x1, y1, w0, w1) => { // 上寬下窄的臂段，受光側描邊
      const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (y1 - y0) / d, ny = (x0 - x1) / d;
      const top = [[x0 + nx * w0, y0 + ny * w0], [x1 + nx * w1, y1 + ny * w1]];
      ink(ctx, K, [...top, [x1 - nx * w1, y1 - ny * w1], [x0 - nx * w0, y0 - ny * w0]]);
      edge(ctx, C, top);
    };
    bar(sx, sy, ex, ey, 9, 6);
    bar(ex, ey, hx, hy, 7, 8.5);
    line(ctx, C.wash, 3.4, [[hx - (hx - ex) * 0.3 - 7, hy - (hy - ey) * 0.3], [hx - (hx - ex) * 0.3 + 7, hy - (hy - ey) * 0.3 - 2]]);
    oval(ctx, K.fill, hx, hy, 7.5);
    for (const d of [-0.5, 0.25, 1]) fill(ctx, C.skin, [[hx + Math.cos(a + d - 0.3) * 6, hy + Math.sin(a + d - 0.3) * 6], [hx + Math.cos(a + d) * 15, hy + Math.sin(a + d) * 15], [hx + Math.cos(a + d + 0.3) * 6, hy + Math.sin(a + d + 0.3) * 6]]);
    return [hx, hy];
  };
  const far = limb(back(C), -25, -86 + cr, lerp(1.75, 0.1, p.arm));
  legs(ctx, C, p, st * 1.15, -46 + cr, 7.5);
  ink(ctx, C, [[-15, -54 + cr * 0.5], [-24 - st * 0.4, -22], [-15, -29], [-11, -17], [-4, -30], [3, -19], [8, -31], [19 + st * 0.4, -21], [15, -54 + cr * 0.5]]);
  ink(ctx, iron, [[-13, -50], [-21, -70, -33, -90 + cr], [-22, -103 + cr, -3, -103 + cr], [20, -101 + cr, 31, -89 + cr], [20, -70, 13, -50]]);
  edge(ctx, C, [[-13, -50], [-21, -70, -33, -90 + cr], [-22, -103 + cr, -3, -103 + cr]], 1.6);
  line(ctx, C.wash, 4.5, [[-14, -52], [14, -52]]);
  chain(ctx, C, [-26, -92 + cr], [-2, -54 + cr], [23, -78 + cr]);
  // 頭：縮在厚肩間
  head(ctx, C, p, 4, -104 + cr, {
    hair: C.dark,
    over: () => {
      for (const [x, y] of [[-13, -9], [-11, -16], [-3, -17]]) fill(ctx, C.hair, [[-6, -6], [x, y], [1, -9]]);
      line(ctx, C.eye, 2.2, [[2, -2], [6.5, -2.5]]);
      line(ctx, C.dark, 1.4, [[2, 3], [7, 3]]);
      const f = sway(1, 1.5) + p.arm * 6;
      fill(ctx, C.gold, [[2, -11], [9.5, -10], [11 + f, 15], [3 + f, 14]]);
      line(ctx, C.dark, 1.4, [[6, -7], [7 + f * 0.8, 11]]);
      for (const y of [-3, 3, 8]) line(ctx, C.dark, 1.2, [[4 + f * 0.4, y], [9.5 + f * 0.6, y + 1.5]]);
    },
  });
  const near = limb(C, 22, -88 + cr, lerp(1.45, -0.15, p.arm));
  // 尖刺肩甲
  for (const [x, d] of [[-24, -1], [23, 1]]) {
    ink(ctx, iron, [[x - 13, -87 + cr], [x - 11 + d * 2, -102 + cr], [x + d * 13, -116 + cr], [x + 3, -103 + cr], [x + 13, -100 + cr, x + 13, -86 + cr], [x, -93 + cr, x - 13, -87 + cr]]);
    edge(ctx, C, [[x - 13, -87 + cr], [x - 11 + d * 2, -102 + cr], [x + d * 13, -116 + cr]]);
  }
  chain(ctx, C, far, [(far[0] + near[0]) / 2, -6 - p.arm * 14 + sway(2)], near, 12);
}

// 李化元：方冠長鬚的中年修士，寬袍大袖、手持拂塵
export function lihuayuan(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o);
  const gray = mix(C.steel, C.fill, 0.28);
  arm(ctx, back(C), p, -10, -70 + cr, { len: 17, drop: 32 });
  const robe = [[-12, -77 + cr], [-19, -55, -17, -36], [-21 - st * 0.4, -18, -28 - st, 0]];
  ink(ctx, C, [...robe, [0, 4, 23 + st, 0], [14, -30, 14, -46], [17, -66, 12, -77 + cr], [0, -83 + cr, -12, -77 + cr]]);
  edge(ctx, C, robe);
  line(ctx, C.wash, 4.5, [[6, -77 + cr], [1, -55, -2, -2]]);
  line(ctx, C.wash, 4, [[-16, -45], [13, -45]]);
  head(ctx, C, p, 1.5, -87 + cr, {
    over: () => {
      // 方冠與垂帶
      ink(ctx, tint(C, C.light, C.fill), [[-10, -8], [-12, -24], [4, -24], [5, -9]]);
      line(ctx, C.gold, 2.6, [[-10, -9], [5, -10]]); line(ctx, C.gold, 1.6, [[-12, -24], [4, -24]]);
      line(ctx, C.wash, 3, [[-9, -12], [-18, -9, -18 - p.step * 5, 10 + sway(1)]]);
      fill(ctx, gray, [[1, 2], [9, 1], [17, 14, 12 + sway(2), 37], [9, 25, 5, 28], [6, 15, 0, 6]]);
      line(ctx, gray, 2.2, [[6, 2], [12, 4, 13, 12]]);
    },
  });
  const h = arm(ctx, C, p, 5, -71 + cr, { len: 24, drop: 34, hand: false });
  const a = lerp(-1.25, -0.25, p.arm);
  const tx = h.x + Math.cos(a) * 16, ty = h.y + Math.sin(a) * 16;
  line(ctx, C.gold, 3, [[h.x - Math.cos(a) * 8, h.y - Math.sin(a) * 8], [tx, ty]]);
  const k = p.arm, w = sway(3);
  fill(ctx, C.steel, [[tx - 2, ty - 1], [tx + 14 + k * 14, ty - 16 + k * 12, tx + 19 + k * 23 + w, ty + 6], [tx + 22 + k * 24, ty + 24 - k * 16, tx + 14 + k * 33 + w, ty + 37 - k * 33],
    [tx + 13 + k * 14, ty + 17 - k * 9, tx + 10 + k * 10, ty + 9], [tx + 7, ty + 1, tx + 1, ty + 2]]);
  line(ctx, C.dark, 0.9, [[tx + 2, ty], [tx + 15 + k * 12, ty - 7 + k * 8, tx + 15 + k * 28, ty + 30 - k * 24]]);
  oval(ctx, C.skin, h.x, h.y, 3);
}

// 向之禮：矮胖不修邊幅的老者，大斗笠、圓肚、捲褲管，提酒葫蘆
export function xiangzhili(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o, 0.7);
  for (const [d, K] of [[-1, back(C)], [1, C]]) {
    const x = d * (10 + st * 0.6);
    ink(ctx, K, [[d * 8 - 9, -30], [x - 8, -16], [x + 9, -16], [d * 8 + 9, -30]]);
    line(ctx, C.skin, 5, [[x, -15], [x, -4]]);
    fill(ctx, K.dark, [[x - 6, -5], [x + 10, -4], [x + 12, 0], [x - 6, 0]]);
  }
  const belly = [[-10, -66 + cr], [-25, -62 + cr, -24, -42], [-25, -25, -10 - st * 0.3, -23]];
  ink(ctx, C, [...belly, [6, -18, 18 + st * 0.3, -26], [34, -40, 25, -55 + cr], [19, -66 + cr, 8, -67 + cr]]);
  edge(ctx, C, belly);
  line(ctx, C.wash, 3, [[2, -67 + cr], [6, -48, 22, -40], [27, -42, 28, -46]]);
  line(ctx, C.wash, 5, [[-23, -36], [2, -27, 25, -35]]);
  fill(ctx, mix(C.wash, C.fill, 0.5), [[-18, -55], [-8, -57], [-7, -46], [-17, -45]]); // 補丁
  head(ctx, C, p, 6, -70 + cr, {
    over: () => {
      oval(ctx, C.skin, 7.5, 0, 3.2);
      fill(ctx, C.steel, [[-3, 1], [3, 6, 9, 3], [14, 5], [11, 9], [13, 15 + sway(1, 1)], [6, 13], [3, 19], [0, 10], [-7, 9], [-3, 1]]);
      ctx.rotate(-0.16);
      const hat = tint(C, mix(C.gold, C.steel, 0.2), mix(C.gold, C.fill, 0.25), mix(C.gold, C.fill, 0.6));
      ink(ctx, hat, [[-27, -3], [-10, -11, 0, -21], [9, -11, 29, -5], [0, -9, -27, -3]], 30);
      line(ctx, C.dark, 1.4, [[-27, -3], [0, -9, 29, -5]]);
      for (const x of [-12, 13]) line(ctx, C.dark, 0.9, [[0, -20], [x, -8]]);
    },
  });
  const h = arm(ctx, C, p, 8, -59 + cr, { len: 23, drop: 8, width: 6, hand: false, lift: 0.08 });
  ctx.save();
  ctx.translate(h.x + 2, h.y); ctx.rotate(-p.arm * 1.25 + sway(2, 0.04));
  const jar = tint(C, mix(C.wash, C.steel, 0.35), C.wash, mix(C.wash, C.fill, 0.45));
  for (const [y, r] of [[11, 11], [-4, 7]]) ink(ctx, jar, [[-r, y], [-r, y - r * 1.3, 0, y - r], [r, y - r * 1.3, r, y], [r, y + r * 1.3, 0, y + r], [-r, y + r * 1.3, -r, y]], 30);
  line(ctx, C.gold, 3.4, [[0, -11], [0, -15]]); line(ctx, C.dark, 2, [[-5, 2], [5, 2]]);
  ctx.restore();
  oval(ctx, C.skin, h.x, h.y, 3.4);
}

// 馬良：束巾少年，手持等身巨筆，身後畫卷飄帶
export function maliang(ctx, C, p, o) {
  const { cr, st, sway } = stance(ctx, p, o);
  // 畫卷：自身後捲到腳邊的長紙帶
  const w = sway(0, 3), k = p.wing;
  const scroll = [[4, -54 + cr], [-30, -80 - k * 14 + w, -44 - k * 8, -54], [-55 - k * 8, -30 + w, -36 - st, -16]];
  line(ctx, C.wash, 13, scroll); line(ctx, C.steel, 10, scroll);
  for (const [x, y] of [[-30, -63], [-44, -49], [-44, -29]]) line(ctx, C.dark, 2, [[x - k * 6, y - k * 4], [x + 3 - k * 6, y + 3, x + 1 - k * 6, y + 7]]);
  line(ctx, C.gold, 5, [[-42 - st, -21], [-30 - st, -10]]);
  legs(ctx, C, p, st, -30 + cr * 0.5);
  ink(ctx, C, [[-8, -73 + cr], [-12, -56, -9, -46], [-15 - st * 0.5, -18], [0, -13, 15 + st * 0.5, -18], [8, -46], [11, -62, 8, -73 + cr]]);
  line(ctx, C.wash, 4, [[-10, -45], [8, -45]]);
  line(ctx, C.wash, 2, [[5, -73 + cr], [0, -60, -5, -46]]);
  head(ctx, C, p, 1.5, -82 + cr, {
    over: () => {
      ink(ctx, tint(C, C.wash, mix(C.wash, C.fill, 0.3)), [[7, -5], [6, -18, -4, -17], [-12, -15, -8, -3], [-4, -8, 7, -5]]);
      for (const [x, y] of [[-23, -10], [-20, 4]]) line(ctx, C.wash, 3.4, [[-8, -9], [-14, -15, x - p.step * 3, y + sway(x, 2)]]);
    },
  });
  // 巨筆：待機豎持，出招向前揮掃
  const h = arm(ctx, C, p, 4, -68 + cr, { len: 24, drop: 12, hand: false });
  ctx.save();
  ctx.translate(h.x, h.y); ctx.rotate(lerp(0.28, 1.35, p.arm));
  line(ctx, mix(C.gold, C.fill, 0.2), 5, [[0, 36], [0, -30]]);
  oval(ctx, C.gold, 0, 37, 4);
  fill(ctx, C.gold, [[-6, -35], [6, -35], [4, -28], [-4, -28]]);
  fill(ctx, C.steel, [[-7, -35], [-12, -45, -7, -51], [7, -51], [12, -45, 7, -35]]);
  fill(ctx, C.hair, [[-8, -47], [-11, -55, 2 + sway(1, 1.5), -68], [2, -57, 9, -51], [11, -46, 8, -45], [0, -50, -8, -47]]);
  ctx.restore();
  oval(ctx, C.skin, h.x, h.y, 3);
  if (p.arm > 0.3) {
    const a = (p.arm - 0.3) / 0.7;
    line(ctx, rgba(C.wash, a * 0.85), 6 * a, [[h.x + 34, h.y - 45], [h.x + 78, h.y - 25, h.x + 57, h.y + 14]]);
    oval(ctx, rgba(C.wash, a), h.x + 50, h.y + 24, 3.4);
  }
}
