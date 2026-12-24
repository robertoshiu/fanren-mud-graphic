// 儀式場面：破境渡劫、飛昇。每個場面提供 length（秒）、result（結果揭曉的時間點）、draw(t, dt)。
// 只負責演出，結果由引擎事件決定。
import { M4, rgb } from './core.js';
import { ball, bolt, box, crag, curve, islet, join, lathe, paint, ridgeSheet, ring, tube } from './mesh.js';
import { clamp, ease, lerp, rng } from '../util.js';
import { ELEMENTS, GOLD } from '../palette.js';

const ss = (a, b, t) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const INK = '#0f141d', ROBE = '#1a2029', SKIN = '#93806a', HAIR = '#07090f';

// 臉部橢球上的點：a 左右、b 上下（弧度），out 為離面高度
const face = (a, b, out = 0.001) => { const r = 1 + out / 0.16; return [Math.sin(a) * Math.cos(b) * 0.1485 * r, 1.29 + Math.sin(b) * 0.1848 * r, 0.015 + Math.cos(a) * Math.cos(b) * 0.1584 * r]; };

// 盤坐修士：面向 +z。經脈的發光寫在頂點色，由 glowTop 控制點亮高度
export function seated({ female = false } = {}) {
  const robe = paint(ROBE), dark = paint(INK), trim = paint('#a8874a'), vein = paint('#ffffff', 1);
  const S = M4.scale;
  return join(
    [lathe([[0.001, 0], [0.82, 0.02], [0.86, 0.12], [0.66, 0.26], [0.4, 0.34], [0.32, 0.4]], robe, { wob: (a) => 1 + 0.05 * Math.sin(a * 5) }), S(1, 1, 0.82)],
    ...[-1, 1].map((s) => [ball(0.3, dark), M4.chain(M4.move(s * 0.44, 0.2, 0.3), M4.rotY(s * -0.5), S(1.25, 0.52, 0.72))]),
    [lathe([[0.31, 0.34], [0.27, 0.52], [0.29, 0.72], [0.33, 0.9], [0.29, 1], [0.1, 1.08]], robe), S(1, 1, 0.72)],
    [lathe([[0.292, 0.52], [0.298, 0.56], [0.296, 0.61]], trim), S(1, 1, 0.74)],
    [tube(curve([[0.17, 1.03, 0.14], [0.03, 0.84, 0.235], [-0.1, 0.62, 0.225]]), 0.022, trim), M4.id()],
    ...[-1, 1].map((s) => [tube(curve([[s * 0.14, 0.97, 0], [s * 0.33, 0.9, 0.01], [s * 0.45, 0.72, 0.1], [s * 0.4, 0.5, 0.3], [s * 0.1, 0.44, 0.43]]), (t) => 0.085 + t * 0.07, robe, 10), M4.id()]),
    ...[-1, 1].map((s) => [ball(0.062, paint(SKIN)), M4.move(s * 0.055, 0.42, 0.47)]),
    [lathe([[0.075, 1.02], [0.07, 1.16]], paint(SKIN)), M4.id()],
    [ball(0.165, paint(SKIN)), M4.chain(M4.move(0, 1.29, 0.015), S(0.9, 1.12, 0.96))],
    [ball(0.182, paint(HAIR)), M4.chain(M4.move(0, 1.36, -0.05), S(0.95, 1, 0.98))],
    ...[-1, 1].map((s) => [tube(curve([[s * 0.13, 1.42, 0.08], [s * 0.165, 1.25, 0.07], [s * 0.15, 1.08, 0.09]]), (t) => 0.036 * (1 - t * 0.6), paint(HAIR), 6), M4.id()]),
    // 垂目、眉、鼻、唇：都貼著臉的橢球面
    ...[-1, 1].flatMap((s) => [[tube(curve([face(s * 0.2, -0.02), face(s * 0.38, -0.1), face(s * 0.58, -0.02)]), 0.0052, paint(HAIR), 5), M4.id()], [tube(curve([face(s * 0.18, 0.2), face(s * 0.4, 0.27), face(s * 0.62, 0.18)]), (t) => 0.0058 * (1 - t * 0.5), paint(HAIR), 5), M4.id()]]),
    [tube(curve([face(0, 0.12), face(0.012, -0.14, 0.012), face(0, -0.22, 0.014)]), 0.0055, paint('#7d6a55'), 5), M4.id()],
    [tube(curve([face(-0.13, -0.47), face(0, -0.5), face(0.13, -0.47)]), 0.005, paint('#7a4038'), 5), M4.id()],
    [ball(0.075, paint(HAIR)), M4.move(0, 1.56, -0.05)],
    [tube(curve([[-0.15, 1.555, -0.05], [0.15, 1.565, -0.05]]), 0.011, trim, 6), M4.id()],
    [tube(curve(female ? [[0, 1.42, -0.19], [0.03, 1.05, -0.27], [-0.02, 0.62, -0.3], [0.05, 0.3, -0.42]] : [[0, 1.4, -0.19], [0, 1.12, -0.25], [0.02, 0.86, -0.24]]), (t) => (female ? 0.12 : 0.09) * (1 - t * 0.55), paint(HAIR), 8), M4.id()],
    // 經脈：丹田、任脈、雙臂
    [ball(0.05, vein), M4.move(0, 0.66, 0.225)],
    [tube(curve([[0, 0.66, 0.225], [0, 0.85, 0.245], [0, 1, 0.2], [0, 1.12, 0.1]]), 0.013, vein, 6), M4.id()],
    ...[-1, 1].map((s) => [tube(curve([[0, 0.95, 0.215], [s * 0.17, 0.98, 0.17], [s * 0.36, 0.84, 0.15], [s * 0.5, 0.68, 0.22], [s * 0.42, 0.55, 0.4], [s * 0.12, 0.5, 0.52]]), 0.011, vein, 6), M4.id()]),
    ...[-1, 1].map((s) => [tube(curve([[0, 0.66, 0.225], [s * 0.16, 0.5, 0.27], [s * 0.4, 0.33, 0.5], [s * 0.66, 0.24, 0.45]]), 0.011, vein, 6), M4.id()]),
  );
}

