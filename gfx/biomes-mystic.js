// 地貌：魔域血地、祭壇陣台
import { lerp, mix, rgba } from './util.js';
import { ELEMENTS as E, GOLD } from './palette.js';
import { box, branch, halo, mirror, mist, oval, pale, pen, ridge, ridgeLine, ring, seg, shape } from './ink.js';

// ── 魔域血地 ──
const BLOOD = mix(E.fire, '#5a0018', 0.62);

function demonFar(ctx, w, h, { P, R, noise, gy }) {
  halo(ctx, w * R.range(0.3, 0.7), gy - h * 0.3, h * 1.1, BLOOD, P.night ? 0.3 : 0.45, 0.6);
  for (const [d, k, a] of [[0.76, 0.56, 0.3], [0.56, 0.36, 0.22]]) {
    const line = ridgeLine(w, gy - h * 0.03, h * k, R, noise, { peaks: 9, sharp: 2.1, rough: 0.34 });
    ridge(ctx, w, h, line, mix(P.depth(d), BLOOD, a), { fade: 0.85, cun: Math.round(w * 0.14), R });
    mist(ctx, w, gy - h * 0.12, h * 0.13, mix(P.low, BLOOD, 0.45), P.night ? 0.24 : 0.46, R, 6);
  }
}

// 殘碑：斷口、裂紋與剝蝕的刻痕
function stele(ctx, x, base, W, H, tilt, P, R) {
  ctx.save(); ctx.translate(x, base); ctx.rotate(tilt);
  const c = P.depth(0.2);
  shape(ctx, [[-W / 2, H * 0.1], [-W * 0.46, -H * 0.86], [-W * 0.14, -H], [W * 0.06, -H * 0.82], [W * 0.24, -H * 0.9], [W * 0.46, -H * 0.68], [W / 2, H * 0.1]], c);
  pen(ctx, mix(c, P.low, 0.4), Math.max(0.8, W * 0.04));
  ctx.strokeRect(-W * 0.3, -H * 0.62, W * 0.6, H * 0.5);
  for (let i = 0; i < 5; i++) { const y = -H * (0.54 - i * 0.09); seg(ctx, -W * R.range(0.05, 0.2), y, W * R.range(0.02, 0.2), y + R.range(-1, 1)); }
  pen(ctx, P.ink, 0.9);
  seg(ctx, W * 0.1, -H * 0.82, -W * 0.08, -H * 0.58, W * 0.06, -H * 0.4);
  ctx.restore();
}

