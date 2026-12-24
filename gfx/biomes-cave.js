// 地貌：洞府秘室。四種洞形（低矮甬道、高闊石室、地下水潭、晶脈洞）依 R 決定，約三成房號另有通往外界的裂口。
// 岩色取自墨色與冷灰，不隨天色染色；暖色只來自燈火。佈局記在 kit.plan，供地面接續。
import { lerp, mix, rgba } from './util.js';
import { ELEMENTS as E, GOLD } from './palette.js';
import { box, crag, fade, halo, mist, oval, pale, pen, quad, ring, seg, shape } from './ink.js';
import { FLAME } from './biomes-outdoor.js';

const GREY = mix(E.water, E.earth, 0.52);
// d 越大越亮（越遠）
const stone = (P, d) => mix(P.ink, GREY, d * (P.night ? 0.56 : 1));
const daylight = (P) => mix(P.low, E.ice, P.night ? 0.2 : 0.42);

// 在形狀內施皴：深淺短筆順岩理而下
function texture(ctx, pts, P, d, R, h) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.max(0, Math.min(...ys)), y1 = Math.max(...ys);
  const n = Math.min(260, ((x1 - x0) * (y1 - y0)) / (h * h * 0.0045));
  ctx.save();
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.clip();
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = R.range(x0, x1), y = R.range(y0, y1), len = h * R.range(0.03, 0.11), lean = R.range(-0.5, 0.5);
    const lit = R() < 0.3;
    ctx.globalAlpha = R.range(0.1, lit ? 0.3 : 0.45);
    pen(ctx, stone(P, lit ? d + 0.28 : d * 0.35), h * R.range(0.004, 0.018));
    quad(ctx, x, y, x + lean * len * 0.2, y + len * 0.6, x + lean * len, y + len);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// 一塊岩體：上下漸層加皴
function mass(ctx, pts, P, top, bottom, R, h, alpha = 1) {
  const ys = pts.map((p) => p[1]);
  shape(ctx, pts, fade(ctx, Math.min(...ys), Math.max(...ys), stone(P, top), stone(P, bottom), alpha, alpha));
  texture(ctx, pts, P, (top + bottom) / 2, R, h);
}

// 受光的岩緣：斷續、粗細不一
function glint(ctx, pts, color, R, h, alpha) {
  ctx.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) {
    if (R() < 0.45) continue;
    pen(ctx, rgba(color, alpha * R.range(0.3, 1)), h * R.range(0.004, 0.014));
    seg(ctx, ...pts[i - 1], ...pts[i]);
  }
}

// 石燈：固定暖光
export function lamp(ctx, x, base, s, P) {
  halo(ctx, x, base - s * 1.05, s * 2.6, FLAME, P.night ? 0.56 : 0.42);
  const c = P.depth(0.1);
  shape(ctx, [[x - s * 0.22, base], [x - s * 0.1, base - s * 0.2], [x - s * 0.07, base - s * 0.72], [x - s * 0.22, base - s * 0.86], [x + s * 0.22, base - s * 0.86], [x + s * 0.07, base - s * 0.72], [x + s * 0.1, base - s * 0.2], [x + s * 0.22, base]], c);
  ctx.fillStyle = pale(FLAME, 0.15);
  ctx.beginPath(); ctx.moveTo(x, base - s * 1.3); ctx.quadraticCurveTo(x + s * 0.17, base - s * 0.98, x, base - s * 0.88); ctx.quadraticCurveTo(x - s * 0.17, base - s * 0.98, x, base - s * 1.3); ctx.fill();
}

