// 戶外地貌：坊市城鎮、海域水澤、林野藥園、冰原雪域、荒漠草原、火山熔岩
import { lerp, mix, rgba } from './util.js';
import { ELEMENTS as E, GOLD } from './palette.js';
import { bamboo, box, branch, crag, fade, grass, halo, mirror, mist, oval, pale, pen, pine, quad, ridge, ridgeLine, rock, roof, seg, shape } from './ink.js';

// 燈火固定用暖色，不隨時辰變
export const FLAME = mix(E.fire, GOLD, 0.55);
const LEAF = mix(E.wood, '#000000', 0.55);

export function lantern(ctx, x, y, s, P, glow) {
  halo(ctx, x, y, s * 5, FLAME, 0.12 + 0.34 * glow);
  ctx.fillStyle = mix(mix(E.fire, '#000000', P.night ? 0.05 : 0.3), P.low, 0.05);
  oval(ctx, x, y, s * 0.8, s);
  if (glow > 0.5) { ctx.fillStyle = rgba(FLAME, 0.85); oval(ctx, x, y, s * 0.4, s * 0.65); }
  box(ctx, P.ink, x - s * 0.45, y - s * 1.2, s * 0.9, s * 0.28);
  ctx.fillRect(x - s * 0.45, y + s * 0.92, s * 0.9, s * 0.28);
}

// 招旗：旗桿加燕尾布幡
export function banner(ctx, x, base, height, color, P, dir = 1) {
  box(ctx, P.depth(0.08), x - height * 0.012, base - height, Math.max(1, height * 0.024), height);
  ctx.fillRect(x - height * 0.02, base - height * 0.97, dir * height * 0.24, Math.max(1, height * 0.018));
  const a = x + dir * height * 0.04, b = x + dir * height * 0.21, t = base - height * 0.95;
  shape(ctx, [[a, t], [b, t], [b + dir * height * 0.015, t + height * 0.48], [(a + b) / 2, t + height * 0.4], [a - dir * height * 0.005, t + height * 0.5]], color);
  pen(ctx, rgba(GOLD, P.night ? 0.3 : 0.55), Math.max(0.8, height * 0.012));
  ctx.beginPath(); ctx.arc((a + b) / 2, t + height * 0.2, height * 0.045, 0, Math.PI * 2); ctx.stroke();
}

// 鋪面：牆身、門窗、屋頂；two 為兩層樓
function house(ctx, x, base, W, H, P, R, color, glow, { two = false, lit = 0.65 } = {}) {
  const wall = mix(color, P.low, 0.24);
  const draw = (y, bw, bh, rise, shop) => {
    box(ctx, wall, x - bw, y - bh, bw * 2, bh);
    const n = Math.max(2, Math.round((bw * 2) / (bh * 0.55)));
    const cw = (bw * 2) / n;
    for (let i = 0; i < n; i++) {
      const wx = x - bw + i * cw;
      const on = R() < lit;
      const door = shop && i === (n >> 1);
      box(ctx, on && glow > 0.5 ? rgba(FLAME, 0.82) : mix(color, P.ink, door ? 0.5 : 0.18), wx + cw * 0.2, y - bh * (door ? 0.8 : 0.72), cw * 0.6, bh * (door ? 0.8 : 0.42));
      if (on && glow > 0.5) halo(ctx, wx + cw * 0.5, y - bh * 0.5, cw * 1.3, FLAME, 0.14);
      box(ctx, color, wx - 0.8, y - bh, 1.6, bh);
      ctx.fillRect(wx + cw * 0.49, y - bh * 0.72, 0.9, bh * 0.42);
    }
    box(ctx, color, x + bw - 1.6, y - bh, 1.6, bh);
    roof(ctx, x, y - bh, bw * 1.22, rise, color, { lift: 0.36 });
  };
  draw(base, W / 2, H * (two ? 0.34 : 0.55), H * (two ? 0.17 : 0.34), true);
  if (two) draw(base - H * 0.46, W * 0.38, H * 0.28, H * 0.24, false);
}

