// 地貌：虛空星海。不受日照，日夜皆以深靛紫為底；沒有土地，人物立在懸空浮島上。
import { lerp, mix, rgba } from './util.js';
import { ELEMENTS as E, GOLD } from './palette.js';
import { box, crag, fade, halo, mirror, oval, pale, pen, pine, ring, rock, seg, shape } from './ink.js';

const INDIGO = mix(E.water, E.thunder, 0.7);
const deep = (P, d) => mix(P.ink, INDIGO, d * (P.night ? 0.66 : 1));
const RIMS = [E.thunder, E.water, E.wind, E.ice];

function voidFar(ctx, w, h, { P, R, noise }) {
  const up = P.night ? 0 : 0.06;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, mix(deep(P, 0.1 + up), '#05020f', 0.3));
  g.addColorStop(0.55, mix(deep(P, 0.27 + up), E.dark, 0.14));
  g.addColorStop(1, mix(deep(P, 0.15 + up), E.dark, 0.1));
  box(ctx, g, 0, 0, w, h);
  // 星河：自高處斜落到人物背後
  const y0 = h * R.range(0.08, 0.3), y1 = h * R.range(0.55, 0.72), flip = R() < 0.5, o = R() * 60;
  const lane = (t) => lerp(y0, y1, Math.sin((flip ? 1 - t : t) * Math.PI * 0.75)) + (noise(t * 4 + o) - 0.5) * h * 0.26;
  const main = R.pick(RIMS);
  for (let i = 0; i < 80; i++) {
    const t = R();
    halo(ctx, t * w, lane(t) + R.range(-0.14, 0.14) * h, h * R.range(0.1, 0.3), R() < 0.65 ? main : R.pick([...RIMS, E.dark]), R.range(0.08, 0.2), 0.55);
  }
  // 人物背後的星雲亮心
  for (const x of [0.28, 0.5, 0.7, 0.86]) halo(ctx, w * (x + R.range(-0.08, 0.08)), h * R.range(0.55, 0.7), h * R.range(0.45, 0.72), mix(main, INDIGO, R.range(0.2, 0.7)), P.night ? 0.24 : 0.34, R.range(0.55, 0.8));
  for (let i = 0; i < 24; i++) { const t = R(); halo(ctx, t * w, lane(t) + R.range(-0.1, 0.04) * h, h * R.range(0.04, 0.13), deep(P, 0.02), 0.55, 0.4); }
  for (let i = 0; i < w * 1.4; i++) {
    const t = R(), near = R() < 0.6;
    ctx.fillStyle = R() < 0.1 ? GOLD : '#e8eeff';
    ctx.globalAlpha = R.range(0.2, 0.9);
    const s = R() < 0.02 ? 2.2 : R.range(0.4, 1.3);
    ctx.fillRect(t * w, near ? lane(t) + (R() - R()) * h * 0.2 : R() * h, s, s);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {
    const x = R() * w, y = R() * h * 0.55, s = h * R.range(0.025, 0.055);
    halo(ctx, x, y, s * 1.6, '#e8eeff', 0.5);
    box(ctx, rgba('#ffffff', 0.8), x - s, y - 0.4, s * 2, 0.8); ctx.fillRect(x - 0.4, y - s, 0.8, s * 2);
  }
  // 一顆帶環的遠星
  const px = w * R.range(0.12, 0.88), py = h * R.range(0.18, 0.34), r = h * R.range(0.07, 0.13);
  halo(ctx, px, py, r * 3, main, 0.3);
  const pg = ctx.createRadialGradient(px - r * 0.45, py - r * 0.45, r * 0.1, px, py, r);
  pg.addColorStop(0, pale(main, 0.3)); pg.addColorStop(1, deep(P, 0.2));
  ctx.fillStyle = pg; oval(ctx, px, py, r);
  pen(ctx, rgba(pale(main, 0.45), 0.6), Math.max(1, r * 0.1));
  ring(ctx, px, py, r * 1.9, r * 0.38, -0.3, -0.45, Math.PI + 0.45);
}