// 後壁：不透明，蓋住天空
function caveFar(ctx, w, h, { P, R, gy }) {
  box(ctx, fade(ctx, 0, gy, stone(P, 0.18), stone(P, 0.46)), 0, 0, w, h);
  for (let i = 0; i < w / 12; i++) {
    halo(ctx, R() * w, R() * gy, h * R.range(0.1, 0.34), stone(P, R() < 0.5 ? 0.68 : 0.08), R.range(0.14, 0.38), R.range(0.4, 0.9));
  }
  // 層理
  ctx.lineCap = 'round';
  for (let i = 0; i < w / h * 9; i++) {
    let x = R() * w, y = R.range(0.08, 1) * gy;
    pen(ctx, stone(P, R() < 0.3 ? 0.68 : 0.08), h * R.range(0.004, 0.012));
    ctx.globalAlpha = R.range(0.15, 0.4);
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let j = 0; j < 4; j++) { x += h * R.range(0.05, 0.14); y += h * R.range(-0.025, 0.035); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// 鐘乳：成簇，長短相間
function drips(ctx, x, y, len, P, d, R, h) {
  const n = 2 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) {
    const cx = x + (i - (n - 1) / 2) * h * R.range(0.035, 0.06), L = len * (i === (n >> 1) ? 1 : R.range(0.25, 0.7)), hw = h * 0.012 + L * 0.09;
    const k = R.range(-0.35, 0.35) * hw;
    shape(ctx, [[cx - hw, y - h * 0.02], [cx - hw * 0.42, y + L * 0.3], [cx - hw * 0.22 + k, y + L * 0.7], [cx + k, y + L], [cx + hw * 0.2 + k, y + L * 0.62], [cx + hw * 0.5, y + L * 0.28], [cx + hw, y - h * 0.02]], fade(ctx, y, y + L, stone(P, d * 0.5), stone(P, d)));
    pen(ctx, rgba(stone(P, d + 0.3), 0.5), Math.max(0.6, h * 0.004));
    seg(ctx, cx - hw * 0.5, y + L * 0.18, cx - hw * 0.2 + k, y + L * 0.7, cx + k, y + L * 0.96);
  }
}

// 洞頂：不平的岩層加鐘乳
function ceiling(ctx, w, h, P, R, noise, { base, amp, dip = 0, groups, len }) {
  const o = R() * 60;
  const line = (x) => h * (base + (noise((x / w) * 9 + o) - 0.5) * amp * 2 + dip * Math.max(0, 1 - Math.abs(x / w - 0.5) * 2.2));
  for (const [d, off, k] of [[0.34, 0.05, 0.7], [0.12, 0, 1]]) {
    for (let i = 0; i < (w / h) * groups; i++) {
      const x = R() * w, mid = Math.abs(x / w - 0.5) < 0.3;
      drips(ctx, x, line(x) + off * h, h * len * k * R.range(0.35, mid ? 0.65 : 1.2), P, d, R, h);
    }
    const pts = [[-4, -4]];
    for (let x = -4; x <= w + h * 0.14; x += h * R.range(0.07, 0.14)) pts.push([x, line(x) + (off + R.range(-0.025, 0.025)) * h]);
    pts.push([w + 4, -4]);
    mass(ctx, pts, P, d * 0.4, d, R, h);
  }
}

// 兩側洞壁：三層，愈前愈深
function walls(ctx, w, h, P, R, side, reachBig, reachSmall) {
  for (const s of [0, 1]) {
    const reach = h * (s === side ? reachBig : reachSmall);
    for (const [k, d] of [[1.7, 0.36], [1.25, 0.23], [0.8, 0.08]]) {
      const raw = [[1.3, 0.04], [0.86, 0.18], [0.98, 0.3], [0.62, 0.44], [0.74, 0.55], [0.42, 0.66], [0.78, 0.76], [1.2, 0.86]].map(([a, b]) => [a * reach * k * R.range(0.75, 1.2), (b + R.range(-0.04, 0.04)) * h]);
      const edge = crag(raw, R, 0.18).map(([a, b]) => [s ? w - a : a, b]);
      const out = s ? w + 8 : -8;
      mass(ctx, [[out, -8], ...edge, [out, h * 0.92]], P, d * 0.6, d, R, h);
      glint(ctx, edge, mix(stone(P, d + 0.34), FLAME, 0.3), R, h, 0.3);
    }
  }
}

// 裂口：岩壁由外往內逐層變亮，孔緣前後兩層，光斑落地
function crevice(ctx, ox, h, P, R, noise, base, gy) {
  const oh = h * R.range(0.48, 0.58), ow = h * R.range(0.1, 0.16), cy = base - oh * 0.5;
  const light = daylight(P), lean = R.range(-0.5, 0.5);
  const outline = () => crag([[-0.9, 0], [-0.55, -0.22], [-1.05, -0.5], [-0.35, -0.68], [-0.45, -0.92], [0.1, -1.06], [0.28, -0.76], [0.95, -0.66], [0.55, -0.38], [1.1, -0.12], [0.8, 0]].map(([a, b]) => [ox + (a - b * lean * 0.8 - lean * 0.4) * ow * R.range(0.82, 1.18), base + b * oh * R.range(0.92, 1.08)]), R, 0.22);
  const scaled = (pts, k, dx = 0) => pts.map(([x, y]) => [ox + (x - ox) * k + dx, cy + (y - cy) * k]);
  halo(ctx, ox, cy, oh * 1.9, light, P.night ? 0.2 : 0.34);
  // 由外往內逐層變亮；每層岩面各自起伏並施皴，不成同心圈
  for (let i = 0; i < 7; i++) {
    const k = 2.5 - i * 0.2;
    const ring1 = scaled(outline(), k, R.range(-0.3, 0.3) * ow);
    shape(ctx, ring1, rgba(mix(stone(P, 0.66), light, i / 7), 0.13 + i * 0.012));
    texture(ctx, ring1, P, 0.3 + i * 0.05, R, h * 0.7);
  }
  // 孔壁厚度：受光的岩面，再向內退一層才是天光
  const hole = outline();
  shape(ctx, scaled(hole, 1.1, -ow * 0.08), mix(stone(P, 0.62), light, 0.45));
  const inner = scaled(hole, 0.92, ow * 0.1);
  shape(ctx, inner, fade(ctx, base - oh, base, mix(light, P.mid, 0.3), pale(light, P.night ? 0.05 : 0.45)));
  ctx.save(); ctx.clip();
  for (const [k, a] of [[0.32, 0.35], [0.18, 0.55]]) {
    const o = R() * 60;
    const pts = [[ox - ow * 3, base]];
    for (let i = 0; i <= 12; i++) pts.push([ox - ow * 2 + (i / 12) * ow * 4, base - oh * (k + (noise(i * 0.7 + o) - 0.5) * 0.24)]);
    pts.push([ox + ow * 3, base]);
    shape(ctx, pts, rgba(stone(P, 0.55), a));
  }
  ctx.restore();
  // 前緣岩塊遮住一角，做出層次
  for (const [s, hi, d] of [[-1, R.range(0.66, 0.92), 0.26], [1, R.range(0.3, 0.55), 0.16]]) {
    const pts = crag([[ox + s * ow * 3.6, base + h * 0.04], [ox + s * ow * 2.4, base - oh * hi * 0.7], [ox + s * ow * 1.5, base - oh * hi], [ox + s * ow * 0.7, base - oh * hi * 0.72], [ox + s * ow * 0.95, base - oh * hi * 0.4], [ox + s * ow * 0.2, base - oh * 0.1], [ox + s * ow * 0.1, base + h * 0.04]], R, 0.2);
    mass(ctx, pts, P, d + 0.1, d, R, h);
    glint(ctx, pts.slice(pts.length >> 1), light, R, h, 0.55);
  }
  // 斜入的光
  const g = fade(ctx, cy, gy + h * 0.04, light, light, P.night ? 0.12 : 0.22, 0);
  shape(ctx, [[ox - ow * 0.5, cy - oh * 0.2], [ox + ow * 0.5, cy - oh * 0.2], [ox + ow * 2.2 - lean * ow * 2, gy + h * 0.04], [ox - ow * 1.4 - lean * ow * 2, gy + h * 0.04]], g);
  mist(ctx, ox * 2, base, h * 0.06, light, P.night ? 0.08 : 0.2, R, 5);
  return { x: ox - lean * ow, r: ow * 3 };
}

// 靠壁的岩柱：上下粗、中段細
function column(ctx, x, half, P, d, R, h, gy) {
  const prof = [2.3, 1.2, 0.84, 0.68, 0.78, 1.02, 1.9];
  const at = (k, i, s) => [x + s * half * k * R.range(0.82, 1.18), (i / (prof.length - 1)) * (gy + h * 0.04)];
  const L = prof.map((k, i) => at(k, i, -1)), Rt = prof.map((k, i) => at(k, i, 1));
  const left = crag(L, R, 0.1), right = crag(Rt, R, 0.1);
  mass(ctx, [...left, ...[...right].reverse()], P, d * 0.7, d, R, h);
  glint(ctx, left, mix(stone(P, d + 0.4), FLAME, 0.35), R, h, 0.7);
}

function stalagmite(ctx, x, base, s, P, d, R) {
  const k = R.range(-0.12, 0.12) * s;
  shape(ctx, [[x - s * 0.34, base], [x - s * 0.2, base - s * 0.3], [x - s * 0.12 + k, base - s * 0.72], [x + k, base - s], [x + s * 0.1 + k, base - s * 0.68], [x + s * 0.16, base - s * 0.34], [x + s * 0.38, base]], fade(ctx, base - s, base, stone(P, d + 0.12), stone(P, d)));
  pen(ctx, rgba(stone(P, d + 0.36), 0.5), Math.max(0.6, s * 0.03));
  seg(ctx, x - s * 0.2, base - s * 0.28, x - s * 0.1 + k, base - s * 0.72, x + k, base - s * 0.98);
}

function crystal(ctx, x, y, s, gem, P, R) {
  halo(ctx, x, y - s * 0.4, s * 1.5, gem, P.night ? 0.5 : 0.34);
  const n = 4 + Math.floor(R() * 3);
  for (let i = 0; i <= n; i++) {
    const main = i === n;
    const a = -Math.PI / 2 + (main ? R.range(-0.2, 0.2) : (i / (n - 1) - 0.5) * 1.9 + R.range(-0.15, 0.15));
    const L = s * (main ? 1 : R.range(0.34, 0.72)), hw = L * 0.13;
    const ux = Math.cos(a), uy = Math.sin(a), bx = x + ux * s * 0.06;
    const p = (l, t) => [bx + ux * l - uy * t, y + uy * l + ux * t];
    shape(ctx, [p(0, -hw), p(L * 0.78, -hw), p(L, 0), p(L * 0.78, hw), p(0, hw)], mix(gem, stone(P, 0.2), 0.35));
    shape(ctx, [p(0, -hw * 0.1), p(L * 0.8, -hw * 0.1), p(L, 0), p(L * 0.78, hw), p(0, hw)], pale(gem, P.night ? 0.2 : 0.42));
  }
  shape(ctx, [[x - s * 0.4, y + s * 0.1], [x - s * 0.22, y - s * 0.12], [x + s * 0.05, y - s * 0.04], [x + s * 0.3, y - s * 0.14], [x + s * 0.44, y + s * 0.1]], stone(P, 0.14));
}

// 丹爐或石榻
function relic(ctx, x, foot, s, P, R) {
  if (R() < 0.5) {
    halo(ctx, x, foot - s * 0.5, s * 2.2, FLAME, 0.3);
    const c = stone(P, 0.1);
    ctx.fillStyle = c;
    oval(ctx, x, foot - s * 0.62, s * 0.6, s * 0.46);
    ctx.fillRect(x - s * 0.66, foot - s * 1.06, s * 1.32, s * 0.12);
    shape(ctx, [[x - s * 0.4, foot - s * 1.04], [x, foot - s * 1.4], [x + s * 0.4, foot - s * 1.04]], c);
    for (const k of [-0.42, 0.42]) ctx.fillRect(x + k * s - s * 0.06, foot - s * 0.35, s * 0.12, s * 0.42);
    ctx.fillStyle = rgba(FLAME, 0.9);
    for (const k of [-0.26, 0, 0.26]) ctx.fillRect(x + k * s - s * 0.045, foot - s * 0.7, s * 0.09, s * 0.16);
    box(ctx, rgba(GOLD, 0.7), x - s * 0.58, foot - s * 0.82, s * 1.16, Math.max(1, s * 0.05));
  } else {
    box(ctx, stone(P, 0.5), x - s * 1.4, foot - s * 0.45, s * 2.8, s * 0.2);
    ctx.fillStyle = stone(P, 0.14);
    for (const k of [-1.15, 0.9]) ctx.fillRect(x + k * s, foot - s * 0.26, s * 0.26, s * 0.34);
    ctx.fillStyle = mix(stone(P, 0.34), E.earth, 0.35);
    oval(ctx, x, foot - s * 0.55, s * 0.55, s * 0.18);
  }
}

// 低矮甬道：一重重不規則的拱，向深處收窄
function tunnel(ctx, w, h, P, R, noise, k, at, side, cx) {
  const { gy } = k;
  halo(ctx, cx, gy - h * 0.18, h * 0.8, FLAME, P.night ? 0.34 : 0.26);
  const span = Math.min(w * 0.5, h * 2.3);
  for (const [a, b, d] of [[0.36, 0.42, 0.4], [0.62, 0.52, 0.28], [0.98, 0.64, 0.17]]) {
    const x = lerp(cx, w / 2, a * 0.4);
    const arch = crag([[x - span * a, h * 1.02], [x - span * a * 0.95, gy - h * b * 0.42], [x - span * a * 0.6, gy - h * b * 0.9], [x + R.range(-0.2, 0.2) * span * a, gy - h * b], [x + span * a * 0.66, gy - h * b * 0.86], [x + span * a * 0.97, gy - h * b * 0.36], [x + span * a, h * 1.02]], R, 0.13);
    const ring1 = [[-8, h * 1.02], [-8, -8], [w + 8, -8], [w + 8, h * 1.02], ...[...arch].reverse()];
    mass(ctx, ring1, P, d * 0.5, d, R, h);
    glint(ctx, arch, mix(stone(P, d + 0.36), FLAME, 0.4), R, h, 0.5);
    for (let i = 3; i < arch.length - 3; i += 5) if (arch[i][1] < gy - h * b * 0.72 && R() < 0.7) drips(ctx, arch[i][0], arch[i][1], h * R.range(0.08, 0.15), P, d * 0.6, R, h);
    mist(ctx, w, gy - h * 0.02, h * 0.07, stone(P, 0.8), P.night ? 0.12 : 0.26, R, 5);
  }
  // 壁燈沿甬道漸遠漸小
  ceiling(ctx, w, h, P, R, noise, { base: 0.09, amp: 0.05, dip: 0.07, groups: 1.6, len: 0.14 });
  walls(ctx, w, h, P, R, side, R.range(0.5, 0.7), R.range(0.34, 0.46));
  lamp(ctx, lerp(cx, at(0.08), 0.35), gy - h * 0.02, h * 0.13, P);
  k.plan.lamps = [at(R.range(0.19, 0.25)), at(R.range(0.8, 0.86))];
  lamp(ctx, k.plan.lamps[0], gy + h * 0.02, h * R.range(0.24, 0.29), P);
  if (R() < 0.6) lamp(ctx, k.plan.lamps[1], gy + h * 0.02, h * R.range(0.17, 0.22), P);
}

// 高闊石室：穹頂高遠、巨柱、石階高台
function vault(ctx, w, h, P, R, noise, k, at, side) {
  const { gy } = k;
  halo(ctx, w * 0.5, gy - h * 0.42, h * 1.2, stone(P, 0.95), 0.5, 0.7);
  // 遠柱與高龕
  const n = Math.max(3, Math.round((w / h) * 1.1));
  for (let i = 0; i < n; i++) {
    const x = ((i + R.range(0.2, 0.8)) / n) * w, half = h * R.range(0.025, 0.05);
    shape(ctx, [[x - half * 2, 0], [x - half, h * 0.2], [x - half * 0.8, gy - h * 0.14], [x - half * 1.8, gy], [x + half * 1.8, gy], [x + half * 0.8, gy - h * 0.14], [x + half, h * 0.2], [x + half * 2, 0]], rgba(stone(P, 0.3), 0.55));
  }
  mist(ctx, w, gy - h * 0.16, h * 0.14, stone(P, 0.85), P.night ? 0.16 : 0.34, R, 6);
  // 石階高台與丹爐／石榻
  const cx = at(R.range(0.46, 0.55)), s = h * R.range(0.13, 0.16);
  for (let i = 0; i < 3; i++) {
    const hw = h * (0.82 - i * 0.17), y = gy - i * h * 0.04;
    shape(ctx, [[cx - hw, y + h * 0.02], [cx - hw * 0.96, y - h * 0.04], [cx + hw * 0.96, y - h * 0.04], [cx + hw, y + h * 0.02]], stone(P, 0.24 - i * 0.02));
    box(ctx, stone(P, 0.62), cx - hw * 0.96, y - h * 0.04, hw * 1.92, Math.max(1, h * 0.008));
  }
  relic(ctx, cx, gy - h * 0.13, s, P, R);
  column(ctx, at(R.range(0.75, 0.82)), h * R.range(0.07, 0.095), P, 0.22, R, h, gy);
  column(ctx, at(R.range(0.2, 0.27)), h * R.range(0.045, 0.065), P, 0.3, R, h, gy);
  ceiling(ctx, w, h, P, R, noise, { base: 0.015, amp: 0.035, groups: 0.55, len: 0.36 });
  walls(ctx, w, h, P, R, side, R.range(0.26, 0.4), R.range(0.14, 0.22));
  k.plan.lamps = [at(R.range(0.13, 0.17)), at(R.range(0.66, 0.71)), at(R.range(0.87, 0.9))];
  k.plan.lamps.forEach((x, i) => lamp(ctx, x, gy + h * 0.02, h * [0.3, 0.19, 0.24][i], P));
}

// 地下水潭：靜水倒影、水中石筍、滴水漣漪
function lake(ctx, w, h, P, R, noise, k, at, side) {
  const { gy } = k;
  const y0 = gy - h * R.range(0.18, 0.22);
  const cx = at(R.range(0.42, 0.6));
  const gem = R.pick([E.water, E.wind, E.ice]);
  halo(ctx, cx, y0 - h * 0.16, h * 0.9, gem, P.night ? 0.3 : 0.24, 0.7);
  // 對岸岩堆
  const far = [[-8, y0 + 2]];
  for (let x = -8; x <= w + h * 0.3; x += h * R.range(0.12, 0.26)) far.push([x, y0 - h * R.range(0.02, 0.2) * (Math.abs(x - cx) < h * 0.5 ? 0.35 : 1)]);
  far.push([w + 8, y0 + 2]);
  mass(ctx, crag(far, R, 0.14, 2), P, 0.34, 0.22, R, h);
  // 水面
  const water = mix(stone(P, 0.28), E.water, P.night ? 0.14 : 0.28);
  box(ctx, fade(ctx, y0, gy, mix(water, gem, 0.45), mix(water, P.ink, 0.5)), 0, y0, w, h - y0);
  for (let i = 1; i < far.length - 1; i++) {
    const [x, y] = far[i];
    shape(ctx, [[x - h * 0.08, y0], [x, y0 + (y0 - y) * 0.8], [x + h * 0.08, y0]], rgba(stone(P, 0.12), 0.45));
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < w * 0.22; i++) {
    const t = R(), x = R() * w, y = y0 + 2 + t * (gy - y0), len = h * R.range(0.04, 0.16);
    pen(ctx, rgba(R() < 0.6 ? pale(gem, 0.4) : P.ink, R.range(0.2, 0.55)), h * lerp(0.004, 0.009, t));
    seg(ctx, x, y, x + len, y);
  }
  halo(ctx, cx, y0 + h * 0.07, h * 0.6, pale(gem, 0.4), P.night ? 0.3 : 0.42, 0.22);
  box(ctx, rgba(pale(gem, 0.5), 0.55), 0, y0, w, Math.max(1, h * 0.006));
  // 水中石筍與倒影、漣漪
  for (let i = 0; i < 3 + Math.floor(R() * 3); i++) {
    const x = at([0.1, 0.24, 0.78, 0.9, 0.5][i] + R.range(-0.04, 0.04)), y = y0 + h * R.range(0.05, 0.13), s = h * (i === 4 ? 0.09 : R.range(0.16, 0.32));
    ctx.globalAlpha = 0.3;
    ctx.save(); ctx.translate(0, y * 2); ctx.scale(1, -0.7); stalagmite(ctx, x, y / 0.7 - y * (1 / 0.7 - 1), s, P, 0.1, R); ctx.restore();
    ctx.globalAlpha = 1;
    stalagmite(ctx, x, y, s, P, 0.16, R);
    pen(ctx, rgba(pale(gem, 0.55), 0.7), Math.max(0.7, h * 0.005));
    ring(ctx, x, y, s * 0.46, s * 0.07);
  }
  for (const t of [R.range(0.3, 0.45), R.range(0.56, 0.72)]) {
    const x = at(t), y = y0 + h * R.range(0.07, 0.13);
    pen(ctx, rgba(pale(gem, 0.55), 0.6), Math.max(0.7, h * 0.004));
    for (const r of [0.03, 0.07, 0.12]) ring(ctx, x, y, h * r, h * r * 0.16);
    const dy = y - h * R.range(0.08, 0.24), r = h * 0.009;
    ctx.fillStyle = rgba(pale(gem, 0.6), 0.85);
    ctx.beginPath(); ctx.moveTo(x, dy - r * 2.6); ctx.quadraticCurveTo(x + r * 1.5, dy + r, x, dy + r); ctx.quadraticCurveTo(x - r * 1.5, dy + r, x, dy - r * 2.6); ctx.fill();
  }
  ceiling(ctx, w, h, P, R, noise, { base: 0.07, amp: 0.05, groups: 1.3, len: 0.3 });
  walls(ctx, w, h, P, R, side, R.range(0.36, 0.56), R.range(0.2, 0.3));
  k.plan.lamps = [at(R.range(0.16, 0.2))];
  lamp(ctx, k.plan.lamps[0], gy + h * 0.02, h * 0.27, P);
  if (R() < 0.6) lamp(ctx, at(R.range(0.83, 0.88)), y0 + h * 0.03, h * 0.13, P);
}

// 晶脈洞：發光的礦脈爬滿岩壁，巨晶成叢
function veins(ctx, w, h, P, R, noise, k, at, side) {
  const { gy } = k;
  const gem = R.pick([E.thunder, E.wind, E.water, E.wood]);
  halo(ctx, w * 0.5, gy - h * 0.3, h * 1.1, gem, P.night ? 0.3 : 0.24, 0.65);
  const rocks = [[-8, gy]];
  for (let x = -8; x <= w + h * 0.3; x += h * R.range(0.18, 0.4)) rocks.push([x, gy - h * R.range(0.06, 0.34)]);
  rocks.push([w + 8, gy]);
  mass(ctx, crag(rocks, R, 0.18, 2), P, 0.36, 0.22, R, h);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < (w / h) * 1.6; i++) {
    let x = R() * w, y = h * R.range(0.14, 0.62);
    const d = R.pick([-1, 1]), pts = [x, y];
    for (let j = 0; j < 6; j++) { x += d * h * R.range(0.03, 0.12); y += h * R.range(-0.04, 0.09); pts.push(x, y); }
    for (const [c, a, wd] of [[gem, 0.22, 0.035], [gem, 0.7, 0.01], [pale(gem, 0.7), 0.8, 0.004]]) { pen(ctx, rgba(c, a), h * wd); seg(ctx, ...pts); }
    seg(ctx, pts[4], pts[5], pts[4] + d * h * R.range(0.02, 0.08), pts[5] + h * R.range(0.05, 0.12));
  }
  ceiling(ctx, w, h, P, R, noise, { base: 0.07, amp: 0.06, groups: 0.9, len: 0.24 });
  walls(ctx, w, h, P, R, side, R.range(0.4, 0.58), R.range(0.24, 0.34));
  k.plan.lamps = [at(R.range(0.22, 0.27))];
  lamp(ctx, k.plan.lamps[0], gy + h * 0.02, h * 0.23, P);
  crystal(ctx, at(R.range(0.09, 0.15)), gy, h * R.range(0.46, 0.58), gem, P, R);
  crystal(ctx, at(R.range(0.8, 0.87)), gy, h * R.range(0.28, 0.4), gem, P, R);
  crystal(ctx, at(R.range(0.46, 0.56)), gy - h * 0.02, h * R.range(0.15, 0.2), gem, P, R);
  for (let i = 0; i < 2; i++) {
    // 洞頂倒生的晶簇
    const x = at(R.range(i ? 0.6 : 0.22, i ? 0.74 : 0.36)), y = h * 0.09;
    ctx.save(); ctx.translate(0, y * 2); ctx.scale(1, -1); crystal(ctx, x, y, h * R.range(0.12, 0.2), gem, P, R); ctx.restore();
  }
  k.plan.gem = gem;
}