function town(ctx, w, h, { P, R, gy, glow }) {
  const { side, at } = mirror(R, w);
  // 後街：屋脊連綿
  const back = P.depth(0.55);
  for (let x = R.range(-0.2, 0.2) * h; x < w;) {
    const W = h * R.range(0.24, 0.46), H = h * R.range(0.17, 0.3);
    house(ctx, x + W / 2, gy - h * 0.1 - R() * h * 0.05, W, H, P, R, back, glow * 0.75, { lit: 0.35 });
    x += W * R.range(0.9, 1.25);
  }
  // 遠處一座塔
  const tx = at(R.range(0.52, 0.72));
  for (let i = 0, y = gy - h * 0.22; i < 3; i++) {
    const half = h * (0.085 - i * 0.016);
    box(ctx, back, tx - half * 0.6, y - h * 0.1, half * 1.2, h * 0.1);
    roof(ctx, tx, y - h * 0.09, half, h * 0.05, back);
    y -= h * 0.12;
  }
  mist(ctx, w, gy - h * 0.1, h * 0.12, P.low, P.night ? 0.2 : 0.55, R, 7);
  // 前街：一側兩層酒樓為主，另一側矮鋪，中段留白
  const near = P.depth(0.24);
  const mx = at(R.range(0.1, 0.17));
  house(ctx, mx, gy + h * 0.02, h * R.range(0.72, 0.9), h * R.range(0.74, 0.84), P, R, near, glow, { two: true, lit: 0.8 });
  house(ctx, mx + (side ? -1 : 1) * h * 0.66, gy + h * 0.02, h * 0.42, h * R.range(0.34, 0.42), P, R, P.depth(0.33), glow);
  const ox = at(R.range(0.84, 0.92));
  house(ctx, ox, gy + h * 0.02, h * R.range(0.55, 0.72), h * R.range(0.46, 0.56), P, R, near, glow);
  if (w / h > 3.6) house(ctx, at(R.range(0.66, 0.73)), gy + h * 0.02, h * 0.46, h * R.range(0.3, 0.36), P, R, P.depth(0.36), glow);
  banner(ctx, at(R.range(0.25, 0.3)), gy + h * 0.02, h * R.range(0.56, 0.66), mix(P.depth(0.22), E.fire, P.night ? 0.25 : 0.45), P, side ? -1 : 1);
  banner(ctx, at(R.range(0.74, 0.79)), gy + h * 0.02, h * R.range(0.46, 0.56), mix(P.depth(0.22), E.water, P.night ? 0.2 : 0.35), P, side ? 1 : -1);
  // 橫街燈籠串
  const a = at(0.2), b = at(R.range(0.42, 0.56)), top = gy - h * R.range(0.56, 0.64), sag = h * R.range(0.1, 0.16);
  pen(ctx, rgba(P.depth(0.15), 0.75), 0.9);
  quad(ctx, a, top, (a + b) / 2, top + sag * 2, b, top - h * 0.04);
  box(ctx, P.depth(0.12), b - 1, top - h * 0.05, 2, gy - top + h * 0.07);
  const n = 3 + Math.floor(R() * 3);
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const y = lerp(lerp(top, top + sag * 2, t), lerp(top + sag * 2, top - h * 0.04, t), t);
    lantern(ctx, lerp(a, b, t), y + h * 0.05, h * 0.026, P, glow);
  }
  for (const d of [-0.24, 0.24]) lantern(ctx, mx + d * h, gy - h * 0.23, h * 0.032, P, glow);
  lantern(ctx, ox + h * R.range(-0.2, 0.2), gy - h * 0.2, h * 0.03, P, glow);
  mist(ctx, w, gy + h * 0.01, h * 0.07, P.low, P.night ? 0.1 : 0.3, R, 5);
}

const HORIZON = 0.3; // 水平線在地面之上的高度（占 h）

function waterFar(ctx, w, h, { P, R, noise, gy }) {
  const yh = gy - h * HORIZON;
  const side = R() < 0.5 ? 0 : 1;
  for (const [d, k, at] of [[0.84, 0.3, side ? 0.22 : 0.78], [0.68, 0.19, side ? 0.86 : 0.14]]) {
    const line0 = ridgeLine(w, yh + h * 0.02, h * k, R, noise, { peaks: 6 });
    const X = w * (at + R.range(-0.08, 0.08));
    const line = (x) => lerp(yh + h * 0.03, line0(x), Math.max(0, 1 - (Math.abs(x - X) / (w * 0.28)) ** 2));
    ridge(ctx, w, h, line, P.depth(d), { fade: 0.9 });
  }
  mist(ctx, w, yh - h * 0.02, h * 0.08, P.low, P.night ? 0.2 : 0.6, R, 6);
}

function sail(ctx, x, y, s, color, P, R) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x - s, y - s * 0.12); ctx.quadraticCurveTo(x, y + s * 0.34, x + s, y - s * 0.18); ctx.quadraticCurveTo(x, y + s * 0.04, x - s, y - s * 0.12); ctx.fill();
  ctx.fillRect(x - s * 0.03, y - s * 1.7, Math.max(1, s * 0.06), s * 1.75);
  const d = R.pick([-1, 1]);
  ctx.beginPath(); ctx.moveTo(x, y - s * 1.62); ctx.quadraticCurveTo(x + d * s * 0.9, y - s * 1.1, x + d * s * 0.62, y - s * 0.3); ctx.lineTo(x, y - s * 0.36); ctx.closePath();
  ctx.fillStyle = mix(color, P.low, 0.18); ctx.fill();
  pen(ctx, rgba(color, 0.35), 1);
  seg(ctx, x - s * 0.8, y + s * 0.3, x + s * 0.7, y + s * 0.3);
}

