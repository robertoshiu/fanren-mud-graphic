// 地貌：每種地貌畫中景與地面，地標（feature）畫在中景前。新增地貌時在 BIOMES 加一個函式即可。
// 函式簽名：(ctx, w, h, { P, R, noise, gy, glow }) ；gy 為地面高度，glow 為燈火強度（夜晚 1、白天 0.15）
import { lerp, mix, rgba } from './util.js';
import { ELEMENTS as E, GOLD } from './palette.js';
import { bamboo, box, fade, grass, hall, halo, mist, oval, paifang, pale, pen, pine, quad, ridge, ridgeLine, rock, seg, shape } from './ink.js';
import { column, formation, mystic, mysticFar } from './biomes-mystic.js';
import { caves, lamp } from './biomes-cave.js';
import { voidBridge, voids } from './biomes-void.js';
import { FLAME, banner, lantern, tent, outdoor, outdoorFar } from './biomes-outdoor.js';

function mountain(ctx, w, h, { P, R, noise, gy, glow }) {
  const side = R() < 0.5 ? 0 : 1;
  const c = P.depth(0.34);
  // 一側主崖
  const X = side ? w * R.range(0.76, 0.86) : w * R.range(0.14, 0.24);
  const line0 = ridgeLine(w, gy + h * 0.06, h * 0.3, R, noise, { peaks: 4, rough: 0.2 });
  const spread = w * R.range(0.2, 0.27);
  const line = (x) => Math.min(line0(x), gy + h * 0.05 - h * 0.74 * Math.max(0, 1 - (Math.abs(x - X) / spread) ** 1.35) * (0.88 + (noise((x / w) * 40) - 0.5) * 0.3 + (noise((x / w) * 130) - 0.5) * 0.1));
  ridge(ctx, w, h, line, c, { fade: 0.95, cun: Math.round(w * 0.55), R, edge: 0.5 });
  // 崖頂小亭
  const px = X + R.range(-0.12, 0.12) * spread;
  hall(ctx, px, line(px) + h * 0.03, h * 0.17, h * 0.17, P, { tiers: 1, color: P.depth(0.16), gold: mix(P.depth(0.16), GOLD, 0.4), glow });
  for (let i = 0; i < 4; i++) {
    const x = X + R.range(-0.6, 0.6) * spread;
    pine(ctx, x, line(x) + 4, h * R.range(0.12, 0.2), P.depth(0.1), R, R.pick([-1, 1]), mix(P.depth(0.14), '#3f6a55', P.night ? 0.12 : 0.4));
  }
  mist(ctx, w, gy - h * 0.06, h * 0.16, P.low, P.night ? 0.2 : 0.5, R, 6);
}

function sect(ctx, w, h, { P, R, noise, gy, glow }) {
  const far = P.depth(0.46);
  const near = P.depth(0.2);
  const gold = mix(near, GOLD, P.night ? 0.45 : 0.62);
  const cx = w * R.range(0.5, 0.62);
  const line = ridgeLine(w, gy + h * 0.04, h * 0.42, R, noise, { peaks: 5, rough: 0.16 });
  ridge(ctx, w, h, line, P.depth(0.58), { fade: 0.9, cun: Math.round(w * 0.25), R });
  // 依山而上的偏殿
  for (const [dx, up, k] of [[-0.3, 0.2, 0.72], [0.27, 0.24, 0.66], [-0.43, 0.08, 0.6], [0.42, 0.1, 0.62]]) {
    hall(ctx, cx + dx * w * 0.92, gy - h * up, h * 0.42 * k, h * 0.42 * k, P, { tiers: 1, color: far, gold: mix(far, GOLD, 0.3), glow: glow * 0.7 });
  }
  mist(ctx, w, gy - h * 0.14, h * 0.13, P.low, P.night ? 0.2 : 0.46, R, 6);
  // 主殿與長階
  hall(ctx, cx, gy - h * 0.13, h * 0.95, h * 0.72, P, { tiers: 2, color: near, gold, glow });
  ctx.fillStyle = mix(near, P.low, 0.3);
  for (let i = 0; i < 7; i++) { const ww = h * (0.26 + i * 0.045); ctx.globalAlpha = 0.95 - i * 0.05; ctx.fillRect(cx - ww / 2, gy - h * 0.13 + i * h * 0.024, ww, h * 0.015); }
  ctx.globalAlpha = 1;
  mist(ctx, w, gy + h * 0.01, h * 0.08, P.low, P.night ? 0.12 : 0.3, R, 5);
}