// 巨獸骨骸：脊椎帶棘、彎刀狀肋骨、長吻雙角頭骨；dir 為頭朝向
function beast(ctx, bx, gy, s, dir, P, R, glow) {
  const bone = mix(P.depth(0.4), pale(E.metal, 0.5), P.night ? 0.24 : 0.5);
  const shade = mix(bone, P.depth(0.2), 0.45);
  const X = (u) => bx + dir * u * s;
  const Y = (v) => gy - v * s;
  const spine = (t) => [X(lerp(-1.5, 0.7, t)), Y(0.12 + Math.sin(t * Math.PI * 0.82) * 0.86)];
  const ribs = 5 + Math.floor(R() * 3);
  // 肋骨：遠側淡、近側亮，越往尾端越短
  for (const [c, off, k] of [[shade, 0.11, 0.86], [bone, 0, 1]]) {
    for (let i = 0; i < ribs; i++) {
      const t = 0.3 + (i / ribs) * 0.66;
      const [x, y] = spine(t);
      const len = (gy - y) * k * R.range(0.82, 1.04), x0 = x + dir * off * s, thick = s * 0.075;
      ctx.beginPath(); ctx.moveTo(x0, y);
      ctx.bezierCurveTo(x0 + dir * len * 0.34, y + len * 0.14, x0 + dir * len * 0.34, y + len * 0.7, x0 - dir * len * 0.08, y + len);
      ctx.bezierCurveTo(x0 + dir * len * 0.2, y + len * 0.66, x0 + dir * len * 0.2, y + len * 0.24, x0 - dir * thick, y + thick * 0.6);
      ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    }
  }
  // 脊椎與骨棘
  for (let i = 0; i <= 22; i++) {
    const t = i / 22, r = s * lerp(0.025, 0.085, Math.min(1, t * 1.4));
    const [x, y] = spine(t);
    shape(ctx, [[x - r * 0.7, y], [x - dir * r * 1.1, y - r * 2.7], [x + r * 0.7, y]], bone);
    ctx.fillStyle = bone; oval(ctx, x, y, r * 0.95, r * 0.75);
  }
  // 頭骨：伏地的長吻
  const hx = 0.72, hv = 0.44;
  const p = (u, v) => [X(hx + u), Y(hv + v)];
  const curve = (start, segs, fill) => {
    ctx.beginPath(); ctx.moveTo(...p(...start));
    for (const [a, b, c, d] of segs) ctx.quadraticCurveTo(...p(a, b), ...p(c, d));
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  };
  curve([0.06, 0.12], [[-0.3, 0.72, 0.16, 0.86], [-0.08, 0.6, 0.22, 0.18]], shade); // 遠側角
  curve([-0.08, -0.06], [[-0.02, 0.22, 0.26, 0.2], [0.5, 0.1, 0.86, -0.14], [0.92, -0.24, 0.78, -0.24], [0.56, -0.2, 0.36, -0.14], [0.2, -0.2, -0.08, -0.06]], bone);
  curve([0.04, -0.2], [[0.4, -0.3, 0.78, -0.34], [0.6, -0.46, 0.18, -0.38], [0, -0.34, 0.04, -0.2]], shade); // 下顎
  for (let i = 0; i < 5; i++) shape(ctx, [p(0.4 + i * 0.08, -0.16 - i * 0.015), p(0.43 + i * 0.08, -0.28 - i * 0.012), p(0.46 + i * 0.08, -0.175 - i * 0.015)], bone);
  curve([-0.04, 0.08], [[-0.5, 0.5, -0.14, 0.84], [-0.2, 0.46, 0.12, 0.16]], bone); // 近側角
  ctx.fillStyle = P.ink;
  ctx.beginPath(); ctx.ellipse(...p(0.18, 0.04), s * 0.085, s * 0.055, dir * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(...p(0.68, -0.13), s * 0.035, s * 0.018, dir * 0.4, 0, Math.PI * 2); ctx.fill();
  if (glow > 0.5) halo(ctx, ...p(0.18, 0.04), s * 0.2, E.fire, 0.8);
}

function demon(ctx, w, h, { P, R, gy, glow }) {
  const { side, at } = mirror(R, w);
  const dir = side ? -1 : 1;
  const bone = mix(P.depth(0.4), pale(E.metal, 0.5), P.night ? 0.22 : 0.5);
  // 巨獸遺骨：脊線與肋骨半埋土中
  beast(ctx, at(R.range(0.72, 0.8)), gy, h * R.range(0.34, 0.42), dir, P, R, glow);
  mist(ctx, w, gy - h * 0.05, h * 0.09, mix(P.low, BLOOD, 0.55), P.night ? 0.22 : 0.38, R, 6);
  // 枯樹
  const tx = at(R.range(0.09, 0.17));
  const wood = P.depth(0.09);
  shape(ctx, [[tx - h * 0.07, gy + h * 0.03], [tx - h * 0.022, gy - h * 0.14], [tx + h * 0.022, gy - h * 0.14], [tx + h * 0.08, gy + h * 0.03]], wood);
  branch(ctx, tx, gy - h * 0.11, h * R.range(0.19, 0.24), -Math.PI / 2 + dir * R.range(-0.1, 0.35), h * 0.045, wood, R, 4);
  // 殘碑
  const n = 2 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) stele(ctx, at(R.range(0.23, 0.3) + i * R.range(0.11, 0.15)), gy - h * R.range(0, 0.04), h * R.range(0.08, 0.13), h * R.range(0.13, 0.24), R.range(-0.24, 0.24), P, R);
  // 地裂紅光與散骨
  halo(ctx, w * 0.5, gy, w * 0.5, BLOOD, P.night ? 0.4 : 0.3, (h * 0.2) / (w * 0.5));
  pen(ctx, bone, Math.max(1, h * 0.01));
  for (let i = 0; i < (w / h) * 2; i++) { const x = R() * w, y = gy - h * R.range(0.005, 0.04); seg(ctx, x, y, x + h * R.range(-0.06, 0.06), y - h * R.range(0, 0.03)); }
  // 血霧與浮塵
  for (let i = 0; i < 2; i++) mist(ctx, w, gy - h * (0.02 + i * 0.26), h * 0.08, BLOOD, P.night ? 0.2 : 0.22, R, 5);
  ctx.fillStyle = mix(E.fire, BLOOD, 0.3);
  for (let i = 0; i < w * 0.05; i++) { ctx.globalAlpha = R.range(0.2, 0.7); ctx.fillRect(R() * w, gy - R() ** 1.5 * h * 0.55, R.range(0.8, 2), R.range(0.8, 2)); }
  ctx.globalAlpha = 1;
}

// ── 祭壇陣台 ──
// 陣紋：同心橢圓、輻線與星芒
export function formation(ctx, x, y, rx, ry, color, P, R) {
  halo(ctx, x, y, rx * 1.3, color, P.night ? 0.42 : 0.28, (ry / rx) * 1.6);
  const spin = R() * 6;
  const n = 6 + Math.floor(R() * 2) * 2;
  const pt = (a, k) => [x + Math.cos(a + spin) * rx * k, y + Math.sin(a + spin) * ry * k];
  for (const [w2, c] of [[2.2, mix(color, '#000000', P.night ? 0.2 : 0.35)], [0.9, pale(color, 0.55)]]) {
    pen(ctx, c, w2);
    for (const k of [1, 0.74, 0.3]) { ring(ctx, x, y, rx * k, ry * k); }
    ctx.beginPath();
    for (let i = 0; i <= n; i++) ctx[i ? 'lineTo' : 'moveTo'](...pt((i * Math.PI * 2 * (n / 2 - 1)) / n, 0.74));
    ctx.stroke();
    for (let i = 0; i < n; i++) { seg(ctx, ...pt((i * Math.PI * 2) / n, 0.8), ...pt((i * Math.PI * 2) / n, 0.94)); }
  }
}