function water(ctx, w, h, { P, R, noise, gy, glow }) {
  const yh = gy - h * HORIZON;
  const { side, at } = mirror(R, w);
  const tone = mix(P.depth(0.55), E.water, P.night ? 0.1 : 0.22);
  box(ctx, fade(ctx, yh, gy, mix(P.low, tone, 0.2), mix(tone, P.ink, 0.25)), 0, yh, w, h - yh);
  box(ctx, rgba(P.low, 0.7), 0, yh, w, 1);
  // 波紋：遠密近疏
  ctx.lineCap = 'round';
  for (let i = 0; i < w * 0.5; i++) {
    const t = R() ** 1.4;
    const y = yh + 2 + t * (gy - yh);
    const x = R() * w, len = lerp(4, h * 0.2, t) * R.range(0.5, 1.4);
    const light = R() < 0.55;
    ctx.strokeStyle = rgba(light ? pale(P.low, 0.25) : P.depth(0.2), R.range(0.12, light ? 0.5 : 0.34));
    ctx.lineWidth = lerp(0.6, 1.5, t);
    quad(ctx, x, y, x + len / 2, y - 1.2 - t * 1.4, x + len, y);
  }
  // 倒影光帶
  const lx = w * R.range(0.42, 0.6);
  halo(ctx, lx, yh + h * 0.02, h * 0.55, P.night ? pale(E.ice, 0.3) : pale(GOLD, 0.5), P.night ? 0.2 : 0.3, 0.4);
  ctx.fillStyle = P.night ? pale(E.ice, 0.4) : pale(GOLD, 0.6);
  for (let i = 0; i < 34; i++) {
    const t = i / 34;
    const half = lerp(h * 0.03, h * 0.22, t) * R.range(0.2, 1);
    ctx.globalAlpha = R.range(0.2, 0.7) * (1 - t * 0.5);
    ctx.fillRect(lx - half + R.range(-0.08, 0.08) * h, yh + 2 + t * (gy - yh), half * 2, Math.max(0.8, h * 0.006));
  }
  ctx.globalAlpha = 1;
  // 遠舟
  const boats = 1 + Math.floor(R() * 3);
  for (let i = 0; i < boats; i++) {
    const x = at(R.range(0.56, 0.7) + i * R.range(0.09, 0.14) * (i % 2 ? -2 : 1));
    const k = R.range(0.6, 1);
    sail(ctx, x, yh + h * (0.03 + 0.1 * (k - 0.6)), h * 0.11 * k, P.depth(0.5 - k * 0.25), P, R);
  }
  // 礁石與倒影：一大一小分置兩側
  const reef = (x, s, n) => {
    for (let i = 0; i < n; i++) {
      const rx = x + (i - (n - 1) / 2) * s * 1.1 + R.range(-0.2, 0.2) * s;
      const rs = s * (i === (n >> 1) ? 1 : R.range(0.4, 0.7));
      const y = gy - h * 0.06;
      ctx.globalAlpha = 0.28;
      ctx.save(); ctx.translate(0, y * 2); ctx.scale(1, -1); rock(ctx, rx, y, rs, P.depth(0.2), R); ctx.restore();
      ctx.globalAlpha = 1;
      rock(ctx, rx, y, rs, P.depth(0.2), R, mix(P.depth(0.2), P.low, 0.3));
      pen(ctx, rgba(pale(P.low, 0.4), 0.7), 1.2);
      quad(ctx, rx - rs * 1.25, y + 1, rx, y + 3, rx + rs * 1.3, y + 1);
    }
  };
  reef(at(R.range(0.08, 0.16)), h * R.range(0.24, 0.32), 3);
  if (R() < 0.7) pine(ctx, at(0.11), gy - h * 0.23, h * 0.34, P.depth(0.16), R, side ? -1 : 1, mix(P.depth(0.16), LEAF, 0.4));
  reef(at(R.range(0.86, 0.95)), h * R.range(0.1, 0.17), 2);
  // 岸邊蘆葦
  for (const [lo, hi] of [[0, 0.22], [0.76, 1]]) for (let i = 0; i < 7; i++) grass(ctx, at(R.range(lo, hi)), gy + h * 0.04, h * R.range(0.1, 0.2), rgba(P.depth(0.12), 0.85), R, 6);
  mist(ctx, w, yh + h * 0.03, h * 0.07, P.low, P.night ? 0.12 : 0.35, R, 5);
}

// 墨點樹冠
function canopy(ctx, x, y, r, color, R) {
  ctx.fillStyle = color;
  for (let i = 0; i < 90; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * r;
    ctx.globalAlpha = R.range(0.18, 0.55);
    oval(ctx, x + Math.cos(a) * d * 1.35, y + Math.sin(a) * d * 0.62, r * R.range(0.1, 0.24), r * R.range(0.05, 0.11), R.range(-0.5, 0.5));
  }
  ctx.globalAlpha = 1;
}