export const BIOMES = { mountain, sect, ...outdoor, ...mystic, cave: caves.paint, void: voids.paint };
// 遠景與天空的替換：地貌沒有遠山（洞窟、虛空等）時提供 (ctx, w, h, kit)，由 landscape.js 取代預設的遠山層
export const FAR = { ...outdoorFar, ...mysticFar, cave: caves.far, void: voids.far };
// 地面與最前景的替換，簽名相同：沒有土地的地方（虛空）或不長草的地方（洞窟）用
export const FLOOR = { cave: caves.floor, void: voids.floor };
export const FRONT = { cave: caves.front, void: voids.front };
export const painterOf = (biome) => BIOMES[biome] || mountain;

// ── 地標：畫在地面之後，x 為 0..1 的水平位置 ──
const inward = (x) => (x < 0.5 ? 1 : -1);

// 一灣淺水：舟與橋共用
function pool(ctx, cx, y, half, depth, P, R) {
  const c = mix(P.depth(0.55), E.water, P.night ? 0.14 : 0.3);
  ctx.fillStyle = fade(ctx, y - depth, y + depth, mix(c, P.low, 0.45), mix(c, P.ink, 0.35));
  oval(ctx, cx, y, half, depth);
  pen(ctx, rgba(pale(P.low, 0.35), P.night ? 0.3 : 0.7), 1);
  for (let i = 0; i < 12; i++) {
    const a = cx + R.range(-0.75, 0.55) * half, b = y + R.range(-0.45, 0.65) * depth;
    seg(ctx, a, b, a + half * R.range(0.08, 0.22), b);
  }
}

function market(ctx, w, h, { P, R, gy, glow }, x) {
  const d = inward(x), cx = x * w, base = gy + h * 0.05, s = h * 0.3;
  const wood = P.depth(0.08);
  banner(ctx, cx - d * s * 0.92, base, h * 0.74, mix(P.depth(0.2), E.fire, P.night ? 0.3 : 0.5), P, -d);
  ctx.fillStyle = wood;
  for (const k of [-0.7, 0.7]) ctx.fillRect(cx + k * s - 1.2, base - s * 1.7, 2.4, s * 1.7);
  // 攤台與貨物
  box(ctx, mix(wood, E.earth, P.night ? 0.06 : 0.2), cx - s * 0.8, base - s * 0.62, s * 1.6, s * 0.62);
  box(ctx, wood, cx - s * 0.88, base - s * 0.68, s * 1.76, s * 0.1);
  for (let i = 0; i < 4; i++) {
    const gx = cx - s * 0.52 + i * s * 0.34, gs = s * R.range(0.1, 0.16);
    const c = mix(P.depth(0.2), R.pick([E.water, E.wood, E.earth, E.metal]), P.night ? 0.3 : 0.55);
    ctx.fillStyle = c;
    oval(ctx, gx, base - s * 0.68 - gs, gs * 0.85, gs);
    ctx.fillRect(gx - gs * 0.3, base - s * 0.68 - gs * 2.4, gs * 0.6, gs * 0.6);
  }
  // 條紋布棚
  const top = base - s * 1.98, low = base - s * 1.55, n = 6;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? mix(P.depth(0.3), pale(E.metal, 0.3), P.night ? 0.15 : 0.45) : mix(P.depth(0.2), E.fire, P.night ? 0.25 : 0.42);
    const a = i / n, b = (i + 1) / n;
    shape(ctx, [[cx + lerp(-0.7, 0.7, a) * s, top], [cx + lerp(-0.7, 0.7, b) * s, top], [cx + lerp(-1.02, 1.02, b) * s, low], [cx + lerp(-1.02, 1.02, a) * s, low]], c);
    ctx.beginPath(); ctx.arc(cx + lerp(-1.02, 1.02, (a + b) / 2) * s, low, (1.02 * s) / n, 0, Math.PI); ctx.fill();
  }
  box(ctx, wood, cx - s * 0.74, top - s * 0.08, s * 1.48, s * 0.1);
  lantern(ctx, cx + d * s * 0.82, low + s * 0.36, h * 0.028, P, glow);
}

