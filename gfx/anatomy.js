// 仙俠人物的身體：頸、胸、肩、袖、手。
// 規則：皮膚自下顎連到胸口是同一片；衣領自後頸繞到胸前（右衽）；袖自肩線長出、一片到袖口；
// 全身共用一個光源（右上）與一套勾線；上層的東西會在下層留下影子。
import { mix, rgba } from './util.js';
import { curve, gem, metal, plate, smooth, strip, taper, tone } from './cloth.js';
import { skinOf } from './face.js';

const { sin, max, min, hypot, atan2 } = Math, TAU = Math.PI * 2;
const lerpP = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const add = (a, n, k) => [a[0] + n[0] * k, a[1] + n[1] * k];
const unit = (x, y) => { const l = hypot(x, y) || 1; return [x / l, y / l]; };
const shape = (...parts) => { const p = new Path2D(); parts.forEach((q, i) => smooth(p, q, !i)); p.closePath(); return p; };
export const inkOf = (hex) => mix(hex, '#140c16', 0.72);
const LINE = 0.3;

// 全身共用的受光：右上亮、左下暗
export function lightOn(ctx, c) { const g = ctx.createLinearGradient(13, -86, -13, -42); g.addColorStop(0, c.light); g.addColorStop(0.42, c.fill); g.addColorStop(1, mix(c.fill, c.dark, 0.72)); return g; }

// —— 手 ——
// kind：grip 握、rest 自然垂、seal 劍指、palm 托掌、flat 併掌。x 朝指尖，y 負為拇指側
const FINGERS = { // [起點, 控制點, 指尖, 根寬, 尖寬]
  seal: [[[2.6, 1.3], [5, 1.7], [3.2, 2.5], 1.2, 1], [[2.7, 0.6], [5.5, 0.9], [3.7, 2], 1.25, 1], [[2.6, -1], [6, -1.5], [9.3, -1.3], 1.35, 0.75], [[2.7, -0.1], [6, -0.4], [9, -0.5], 1.3, 0.75], [[0.7, 1.1], [2.5, 2.7], [4.4, 1.6], 1.4, 0.9]],
  palm: [[[2.8, 1.2], [5, 1.1], [6.6, 0.2], 1.15, 0.65], [[2.9, 0.5], [5.8, 0.3], [7.8, -1], 1.25, 0.7], [[2.9, -0.3], [5.8, -0.8], [7.9, -2.4], 1.3, 0.7], [[2.7, -1], [5, -1.9], [6.9, -3.8], 1.25, 0.7], [[0.4, -1], [1.3, -3], [3.2, -4], 1.45, 0.85]],
  flat: [[[2.8, 1.2], [5.4, 1.2], [7.4, 0.8], 1.1, 0.65], [[2.9, 0.5], [6, 0.5], [8.6, 0.3], 1.2, 0.7], [[2.9, -0.3], [6, -0.3], [9, -0.3], 1.25, 0.7], [[2.7, -1], [5.6, -1], [8.2, -0.9], 1.2, 0.7], [[0.4, -1], [2.4, -2.5], [4.7, -2], 1.45, 0.85]],
  rest: [[[2.7, 1.2], [4.4, 1.9], [5.1, 3.4], 1.1, 0.65], [[2.9, 0.6], [5.2, 1.2], [6.2, 3], 1.2, 0.7], [[2.9, -0.2], [5.7, 0.2], [7, 2], 1.25, 0.7], [[2.7, -0.9], [5.3, -0.9], [7, 0.6], 1.2, 0.7], [[0.4, -1], [2.4, -2.5], [4.5, -1.3], 1.45, 0.85]],
  grip: [[[2.6, 1.6], [4.9, 2], [3.1, 2.5], 1.25, 1], [[3, 0.8], [5.6, 1.1], [3.4, 1.7], 1.3, 1.05], [[3.1, -0.1], [5.9, 0.2], [3.5, 0.8], 1.35, 1.05], [[2.9, -1], [5.6, -0.9], [3.4, -0.1], 1.35, 1.05], [[0.8, -1.1], [3.2, -2.4], [4.5, -0.7], 1.45, 0.95]],
};
export function hand(ctx, x, y, a, sk, s = 1, kind = 'grip', flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s * 0.94, s * flip * 0.94);
  const g = ctx.createLinearGradient(0, -3, 1, 3.4); g.addColorStop(0, sk[0]); g.addColorStop(0.55, mix(sk[0], sk[1], 0.7)); g.addColorStop(1, mix(sk[1], sk[2], 0.6));
  const palm = new Path2D(); palm.moveTo(-3.4, -1.25); palm.bezierCurveTo(-1, -1.35, 0.4, -2, 3, -1.75); palm.quadraticCurveTo(4, 0, 3, 1.95); palm.bezierCurveTo(0.8, 2.3, -1, 1.5, -3.4, 1.35); palm.closePath();
  const F = (FINGERS[kind] || FINGERS.grip).map(([p, q, e, w0, w1]) => { const m = []; for (let i = 0; i <= 6; i++) { const t = i / 6, u = 1 - t; m.push([u * u * p[0] + 2 * u * t * q[0] + t * t * e[0], u * u * p[1] + 2 * u * t * q[1] + t * t * e[1]]); } const [L, R] = strip(m, w0, w1), P = new Path2D(); smooth(P, L); P.arc(e[0], e[1], w1 / 2, 0, TAU); smooth(P, [...R].reverse(), false); P.closePath(); return [P, L]; });
  // 先整隻勾邊再整隻上色：是一隻手，不是一根根香腸
  ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = mix(sk[3], '#3a1c20', 0.35); ctx.lineWidth = LINE * 1.6; ctx.stroke(palm); for (const [P] of F) ctx.stroke(P);
  ctx.fillStyle = g; const thumb = F.length - 1; F.slice(0, thumb).forEach(([P]) => ctx.fill(P)); ctx.fill(palm);
  ctx.strokeStyle = rgba(sk[3], 0.55); ctx.lineWidth = 0.22; F.slice(0, thumb).forEach(([, L]) => { ctx.beginPath(); smooth(ctx, L.slice(kind === 'grip' || kind === 'seal' ? 1 : 2)); ctx.stroke(); });
  ctx.save(); ctx.clip(palm); taper(ctx, [[-3, 1.6], [0.4, 2], [3.2, 1.6]], 1.7, sk[2], 0.55); ctx.restore();
  { const [P, L] = F[thumb]; ctx.fill(P); ctx.beginPath(); smooth(ctx, L.slice(1)); ctx.stroke(); }
  ctx.restore();
}