function cave(ctx, w, h, k) {
  const { P, R, noise, gy } = k;
  const type = Math.floor(R() * 4);
  const open = R() < 0.3;
  const side = R() < 0.5 ? 0 : 1;
  const at = (t) => (side ? 1 - t : t) * w;
  k.plan = { lamps: [] };
  // 裂口先畫在後壁上，之後的岩體蓋在前面；水潭洞的裂口開在水面之上
  const ox = at(R.range(0.4, 0.6));
  if (open) k.plan.light = crevice(ctx, ox, h, P, R, noise, type === 2 ? gy - h * 0.19 : gy - h * 0.02, gy);
  [tunnel, vault, lake, veins][type](ctx, w, h, P, R, noise, k, at, side, ox);
}

// 石質地面：板石、裂紋、燈影與落地天光
function caveFloor(ctx, w, h, { P, R, noise, gy, plan }) {
  const o = R() * 60;
  const line = (x) => gy + (noise((x / w) * 14 + o) - 0.5) * h * 0.045;
  const top = [[-4, h]];
  for (let x = -4; x <= w + 6; x += 5) top.push([x, line(x)]);
  top.push([w + 6, h]);
  shape(ctx, top, fade(ctx, gy - h * 0.02, h, stone(P, 0.36), stone(P, 0.06)));
  ctx.lineCap = 'round';
  for (let i = 0; i < (w / h) * 12; i++) {
    const x = R() * w, y = line(x) + h * R.range(0.012, 0.17), s = h * R.range(0.04, 0.14);
    shape(ctx, [[x - s, y], [x - s * 0.6, y - s * 0.12], [x + s * 0.5, y - s * 0.14], [x + s, y + s * 0.02], [x + s * 0.3, y + s * 0.13], [x - s * 0.55, y + s * 0.11]], rgba(stone(P, R() < 0.5 ? 0.5 : 0.04), R.range(0.18, 0.42)));
  }
  for (let i = 0; i < (w / h) * 7; i++) {
    const x = R() * w, y = line(x) + R() * h * 0.15;
    pen(ctx, rgba(P.ink, R.range(0.2, 0.5)), h * 0.005);
    seg(ctx, x, y, x + h * R.range(0.03, 0.09), y + h * R.range(-0.008, 0.014), x + h * R.range(0.1, 0.16), y + h * R.range(-0.01, 0.01));
  }
  pen(ctx, rgba(stone(P, 0.68), 0.45), Math.max(0.8, h * 0.006));
  seg(ctx, ...top.slice(1, -1).flat());
  for (const x of plan?.lamps || []) halo(ctx, x, gy + h * 0.04, h * 0.4, FLAME, P.night ? 0.34 : 0.26, 0.24);
  if (plan?.gem) halo(ctx, w * 0.5, gy + h * 0.02, w * 0.4, plan.gem, 0.2, (h * 0.14) / (w * 0.4));
  if (plan?.light) {
    const { x, r } = plan.light;
    for (const [k, a] of [[1.5, 0.16], [0.9, 0.24], [0.45, 0.3]]) halo(ctx, x, gy + h * 0.05, r * k, daylight(P), a * (P.night ? 0.6 : 1), 0.2);
  }
}