function caveMouth(ctx, w, h, { P, R, gy }, x) {
  const d = inward(x), cx = x * w, base = gy + h * 0.05, s = h * 0.34;
  const stone = P.depth(0.12), lit = mix(stone, P.low, P.night ? 0.14 : 0.36);
  rock(ctx, cx - s * 0.5, base, s * 1.05, P.depth(0.2), R, lit);
  rock(ctx, cx + s * 0.42, base, s * 1.15, stone, R, lit);
  rock(ctx, cx, base - s * 0.62, s * 0.92, stone, R, lit);
  const mouth = () => { ctx.beginPath(); ctx.moveTo(cx - s * 0.56, base); ctx.bezierCurveTo(cx - s * 0.6, base - s * 1.36, cx + s * 0.6, base - s * 1.36, cx + s * 0.54, base); ctx.closePath(); };
  mouth(); ctx.fillStyle = mix(P.ink, '#000000', 0.3); ctx.fill();
  ctx.save(); mouth(); ctx.clip(); halo(ctx, cx, base - s * 0.1, s * 0.85, FLAME, 0.75); ctx.restore();
  mouth(); pen(ctx, lit, Math.max(1.5, s * 0.09)); ctx.stroke();
  // 石階、門楣與石燈
  ctx.fillStyle = lit;
  for (let i = 0; i < 2; i++) ctx.fillRect(cx - s * (0.66 + i * 0.14), base - s * 0.08 + i * s * 0.07, s * (1.32 + i * 0.28), s * 0.055);
  box(ctx, mix(stone, GOLD, P.night ? 0.35 : 0.55), cx - s * 0.2, base - s * 1.18, s * 0.4, s * 0.13);
  lamp(ctx, cx + d * s * 0.86, base, h * 0.16, P);
  for (let i = 0; i < 5; i++) grass(ctx, cx + R.range(-1.4, 1.4) * s, base + 2, h * R.range(0.05, 0.1), stone, R, 6);
}

function altarMark(ctx, w, h, { P, R, gy }, x) {
  const cx = x * w, base = gy + h * 0.06, s = h * 0.3;
  const c = R.pick([E.thunder, E.water, E.wind, GOLD]);
  const g = ctx.createLinearGradient(cx - s * 0.4, 0, cx + s * 0.4, 0);
  g.addColorStop(0, rgba(c, 0)); g.addColorStop(0.5, rgba(c, 0.55)); g.addColorStop(1, rgba(c, 0));
  for (let i = 0; i < 2; i++) {
    const hw = s * (1.05 - i * 0.26), y = base - i * s * 0.2;
    shape(ctx, [[cx - hw, y], [cx - hw * 0.93, y - s * 0.2], [cx + hw * 0.93, y - s * 0.2], [cx + hw, y]], P.depth(0.16 + i * 0.06));
    box(ctx, mix(P.depth(0.3), P.low, 0.4), cx - hw * 0.94, y - s * 0.2, hw * 1.88, Math.max(1, s * 0.035));
  }
  box(ctx, g, cx - s * 0.4, base - s * 2.4, s * 0.8, s * 2);
  formation(ctx, cx, base - s * 0.42, s * 0.7, s * 0.13, c, P, R);
  for (const k of [-0.92, 0.92]) column(ctx, cx + k * s, base - s * 0.1, s * 1.25, s * 0.09, P, P.depth(0.1), c);
}