// 浮島：平頂、倒錐狀岩根
function island(ctx, x, y, half, P, R, d, rim) {
  const c = deep(P, d);
  const under = [[1, 0], [0.82, 0.2], [0.55, 0.34], [0.42, 0.62], [0.14, 0.56], [0.02, 1], [-0.16, 0.6], [-0.4, 0.66], [-0.6, 0.3], [-0.86, 0.22], [-1, 0]].map(([a, b]) => [x + a * half * R.range(0.9, 1.1), y + b * half * R.range(0.75, 1.05)]);
  halo(ctx, x, y + half * 0.45, half * 1.5, rim, 0.3);
  shape(ctx, [[x - half, y], [x - half * 0.5, y - half * 0.1], [x + half * 0.1, y - half * 0.04], [x + half * 0.55, y - half * 0.13], ...under], fade(ctx, y - half * 0.1, y + half, c, mix(c, rim, 0.45), 1, 0.7));
  pen(ctx, rgba(pale(rim, 0.4), 0.8), 1.1);
  seg(ctx, x - half, y, x - half * 0.5, y - half * 0.1, x + half * 0.1, y - half * 0.04, x + half * 0.55, y - half * 0.13, x + half, y);
  ctx.strokeStyle = rgba(P.ink, 0.45);
  for (let i = 0; i < 9; i++) { const a = x + R.range(-0.6, 0.6) * half, b = y + R.range(0.04, 0.3) * half; seg(ctx, a, b, a + R.range(-0.06, 0.06) * half, b + R.range(0.08, 0.22) * half); }
}

// 空間裂隙：亮邊、暗芯、分岔
function rift(ctx, rx, ry, len, h, P, R, rim) {
  const lean = R.range(-0.4, 0.4);
  halo(ctx, rx, ry, len * 1.5, rim, 0.5);
  const L = [], Rt = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, y = ry - len + t * len * 2;
    const x = rx + lean * (t - 0.5) * len + R.range(-0.08, 0.08) * len, wd = Math.sin(t * Math.PI) * len * R.range(0.04, 0.16);
    L.push([x - wd, y]); Rt.unshift([x + wd, y]);
  }
  pen(ctx, rgba(rim, 0.55), h * 0.025); ctx.lineJoin = 'round';
  shape(ctx, [...L, ...Rt], pale(rim, 0.7)); ctx.stroke();
  const core = [...L, ...Rt].map(([x, y]) => [lerp(x, rx + lean * ((y - ry + len) / (len * 2) - 0.5) * len, 0.55), lerp(y, ry, 0.14)]);
  shape(ctx, core, mix(deep(P, 0.05), '#05030f', 0.6));
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) { const [x, y] = core[1 + Math.floor(R() * 7)]; ctx.fillRect(x + R.range(-1, 2), y + R.range(-3, 3), 1.1, 1.1); }
  pen(ctx, rgba(pale(rim, 0.4), 0.8), 1);
  for (let i = 0; i < 6; i++) {
    let [x, y] = L[1 + Math.floor(R() * 7)];
    const d = R.pick([-1, 1]), pts = [x, y];
    for (let j = 0; j < 3; j++) { x += d * h * R.range(0.03, 0.08); y += h * R.range(-0.05, 0.05); pts.push(x, y); }
    seg(ctx, ...pts);
  }
}

function voidSea(ctx, w, h, k) {
  const { P, R } = k;
  const { side, at } = mirror(R, w);
  const rim = R.pick(RIMS);
  k.plan = { rim };
  // 主島：殘殿石柱與孤松
  const ix = at(R.range(0.14, 0.22)), iy = h * R.range(0.38, 0.46), half = h * R.range(0.34, 0.44);
  island(ctx, ix, iy, half, P, R, 0.16, rim);
  pine(ctx, ix - half * 0.35, iy - half * 0.06, h * R.range(0.22, 0.3), deep(P, 0.06), R, side ? -1 : 1);
  ctx.fillStyle = deep(P, 0.1);
  for (const [a, hh] of [[0.18, 0.2], [0.42, 0.13], [0.66, 0.07]]) ctx.fillRect(ix + half * a, iy - half * 0.1 - h * hh, h * 0.028, h * hh);
  ctx.fillRect(ix + half * 0.14, iy - half * 0.1 - h * 0.215, h * 0.1, h * 0.022);
  // 遠近碎島
  island(ctx, at(R.range(0.83, 0.92)), h * R.range(0.42, 0.52), h * R.range(0.17, 0.24), P, R, 0.3, rim);
  island(ctx, at(R.range(0.66, 0.74)), h * R.range(0.22, 0.32), h * R.range(0.07, 0.11), P, R, 0.55, rim);
  if (R() < 0.6) island(ctx, at(R.range(0.34, 0.42)), h * R.range(0.16, 0.28), h * R.range(0.05, 0.08), P, R, 0.62, rim);
  for (let i = 0; i < (w / h) * 3; i++) rock(ctx, R() * w, h * R.range(0.16, 0.72), h * R.range(0.008, 0.028), deep(P, R.range(0.12, 0.55)), R);
  rift(ctx, at(R.range(0.48, 0.6)), h * R.range(0.34, 0.4), h * R.range(0.26, 0.34), h, P, R, rim);
}

