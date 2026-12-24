// 十二件標誌法寶的程序化模型與檢視場景。鍵與 ext/index.js 的 gallery 對應。
import { M4, rgb } from './core.js';
import { ball, box, crag, curve, extrude, join, lathe, paint, ring, tube } from './mesh.js';
import { rng } from '../util.js';

const TAU = Math.PI * 2;
const gold = (g = 0) => paint('#c9a24f', g);
const around = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * TAU, i));
const T = M4.move, X = (...m) => M4.chain(...m);
// 劍：刃長 len、寬 w；ridge 為中脊
const blade = (len, w, col, edge) => extrude([[-w, 0], [w, 0], [w * 0.92, len * 0.86], [0, len], [-w * 0.92, len * 0.86]], 0.07, col, edge, 0.55);

// parts：{ g 幾何, m?(t) 隨時間的矩陣, o 繪製選項 }；c 主色；h 檢視高度
export const TREASURES = {
  'zhangtian-ping': { c: '#7fd6a0', h: 0.05, build: () => [
    { g: join([lathe([[0.001, -0.95], [0.34, -0.93], [0.36, -0.84], [0.52, -0.62], [0.62, -0.28], [0.58, 0.06], [0.38, 0.32], [0.2, 0.46], [0.17, 0.66], [0.24, 0.8], [0.2, 0.86], [0.001, 0.84]], paint('#2f6b4c', 0.1), { seg: 40 })],
      ...[[0.365, -0.86], [0.235, 0.44], [0.25, 0.8]].map(([r, y]) => [ring(r, 0.024, gold()), T(0, y, 0)]),
      ...around(6, (a) => [tube(curve([[0.5, -0.66, 0], [0.655, -0.3, 0.1], [0.585, 0.08, -0.04], [0.36, 0.36, 0.05]]), (t) => 0.02 * (1.1 - t), paint('#a8f0c4', 1), 6), M4.rotY(a)])), o: { gloss: 0.8, glowK: 0.7 } }] },
  'qingzhu-sword': { c: '#7fc58a', h: 0, build: () => {
    const one = join([blade(1.75, 0.1, paint('#4f8f63', 0.25), paint('#b8efc8', 0.4)), T(0, -0.45, 0)], [box(0.42, 0.07, 0.13, gold()), T(0, -0.47, 0)],
      ...[0, 1, 2, 3].map((i) => [lathe([[0.046, 0], [0.04, 0.05], [0.04, 0.09], [0.047, 0.13]], paint(i % 2 ? '#3d6b46' : '#4c7f55')), T(0, -1.03 + i * 0.132, 0)]), [ball(0.06, gold()), T(0, -1.07, 0)]);
    return [{ g: one, o: { gloss: 0.9, glowK: 0.6 } }, ...around(8, (a, i) => ({ g: one, m: (t) => X(M4.rotY(a + t * 0.5), T(1.25, Math.sin(t * 1.3 + i) * 0.12 - 0.05, 0), M4.rotX(0.12), M4.scale(0.36)), o: { gloss: 0.6, glowK: 0.9 } }))];
  } },
  'xutian-ding': { c: '#8fb4e8', h: -0.05, build: () => [
    { g: join([lathe([[0.001, -0.42], [0.42, -0.4], [0.68, -0.22], [0.76, 0.04], [0.72, 0.28], [0.66, 0.36], [0.76, 0.42], [0.76, 0.5], [0.62, 0.5]], paint('#52606a'), { seg: 40 })],
      [lathe([[0.66, 0.5], [0.6, 0.6], [0.36, 0.74], [0.12, 0.8], [0.08, 0.88], [0.13, 0.96], [0.001, 1.04]], paint('#5d6c76'), { seg: 40 })],
      ...around(3, (a) => [tube(curve([[0.44, -0.3, 0], [0.56, -0.62, 0], [0.6, -1.02, 0]]), (t) => 0.13 - t * 0.055, paint('#48545d'), 10), M4.rotY(a + 0.5)]),
      ...[-1, 1].map((s) => [tube(curve([[s * 0.62, 0.46, -0.16], [s * 0.86, 0.76, -0.16], [s * 0.86, 0.76, 0.16], [s * 0.62, 0.46, 0.16]]), 0.055, paint('#606f79'), 8)]),
      [ring(0.765, 0.026, gold()), T(0, 0.46, 0)], [ring(0.75, 0.016, gold()), T(0, -0.02, 0)],
      ...around(8, (a) => [ball(0.05, paint('#8fc4ff', 1)), X(M4.rotY(a), T(0.755, 0.17, 0))]), ...around(8, (a) => [box(0.02, 0.2, 0.09, gold()), X(M4.rotY(a + 0.39), T(0.75, 0.17, 0))])), o: { gloss: 0.6, glowK: 1.1 } }] },
  'fenglei-chi': { c: '#b7a4f4', h: -0.1, build: () => [-1, 1].map((s) => ({
    g: join(...Array.from({ length: 9 }, (_, i) => { const L = 1.5 - i * 0.105, w = 0.115; return [extrude([[0, -w], [L * 0.7, -w * 0.95], [L, 0], [L * 0.7, w * 0.75], [0, w * 0.6]], 0.035, paint(i % 2 ? '#5d7590' : '#7089a4'), paint('#a08fe0', 0.45), 0.4), X(T(0.12, 0.5 - i * 0.115, i * 0.012), M4.rotZ(0.92 - i * 0.2))]; }),
      ...Array.from({ length: 5 }, (_, i) => [extrude([[0, -0.08], [0.46, -0.05], [0.6, 0], [0.4, 0.07], [0, 0.07]], 0.05, paint('#a9b9c9'), paint('#c3b6ee', 0.3), 0.3), X(T(0.08, 0.5 - i * 0.12, 0.05), M4.rotZ(0.8 - i * 0.22))]), [tube(curve([[0, 0.62, 0], [0.1, 0.2, 0], [0.02, -0.4, 0]]), 0.055, gold(), 8)]),
    m: (t) => X(M4.rotY(s < 0 ? Math.PI - 0.3 - Math.sin(t * 1.8) * 0.28 : 0.3 + Math.sin(t * 1.8) * 0.28)), o: { gloss: 0.5, glowK: 0.8 } })) },
  'yuanci-shenshan': { c: '#c9a06a', h: -0.25, build: () => {
    const R = rng(77);
    return [{ g: join([crag(R, 0.85, 1.7, paint('#4a4550'), { seg: 13, rows: 9 }), T(0, -0.8, 0)], ...[[0.55, 0.3], [-0.5, 0.42], [0.1, -0.6]].map(([x, z]) => [crag(R, 0.42, 0.85, paint('#544d57'), { seg: 9 }), T(x, -0.8, z)]), [lathe([[0.95, -0.92], [1.02, -0.86], [0.98, -0.79], [0.001, -0.78]], paint('#3a3640'), { seg: 24, flat: true })]) },
      ...['#e8d9a0', '#7fc58a', '#6fb4e8', '#f0805a', '#c9a06a'].map((c, i) => ({ g: ring(1.02 + i * 0.05, 0.011, paint(c, 1)), m: (t) => X(T(0, -0.42 + i * 0.27, 0), M4.rotX(0.24 * Math.sin(t * 0.7 + i)), M4.rotZ(0.24 * Math.cos(t * 0.6 + i * 1.3)), M4.scale(1 - i * 0.13)), o: { add: true, alpha: 0.9, glow: [0.55, 0.55, 0.55] } }))];
  } },
  'ganlan-bingyan': { c: '#6fc4ff', h: -0.05, build: () => [
    ...[[0.5, 1.75, '#2f7fd6', 0.42], [0.34, 1.35, '#7fd0ff', 0.6], [0.19, 0.85, '#e8fbff', 0.85]].map(([r, h, c, a], i) => ({ g: lathe(Array.from({ length: 15 }, (_, k) => { const t = k / 14; return [Math.max(0.001, r * Math.sin(Math.PI * (0.16 + t * 0.84)) ** 0.8 * (1 - t * 0.45)), t * h - 0.62]; }), paint(c, 1), { seg: 26, wob: (g, t) => 1 + 0.16 * Math.sin(g * 3 + t * 7 + i) }), m: (t) => X(M4.rotY(t * (0.9 + i * 0.5)), M4.scale(1 + Math.sin(t * 5 + i) * 0.03, 1 + Math.sin(t * 6.3 + i * 2) * 0.05)), o: { add: true, alpha: a, glow: [1, 1, 1] } })),
    { g: join(...around(9, (a, i) => [extrude([[-0.13, 0], [0.13, 0], [0.17, 0.3], [0, 0.62], [-0.17, 0.3]], 0.05, paint('#4d83b0', 0.15), paint('#cfeeff', 0.5), 0.4), X(M4.rotY(a), T(0, -0.86, 0.3), M4.rotX(0.95 - (i % 3) * 0.16))]), [lathe([[0.001, -0.92], [0.36, -0.9], [0.4, -0.8], [0.3, -0.7], [0.001, -0.7]], paint('#35506b'))]), o: { gloss: 1, glowK: 0.6 } }] },
  'shanhe-zhu': { c: '#8fd9c8', h: 0, build: () => {
    const R = rng(31);
    return [{ g: join([lathe([[0.001, -0.34], [0.6, -0.3], [0.62, -0.24], [0.001, -0.22]], paint('#3f6b6a'))], ...[[0, -0.1, 0.34, 0.66], [0.3, 0.12, 0.24, 0.42], [-0.32, 0.08, 0.25, 0.5], [0.08, 0.34, 0.18, 0.26]].map(([x, z, r, h]) => [crag(R, r, h, paint('#4a7364'), { seg: 9 }), T(x, -0.26, z)]), [tube(curve([[-0.1, 0.02, 0.2], [0.04, -0.12, 0.3], [-0.05, -0.2, 0.42], [0.12, -0.225, 0.56]]), 0.018, paint('#bff4ff', 1), 6)]), m: (t) => M4.rotY(t * 0.4), o: { glowK: 0.9 } },
      { g: ball(0.92, paint('#9fe6dc'), { seg: 40 }), o: { alpha: 0.2, gloss: 3 } }, { g: ring(1.06, 0.03, gold()), m: (t) => X(M4.rotZ(0.4), M4.rotX(t * 0.5)), o: { gloss: 0.6 } }, { g: ring(1.14, 0.018, gold()), m: (t) => X(M4.rotX(1.2), M4.rotZ(t * 0.4)), o: { gloss: 0.6 } }];
  } },
  'pingtian-chi': { c: '#e6c36a', h: 0, build: () => [{ g: join([box(0.34, 2.1, 0.09, paint('#4a4238', 0.05))], ...[-1, 1].map((s) => [box(0.03, 2.12, 0.12, gold()), T(s * 0.17, 0, 0)]), ...[-1, 1].map((s) => [box(0.38, 0.07, 0.13, gold()), T(0, s * 1.05, 0)]), ...Array.from({ length: 19 }, (_, i) => [box(i % 3 ? 0.09 : 0.17, 0.014, 0.012, paint('#ffe6a0', 1)), T(-0.155 + (i % 3 ? 0.045 : 0.085), -0.9 + i * 0.1, 0.048)]), ...[-0.6, 0, 0.6].map((y) => [ring(0.075, 0.012, paint('#ffe6a0', 1), 24), X(T(0.07, y, 0.05), M4.rotX(Math.PI / 2))])), m: () => M4.rotZ(-0.35), o: { gloss: 0.7, glowK: 0.9 } }] },
  'baling-chi': { c: '#a5e3c9', h: 0, build: () => [{ g: join([box(0.26, 1.95, 0.12, paint('#6fa793', 0.08))], [box(0.3, 0.1, 0.16, gold()), T(0, -0.98, 0)], [lathe([[0.15, 0], [0.18, 0.09], [0.05, 0.24], [0.001, 0.26]], gold(), { seg: 6 }), T(0, 0.97, 0)], [ball(0.075, gold()), T(0, -1.1, 0)], [tube(curve([[0, -1.14, 0], [0.09, -1.34, 0.03], [-0.03, -1.55, 0], [0.07, -1.74, 0.02]]), 0.018, paint('#d8a24a'), 6)]), m: () => M4.rotZ(0.3), o: { gloss: 1, glowK: 0.4 } },
    ...['#f0805a', '#e8d9a0', '#7fc58a', '#6fb4e8', '#b79cf2', '#bfe6f5', '#c9a06a', '#8fd9c8'].map((c, i) => ({ g: join([ball(0.075, paint(c, 1))], [ring(0.12, 0.01, paint(c, 1), 24), M4.rotX(Math.PI / 2)]), m: (t) => { const a = (i / 8) * TAU + t * 0.8; return X(M4.rotZ(0.3), T(Math.cos(a) * 0.62, -0.75 + i * 0.215, Math.sin(a) * 0.62)); }, o: { glowK: 0.8 } }))] },
  'suiyue-shendeng': { c: '#ffc56e', h: -0.1, build: () => [{ g: join([lathe([[0.001, -1], [0.46, -0.98], [0.5, -0.9], [0.24, -0.8], [0.11, -0.6], [0.1, -0.2], [0.18, -0.06], [0.14, 0.02], [0.4, 0.14], [0.58, 0.3], [0.56, 0.36], [0.34, 0.26], [0.001, 0.22]], paint('#7a5a34'), { seg: 36 })], ...[[0.5, -0.92], [0.185, -0.06], [0.575, 0.33]].map(([r, y]) => [ring(r, 0.02, gold()), T(0, y, 0)]), ...around(12, (a, i) => [box(0.012, i % 3 ? 0.07 : 0.13, 0.03, paint('#ffdf9a', 1)), X(M4.rotY(a), T(0.5, 0.235, 0))])), o: { gloss: 0.7, glowK: 0.8 } },
    ...[[0.17, 0.62, '#ff9a3c', 0.7], [0.1, 0.42, '#fff0c0', 0.95]].map(([r, h, c, a], i) => ({ g: lathe(Array.from({ length: 12 }, (_, k) => { const t = k / 11; return [Math.max(0.001, r * Math.sin(Math.PI * (0.2 + t * 0.8)) * (1 - t * 0.3)), 0.28 + t * h]; }), paint(c, 1), { seg: 16 }), m: (t) => X(M4.rotZ(Math.sin(t * 4 + i) * 0.03), M4.scale(1, 1 + Math.sin(t * 7 + i) * 0.05)), o: { add: true, alpha: a } })),
    { g: join([ring(0.95, 0.008, paint('#ffdf9a', 1), 72)], ...around(12, (a, i) => [box(0.1, 0.008, i % 3 ? 0.012 : 0.03, paint('#ffdf9a', 1)), X(M4.rotY(a), T(0.88, 0, 0))])), m: (t) => X(T(0, 0.55, 0), M4.rotX(0.5), M4.rotY(-t * 0.35)), o: { add: true, alpha: 0.7, glow: rgb('#ffc56e') } }] },
  'xuantian-hulu': { c: '#9fd67a', h: -0.05, build: () => [{ g: join([lathe([[0.001, -0.95], [0.4, -0.9], [0.64, -0.6], [0.62, -0.26], [0.36, 0], [0.27, 0.12], [0.39, 0.34], [0.38, 0.56], [0.2, 0.76], [0.08, 0.86], [0.07, 0.98]], (t) => paint(t < 0.5 ? '#5f7a34' : '#6d8a3c', 0.06), { seg: 40 })], [lathe([[0.085, 0.95], [0.1, 1], [0.07, 1.12], [0.001, 1.14]], gold())], [ring(0.3, 0.036, paint('#b0492f')), T(0, 0.1, 0)], [tube(curve([[0.28, 0.1, 0.1], [0.62, -0.02, 0.32], [0.66, -0.42, 0.44], [0.78, -0.8, 0.38]]), 0.02, paint('#b0492f'), 6)],
      ...around(5, (a) => [tube(curve([[0.4, -0.88, 0], [0.655, -0.58, 0.06], [0.63, -0.25, -0.05], [0.37, 0, 0.02]]), 0.011, paint('#dcf7a0', 1), 5), M4.rotY(a)])), o: { gloss: 0.8, glowK: 0.55 } }] },
  'zhanling-jian': { c: '#e07a8a', h: 0, build: () => [{ g: join([blade(2, 0.21, paint('#2b2831', 0.02), paint('#6c6676', 0.05)), T(0, -0.55, 0)], [tube(curve([[0, -0.4, 0.045], [0.05, 0, 0.05], [-0.04, 0.42, 0.048], [0.03, 0.85, 0.045], [0, 1.2, 0.03]]), 0.013, paint('#ff6f86', 1), 5)], [tube(curve([[0, -0.4, -0.045], [-0.05, 0, -0.05], [0.04, 0.42, -0.048], [0, 1.1, -0.03]]), 0.013, paint('#ff6f86', 1), 5)], [extrude([[-0.5, 0.1], [-0.36, -0.06], [0.36, -0.06], [0.5, 0.1], [0.2, 0.06], [-0.2, 0.06]], 0.16, gold(), paint('#8a6d33'), 0.25), T(0, -0.6, 0)], [ball(0.075, paint('#ff5570', 1)), T(0, -0.58, 0.06)], [lathe([[0.055, -1.2], [0.05, -0.9], [0.062, -0.62]], paint('#3a2230')), M4.id()], [ball(0.085, gold()), T(0, -1.24, 0)]), o: { gloss: 0.8, glowK: 1 } }] },
};