// 站立修士：衣袂向後揚起，飛昇用
export function standing({ female = false } = {}) {
  const robe = paint(ROBE), trim = paint('#c9a75c'), S = M4.scale;
  return join(
    [lathe([[0.001, 0], [0.42, 0.02], [0.4, 0.3], [0.27, 0.75], [0.2, 1.02], [0.24, 1.3], [0.26, 1.45], [0.2, 1.54], [0.07, 1.6]], robe, { wob: (a, t) => 1 + (1 - t) * (0.16 * Math.max(0, -Math.sin(a)) + 0.05 * Math.sin(a * 7)) }), S(1, 1, 0.78)],
    [lathe([[0.205, 1], [0.21, 1.05], [0.21, 1.1]], trim), S(1, 1, 0.8)],
    ...[-1, 1].map((s) => [tube(curve([[s * 0.08, 1.49, 0], [s * 0.26, 1.42, 0], [s * 0.42, 1.2, -0.02], [s * 0.6, 0.96, -0.1], [s * 0.74, 0.7, -0.22]]), (t) => 0.07 + t * 0.11, robe, 10), M4.id()]),
    ...[-1, 1].map((s) => [tube(curve([[s * 0.1, 1.05, -0.14], [s * 0.3, 0.9, -0.5], [s * 0.2, 0.66, -0.9], [s * 0.42, 0.62, -1.3]]), (t) => 0.035 * (1 - t * 0.6), paint('#5f86a3', 0.12), 6), M4.id()]),
    [lathe([[0.06, 1.56], [0.055, 1.68]], paint(SKIN)), M4.id()],
    [ball(0.13, paint(SKIN)), M4.chain(M4.move(0, 1.79, 0.012), S(0.9, 1.12, 0.96))],
    [ball(0.144, paint(HAIR)), M4.chain(M4.move(0, 1.83, -0.028), S(0.95, 1.02, 1))],
    [ball(0.06, paint(HAIR)), M4.move(0, 2.0, -0.04)],
    [tube(curve([[-0.12, 2, -0.04], [0.12, 2.01, -0.04]]), 0.009, trim, 6), M4.id()],
    [tube(curve([[0, 1.9, -0.14], [0.03, 1.6, -0.26], [-0.04, 1.25, female ? -0.42 : -0.34], ...(female ? [[0.05, 0.95, -0.62]] : [])]), (t) => 0.085 * (1 - t * 0.6), paint(HAIR), 8), M4.id()],
  );
}