// 腳下的浮島：上緣在地面線，兩端與下方收窄成倒錐；外側另有小碎島
function voidFloor(ctx, w, h, { P, R, noise, gy, plan }) {
  const rim = plan?.rim || E.thunder;
  const x0 = w * R.range(0.082, 0.096), x1 = w * R.range(0.904, 0.918), o = R() * 60;
  const reach = (x) => Math.max(0, Math.min(1, Math.min(x - x0, x1 - x) / (w * 0.11)));
  const top = (x) => gy + (noise((x / w) * 16 + o) - 0.5) * h * 0.04 + (1 - reach(x)) * h * 0.035;
  halo(ctx, w * 0.5, h * 0.95, w * 0.6, rim, 0.85, (h * 0.24) / (w * 0.6));
  halo(ctx, w * 0.5, h * 0.98, w * 0.4, pale(rim, 0.5), 0.6, (h * 0.14) / (w * 0.4));
  const n = Math.max(16, Math.round((w / h) * 6));
  const upper = Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return [x, top(x)]; });
  // 岩根：寬窄不一的岩塊向下收尖，深缺口透出星雲；兩端斜收
  const under = (x, y) => [x, lerp(top(x) + h * 0.015, y, reach(x) ** 0.6)];
  const spikes = [[x1, top(x1)]];
  for (let x = x1 - h * 0.08; x > x0 + h * 0.1;) {
    const half = h * R.range(0.08, 0.42), tip = x - half * R.range(0.5, 1.4);
    spikes.push(under(x, h * R.range(0.905, 0.93)));
    if (tip > x0 + h * 0.1) spikes.push(under(tip, h * R.range(0.95, 1.06)), under(tip - half * R.range(0.1, 0.35), h * R.range(0.95, 1.02)));
    x -= half * 2;
  }
  spikes.push([x0, top(x0)]);
  const lower = crag(spikes, R, 0.09, 2);
  shape(ctx, [...upper, ...lower], fade(ctx, gy, h, deep(P, 0.3), deep(P, 0.05)));
  // 島面
  const lip = upper.map(([x, y], i) => [x, y + (i && i < n ? h * R.range(0.085, 0.115) : h * 0.01)]);
  shape(ctx, [...upper, ...[...lip].reverse()], fade(ctx, gy, gy + h * 0.11, mix(deep(P, 0.42), rim, 0.14), deep(P, 0.14)));
  ctx.lineCap = 'round';
  pen(ctx, rgba(pale(rim, 0.3), 0.55), Math.max(0.8, h * 0.006));
  seg(ctx, ...lip.flat());
  for (let i = 1; i <= n; i++) {
    pen(ctx, rgba(pale(rim, 0.5), R.range(0.45, 0.95)), Math.max(0.8, h * R.range(0.004, 0.01)));
    seg(ctx, ...upper[i - 1], ...upper[i]);
  }
  for (let i = 0; i < (w / h) * 10; i++) {
    const x = R.range(x0 + w * 0.02, x1 - w * 0.02), y = gy + h * R.range(0.015, 0.09);
    pen(ctx, rgba(R() < 0.5 ? P.ink : pale(rim, 0.2), R.range(0.2, 0.45)), h * 0.006);
    seg(ctx, x, y, x + h * R.range(0.04, 0.14), y + h * R.range(-0.008, 0.008));
  }
  // 岩根受下方靈光映照：斷續的亮緣與直向稜面
  for (let i = 1; i < lower.length; i++) {
    if (R() < 0.35) continue;
    pen(ctx, rgba(pale(rim, 0.3), R.range(0.25, 0.7)), h * R.range(0.004, 0.009));
    seg(ctx, ...lower[i - 1], ...lower[i]);
  }
  for (const [x, y] of spikes) {
    if (y < h * 0.945) continue;
    shape(ctx, [[x, Math.min(y, h)], [x + h * R.range(0.02, 0.09), gy + h * 0.11], [x + h * R.range(0.12, 0.2), gy + h * 0.11]], rgba(rim, 0.2));
  }
  // 兩端外的小碎島
  for (const [x, half] of [[x0 * 0.34, x0 * 0.36], [x1 + (w - x1) * 0.66, (w - x1) * 0.36]]) {
    island(ctx, x, gy + h * R.range(0.025, 0.06), Math.min(half, h * 0.2), P, R, 0.26, rim);
  }
}