export function treasureView(G, id) {
  const T0 = TREASURES[id];
  const parts = T0.build().map((p) => ({ ...p, model: G.model(p.g) }));
  const c = rgb(T0.c), R = rng(501);
  const dust = Array.from({ length: 46 }, () => ({ a: R() * TAU, r: 0.9 + R() * 1.3, y: R(), s: 0.012 + R() * 0.025, v: 0.05 + R() * 0.12 }));
  const base = G.model(join([ring(1.25, 0.006, [1, 1, 1, 1], 96, 5)], [ring(1.12, 0.004, [1, 1, 1, 1], 96, 5)], ...around(32, (a, i) => [box(0.005, 0.004, i % 4 ? 0.05 : 0.12, [1, 1, 1, 1]), X(M4.rotY(a), T(0, 0, i % 4 ? 1.185 : 1.185))])));
  return {
    // yaw、pitch 為弧度，zoom 1 為預設距離
    draw(t, { yaw = 0, pitch = 0.18, zoom = 1 } = {}) {
      const d = 4.5 / zoom;
      G.begin({ eye: [Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d], at: [0, T0.h, 0], fov: 0.66 }, {
        t, top: [0.045, 0.06, 0.1], mid: c.map((v, i) => [0.07, 0.09, 0.14][i] + v * 0.05), low: c.map((v, i) => [0.05, 0.065, 0.1][i] + v * 0.09), cloud: 0.35, sunCol: c, sun: [0.5, 0.52, 0.2, 0.16],
        light: { uSun: [Math.sin(yaw + 0.7), 0.85, Math.cos(yaw + 0.7)], uSunCol: [0.72, 0.68, 0.6], uAmb: [0.36, 0.38, 0.43], uFog: 0, uRim: c.map((v) => v * 0.42) },
      });
      G.draw(base, T(0, -1.32 + T0.h, 0), { add: true, alpha: 0.5, glow: c });
      const order = [...parts].sort((a, b) => Number(!!a.o?.add || (a.o?.alpha ?? 1) < 1) - Number(!!b.o?.add || (b.o?.alpha ?? 1) < 1));
      for (const p of order) G.draw(p.model, p.m ? p.m(t) : M4.id(), { glow: [1.1, 1.1, 1.1], ...p.o });
      G.sprites(dust.map((q) => { const y = (q.y + t * q.v) % 1; return [Math.cos(q.a + t * 0.12) * q.r, y * 2.8 - 1.4, Math.sin(q.a + t * 0.12) * q.r, q.s, ...c, Math.sin(y * Math.PI) * 0.8, 0, 0]; }));
    },
    free() { parts.forEach((p) => p.model.free()); base.free(); },
  };
}