// 由肩與手求手肘。side：-1 近側（肘往左下）、1 遠側（肘往右下）
export const elbowOf = (S, H, side, B = 1, tuck = false) => { const a = 16.5 * B, b = 16 * B, dx = H[0] - S[0], dy = H[1] - S[1], l = hypot(dx, dy) || 1, d = max(0.1, min(a + b - 0.05, l)), m = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(max(0, a * a - m * m)), px = S[0] + (dx / l) * m, py = S[1] + (dy / l) * m, c = [[px - (dy / l) * h, py + (dx / l) * h], [px + (dy / l) * h, py - (dx / l) * h]]; const wy = tuck ? 3 : 1.5; return c[0][1] * wy + side * c[0][0] > c[1][1] * wy + side * c[1][0] ? c[0] : c[1]; };

// —— 手臂 ——  S 肩、H 手；under 為要承接影子的底層（Path2D）
export function arm(ctx, A, S, H, t, near, hq, kind = 'grip', turn = null, tuck = false, under = null) {
  const B = A.bulk || 1, out = near ? -1 : 1, sk = skinOf(A.skin), m = metal(A.gold), E = elbowOf(S, H, out, B, tuck), f = unit(H[0] - E[0], H[1] - E[1]), u = unit(E[0] - S[0], E[1] - S[1]);
  const base = A.bare ? { light: sk[0], fill: sk[1], dark: sk[2] } : tone(near ? A.main : mix(A.main, '#0a0c18', 0.1)), fill = lightOn(ctx, base), line = A.bare ? sk[3] : inkOf(A.main), fang = turn ?? atan2(f[1], f[0]), flip = kind === 'seal' && near ? -1 : 1;
  // 上臂外側、手肘外側的方向
  let uo = [u[1], -u[0]]; if (uo[0] * out - uo[1] * 0.4 < 0) uo = [-uo[0], -uo[1]];
  const mid = lerpP(S, H, 0.5), bend = hypot(E[0] - mid[0], E[1] - mid[1]), ob = bend > 1.5 ? unit(E[0] - mid[0], E[1] - mid[1]) : uo;
  // 輪廓永遠沿著同一側走：nf 是前臂上與 uo 同側的方向，Eo／Ei 是手肘的外、內兩點
  const sg = u[0] * uo[1] - u[1] * uo[0] > 0 ? 1 : -1, nf = [-f[1] * sg, f[0] * sg], sum = [uo[0] + nf[0], uo[1] + nf[1]], sharp = hypot(...sum) < 0.35, side = (sharp ? ob[0] * uo[0] + ob[1] * uo[1] : ob[0] * sum[0] + ob[1] * sum[1]) >= 0 ? 1 : -1, nE = sharp ? [ob[0] * side, ob[1] * side] : unit(...sum), at = (r0, r1) => [add(E, nE, (side > 0 ? r0 : r1) * B), add(E, nE, -(side > 0 ? r1 : r0) * B)];
  const slope = [[S[0] + out * (A.bare ? 0.2 : 1.2), S[1] - 2.3], add(lerpP(S, E, 0.13), uo, 2.8 * B), add(lerpP(S, E, 0.3), uo, 3.9 * B), add(lerpP(S, E, 0.66), uo, 4 * B)], pit = [S[0] + out * 1.3, S[1] + 8.2 * B];
  const cast = (P) => { if (!under) return; const M = ctx.getTransform(); ctx.save(); ctx.clip(under); ctx.shadowColor = 'rgba(8,5,18,.55)'; ctx.shadowBlur = 2.6 * hypot(M.c, M.d); ctx.shadowOffsetX = -1.1 * M.a; ctx.shadowOffsetY = 1.7 * M.d; ctx.fillStyle = base.dark; ctx.fill(P); ctx.restore(); };
  if (A.sleeves === 'wide') {
    // 廣袖：袖口順著重力垂下。前臂越平，垂得越長；手抬高時，袖口往手肘滑
    const rise = max(0, -f[1]), W = lerpP(H, E, 0.07 + rise * 0.4), g = [-f[1] * f[0], 1 - f[1] * f[1]], flat = hypot(...g), P = unit(g[0] - out * (1 - flat) * 0.9, g[1] + 0.02), sw = sin(t * 0.0019634954 + (near ? 0 : 1.6)) * 1.3;
    const top = add(W, P, -2.3 * B), low = [W[0] + P[0] * (6 + flat * 7) + sw, W[1] + P[1] * (6 + flat * 7) + 2 + flat * 3.4];
    const lip = (k) => [top, add(lerpP(top, low, 0.3), f, k), add(lerpP(top, low, 0.72), f, k * 0.9), add(lerpP(top, low, 0.93), f, k * 0.5), low];
    const crook = add(E, ob, -2.6 * B), sag = [low[0] * 0.5 + E[0] * 0.5 - f[0] * 1.6, low[1] * 0.56 + E[1] * 0.44 + 1.6 * flat], [Eo, Ei] = at(3.5, 2.9), hem = [low, add(add(low, f, -2.4), P, 0.5), sag], crest = [top, add(lerpP(E, W, 0.5), P, -2.9 * B)], over = nf[0] * P[0] + nf[1] * P[1] < 0;
    const upper = [...slope, Eo, ...(over ? [...crest].reverse() : [...hem].reverse())], mouth = over ? lip(0.8) : lip(0.8).reverse(), lower = [...(over ? hem : crest), Ei, pit];
    const body = shape(upper, mouth, lower), inside = shape(lip(3.6), [low, add(lerpP(top, low, 0.5), f, 0.2), top]);
    cast(body);
    const ic = tone(A.inner); ctx.fillStyle = mix(mix(ic.fill, ic.dark, 0.45), A.trim, 0.3); ctx.fill(inside); ctx.strokeStyle = inkOf(A.inner); ctx.lineWidth = LINE; ctx.stroke(inside);
    if (rise > 0.05) { const [L, R] = strip([lerpP(E, H, 0.42), lerpP(E, H, 0.7), H], 4.2 * B, 2.8 * B), q = shape(L, [...R].reverse()); ctx.strokeStyle = sk[3]; ctx.lineWidth = LINE; ctx.stroke(q); const g3 = ctx.createLinearGradient(...L[1], ...R[1]); g3.addColorStop(0, sk[2]); g3.addColorStop(0.5, sk[1]); g3.addColorStop(1, sk[0]); ctx.fillStyle = g3; ctx.fill(q); }
    hand(ctx, H[0], H[1], fang, sk, B, kind, flip);
    ctx.fillStyle = fill; ctx.fill(body);
    ctx.save(); ctx.clip(body);
    { const g2 = ctx.createLinearGradient(...lerpP(top, E, 0.4), ...lerpP(low, sag, 0.4)); g2.addColorStop(0.1, rgba(base.dark, 0)); g2.addColorStop(1, rgba(base.dark, 0.5)); ctx.fillStyle = g2; ctx.fill(body); }
    // 衣褶自肘彎散向袖口，另有兩道自肩頭牽下
    const D = mix(base.dark, '#07060f', 0.35), hi = mix(base.light, '#ffffff', 0.2);
    for (const [k, w, al] of [[0.3, 1.5, 0.5], [0.56, 2.2, 0.6], [0.8, 2.4, 0.55]]) { const e = lerpP(top, low, k), c = lerpP(crook, e, 0.5); taper(ctx, [crook, [c[0], c[1] + 1.6 * flat * k], add(e, f, 0.6)], w, D, al); }
    for (const [k, w, al] of [[0.44, 0.9, 0.5], [0.69, 1, 0.42]]) { const e = lerpP(top, low, k); taper(ctx, [lerpP(crook, e, 0.24), add(lerpP(crook, e, 0.6), [0, 1], flat), e], w, hi, al); }
    taper(ctx, [pit, lerpP(pit, crook, 0.5), add(crook, ob, 1.4)], 2.6, D, 0.5); taper(ctx, [add(S, uo, 0.4), add(lerpP(S, E, 0.5), uo, 1.2), add(E, ob, 1.4)], 1.4, D, 0.34); taper(ctx, [add(lerpP(S, E, 0.1), uo, 1.9), add(lerpP(S, E, 0.5), uo, 2.7), add(E, ob, 2)], 1, hi, 0.45);
    // 袖緣
    const edge = lip(0.8); ctx.lineCap = 'butt'; ctx.beginPath(); smooth(ctx, edge); ctx.strokeStyle = mix(A.lapel || A.trim, base.dark, 0.25); ctx.lineWidth = 4.4; ctx.stroke(); ctx.strokeStyle = m.fill; ctx.lineWidth = 0.9; ctx.stroke(); if (hq) { ctx.beginPath(); smooth(ctx, edge.map((q) => add(q, f, -2.2))); ctx.strokeStyle = m.light; ctx.lineWidth = 0.4; ctx.stroke(); }
    ctx.restore(); ctx.strokeStyle = line; ctx.lineWidth = LINE; ctx.beginPath(); smooth(ctx, upper.slice(1)); ctx.stroke(); ctx.beginPath(); smooth(ctx, mouth); smooth(ctx, lower, false); ctx.stroke();
    return body;
  }
  // 束袖：袖子到前臂收進護腕，在護腕上微微蓬起
  const n = nf, [Eo, Ei] = A.bare ? at(2.7, 2.3) : at(3.7, 2.9);
  const k = A.bare ? 0.9 : 0.42, q = lerpP(E, H, k), w = A.bare ? 1.9 * B : 3 * B, upper = [...(A.bare ? slope.map((v, i) => (i ? add(v, uo, -0.5) : v)) : slope), Eo, add(lerpP(E, H, k * 0.62), n, (A.bare ? 2.9 : 3.8) * B), add(q, n, w)], lower = [add(q, n, -w), add(lerpP(E, H, k * 0.6), n, -(A.bare ? 2.8 : 4) * B), Ei, pit], body = shape(upper, lower);
  cast(body); hand(ctx, H[0], H[1], fang, sk, B, kind, flip);
  { const [L, R] = strip([lerpP(E, H, 0.34), lerpP(E, H, 0.62), lerpP(E, H, 0.93)], 6 * B, 4.1 * B, 0.3), v = A.bracer === 'gold' ? m : metal(mix(A.main, '#4a4038', 0.5)), P = shape(L, [...R].reverse()); cast(P);
    plate(ctx, (c) => { smooth(c, L); smooth(c, [...R].reverse(), false); c.closePath(); }, v, L[1][0], L[1][1], R[1][0], R[1][1], 0); ctx.strokeStyle = inkOf(v.fill); ctx.lineWidth = LINE; ctx.stroke(P); for (const [c, lw] of [[m.dark, 1.2], [m.light, 0.7]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(...L[2]); ctx.lineTo(...R[2]); ctx.stroke(); }
    if (hq) { const a = lerpP(E, H, 0.52), b = lerpP(E, H, 0.86); for (const s of [-1, 1]) taper(ctx, [a, add(lerpP(a, b, 0.5), n, s * 1.3), b], 0.5, m.hi, 0.8); } }
  ctx.fillStyle = fill; ctx.fill(body); ctx.save(); ctx.clip(body);
  const D = mix(base.dark, '#07060f', A.bare ? 0.1 : 0.35), hi = mix(base.light, '#ffffff', 0.2), crook = add(E, ob, -2.6 * B);
  taper(ctx, [pit, add(lerpP(pit, crook, 0.5), uo, 0.4), crook, add(q, n, -w)], 4, D, 0.42);
  if (A.bare) { taper(ctx, [add(lerpP(S, E, 0.16), uo, -1.6), add(lerpP(S, E, 0.36), uo, 0.6), add(lerpP(S, E, 0.42), uo, 3.4)], 1, sk[2], 0.8); taper(ctx, [add(lerpP(S, E, 0.5), uo, -1.2), add(lerpP(S, E, 0.75), uo, -0.4), E], 0.9, sk[2], 0.7); } else {
    for (const [a, b, c, lw, al] of [[crook, lerpP(crook, add(E, ob, 3), 0.5), add(E, ob, 2.6), 1.5, 0.5], [crook, add(lerpP(E, H, 0.16), n, 0.4), add(lerpP(E, H, 0.3), n, 2.9), 1.6, 0.5], [add(S, uo, 0.6), add(lerpP(S, E, 0.45), uo, 0.8), crook, 1.7, 0.42], [add(q, n, w * 0.7), add(lerpP(E, H, k * 0.7), n, 1.2), add(lerpP(E, H, k * 0.4), n, 1.4), 1.3, 0.5], [add(q, n, -w * 0.4), add(lerpP(E, H, k * 0.7), n, -1.4), add(lerpP(E, H, k * 0.3), n, -1), 1.3, 0.5]]) taper(ctx, [a, b, c], lw, D, al);
    taper(ctx, [add(lerpP(S, E, 0.1), uo, 2), add(lerpP(S, E, 0.5), uo, 2.8), add(lerpP(S, E, 0.86), uo, 2.6)], 1.2, hi, 0.5); taper(ctx, [add(E, ob, 1.6), add(lerpP(E, H, k * 0.5), n, 2.6), add(q, n, w * 0.6)], 0.9, hi, 0.4); }
  ctx.restore(); ctx.strokeStyle = line; ctx.lineWidth = LINE; ctx.beginPath(); smooth(ctx, upper.slice(1)); if (!A.bare) smooth(ctx, lower, false); ctx.stroke(); if (A.bare) { ctx.beginPath(); smooth(ctx, lower); ctx.stroke(); for (const [w1, col] of [[1.9, inkOf(A.main)], [1.3, A.trim]]) { ctx.strokeStyle = col; ctx.lineWidth = w1; ctx.beginPath(); ctx.moveTo(slope[0][0], slope[0][1] - 0.6); ctx.quadraticCurveTo(S[0] + out * 0.2, S[1] + 3, pit[0], pit[1] + 0.6); ctx.stroke(); } }
  if (!A.bare) { ctx.strokeStyle = m.fill; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(...add(q, n, w * 0.96)); ctx.quadraticCurveTo(...add(q, f, 0.9), ...add(q, n, -w * 0.96)); ctx.stroke(); }
  return body;
}

// —— 肩甲 ——  層疊的甲片順著上臂的方向披下，色隨衣袍、只有邊緣用金。wide：遠側因透視較窄
export function pauldron(ctx, A, S, E, dir, s, wide = 1) {
  const m = metal(A.gold), a = atan2(E[1] - S[1], (E[0] - S[0]) * dir) - 1.25, base = A.plateTone || mix(A.main, '#7a86a0', 0.3), v = { hi: mix(base, '#ffffff', 0.55), light: mix(base, '#ffffff', 0.24), fill: base, dark: mix(base, '#07060f', 0.55) };
  ctx.save(); ctx.translate(S[0], S[1]); ctx.scale(s * dir * wide, s); ctx.rotate(max(-0.35, min(0.5, a * 0.45)));
  if (A.shoulder >= 2) {
    // 自下而上三層，上層壓下層
    for (const [y, w, h, tip] of [[5.4, 5, 4.6, 0.6], [2.2, 5.9, 5, 1.2], [-2.8, 6.6, 6.2, 3]]) {
      const P = new Path2D(); P.moveTo(-w * 0.86, y + 0.4); P.bezierCurveTo(-w * 0.4, y - h * 0.5, w * 0.5, y - h * 0.62, w + tip * 0.4, y - tip * 0.75); P.quadraticCurveTo(w + tip * 0.1, y + h * 0.35, w * 0.72, y + h * 0.78); P.quadraticCurveTo(w * 0.36, y + h * 0.5, 0, y + h); P.quadraticCurveTo(-w * 0.44, y + h * 0.62, -w * 0.86, y + 0.4); P.closePath();
      ctx.save(); ctx.translate(-0.3, 1); ctx.fillStyle = 'rgba(8,5,16,.34)'; ctx.fill(P); ctx.restore();
      const g = ctx.createLinearGradient(w * 0.6, y - h * 0.5, -w * 0.3, y + h); g.addColorStop(0, v.light); g.addColorStop(0.24, v.hi); g.addColorStop(0.42, v.fill); g.addColorStop(1, v.dark); ctx.fillStyle = g; ctx.fill(P);
      ctx.save(); ctx.clip(P); ctx.strokeStyle = m.dark; ctx.lineWidth = 1.8; ctx.stroke(P); ctx.strokeStyle = m.fill; ctx.lineWidth = 1.4; ctx.stroke(P); ctx.strokeStyle = m.hi; ctx.lineWidth = 0.35; ctx.stroke(P); ctx.restore(); ctx.strokeStyle = inkOf(A.gold); ctx.lineWidth = LINE / s; ctx.stroke(P);
    }
    ctx.strokeStyle = m.light; ctx.lineWidth = 0.5; ctx.lineCap = 'round'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0.4, 1.6); ctx.bezierCurveTo(0.4 + k * 3, 1.6, 0.4 + k * 4, -2, 0.4 + k * 2, -2.4); ctx.bezierCurveTo(0.4 + k * 0.8, -2.5, 0.4 + k * 0.9, -0.8, 0.4 + k * 1.9, -0.9); ctx.stroke(); } gem(ctx, 0.4, 0.4, 0.95, A.gem || '#58d8c0');
  } else { // 雲肩
    const c = tone(mix(A.main, A.trim, 0.22)), P = new Path2D(); P.moveTo(-6.4, -2.6); P.quadraticCurveTo(0, -5.4, 6.4, -1.4); P.quadraticCurveTo(8, 2.4, 6.6, 5.4); P.quadraticCurveTo(4.4, 4.2, 3, 6.8); P.quadraticCurveTo(0.6, 5, -1.4, 7.2); P.quadraticCurveTo(-4, 3, -6.4, -2.6); P.closePath();
    ctx.save(); ctx.translate(-0.3, 1); ctx.fillStyle = 'rgba(8,5,16,.3)'; ctx.fill(P); ctx.restore(); const g = ctx.createLinearGradient(6, -4, -4, 7); g.addColorStop(0, c.light); g.addColorStop(0.5, c.fill); g.addColorStop(1, c.dark); ctx.fillStyle = g; ctx.fill(P); ctx.save(); ctx.clip(P); ctx.strokeStyle = m.fill; ctx.lineWidth = 1.5; ctx.stroke(P); ctx.strokeStyle = m.hi; ctx.lineWidth = 0.3; ctx.stroke(P); ctx.restore(); ctx.strokeStyle = inkOf(A.main); ctx.lineWidth = LINE; ctx.stroke(P);
  }
  ctx.restore();
}