function grove(ctx, w, h, { P, R, gy, glow }) {
  const { side, at } = mirror(R, w);
  const a = w / h;
  const leafy = (d, k) => mix(P.depth(d), LEAF, P.night ? k * 0.3 : k);
  // 遠竹林：淡墨成片
  for (let c = 0; c < 2 + Math.round(a * 0.6); c++) {
    const cx = R() * w;
    const n = 3 + Math.floor(R() * 5);
    for (let i = 0; i < n; i++) bamboo(ctx, cx + R.range(-0.22, 0.22) * h, gy - h * 0.02, h * R.range(0.36, 0.64), leafy(0.66, 0.15), R);
  }
  mist(ctx, w, gy - h * 0.12, h * 0.16, P.low, P.night ? 0.22 : 0.6, R, 7);
  // 中景竹叢
  const bx = at(R.range(0.8, 0.9));
  for (let i = 0; i < 5 + Math.floor(R() * 4); i++) bamboo(ctx, bx + R.range(-0.36, 0.36) * h, gy + h * 0.02, h * R.range(0.52, 0.82), leafy(0.3, 0.3), R);
  // 一株古樹
  const tx = at(R.range(0.1, 0.18));
  const dir = side ? -1 : 1;
  const trunk = P.depth(0.12);
  shape(ctx, [[tx - h * 0.13, gy + h * 0.03], [tx - h * 0.055, gy - h * 0.1], [tx - h * 0.04, gy - h * 0.3], [tx + h * 0.045, gy - h * 0.3], [tx + h * 0.065, gy - h * 0.08], [tx + h * 0.16, gy + h * 0.03]], trunk);
  const tips = [];
  branch(ctx, tx, gy - h * 0.27, h * 0.17, -Math.PI / 2 - dir * 0.45, h * 0.06, trunk, R, 2, tips);
  branch(ctx, tx, gy - h * 0.27, h * 0.2, -Math.PI / 2 + dir * 0.7, h * 0.055, trunk, R, 2, tips);
  for (const [x, y] of tips) canopy(ctx, x, Math.max(h * 0.12, y), h * R.range(0.09, 0.15), leafy(0.22, 0.45), R);
  // 藥圃：竹籬、畦壟、靈草
  const px = at(R.range(0.42, 0.56));
  const half = Math.min(w * 0.22, h * R.range(0.75, 1.05));
  pen(ctx, rgba(P.depth(0.4), 0.8), Math.max(1, h * 0.009));
  for (let x = px - half; x <= px + half; x += h * 0.085) { seg(ctx, x, gy - h * 0.06, x + R.range(-1.5, 1.5), gy - h * R.range(0.15, 0.18)); }
  for (const y of [0.095, 0.14]) { seg(ctx, px - half, gy - h * y, px + half, gy - h * y); }
  const herb = [E.wood, E.wood, E.fire, E.water, E.dark];
  const bloom = R.pick(herb);
  for (let row = 0; row < 2; row++) {
    const y = gy - h * (0.06 - row * 0.045);
    ctx.fillStyle = mix(P.depth(0.3 - row * 0.1), E.earth, P.night ? 0.06 : 0.2);
    oval(ctx, px, y + h * 0.015, half * (1 + row * 0.08), h * 0.022);
    for (let x = px - half * 0.92 + row * h * 0.04; x < px + half * 0.92; x += h * 0.095) {
      grass(ctx, x, y + h * 0.01, h * R.range(0.05, 0.085), leafy(0.2, 0.55), R, 7);
      if (R() < 0.45) {
        const fy = y - h * R.range(0.03, 0.06);
        halo(ctx, x, fy, h * 0.05, bloom, P.night ? 0.5 : 0.22);
        ctx.fillStyle = bloom; oval(ctx, x, fy, Math.max(0.9, h * 0.009));
      }
    }
  }
  if (glow > 0.5) for (let i = 0; i < 9; i++) halo(ctx, px + R.range(-1.4, 1.4) * half, gy - h * R.range(0.1, 0.45), h * 0.03, E.wood, 0.7);
  mist(ctx, w, gy - h * 0.01, h * 0.06, P.low, P.night ? 0.1 : 0.28, R, 5);
}

const snowOf = (P, d) => mix(P.depth(d), pale(E.ice, 0.55), P.night ? 0.22 : 0.62);

function iceFar(ctx, w, h, { P, R, noise, gy }) {
  for (const [d, k, base] of [[0.82, 0.66, 0.08], [0.6, 0.46, 0.02]]) {
    const line = ridgeLine(w, gy - h * base, h * k, R, noise, { peaks: 5, sharp: 1.25, rough: 0.2 });
    let top = h;
    for (let x = 0; x <= w; x += 3) top = Math.min(top, line(x));
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 3) ctx.lineTo(x, line(x));
    ctx.lineTo(w, h); ctx.closePath();
    ctx.fillStyle = fade(ctx, top, gy, snowOf(P, d), P.depth(d), 1, 0.35); ctx.fill();
    // 背陰面：順坡的冰痕
    ctx.save(); ctx.clip();
    ctx.strokeStyle = P.depth(d - 0.3); ctx.lineCap = 'round';
    for (let i = 0; i < w * 0.3; i++) {
      const x = R() * w, y = line(x) + 1 + R() ** 1.6 * h * 0.3;
      const dir = Math.sign(line(x + 6) - line(x - 6)) || 1;
      ctx.globalAlpha = R.range(0.06, 0.3); ctx.lineWidth = R.range(0.8, 3);
      seg(ctx, x, y, x + dir * h * R.range(0.02, 0.07), y + h * R.range(0.04, 0.12));
    }
    ctx.restore(); ctx.globalAlpha = 1;
    mist(ctx, w, gy - h * (base + 0.1), h * 0.13, P.low, P.night ? 0.16 : 0.45, R, 6);
  }
}