const colorOf = (d) => rgb(ELEMENTS[d.el] || '#8fd9ff');
const spark = (p, s, c, a, k = 0, r = 0) => [p[0], p[1], p[2], s, c[0], c[1], c[2], a, k, r];

export function breakthroughRite(G, d, S) {
  const R = rng(4127), el = colorOf(d), gold = rgb(GOLD), ok = d.result !== 'fail';
  const body = G.model(seated(d));
  const rock = G.model(join(
    [lathe([[1.9, -0.5], [1.75, -0.16], [1.5, 0], [0.001, 0.02]], paint('#2c3743'), { seg: 22, flat: true, wob: (a) => 1 + 0.08 * Math.sin(a * 3 + 1) }), M4.id()],
    [crag(R, 1.9, 6, paint('#27313d'), { seg: 20, rows: 10, rough: 0.22 }), M4.chain(M4.move(0, -0.45, 0), M4.rotX(Math.PI))],
    ...[[1.25, 0.5, 0.3], [-1.35, 0.35, 0.36], [-0.9, -1.05, 0.26]].map(([x, z, s]) => [crag(R, s, s * 1.5, paint('#27323e'), { seg: 9, rows: 5 }), M4.move(x, -0.06, z)]),
  ));
  const hills = [['#76828c', -25, 14, 6], ['#4c5964', -17, 9.5, 7], ['#2b363f', -10.5, 5.6, 6]].map(([c, z, h, peaks], i) => ({ m: G.model(ridgeSheet(R, 62 - i * 14, h, c, { peaks })), at: M4.move((R() - 0.5) * 6, -4.6 - i * 0.5, z) }));
  const halo = G.model(ring(1, 0.007, [1, 1, 1, 1], 96, 5));
  const seal = G.model(join(ring(1, 0.005, [1, 1, 1, 1], 96, 5), ring(0.95, 0.003, [1, 1, 1, 1], 96, 5), ring(0.7, 0.004, [1, 1, 1, 1], 72, 5), ...Array.from({ length: 24 }, (_, i) => [box(0.006, 0.004, i % 3 ? 0.07 : 0.22, [1, 1, 1, 1]), M4.chain(M4.rotY((i / 24) * Math.PI * 2), M4.move(0, 0, i % 3 ? 0.9 : 0.825))]), ...Array.from({ length: 8 }, (_, i) => [ring(0.055, 0.004, [1, 1, 1, 1], 20, 4), M4.chain(M4.rotY((i / 8) * Math.PI * 2 + 0.2), M4.move(0, 0, 0.6))])));
  const strikes = [1.9, 2.75, 3.55].map((at, i) => { const g = bolt(R, [(R() - 0.5) * 3, 11, -2 + R() * 2], [(i - 1) * 0.16, 1.5 - (i % 2) * 0.1, 0], { width: 0.012 + i * 0.003, jag: 0.75, forks: 4 + i }); return { at, m: G.model(g), path: g.path }; });
  const qi = Array.from({ length: 110 }, () => ({ a: R() * 6.28, r: 1.4 + R() * 3.6, y: R() * 3.4 - 0.4, s: 0.25 + R() * 0.5, o: R() }));
  const burst = Array.from({ length: 150 }, () => { const a = R() * 6.28, v = 1.2 + R() * 3.4; return { v: [Math.cos(a) * v, (ok ? 1 : 0.7) * (0.8 + R() * 3.2), Math.sin(a) * v], s: 0.03 + R() * 0.06, r: R() * 6 }; });
  const mist = Array.from({ length: 24 }, () => ({ x: (R() - 0.5) * 28, y: -1.6 - R() * 2.4, z: -R() * 17 + 1, s: 2.2 + R() * 3, r: R() * 6 }));
  const RES = 4.1;
  return {
    length: 7, result: RES,
    draw(t) {
      const after = Math.max(0, t - RES);
      const win = ok ? ss(0, 1.3, after) : 0, lose = ok ? 0 : ss(0, 1, after);
      let hit = 0;
      for (const s of strikes) if (t > s.at) hit = Math.max(hit, Math.exp(-(t - s.at) * 7));
      const shake = S.shake ? hit * 0.045 : 0;
      const a = lerp(-0.52, 0.3, ease(clamp(t / 7, 0, 1))), dist = lerp(6.4, 4.7, ss(0, 3.8, t)) + win * 1.3 + lose * 0.5;
      const eye = [Math.sin(a) * dist + Math.sin(t * 61) * shake, lerp(2.3, 1.25, ss(0, 3, t)) + Math.cos(t * 53) * shake, Math.cos(a) * dist];
      const dark = 1 - win * 0.85;
      const top = mix3([0.055, 0.075, 0.13], [0.17, 0.24, 0.3], win), low = mix3(mix3([0.27, 0.31, 0.39], [0.86, 0.74, 0.52], win), [0.12, 0.14, 0.2], lose * 0.6);
      const flash = S.flash ? hit * 0.16 : 0;
      G.begin({ eye, at: [0, 0.95 + win * 0.25, 0], fov: 0.72 }, {
        t, top, mid: mix3([0.12, 0.15, 0.23], [0.5, 0.5, 0.45], win), low, cloud: 0.6, vortex: dark * ss(0, 1.6, t), sunCol: [0.75, 0.6, 0.34], sun: [0.5, 0.62, 0.16, win * 0.85], flash,
        light: { uSun: [0.45, 0.75, 0.55], uSunCol: mix3([0.5, 0.54, 0.62], [0.82, 0.72, 0.52], win).map((v) => v + hit * 0.4), uAmb: mix3([0.46, 0.49, 0.55], [0.56, 0.54, 0.5], win), uFogCol: low, uFog: 0.036, uMistTop: -1.5, uRim: mix3([0.2, 0.25, 0.33], [0.8, 0.58, 0.26], win).map((v) => v * (1 + hit * 1.4)) },
      });
      for (const g of hills) G.draw(g.m, g.at, { glowK: 0 });
      G.draw(rock, M4.id());
      const lit = ss(0.5, 3.4, t) * (1 - lose);
      const lean = M4.chain(M4.rotX(lose * 0.2), M4.scale(1, 1 + Math.sin(t * 2.2) * 0.008, 1));
      G.draw(body, lean, { glow: mix3(el, gold, win * 0.8), glowK: 0.85 * (1 - lose) * (0.8 + 0.2 * Math.sin(t * 5)) + hit * 0.4, glowTop: lerp(0.2, 1.4, lit) });
      G.sprites(mist.map((m) => spark([m.x + Math.sin(t * 0.12 + m.r) * 0.6, m.y, m.z], m.s, low, 0.5, 2, m.r)), false);
      // 陣紋與光環
      const sealA = ss(0.3, 1.4, t) * (1 - lose) * 0.6;
      if (sealA > 0) G.draw(seal, M4.chain(M4.move(0, 0.05, 0), M4.rotY(t * 0.35), M4.scale(1.36)), { add: true, alpha: sealA, glow: mix3(el, gold, win) });
      if (win > 0) for (let i = 0; i < 3; i++) { const k = clamp((after - i * 0.32) / 1.7, 0, 1); if (k > 0 && k < 1) G.draw(halo, M4.chain(M4.move(0, 0.4 + k * 0.7, 0), M4.scale(0.6 + ease(k) * 5.4)), { add: true, alpha: (1 - k) ** 1.4, glow: gold }); }
      if (win > 0) G.draw(seal, M4.chain(M4.move(0, 1.12, -0.75), M4.rotZ(after * 0.16), M4.rotX(Math.PI / 2), M4.scale(lerp(0.5, 1.3, ease(clamp(after / 1.5, 0, 1))))), { add: true, alpha: win * 0.8, glow: gold });
      for (const s of strikes) { const k = t - s.at; if (k > 0 && k < 0.42) G.draw(s.m, M4.id(), { add: true, alpha: Math.exp(-k * 8) * (k < 0.07 || (k > 0.11 && k < 0.2) ? 1 : 0.55), glow: mix3([0.85, 0.9, 1], el, 0.3).map((v) => v * 1.5) }); }
      const P = [];
      const pull = ss(0, 3.6, t);
      if (after < 0.6) for (const q of qi) { const k = (t * q.s + q.o) % 1, r = lerp(q.r, 0.35, k * k); const g = q.a + t * 0.5 + k * 2.4; P.push(spark([Math.cos(g) * r, lerp(q.y, 0.75, k), Math.sin(g) * r], 0.045 + 0.03 * k, el, Math.sin(k * 3.14) * 0.8 * pull * (1 - after / 0.6))); }
      for (const s of strikes) { const k = t - s.at; if (k > 0 && k < 0.42) for (const p of s.path) P.push(spark(p, 0.42, mix3([0.7, 0.78, 1], el, 0.5), Math.exp(-k * 8) * 0.34)); }
      if (hit > 0.05) P.push(spark([0, 1.5, 0], 1.3, mix3([0.8, 0.86, 1], el, 0.4), hit * 0.75));
      if (after > 0) {
        for (const b of burst) {
          const k = after / (ok ? 2.7 : 2.2);
          if (k >= 1) continue;
          const drag = (1 - Math.exp(-after * 1.7)) / 1.7;
          const p = [b.v[0] * drag, 0.85 + b.v[1] * drag * (ok ? 1.25 : 0.8) + (ok ? after * 0.25 : -after * after * 0.62), b.v[2] * drag];
          P.push(spark(p, b.s * (ok ? 1.3 : 1.5), ok ? gold : mix3(el, [0.55, 0.6, 0.72], 0.6), (1 - k) * (ok ? 0.95 : 0.7), ok ? 0 : 1, b.r + after * 3));
        }
        if (ok) { P.push(spark([0, 3.6, -0.4], 3.4, gold, win * 0.3 * (1 - ss(1.6, 2.9, after) * 0.5), 3)); P.push(spark([0, 1.1, -0.9], 2.2, gold, win * 0.32)); }
      }
      G.sprites(P);
    },
  };
}

