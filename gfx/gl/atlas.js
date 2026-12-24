// 三界星圖：三層星盤，由下而上為人界、靈界、仙界，中央一道飛昇光軸。板塊是浮在盤上的小島。
import { M4, rgb } from './core.js';
import { ball, box, islet, join, lathe, paint, ring, tube } from './mesh.js';
import { clamp, lerp, rng } from '../util.js';

export const PLANES = ['renjie', 'lingjie', 'xianjie'];
const TONE = { renjie: '#8fb0d6', lingjie: '#7fd9c4', xianjie: '#e6c36a' };
const GAP = 3.1, RAD = 3.4;
const TAU = Math.PI * 2;

// 板塊方位（北為 +y）攤平到圓盤；太近的互相推開
function place(blocks) {
  const c = blocks.map((b) => [...b.center]);
  const mid = [0, 1].map((k) => (Math.min(...c.map((p) => p[k])) + Math.max(...c.map((p) => p[k]))) / 2);
  const span = Math.max(1, ...c.map((p) => Math.hypot(p[0] - mid[0], p[1] - mid[1])));
  const at = c.map((p, i) => [(p[0] - mid[0]) / span * RAD * 0.8 + Math.cos(i * 2.4) * 0.02, -(p[1] - mid[1]) / span * RAD * 0.8 + Math.sin(i * 2.4) * 0.02]);
  for (let n = 0; n < 60; n++) for (let i = 0; i < at.length; i++) {
    for (let j = i + 1; j < at.length; j++) { const dx = at[j][0] - at[i][0], dy = at[j][1] - at[i][1], d = Math.hypot(dx, dy) || 0.01, push = (1.28 - d) * 0.25; if (push > 0) { at[i][0] -= dx / d * push; at[i][1] -= dy / d * push; at[j][0] += dx / d * push; at[j][1] += dy / d * push; } }
    const r = Math.hypot(...at[i]); if (r > RAD * 0.9) { at[i][0] *= RAD * 0.9 / r; at[i][1] *= RAD * 0.9 / r; }
  }
  return at;
}

export function atlasView(G, data) {
  const R = rng(88);
  const layers = PLANES.map((plane, n) => {
    const d = data.planes.find((p) => p.plane === plane), c = rgb(TONE[plane]), y = (n - 1) * GAP;
    const at = place(d.blocks);
    const stone = paint(['#46535f', '#3a5a5c', '#5a5342'][n]), grass = paint(['#5d7360', '#4c8a78', '#a08a54'][n]);
    const isles = d.blocks.map((b, i) => { const r = 0.24 + Math.sqrt(b.roomCount) * 0.034; return { ...b, r, at: [at[i][0], y, at[i][1]], m: G.model(join([islet(R, r, stone, grass, 0.95)], [box(r * 0.5, r * 0.3, r * 0.34, paint('#cfc4a8')), M4.move(0, r * 0.2, 0)], [lathe([[r * 0.46, 0], [r * 0.3, r * 0.12], [0.001, r * 0.34]], paint(TONE[plane]), { seg: 4, flat: true }), M4.move(0, r * 0.34, 0)])) }; });
    const pos = Object.fromEntries(isles.map((b) => [b.id, b.at]));
    const lines = d.links.filter((l) => pos[l.a] && pos[l.b]).map((l) => { const [a, b] = [pos[l.a], pos[l.b]]; const up = l.walk ? 0.05 : 0.42; return tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [lerp(a[0], b[0], t), Math.sin(t * Math.PI) * up - 0.02, lerp(a[2], b[2], t)]; }), l.walk ? 0.012 : 0.006, [1, 1, 1, 1], 5); });
    const disc = G.model(join([ring(RAD, 0.014, [1, 1, 1, 1], 120, 5)], [ring(RAD * 1.05, 0.006, [1, 1, 1, 1], 120, 5)], [ring(RAD * 0.62, 0.004, [1, 1, 1, 1], 96, 4)], ...Array.from({ length: 48 }, (_, i) => [box(0.006, 0.006, i % 4 ? 0.07 : 0.17, [1, 1, 1, 1]), M4.chain(M4.rotY(i / 48 * TAU), M4.move(0, 0, RAD * 1.025))]), ...lines.map((g) => [g])));
    return { plane, c, y, isles, disc };
  });
  const beam = G.model(tube([[0, -GAP * 1.6, 0], [0, GAP * 1.7, 0]], 0.03, [1, 1, 1, 1], 8));
  const mark = G.model(join([ring(1, 0.03, [1, 1, 1, 1], 48, 5)], [ring(0.8, 0.012, [1, 1, 1, 1], 48, 4)]));
  const gem = G.model(ball(0.09, paint('#ffe6a0', 1)));
  const stars = Array.from({ length: 150 }, () => { const a = R() * TAU, r = 6 + R() * 9; return [Math.cos(a) * r, (R() - 0.5) * 16, Math.sin(a) * r, 0.02 + R() * 0.05, 0.8, 0.88, 1, 0.3 + R() * 0.6, 0, 0]; });
  let fy = null;
  return {
    layers,
    // focus：目前看哪一界（0..2）
    draw(t, dt, { yaw = 0, pitch = 0.62, zoom = 1, focus = 0, pick = null } = {}) {
      const target = layers[focus].y;
      fy = fy === null ? target : lerp(fy, target, 1 - Math.exp(-dt * 5));
      const d = 9.4 / zoom * Math.max(1, 1.12 / G.aspect); // 直式螢幕退遠一點，整個星盤都看得到
      G.begin({ eye: [Math.sin(yaw) * Math.cos(pitch) * d, fy + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d], at: [0, fy, 0], fov: 0.74 }, {
        t, top: [0.03, 0.045, 0.085], mid: [0.05, 0.075, 0.13], low: [0.08, 0.1, 0.16], cloud: 0.4, sunCol: layers[focus].c, sun: [0.5, 0.5, 0.3, 0.1],
        light: { uSun: [0.5, 0.8, 0.4], uSunCol: [0.95, 0.9, 0.8], uAmb: [0.5, 0.54, 0.62], uFog: 0.018, uRim: layers[focus].c.map((v) => v * 0.4) },
      });
      G.sprites(stars);
      G.draw(beam, M4.id(), { add: true, alpha: 0.32, glow: [1, 0.85, 0.5] });
      for (const [n, L] of layers.entries()) {
        const near = clamp(1 - Math.abs(L.y - fy) / GAP, 0, 1), on = 0.16 + near * 0.84;
        for (const b of L.isles) {
          const bob = Math.sin(t * 0.9 + b.at[0] * 3) * 0.03, me = b.id === data.here, sel = b.id === pick;
          G.draw(b.m, M4.move(b.at[0], L.y + bob, b.at[2]), on < 0.98 ? { alpha: on, rim: 0.4 } : { rim: 0.35 });
          if (me || sel) G.draw(mark, M4.chain(M4.move(b.at[0], L.y + bob + 0.02, b.at[2]), M4.rotY(t * 0.6), M4.scale(b.r * (1.5 + Math.sin(t * 2.4) * 0.06))), { add: true, alpha: on, glow: me ? [1, 0.82, 0.4] : L.c });
          if (me) G.draw(gem, M4.move(b.at[0], L.y + b.r * 1.5 + 0.12 + Math.sin(t * 2.2) * 0.05, b.at[2]), { glowK: 1 });
        }
        G.draw(L.disc, M4.move(0, L.y, 0), { add: true, alpha: (n === focus ? 0.7 : 0.34) * (0.4 + on * 0.6), glow: L.c });
      }
    },
  };
}