export function column(ctx, x, base, H, half, P, color, glowColor) {
  box(ctx, color, x - half * 1.5, base - H * 0.08, half * 3, H * 0.08);
  shape(ctx, [[x - half, base], [x - half * 0.78, base - H], [x + half * 0.78, base - H], [x + half, base]], color);
  ctx.fillRect(x - half * 1.35, base - H, half * 2.7, Math.max(2, H * 0.06));
  shape(ctx, [[x - half * 0.7, base - H], [x, base - H - half * 1.7], [x + half * 0.7, base - H]], color);
  box(ctx, rgba(P.low, 0.22), x - half * 0.7, base - H * 0.94, half * 0.4, H * 0.84);
  ctx.fillStyle = mix(color, GOLD, P.night ? 0.4 : 0.65);
  for (const k of [0.86, 0.2]) ctx.fillRect(x - half * 1.05, base - H * k, half * 2.1, Math.max(1, H * 0.025));
  halo(ctx, x, base - H - half * 1.7, half * 4, glowColor, P.night ? 0.7 : 0.45);
  ctx.fillStyle = glowColor;
  oval(ctx, x, base - H - half * 1.9, Math.max(1.2, half * 0.45));
}

function altar(ctx, w, h, { P, R, gy }) {
  const glowColor = R.pick([E.thunder, E.water, E.wind, GOLD, E.fire]);
  const cx = w * R.range(0.45, 0.57);
  const half = Math.min(w * 0.3, h * R.range(0.95, 1.25));
  // 後排石柱
  const back = 2 + Math.floor(R() * 2);
  for (const s of [-1, 1]) for (let i = 0; i < back; i++) column(ctx, cx + s * (half * 0.45 + i * half * R.range(0.38, 0.52)), gy - h * 0.1, h * (0.24 + i * R.range(0.05, 0.1)), h * 0.022, P, P.depth(0.54), glowColor);
  mist(ctx, w, gy - h * 0.12, h * 0.1, P.low, P.night ? 0.2 : 0.46, R, 6);
  // 三層壇台
  const tier = h * 0.062;
  for (let i = 0; i < 3; i++) {
    const hw = half * (1 - i * 0.2), y = gy + h * 0.015 - i * tier;
    shape(ctx, [[cx - hw, y], [cx - hw * 0.95, y - tier], [cx + hw * 0.95, y - tier], [cx + hw, y]], P.depth(0.36 - i * 0.03));
    box(ctx, mix(P.depth(0.4), P.low, 0.4), cx - hw * 0.97, y - tier, hw * 1.94, Math.max(1.2, h * 0.01));
    ctx.fillStyle = rgba(P.ink, 0.35);
    for (let x = cx - hw * 0.85; x < cx + hw * 0.85; x += h * 0.14) ctx.fillRect(x, y - tier * 0.7, h * 0.05, tier * 0.34);
  }
  const top = gy + h * 0.015 - 3 * tier;
  // 光柱
  const bw = h * R.range(0.09, 0.14);
  for (const [k, a] of [[2.4, 0.16], [1, 0.34], [0.34, 0.6]]) {
    const g = ctx.createLinearGradient(cx - bw * k, 0, cx + bw * k, 0);
    const c = k < 1 ? pale(glowColor, 0.6) : glowColor;
    g.addColorStop(0, rgba(c, 0)); g.addColorStop(0.5, rgba(c, a * (P.night ? 1.1 : 1))); g.addColorStop(1, rgba(c, 0));
    box(ctx, g, cx - bw * k, 0, bw * k * 2, top);
  }
  formation(ctx, cx, top - h * 0.005, half * 0.56, h * 0.052, glowColor, P, R);
  // 懸空陣環
  pen(ctx, pale(glowColor, 0.3), 1.2);
  const rings = 1 + Math.floor(R() * 3);
  for (let i = 0; i < rings; i++) {
    ctx.globalAlpha = 0.75 - i * 0.18;
    ring(ctx, cx, top - h * (0.22 + i * 0.15), bw * (2.4 - i * 0.45), h * 0.028);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 26; i++) { ctx.fillStyle = pale(glowColor, 0.4); ctx.globalAlpha = R.range(0.3, 0.9); ctx.fillRect(cx + R.range(-2, 2) * bw, top - R() ** 1.4 * h * 0.55, R.range(0.8, 2), R.range(1, 3)); }
  ctx.globalAlpha = 1;
  // 前排主柱
  for (const s of [-1, 1]) column(ctx, cx + s * (half + h * R.range(0.04, 0.14)), gy + h * 0.02, h * R.range(0.46, 0.6), h * 0.038, P, P.depth(0.2), glowColor);
}

export const mystic = { demon, altar };
export const mysticFar = { demon: demonFar };