export function ascendRite(G, d, S) {
  const R = rng(9176), gold = rgb(GOLD), xian = d.plane !== 'lingjie';
  const tone = xian ? [1, 0.84, 0.5] : [0.5, 0.95, 0.86];
  const body = G.model(standing(d));
  const stone = paint(xian ? '#5d5a55' : '#3f545d'), grass = paint(xian ? '#6f745d' : '#466a60'), wall = paint('#b9b09c'), roof = paint(xian ? '#6e4d2a' : '#24424d');
  const palace = (k) => join(
    [box(1.7, 0.16, 1.1, paint('#9a9282')), M4.move(0, 0.08, 0)], [box(1.2, 0.5, 0.7, wall), M4.move(0, 0.42, 0)],
    [lathe([[1.02, 0], [0.82, 0.12], [0.3, 0.4], [0.001, 0.46]], roof, { seg: 4, flat: true }), M4.chain(M4.move(0, 0.66, 0), M4.scale(1, 1, 0.68), M4.rotY(Math.PI / 4))],
    [box(0.66, 0.34, 0.42, wall), M4.move(0, 1.12, 0)], [lathe([[0.62, 0], [0.48, 0.1], [0.16, 0.32], [0.001, 0.4]], roof, { seg: 4, flat: true }), M4.chain(M4.move(0, 1.28, 0), M4.scale(1, 1, 0.72), M4.rotY(Math.PI / 4))],
    [ball(0.05, paint(GOLD, 1)), M4.move(0, 1.72, 0)], [box(0.24, 0.34, 0.02, paint('#ffd98c', 1)), M4.move(0, 0.34, 0.36)],
  ).map((v, i) => (i % 10 < 3 ? v * k : v));
  const world = G.model(join(
    [islet(R, 2.3, stone, grass, 1.2), M4.move(0, 0, 0)],
    ...[[-7, 0.6, -9, 2.8, 1], [6.6, 2.2, -11, 3, 1], [0.5, 4.4, -21, 5, 2.1], [-14, 4.6, -20, 3.6, 1.2], [14, 5.6, -24, 3.6, 1.2], [-3.4, -2.4, -14, 1.8, 0], [10, -1.6, -15, 1.6, 0]].flatMap(([x, y, z, r, k]) => [[islet(R, r, stone, grass, 1.35), M4.move(x, y, z)], ...(k ? [[palace(k), M4.move(x, y + 0.03, z)]] : [])]),
  ));
  const halo = G.model(ring(1, 0.02, [1, 1, 1, 1], 72, 6));
  const clouds = Array.from({ length: 70 }, () => ({ x: (R() - 0.5) * 17, y: R() * 34, z: -R() * 11 + 2, s: 1.6 + R() * 2.8, r: R() * 6 }));
  const sea = Array.from({ length: 44 }, () => ({ x: (R() - 0.5) * 46, y: -4.4 - R() * 1.6, z: -R() * 34 + 5, s: 3.4 + R() * 4, r: R() * 6 }));
  const dust = Array.from({ length: 120 }, () => ({ a: R() * 6.28, r: 0.5 + R() * 3.4, y: R(), s: 0.02 + R() * 0.05, v: 0.3 + R() }));
  const T1 = 2.7, T2 = 5.3;
  return {
    length: 8.4, result: T2,
    draw(t) {
      if (t < T2) {
        // 乘光破雲 → 通道
        const tun = ss(T1 - 0.4, T1 + 0.5, t), white = ss(T2 - 0.5, T2, t);
        const rise = t * t * 1.5;
        const eye = [Math.sin(t * 0.45) * 0.9, lerp(0.35, 1.05, tun), lerp(4.6, 5.4, tun)];
        const low = mix3([0.5, 0.56, 0.62], tone, 0.25 + tun * 0.35), top = mix3([0.1, 0.16, 0.27], tone.map((v) => v * 0.28), tun);
        G.begin({ eye, at: [0, lerp(1.5, 1.05, tun), 0], fov: 0.82 }, {
          t: t * (1 + tun * 0.5), top, mid: mix3([0.27, 0.36, 0.46], tone.map((v) => v * 0.6), tun), low, cloud: 0.8 * (1 - tun), sunCol: tone, sun: [0.5, 0.92, 0.09, 0.8 * (1 - tun)], tunnel: tun, flash: white * (S.flash ? 0.3 : 0.12),
          light: { uSun: [0.1, 0.9, lerp(0.5, -0.6, tun)], uSunCol: tone.map((v) => v * 1.2), uAmb: [0.36, 0.4, 0.46], uFogCol: low, uFog: 0.02, uRim: tone.map((v) => v * (0.6 + tun * 0.7)) },
        });
        if (tun < 1) G.sprites(clouds.map((c) => spark([c.x, ((c.y - rise * 2.6) % 34 + 34) % 34 - 10, c.z], c.s, mix3([0.8, 0.84, 0.88], tone, 0.25), 0.55 * (1 - tun), 2, c.r)), false);
        G.draw(body, M4.chain(M4.move(0, Math.sin(t * 1.6) * 0.06, 0), M4.rotY(Math.PI + Math.sin(t * 0.5) * 0.35), M4.rotX(-0.06 - tun * 0.14)), { glow: tone, glowK: 0.8 });
        const P = dust.map((q) => { const y = (q.y * 9 - t * q.v * (2 + t * 1.5)) % 9; const g = q.a + t * 0.6; return spark([Math.cos(g) * q.r, (y < 0 ? y + 9 : y) - 3, Math.sin(g) * q.r], q.s * 1.3, tone, 0.8); });
        P.push(spark([0, 2.6, -0.4], 4.4, tone, 0.42 * (1 - tun * 0.7), 3), spark([0, 1.1, -0.6], 2, tone, 0.3));
        G.sprites(P);
        for (let i = 0; i < 3; i++) { const k = (t * 0.55 + i / 3) % 1; G.draw(halo, M4.chain(M4.move(0, 2.9 - k * 3.6, 0), M4.scale(0.75 + k * 0.7)), { add: true, alpha: Math.sin(k * Math.PI) * 0.55 * (1 - tun * 0.6), glow: tone }); }
        return;
      }
      // 抵達：雲海浮島
      const s = t - T2, k = ease(clamp(s / 3.1, 0, 1));
      const low = mix3(xian ? [0.93, 0.83, 0.62] : [0.68, 0.84, 0.82], [1, 1, 1], 0.12);
      G.begin({ eye: [lerp(1.2, -0.7, k), lerp(1.7, 2.5, k), lerp(4.2, 7.4, k)], at: [0, lerp(1.5, 1.75, k), -4], fov: 0.86 }, {
        t, top: xian ? [0.36, 0.5, 0.62] : [0.16, 0.38, 0.46], mid: xian ? [0.8, 0.76, 0.62] : [0.42, 0.68, 0.7], low, cloud: 0.7, sunCol: tone, sun: [0.56, 0.72, 0.11, 1], flash: (1 - ss(0, 0.8, s)) * (S.flash ? 0.3 : 0.12),
        light: { uSun: [0.3, 0.55, -0.8], uSunCol: tone.map((v) => v * 0.95), uAmb: [0.5, 0.5, 0.5], uFogCol: low, uFog: 0.026, uMistTop: -3, uRim: tone.map((v) => v * 0.8) },
      });
      G.draw(world, M4.id(), { glow: [1, 0.8, 0.45], glowK: 0.8, rim: 0.25 });
      G.draw(body, M4.chain(M4.move(0, 0.05 + (1 - ss(0, 1.1, s)) * 0.8, 0.5), M4.rotY(Math.PI), M4.scale(0.72)), { glow: tone, glowK: 0.5 });
      G.sprites(sea.map((c) => spark([c.x + s * 0.25, c.y, c.z], c.s, mix3(low, [1, 1, 1], 0.4), 0.6, 2, c.r)), false);
      G.sprites(dust.map((q) => spark([Math.cos(q.a) * q.r * 2.6, ((q.y * 6 + s * q.v * 0.5) % 6) - 1, Math.sin(q.a) * q.r * 2 - 2], q.s, xian ? gold : tone, 0.75 * Math.sin(((q.y * 6 + s * q.v * 0.5) % 6) / 6 * 3.14))));
    },
  };
}