// 冰稜叢：受光面與背光面分兩色
function crystals(ctx, x, base, s, P, R, n, d) {
  halo(ctx, x, base - s * 0.4, s * 1.3, E.ice, P.night ? 0.22 : 0.16);
  const list = Array.from({ length: n }, (_, i) => ({ o: (i - (n - 1) / 2) / n + R.range(-0.08, 0.08), k: R.range(0.45, 0.9) }));
  list.push({ o: R.range(-0.12, 0.12), k: 1.15 });
  for (const { o, k } of list) {
    const bx = x + o * s * 1.3, tip = bx + o * s * 0.9 * k, H = s * k, hw = s * 0.11 * (0.5 + k);
    const lit = mix(snowOf(P, d), E.ice, 0.4), dark = mix(P.depth(d - 0.1), E.water, P.night ? 0.2 : 0.35);
    shape(ctx, [[bx - hw, base], [lerp(bx, tip, 0.75) - hw * 0.7, base - H * 0.76], [tip, base - H], [lerp(bx, tip, 0.5), base]], fade(ctx, base - H, base, lit, mix(lit, dark, 0.5), 0.95, 0.9));
    shape(ctx, [[lerp(bx, tip, 0.5), base], [tip, base - H], [lerp(bx, tip, 0.7) + hw * 0.8, base - H * 0.7], [bx + hw, base]], fade(ctx, base - H, base, mix(lit, dark, 0.55), dark, 0.95, 0.9));
    pen(ctx, rgba('#ffffff', P.night ? 0.3 : 0.7), 0.9);
    seg(ctx, tip, base - H, lerp(bx, tip, 0.5), base - H * 0.05);
  }
}

// 雪丘：頂亮底淡
function drift(ctx, x, base, half, height, top, bottom) {
  ctx.beginPath(); ctx.moveTo(x - half, base);
  ctx.bezierCurveTo(x - half * 0.55, base - height * 0.2, x - half * 0.3, base - height, x + half * 0.05, base - height);
  ctx.bezierCurveTo(x + half * 0.4, base - height * 0.9, x + half * 0.55, base - height * 0.2, x + half, base);
  ctx.closePath();
  ctx.fillStyle = fade(ctx, base - height, base, top, bottom); ctx.fill();
}

function ice(ctx, w, h, { P, R, gy }) {
  const { side, at } = mirror(R, w);
  drift(ctx, at(R.range(0.6, 0.8)), gy, w * R.range(0.28, 0.4), h * R.range(0.18, 0.25), snowOf(P, 0.55), P.depth(0.55));
  mist(ctx, w, gy - h * 0.12, h * 0.1, P.low, P.night ? 0.18 : 0.5, R, 6);
  drift(ctx, at(R.range(0.2, 0.36)), gy + h * 0.02, w * R.range(0.24, 0.34), h * R.range(0.13, 0.18), snowOf(P, 0.4), P.depth(0.46));
  crystals(ctx, at(R.range(0.1, 0.17)), gy + h * 0.02, h * R.range(0.56, 0.68), P, R, 4 + Math.floor(R() * 3), 0.34);
  crystals(ctx, at(R.range(0.84, 0.92)), gy + h * 0.02, h * R.range(0.3, 0.44), P, R, 3 + Math.floor(R() * 2), 0.42);
  if (R() < 0.6) crystals(ctx, at(R.range(0.48, 0.58)), gy - h * 0.08, h * R.range(0.13, 0.19), P, R, 3, 0.62);
  // 覆雪孤松
  const px = at(R.range(0.73, 0.79)), dir = side ? 1 : -1, s = h * R.range(0.36, 0.46);
  pine(ctx, px, gy, s, P.depth(0.22), R, dir, mix(P.depth(0.22), '#2f5a58', 0.3));
  ctx.fillStyle = snowOf(P, 0.3);
  for (const [dx, dy, r] of [[0.24, -0.96, 0.3], [0.5, -0.74, 0.27], [-0.32, -0.66, 0.24], [0.34, -0.52, 0.22], [-0.16, -0.84, 0.22]]) {
    oval(ctx, px + dx * dir * s, gy + dy * s - r * s * 0.3, r * s * 0.75, r * s * 0.09);
  }
  // 積雪與風雪
  for (let i = 0; i < 5; i++) drift(ctx, R() * w, gy + h * 0.02, h * R.range(0.25, 0.6), h * R.range(0.04, 0.08), snowOf(P, 0.3), snowOf(P, 0.45));
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < w * 0.14; i++) {
    ctx.globalAlpha = R.range(0.15, P.night ? 0.45 : 0.8);
    oval(ctx, R() * w, R() * gy, R.range(0.5, 1.5));
  }
  ctx.globalAlpha = 1;
  mist(ctx, w, gy - h * 0.02, h * 0.07, snowOf(P, 0.8), P.night ? 0.14 : 0.4, R, 6);
}