// 最前景：兩角的岩筍與碎石
function caveFront(ctx, w, h, { P, R }) {
  const c = mix(P.ink, '#000000', 0.3);
  const lit = mix(c, GREY, P.night ? 0.12 : 0.24);
  for (const s of [0, 1]) {
    const at = (t) => (s ? 1 - t : t) * w;
    for (let i = 0; i < 3; i++) {
      const x = at(R.range(-0.01, 0.09)), size = h * R.range(0.09, i ? 0.2 : 0.3), hw = size * R.range(0.24, 0.36);
      const tip = x + R.range(-0.1, 0.1) * size;
      shape(ctx, [[x - hw, h], [x - hw * 0.5, h - size * 0.55], [tip, h - size], [x + hw * 0.45, h - size * 0.5], [x + hw, h]], c);
      shape(ctx, [[tip, h - size], [x + hw * 0.45, h - size * 0.5], [x + hw * 0.1, h - size * 0.45]], lit);
    }
    for (let i = 0; i < 7; i++) {
      const x = at(R.range(0, 0.18)), y = h * R.range(0.95, 1), r = h * R.range(0.012, 0.04);
      shape(ctx, [[x - r, y], [x - r * 0.6, y - r * 0.8], [x + r * 0.3, y - r], [x + r, y - r * 0.3], [x + r * 0.8, y + r * 0.2]], i % 3 ? c : lit);
    }
  }
}

export const caves = { paint: cave, far: caveFar, floor: caveFloor, front: caveFront };