// —— 頸、胸、衣身 ——  回傳衣身輪廓，供手臂投影
// N 頸中線、top 肩高、wy 腰、sn／sf 近側與遠側肩寬（身體也側轉，遠側較窄）、W 腰寬
export function torso(ctx, A, { N, top, wy, sn, sf, W, hq, headTurn = 0 }) {
  const sk = skinOf(A.skin), F = A.female, B = A.bulk || 1, m = metal(A.gold), c = tone(A.main), nw = (F ? 2.35 : 3) * (B > 1.15 ? 1.12 : 1), nk = top - 2.4, vy = A.open ? wy + 1 : top + (F ? 14.5 : 12.5), cx = 2.4, band = A.lapel || A.trim;
  // 後領：衣領繞過後頸，頭是從衣服裡長出來的
  const L0 = [N - nw - 1.7, nk + 0.2], R0 = [N + nw + 1.3, nk + 0.5];
  ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(L0[0] - 0.6, L0[1] + 2.6); ctx.quadraticCurveTo(L0[0], nk - 3, N, nk - 3.6); ctx.quadraticCurveTo(R0[0], nk - 3, R0[0] + 0.6, R0[1] + 2.6); ctx.closePath(); ctx.fillStyle = mix(band, '#0a0814', 0.6); ctx.fill(); ctx.strokeStyle = inkOf(band); ctx.lineWidth = LINE; ctx.stroke();
  // 皮膚：自下顎到胸口一片
  const P = new Path2D(); P.moveTo(N - nw + headTurn, nk - 7); P.bezierCurveTo(N - nw, nk - 3, N - nw - 0.2, nk - 0.6, N - nw - 3.4, top + 1.2); P.lineTo(-sn + 3, top + 4); P.lineTo(-W + 1, vy + 2); P.lineTo(W, vy + 2); P.lineTo(sf - 2, top + 4); P.lineTo(N + nw + 3, top + 1.2); P.bezierCurveTo(N + nw + 0.1, nk - 0.6, N + nw - 0.1, nk - 3, N + nw + headTurn, nk - 7); P.closePath();
  { const g = ctx.createLinearGradient(N + nw + 1, 0, N - nw - 2, 0); g.addColorStop(0, sk[0]); g.addColorStop(0.45, mix(sk[0], sk[1], 0.75)); g.addColorStop(1, mix(sk[1], sk[2], 0.5)); ctx.fillStyle = g; ctx.fill(P); }
  ctx.save(); ctx.clip(P);
  // 下顎落在頸上的影子：有明確形狀，往下淡出
  { const y = nk - 1; ctx.beginPath(); ctx.moveTo(N - 9, y - 8); ctx.lineTo(N + 9, y - 8); ctx.lineTo(N + nw + 1, y - 0.6); ctx.quadraticCurveTo(N + 0.9, y + 3.6, N - nw - 1, y + 1.4); ctx.closePath(); const g = ctx.createLinearGradient(0, y - 5, 0, y + 3); g.addColorStop(0, mix(sk[2], sk[3], 0.4)); g.addColorStop(1, mix(sk[2], sk[1], 0.2)); ctx.fillStyle = g; ctx.fill(); }
  taper(ctx, [[N - nw * 0.72, nk - 1], [N - nw * 0.2, nk + 2], [cx - 0.7, top + 2.5]], 0.75, sk[2], 0.85); taper(ctx, [[N + nw * 0.9, nk - 1], [N + nw * 0.7, nk + 2], [cx + 0.6, top + 2.5]], 0.6, sk[2], 0.7);
  taper(ctx, [[cx - 0.8, top + 2.9], [-1.6, top + 2.2], [-6, top + 1]], 0.7, sk[2], 0.85); taper(ctx, [[cx + 0.8, top + 2.9], [5.6, top + 2.3], [9, top + 1.2]], 0.6, sk[2], 0.7);
  if (A.open) { taper(ctx, [[cx, top + 6], [cx + 0.2, top + 16], [cx, wy]], 1, sk[2], 0.75); for (const [q, w] of [[[[-6, top + 11], [-1.4, top + 14.6], [cx - 0.3, top + 12.4]], 1.4], [[[cx + 0.3, top + 12.4], [5.6, top + 14.4], [9, top + 11]], 1.3], [[[-2, top + 18], [cx, top + 18.8], [6, top + 18]], 0.8], [[[-2, top + 22], [cx, top + 22.8], [5.6, top + 22]], 0.8]]) taper(ctx, q, w, sk[2], 0.7); if (A.tattoo && hq) for (const q of [[[-3.6, top + 5], [-1.4, top + 11], [-4, top + 17]], [[6.4, top + 5], [8, top + 10], [5.8, top + 16]], [[-1.4, top + 11], [0.4, top + 8], [-0.4, top + 5]]]) taper(ctx, q, 1, A.tattoo, 0.8); }
  ctx.restore();
  // 兩片衣襟：螢幕左的先畫，右的壓上去（右衽，y 字形）
  const wl = [-W, wy + 1.4], wr = [W, wy + 1.4];
  const eN = A.open ? [L0, [-3.6, top + 4], [-3.4, top + 16], [-1.4, wy + 1.4]] : [L0, [-1.9, top + 4.4], [cx + 0.2, vy], [6, wy + 1.4]], eF = A.open ? [R0, [7.4, top + 4], [7.6, top + 16], [5.6, wy + 1.4]] : [R0, [5.6, top + 4.6], [cx - 0.3, vy + 1.2], [-4.6, wy + 1.4]];
  const bez = (q) => curve(q.flat(), 12), nE = bez(eN), fE = bez(eF);
  const sideN = [L0, [-5.6, top - 0.4], [-sn + 1.6, top + 1.7], [-sn - 0.2, top + 5], [-sn + 0.6, top + 12], [-W - 0.8, wy - 9], wl], sideF = [R0, [7, top], [sf - 1, top + 2], [sf + 0.2, top + 5], [sf + (F ? 0.5 : 0), top + 12], [W + 0.6, wy - 9], wr];
  const pN = shape(sideN, [...nE].reverse()), pF = shape(sideF, [...fE].reverse()), all = shape(sideN, [...sideF].reverse()), fill = lightOn(ctx, c), D = mix(c.dark, '#07060f', 0.35), hi = mix(c.light, '#ffffff', 0.18);
  const lay = (Q, edge, folds) => {
    ctx.save(); if (edge === fE) { ctx.clip(all); ctx.save(); ctx.translate(-1.1, 0.9); ctx.fillStyle = 'rgba(8,5,18,.3)'; ctx.fill(Q); ctx.restore(); } ctx.fillStyle = fill; ctx.fill(Q); ctx.clip(Q); for (const [q, w, a, h] of folds) taper(ctx, q, w, h ? hi : D, a);
    // 領緣
    const b = F ? 2.7 : 3.1, e = edge.map(([x, y]) => [x, y]); ctx.lineCap = 'butt'; for (const [w, col] of [[b * 2 + 0.9, inkOf(band)], [b * 2, band]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); smooth(ctx, e); ctx.stroke(); }
    if (hq) { const s = edge === nE ? -1 : 1; for (const [d, w, col] of [[0.45, 0.42, m.light], [b - 0.55, 0.42, m.fill]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); smooth(ctx, e.map(([x, y]) => [x + s * d * 0.94, y + d * 0.3])); ctx.stroke(); } }
    ctx.restore(); ctx.strokeStyle = inkOf(A.main); ctx.lineWidth = LINE; ctx.stroke(Q);
  };
  // 中衣：貼著頸的白領，在外袍之前畫好，只從交領的開口露出來
  if (!A.open) { ctx.save(); ctx.clip(P); for (const [edge, s] of [[nE, 1], [fE, -1]]) for (const [d, w, col] of [[1.5, 2.3, mix(A.inner, '#3a3448', 0.5)], [1.35, 1.7, mix(A.inner, '#ffffff', 0.45)]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); smooth(ctx, edge.map(([x, y]) => [x + s * d, y - 0.3])); ctx.stroke(); } ctx.restore(); }
  lay(pN, nE, [[[[-sn + 1.6, top + 6], [-sn + 3, top + 14], [-W + 1, wy]], 3.6, 0.42], [[[-7.4, top + 4], [-6.8, top + 14], [-3, wy]], 1.6, 0.4], [[[-5.6, top + 2], [-5.8, top + 9], [-4.6, top + 16]], 1, 0.4, 1]]);
  lay(pF, fE, [[[[sf - 1.4, top + 8], [W + 0.6, top + 17], [W - 0.4, wy]], 2.4, 0.4], [[[sf - 3.4, top + 5], [5.8, top + 16], [0.6, wy]], 1.6, 0.42], [[[sf - 5, top + 12], [4, top + 20], [-1.4, wy]], 1.1, 0.4], [[[7.6, top + 2.6], [8.2, top + 8], [6.6, top + 14]], 1.5, 0.55, 1], ...(F ? [[[[3.4, top + 14.6], [6.4, top + 16.4], [sf - 0.6, top + 13.4]], 1.8, 0.4]] : [])]);
  if (A.emblem && hq && !(A.shoulder >= 2)) { ctx.save(); ctx.translate(-sn + 4.6, top + 10); ctx.strokeStyle = m.light; ctx.lineWidth = 0.4; ctx.globalAlpha *= 0.8; ctx.beginPath(); ctx.arc(0, 0, 2.1, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -2.1); ctx.bezierCurveTo(2, -1.2, -2, 1.2, 0, 2.1); ctx.stroke(); ctx.restore(); }
  return all;
}