const sandOf = (P, d, k = 0.4) => mix(P.depth(d), E.earth, P.night ? k * 0.3 : k);

function steppeFar(ctx, w, h, { P, R, noise, gy }) {
  const yh = gy - h * 0.2;
  const line0 = ridgeLine(w, yh + h * 0.03, h * 0.11, R, noise, { peaks: 6, sharp: 0.7 });
  // 低平的遠山與台地
  ridge(ctx, w, h, (x) => Math.max(line0(x), yh - h * 0.06), P.depth(0.8), { fade: 0.9 });
  mist(ctx, w, yh + h * 0.01, h * 0.06, P.low, P.night ? 0.2 : 0.6, R, 7);
}

// 一道沙丘：脊線兩側一明一暗
function dune(ctx, w, h, P, R, base, height, X, d) {
  const L = w * R.range(0.24, 0.4), Rr = w * R.range(0.18, 0.3);
  const top = base - height;
  ctx.beginPath(); ctx.moveTo(X - L, base);
  ctx.quadraticCurveTo(X - L * 0.35, base - height * 0.25, X, top);
  ctx.quadraticCurveTo(X + Rr * 0.3, base - height * 0.3, X + Rr, base);
  ctx.closePath();
  ctx.fillStyle = fade(ctx, top, base, sandOf(P, d + 0.12, 0.55), sandOf(P, d, 0.3)); ctx.fill();
  ctx.beginPath(); ctx.moveTo(X, top);
  ctx.quadraticCurveTo(X + Rr * 0.3, base - height * 0.3, X + Rr, base);
  ctx.lineTo(X + Rr * 0.1, base);
  ctx.bezierCurveTo(X + Rr * 0.22, base - height * 0.4, X - Rr * 0.14, base - height * 0.55, X, top);
  ctx.fillStyle = fade(ctx, top, base, sandOf(P, d - 0.22), sandOf(P, d - 0.1), 0.85, 0.4); ctx.fill();
  pen(ctx, rgba(pale(P.low, 0.3), P.night ? 0.2 : 0.55), 1);
  quad(ctx, X - L * 0.5, base - height * 0.3, X - L * 0.2, base - height * 0.6, X, top);
}

export function tent(ctx, x, base, s, P, R, glow) {
  const body = mix(P.depth(0.2), pale(E.earth, 0.35), P.night ? 0.12 : 0.34);
  const trim = P.depth(0.12);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.moveTo(x - s, base); ctx.lineTo(x - s * 0.9, base - s * 0.55); ctx.quadraticCurveTo(x - s * 0.45, base - s * 0.7, x, base - s * 1.18);
  ctx.quadraticCurveTo(x + s * 0.45, base - s * 0.7, x + s * 0.9, base - s * 0.55); ctx.lineTo(x + s, base); ctx.closePath(); ctx.fill();
  pen(ctx, trim, Math.max(1, s * 0.07));
  quad(ctx, x - s * 0.9, base - s * 0.55, x, base - s * 0.45, x + s * 0.9, base - s * 0.55);
  ctx.lineWidth = Math.max(0.7, s * 0.03);
  for (const k of [-0.55, 0.55]) { seg(ctx, x, base - s * 1.18, x + k * s, base - s * 0.52); }
  shape(ctx, [[x - s * 0.2, base], [x - s * 0.14, base - s * 0.42], [x + s * 0.14, base - s * 0.42], [x + s * 0.2, base]], glow > 0.5 ? rgba(FLAME, 0.85) : trim);
  if (glow > 0.5) halo(ctx, x, base - s * 0.2, s * 1.1, FLAME, 0.3);
  box(ctx, trim, x - 0.8, base - s * 1.5, 1.6, s * 0.34);
  shape(ctx, [[x, base - s * 1.5], [x + s * 0.34, base - s * 1.42], [x, base - s * 1.33]], mix(P.depth(0.2), E.fire, 0.45));
}