function boat(ctx, w, h, { P, R, gy, glow, biome }, x) {
  // 虛空沒有水：舟懸在半空，下有靈光
  const afloat = biome !== 'void';
  const d = inward(x), cx = x * w, y = gy + h * (afloat ? 0.045 : -0.1), s = h * 0.36;
  if (afloat) pool(ctx, cx, y, s * 1.45, h * 0.055, P, R);
  else {
    halo(ctx, cx, y + s * 0.24, s * 1.3, E.thunder, 0.75, 0.3);
    pen(ctx, rgba(pale(E.thunder, 0.5), 0.8), 1.2);
    for (const k of [-0.6, -0.15, 0.35, 0.7]) seg(ctx, cx + k * s, y + s * 0.16, cx + k * s, y + s * R.range(0.28, 0.44));
  }
  const hull = P.depth(0.08), deck = mix(hull, E.earth, P.night ? 0.1 : 0.28);
  // 船身
  ctx.beginPath();
  ctx.moveTo(cx - s, y - s * 0.3);
  ctx.quadraticCurveTo(cx - s * 0.6, y + s * 0.12, cx, y + s * 0.1);
  ctx.quadraticCurveTo(cx + s * 0.66, y + s * 0.12, cx + s * 1.08, y - s * 0.36);
  ctx.quadraticCurveTo(cx + s * 0.4, y - s * 0.12, cx - s, y - s * 0.3);
  ctx.fillStyle = hull; ctx.fill();
  pen(ctx, deck, Math.max(1.2, s * 0.045));
  quad(ctx, cx - s * 0.9, y - s * 0.24, cx + s * 0.2, y - s * 0.08, cx + s, y - s * 0.3);
  // 烏篷
  ctx.fillStyle = deck;
  ctx.beginPath(); ctx.moveTo(cx - s * 0.42, y - s * 0.16); ctx.bezierCurveTo(cx - s * 0.38, y - s * 0.76, cx + s * 0.32, y - s * 0.76, cx + s * 0.38, y - s * 0.16); ctx.closePath(); ctx.fill();
  pen(ctx, hull, 1);
  for (const k of [-0.2, 0, 0.18]) { seg(ctx, cx + k * s, y - s * 0.62, cx + k * s * 1.3, y - s * 0.18); }
  // 桅桿、燈籠與繫舟樁
  box(ctx, hull, cx - d * s * 0.6 - 1, y - s * 1.45, 2, s * 1.2);
  ctx.fillRect(cx - d * s * 0.6 - 1, y - s * 1.42, d * s * 0.28, 1.6);
  lantern(ctx, cx - d * s * 0.34, y - s * 1.2, h * 0.025, P, glow);
  const px = cx + d * s * 1.3;
  box(ctx, hull, px - s * 0.05, y - s * 0.55, s * 0.1, afloat ? s * 0.62 : gy + h * 0.04 - y + s * 0.55);
  pen(ctx, deck, 1);
  quad(ctx, px, y - s * 0.48, cx + d * s * 1.14, y - s * 0.16, cx + d * s * 0.96, y - s * 0.3);
}

function bridge(ctx, w, h, k, x) {
  if (k.biome === 'void') { voidBridge(ctx, w, h, k, x); return; }
  const { P, R, gy } = k;
  const cx = x * w, base = gy + h * 0.05, s = h * 0.42;
  pool(ctx, cx, base, s * 1.2, h * 0.05, P, R);
  const stone = P.depth(0.14), lit = mix(stone, P.low, P.night ? 0.18 : 0.42);
  const deck = (t) => base - s * 0.04 - Math.sin(Math.PI * t) * s * 0.6;
  const at = (t) => cx + (t - 0.5) * s * 2.5;
  // 橋身與拱洞
  ctx.beginPath();
  ctx.moveTo(at(0), base);
  for (let i = 0; i <= 20; i++) ctx.lineTo(at(i / 20), deck(i / 20));
  ctx.lineTo(at(1), base);
  ctx.lineTo(cx + s * 0.62, base);
  ctx.bezierCurveTo(cx + s * 0.55, base - s * 0.62, cx - s * 0.55, base - s * 0.62, cx - s * 0.62, base);
  ctx.closePath();
  ctx.fillStyle = stone; ctx.fill();
  pen(ctx, lit, Math.max(1.4, s * 0.045));
  ctx.beginPath(); ctx.moveTo(cx - s * 0.62, base); ctx.bezierCurveTo(cx - s * 0.55, base - s * 0.62, cx + s * 0.55, base - s * 0.62, cx + s * 0.62, base); ctx.stroke();
  ctx.beginPath(); for (let i = 0; i <= 20; i++) ctx[i ? 'lineTo' : 'moveTo'](at(i / 20), deck(i / 20)); ctx.stroke();
  // 欄杆
  ctx.fillStyle = stone;
  for (let i = 0; i <= 10; i++) { const t = i / 10; ctx.fillRect(at(t) - s * 0.022, deck(t) - s * 0.24, s * 0.044, s * 0.25); oval(ctx, at(t), deck(t) - s * 0.25, s * 0.034); }
  pen(ctx, stone, Math.max(1.2, s * 0.04));
  ctx.beginPath(); for (let i = 0; i <= 20; i++) ctx[i ? 'lineTo' : 'moveTo'](at(i / 20), deck(i / 20) - s * 0.18); ctx.stroke();
  for (const t of [-0.02, 1.02]) for (let i = 0; i < 3; i++) grass(ctx, at(t) + R.range(-0.1, 0.1) * s, base + 3, h * R.range(0.07, 0.12), stone, R, 6);
}