// 最前景：兩角漂浮的碎岩與星塵
function voidFront(ctx, w, h, { P, R }) {
  const rim = R.pick(RIMS);
  for (const s of [0, 1]) {
    const at = (t) => (s ? 1 - t : t) * w;
    for (let i = 0; i < 4; i++) {
      const x = at(R.range(0, 0.13)), y = h * R.range(0.88, 1), r = h * (i ? R.range(0.015, 0.045) : R.range(0.06, 0.09));
      const pts = [[-1, 0], [-0.5, -0.55], [0.3, -0.6], [1, -0.1], [0.45, 0.4], [0.05, 0.95], [-0.5, 0.35]].map(([a, b]) => [x + a * r * R.range(0.8, 1.2), y + b * r * R.range(0.8, 1.2)]);
      shape(ctx, pts, mix(P.ink, '#000000', 0.2));
      pen(ctx, rgba(pale(rim, 0.3), 0.7), 1);
      seg(ctx, ...pts.slice(0, 4).flat());
    }
  }
  for (let i = 0; i < (w / h) * 9; i++) {
    const x = R() * w, y = h * R.range(0.86, 1);
    ctx.fillStyle = pale(rim, R.range(0.3, 0.8)); ctx.globalAlpha = R.range(0.3, 0.8);
    ctx.fillRect(x, y, R.range(0.6, 1.8), R.range(0.6, 1.8));
  }
  ctx.globalAlpha = 1;
}

// 虛空中的橋：斷續懸空的石塊排成拱形
export function voidBridge(ctx, w, h, { P, R, gy }, x) {
  const cx = x * w, base = gy + h * 0.02, s = h * 0.42;
  const stone = deep(P, 0.08), lit = pale(E.thunder, 0.3);
  const deck = (t) => base - s * 0.14 - Math.sin(Math.PI * t) * s * 0.66;
  const at = (t) => cx + (t - 0.5) * s * 2.5;
  for (let i = 0; i < 5; i++) {
    const a = i / 5 + 0.022, b = (i + 1) / 5 - 0.022, m = (a + b) / 2, dy = h * R.range(-0.022, 0.022);
    halo(ctx, at(m), deck(m) + dy + s * 0.22, s * 0.34, E.thunder, 0.55, 0.6);
    shape(ctx, [[at(a), deck(a) + dy], [at(m), deck(m) + dy], [at(b), deck(b) + dy], [at(b - 0.02), deck(b) + dy + s * 0.13], [at(m), deck(m) + dy + s * R.range(0.2, 0.32)], [at(a + 0.025), deck(a) + dy + s * 0.14]], stone);
    pen(ctx, rgba(lit, 0.9), Math.max(1, s * 0.035));
    seg(ctx, at(a), deck(a) + dy, at(m), deck(m) + dy, at(b), deck(b) + dy);
    if (i === 2 && R() < 0.5) continue;
    ctx.fillStyle = stone;
    for (const t of [a + 0.02, b - 0.02]) { ctx.fillRect(at(t) - s * 0.022, deck(t) + dy - s * 0.22, s * 0.044, s * 0.22); oval(ctx, at(t), deck(t) + dy - s * 0.23, s * 0.034); }
    pen(ctx, stone, Math.max(1.2, s * 0.04));
    seg(ctx, at(a + 0.02), deck(a + 0.02) + dy - s * 0.17, at(b - 0.02), deck(b - 0.02) + dy - s * 0.17);
  }
  for (let i = 0; i < 9; i++) rock(ctx, cx + R.range(-1.2, 1.2) * s, base - R.range(0, 0.5) * s, s * R.range(0.02, 0.06), stone, R);
}

export const voids = { paint: voidSea, far: voidFar, floor: voidFloor, front: voidFront };