function steppe(ctx, w, h, { P, R, gy, glow }) {
  const { side, at } = mirror(R, w);
  const grassy = R() < 0.45; // 草原或沙漠
  const soil = grassy ? (d) => mix(sandOf(P, d, 0.25), E.wood, P.night ? 0.05 : 0.2) : (d) => sandOf(P, d);
  const yh = gy - h * 0.2;
  box(ctx, fade(ctx, yh, gy, soil(0.7), soil(0.4)), 0, yh, w, h - yh);
  if (grassy) {
    for (let i = 0; i < w * 0.45; i++) {
      const t = R() ** 1.3;
      grass(ctx, R() * w, yh + 3 + t * (gy - yh), h * lerp(0.025, 0.1, t), rgba(soil(lerp(0.5, 0.2, t)), 0.8), R, 4);
    }
  } else {
    dune(ctx, w, h, P, R, gy - h * 0.11, h * R.range(0.22, 0.3), at(R.range(0.55, 0.75)), 0.64);
    dune(ctx, w, h, P, R, gy - h * 0.04, h * R.range(0.27, 0.36), at(R.range(0.18, 0.34)), 0.5);
    pen(ctx, rgba(soil(0.2), 0.2), 1);
    for (let i = 0; i < w * 0.1; i++) { const x = R() * w, y = gy - h * R.range(0, 0.08); quad(ctx, x, y, x + h * 0.08, y - 2, x + h * R.range(0.12, 0.24), y); }
  }
  // 營帳
  const cx = at(R.range(0.78, 0.86)), dir = side ? 1 : -1;
  const n = 1 + Math.floor(R() * 3);
  for (let i = n - 1; i >= 0; i--) tent(ctx, cx + dir * i * h * 0.34, gy - h * (0.015 + i * 0.045), h * (0.2 - i * 0.04), P, R, glow);
  // 旗幟與營火
  const fx = cx - dir * h * 0.34;
  box(ctx, P.depth(0.14), fx - 1, gy - h * 0.46, 2, h * 0.47);
  shape(ctx, [[fx, gy - h * 0.46], [fx - dir * h * 0.2, gy - h * 0.42], [fx - dir * h * 0.14, gy - h * 0.39], [fx - dir * h * 0.21, gy - h * 0.34], [fx, gy - h * 0.35]], mix(P.depth(0.2), E.fire, P.night ? 0.25 : 0.42));
  if (glow > 0.5) halo(ctx, fx + dir * h * 0.12, gy - h * 0.04, h * 0.24, FLAME, 0.6, 0.6);
  // 近處長草與枯木
  for (const t of [R.range(0.04, 0.14), R.range(0.2, 0.28), R.range(0.9, 0.98)]) {
    for (let i = 0; i < 5; i++) grass(ctx, at(t) + R.range(-0.14, 0.14) * h, gy + h * 0.04, h * R.range(0.12, grassy ? 0.28 : 0.17), soil(0.16), R, 7);
  }
  rock(ctx, at(R.range(0.09, 0.18)), gy + h * 0.04, h * R.range(0.09, 0.16), soil(0.24), R, soil(0.55));
  // 雁行
  const bx = at(R.range(0.3, 0.6)), by = h * R.range(0.18, 0.3);
  pen(ctx, rgba(P.depth(0.2), 0.65), 1.1);
  for (let i = 0; i < 5; i++) {
    const x = bx + i * h * 0.1, y = by + Math.abs(i - 2) * h * 0.035, s = h * 0.028;
    ctx.beginPath(); ctx.moveTo(x - s, y - s * 0.3); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.6, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.6, x + s, y - s * 0.3); ctx.stroke();
  }
  mist(ctx, w, yh + h * 0.03, h * 0.05, P.low, P.night ? 0.12 : 0.4, R, 5);
}

const LAVA = mix(E.fire, '#ff3b00', 0.5);
const HOT = mix(E.fire, '#ffe27a', 0.7);

// 熔流：外暈、紅邊、亮芯
function flow(ctx, pts, width) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [k, c, a] of [[3.6, LAVA, 0.16], [1.5, LAVA, 0.95], [0.55, HOT, 0.95]]) {
    pen(ctx, rgba(c, a), width * k);
    seg(ctx, ...pts.flat());
  }
}