// 束腰：弧面，正中隨身體側轉偏右
export function belt(ctx, A, wy, W) {
  const m = metal(A.gold), b = tone(A.belt || mix(A.main, '#0a0b12', 0.45)), s = A.female ? 0.54 : 0.66, x = 2.6, P = new Path2D(); P.moveTo(-W - 0.1, wy - 4.6); P.quadraticCurveTo(0.6, wy - 1.8, W + 0.1, wy - 4.9); P.lineTo(W + 0.5, wy + 1.8); P.quadraticCurveTo(0.6, wy + 4.8, -W - 0.5, wy + 2); P.closePath();
  const g = ctx.createLinearGradient(W, 0, -W, 0); g.addColorStop(0, b.fill); g.addColorStop(0.28, b.light); g.addColorStop(0.6, b.fill); g.addColorStop(1, b.dark); ctx.fillStyle = g; ctx.fill(P); ctx.save(); ctx.clip(P); for (const [y, w, c] of [[-4.2, 1.1, m.fill], [2, 1.1, m.fill], [-1.1, 0.35, m.dark]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-W - 0.6, wy + y); ctx.quadraticCurveTo(0.6, wy + y + 2.9, W + 0.6, wy + y - 0.2); ctx.stroke(); } ctx.restore(); ctx.strokeStyle = inkOf(A.belt || A.main); ctx.lineWidth = LINE; ctx.stroke(P);
  // 扣：雲頭圓牌
  ctx.save(); ctx.translate(x, wy - 0.1); ctx.scale(s, s); plate(ctx, (q) => { q.moveTo(0, -5); q.bezierCurveTo(1.6, -3.4, 3.6, -5, 5, -3.2); q.bezierCurveTo(6.6, -1.6, 6.6, 1.6, 5, 3.2); q.bezierCurveTo(3.6, 5, 1.6, 3.4, 0, 5); q.bezierCurveTo(-1.6, 3.4, -3.6, 5, -5, 3.2); q.bezierCurveTo(-6.6, 1.6, -6.6, -1.6, -5, -3.2); q.bezierCurveTo(-3.6, -5, -1.6, -3.4, 0, -5); q.closePath(); }, m, 5, -5, -4, 5, 0); ctx.strokeStyle = inkOf(A.gold); ctx.lineWidth = LINE / s; ctx.stroke(); ctx.strokeStyle = m.dark; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.stroke(); gem(ctx, 0, 0, 1.9, A.gem || '#58d8c0'); ctx.restore();
}