// 營帳：一大一小，中軍旗桿
function camp(ctx, w, h, { P, R, gy, glow }, x) {
  const d = inward(x), base = gy + h * 0.05, s = h * R.range(0.28, 0.32), cx = x * w + d * s * 0.25;
  const px = cx + d * s * 0.42, top = base - s * 2.3;
  box(ctx, P.depth(0.1), px - 1.2, top, 2.4, base - top);
  shape(ctx, [[px, top], [px + d * s * 0.74, top + s * 0.14], [px + d * s * 0.5, top + s * 0.28], [px + d * s * 0.76, top + s * 0.48], [px, top + s * 0.5]], mix(P.depth(0.2), E.fire, P.night ? 0.3 : 0.5));
  tent(ctx, cx - d * s * 0.3, base - h * 0.02, s, P, R, glow);
  tent(ctx, cx + d * s * 0.82, base + h * 0.01, s * 0.62, P, R, glow);
}

export const FEATURES = {
  gate(ctx, w, h, { P, gy }, x) {
    const c = P.depth(0.05);
    paifang(ctx, x * w, gy + h * 0.05, h * 0.92, h * 0.86, P, c, mix(c, GOLD, P.night ? 0.5 : 0.66));
  },
  peak(ctx, w, h, { P, R, gy }, x) {
    const c = P.depth(0.04);
    rock(ctx, x * w, gy + h * 0.1, h * 0.36, c, R, mix(c, P.low, P.night ? 0.12 : 0.34));
    rock(ctx, x * w + h * 0.34, gy + h * 0.11, h * 0.2, c, R, mix(c, P.low, 0.2));
    pine(ctx, x * w - h * 0.04, gy - h * 0.12, h * 0.52, c, R, x < 0.5 ? 1 : -1, mix(c, '#3f6a55', P.night ? 0.1 : 0.34));
  },
  tree(ctx, w, h, { P, R, gy }, x) {
    const c = P.depth(0.06);
    for (let i = 0; i < 6; i++) bamboo(ctx, x * w + (i - 3) * h * 0.09 + R.range(-3, 3), gy + h * 0.06, h * R.range(0.62, 0.95), mix(c, '#3f6a55', P.night ? 0.14 : 0.4), R);
  },
  hall(ctx, w, h, { P, gy, glow }, x) {
    const c = P.depth(0.08);
    hall(ctx, x * w, gy + h * 0.04, h * 0.7, h * 0.62, P, { tiers: 1, color: c, gold: mix(c, GOLD, 0.5), glow });
  },
};
Object.assign(FEATURES, { market, cave: caveMouth, altar: altarMark, boat, bridge, tent: camp });
FEATURES.tower = (ctx, w, h, k, x) => { const c = k.P.depth(0.1); hall(ctx, x * w, k.gy + h * 0.03, h * 0.42, h * 0.95, k.P, { tiers: 4, color: c, gold: mix(c, GOLD, 0.5), glow: k.glow }); };

// 最前景：黑色剪影壓住兩角
export function foreground(ctx, w, h, { P, R }) {
  const c = mix(P.ink, '#000000', 0.35);
  rock(ctx, R.range(-0.02, 0.05) * w, h * 1.04, h * 0.3, c, R);
  rock(ctx, R.range(0.95, 1.02) * w, h * 1.04, h * 0.26, c, R);
  for (let i = 0; i < 7; i++) grass(ctx, (i < 4 ? R.range(0, 0.16) : R.range(0.84, 1)) * w, h * 1.01, h * R.range(0.12, 0.22), c, R);
}