function volcano(ctx, w, h, { P, R, noise, gy }) {
  const side = R() < 0.5 ? 0 : 1;
  const X = w * (side ? R.range(0.66, 0.82) : R.range(0.18, 0.34));
  const H = h * R.range(0.54, 0.64), base = gy - h * 0.02;
  const top = base - H, mouth = h * R.range(0.09, 0.14), spread = Math.min(w * 0.4, H * R.range(1.5, 2));
  const rock1 = mix(P.depth(0.3), E.fire, 0.1);
  // 煙柱
  const lean = R.pick([-1, 1]);
  const ash = mix(P.depth(0.34), P.ink, 0.15);
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    halo(ctx, X + lean * t * t * h * 1.1 + R.range(-0.06, 0.06) * h, top - t * h * 0.3 + R.range(-0.03, 0.03) * h, h * lerp(0.07, 0.24, t), ash, 0.75 * (1 - t * 0.55));
  }
  halo(ctx, X, top, h * 0.45, LAVA, P.night ? 0.7 : 0.5);
  // 主峰
  const cone = () => {
    ctx.beginPath(); ctx.moveTo(X - spread, base + h * 0.04);
    ctx.bezierCurveTo(X - spread * 0.5, base - H * 0.1, X - mouth * 2.2, base - H * 0.62, X - mouth, top);
    ctx.lineTo(X - mouth * 0.4, top + h * 0.03); ctx.lineTo(X + mouth * 0.2, top + h * 0.012); ctx.lineTo(X + mouth, top + h * 0.018);
    ctx.bezierCurveTo(X + mouth * 2.2, base - H * 0.62, X + spread * 0.5, base - H * 0.1, X + spread, base + h * 0.04);
    ctx.closePath();
  };
  cone(); ctx.fillStyle = fade(ctx, top, base, rock1, mix(rock1, P.low, 0.28)); ctx.fill();
  ctx.save(); cone(); ctx.clip();
  ctx.strokeStyle = P.depth(0.1); ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = X + R.range(-0.7, 0.7) * spread, y = top + R() * H;
    const d = Math.sign(x - X);
    ctx.globalAlpha = R.range(0.1, 0.4); ctx.lineWidth = R.range(0.7, 2.4);
    seg(ctx, x, y, x + d * h * R.range(0.03, 0.08), y + h * R.range(0.03, 0.09));
  }
  ctx.globalAlpha = 1;
  const streams = 2 + Math.floor(R() * 3);
  for (let i = 0; i < streams; i++) {
    const to = ((i + R.range(0.2, 0.8)) / streams - 0.5) * 2;
    const len = R.range(0.55, 1.05);
    const pts = Array.from({ length: 9 }, (_, j) => {
      const t = (j / 8) * len;
      return [X + to * (mouth * 0.7 + spread * 0.55 * t * t) + (noise(j * 0.9 + i * 7) - 0.5) * h * 0.1 * t, top + h * 0.025 + H * t];
    });
    flow(ctx, pts, h * R.range(0.008, 0.013));
  }
  ctx.restore();
  flow(ctx, [[X - mouth * 0.8, top + h * 0.012], [X - mouth * 0.2, top + h * 0.03], [X + mouth * 0.8, top + h * 0.02]], h * 0.012);
  mist(ctx, w, gy - h * 0.12, h * 0.1, mix(P.low, E.fire, 0.25), P.night ? 0.2 : 0.4, R, 6);
  // 熔岩湖面與浮殼
  const yl = gy - h * 0.085;
  halo(ctx, w * 0.5, gy, w * 0.55, LAVA, P.night ? 0.34 : 0.2, (h * 0.26) / (w * 0.55));
  const x0 = side ? -h * 0.1 : w * R.range(0.36, 0.46), x1 = side ? w * R.range(0.54, 0.64) : w + h * 0.1;
  const upper = [], lower = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, x = lerp(x0, x1, t), end = Math.min(1, Math.sin(t * Math.PI) * 2.4);
    const y = yl + h * 0.035 + (noise(i * 0.55 + 3) - 0.5) * h * 0.07;
    const wd = h * (0.008 + noise(i * 0.8 + 11) * 0.05) * end;
    upper.push([x, y - wd]); lower.unshift([x, y + wd]);
  }
  shape(ctx, [...upper, ...lower], fade(ctx, yl - h * 0.02, yl + h * 0.09, HOT, LAVA));
  pen(ctx, rgba(LAVA, 0.3), h * 0.022); ctx.lineJoin = 'round'; ctx.stroke();
  // 河面浮殼與岸石
  for (let x = x0; x < x1; x += h * R.range(0.12, 0.34)) {
    ctx.fillStyle = rgba(P.depth(0.14), 0.85);
    oval(ctx, x, yl + h * R.range(0.01, 0.06), h * R.range(0.02, 0.07), h * R.range(0.005, 0.012), R.range(-0.2, 0.2));
    if (R() < 0.5) rock(ctx, x, yl + h * R.range(0.07, 0.1), h * R.range(0.04, 0.1), P.depth(0.14), R);
  }
  // 玄武岩柱
  const spire = (x, hh, hw) => {
    const lean = R.range(-0.5, 0.5) * hw;
    const pts = crag([[x - hw * 1.5, gy + h * 0.04], [x - hw * 0.8, gy - hh * 0.5], [x + lean - hw * 0.25, gy - hh], [x + lean + hw * 0.3, gy - hh * 0.82], [x + hw * 0.75, gy - hh * 0.42], [x + hw * 1.5, gy + h * 0.04]], R, 0.14);
    shape(ctx, pts, fade(ctx, gy - hh, gy, P.depth(0.2), P.depth(0.08)));
    pen(ctx, rgba(mix(P.low, E.fire, 0.6), 0.65), 1.1);
    seg(ctx, x + lean - hw * 0.25, gy - hh, x + lean + hw * 0.3, gy - hh * 0.82, x + hw * 0.75, gy - hh * 0.42);
  };
  const cx = w * (side ? R.range(0.07, 0.14) : R.range(0.86, 0.93)), s = h * R.range(0.34, 0.46);
  spire(cx, s, s * 0.17);
  spire(cx - s * R.range(0.4, 0.6), s * R.range(0.4, 0.65), s * 0.14);
  spire(cx + s * R.range(0.35, 0.55), s * R.range(0.5, 0.75), s * 0.13);
  // 火星與落灰
  for (let i = 0; i < w * 0.09; i++) {
    const hot = R() < 0.5;
    const x = hot ? X + R.range(-0.8, 0.8) * h : R() * w;
    const y = hot ? top + R.range(-0.18, 0.3) * h : R() * gy;
    ctx.fillStyle = hot ? HOT : P.depth(0.2);
    ctx.globalAlpha = R.range(0.3, 0.85);
    ctx.fillRect(x, y, R.range(0.8, 2.2), R.range(0.8, 2.2));
  }
  ctx.globalAlpha = 1;
}

export const outdoor = { town, water, grove, ice, steppe, volcano };
export const outdoorFar = { water: waterFar, ice: iceFar, steppe: steppeFar };
