// 把一間房畫成多層離屏圖：0 天空、1 遠景、2 中景＋地標、3 近景。人物與粒子由 stage.js 疊在中近景之間。
import { rng, noise1 } from './util.js';
import { skyPalette } from './palette.js';
import { collectLights, ground, luminary, mist, paperTile, ridge, ridgeLine, sky as paintSky } from './ink.js';
import { FAR, FEATURES, FLOOR, foreground, FRONT, painterOf } from './biomes.js';

export const PARALLAX = [0, 0.18, 0.5, 1];
export const MARGIN = 14; // 視差位移的左右餘裕
export const GROUND = 0.8; // 地面高度（占場景高）

let paper = null;

export function paintLandscape({ w, h, dpr, scene, sky }) {
  const W = w + MARGIN * 2;
  const make = (draw) => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(W * dpr);
    c.height = Math.ceil(h * dpr);
    const x = c.getContext('2d');
    x.scale(dpr, dpr);
    draw(x);
    return c;
  };
  const seed = (scene?.seed || 1) * 7919;
  const P = skyPalette(sky, scene);
  const gy = h * GROUND;
  const kit = (salt) => { const R = rng(seed + salt); return { P, R, noise: noise1(rng(seed + salt + 1)), gy, glow: P.night ? 1 : 0.18, biome: scene?.biome }; };
  paper ||= paperTile(rng(20261223));

  let layers;
  const raw = collectLights(() => { layers = [
    make((x) => { const k = kit(1); paintSky(x, W, h, P); if (!scene?.indoor) luminary(x, W, h, P, sky?.shichen ?? 6, k.R); }),
    make((x) => {
      const k = kit(2);
      if (FAR[scene?.biome]) { FAR[scene.biome](x, W, h, k); return; }
      ridge(x, W, h, ridgeLine(W, gy - h * 0.06, h * 0.62, k.R, k.noise, { peaks: 6, sharp: 1.3 }), P.depth(0.88), { fade: 0.72 });
      mist(x, W, gy - h * 0.24, h * 0.16, P.low, P.night ? 0.14 : 0.36, k.R, 6);
      ridge(x, W, h, ridgeLine(W, gy, h * 0.5, k.R, k.noise, { peaks: 5, sharp: 1.15 }), P.depth(0.7), { fade: 0.8, cun: Math.round(W * 0.16), R: k.R });
      mist(x, W, gy - h * 0.08, h * 0.14, P.low, P.night ? 0.18 : 0.44, k.R, 6);
    }),
    make((x) => {
      const k = kit(3);
      painterOf(scene?.biome)(x, W, h, k);
      if (FLOOR[scene?.biome]) FLOOR[scene.biome](x, W, h, k);
      else ground(x, W, h, gy, P, k.R, k.noise);
      const f = FEATURES[scene?.feature];
      if (f) f(x, W, h, k, k.R() < 0.5 ? 0.13 : 0.87);
    }),
    make((x) => (FRONT[scene?.biome] || foreground)(x, W, h, kit(4))),
  ]; });
  // 換成畫面座標
  const lights = raw.map((l) => ({ ...l, x: l.x / dpr - MARGIN, y: l.y / dpr, r: l.r / dpr }));
  // 宣紙紋理與四邊墨暈直接燒進最前層
  const x = layers[3].getContext('2d');
  x.globalCompositeOperation = 'destination-over';
  x.globalAlpha = 0.5;
  x.fillStyle = x.createPattern(paper, 'repeat');
  x.fillRect(0, 0, W, h);
  x.globalAlpha = 1;
  const v = x.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, 'rgba(8,12,22,.34)'); v.addColorStop(0.18, 'rgba(8,12,22,0)'); v.addColorStop(0.86, 'rgba(8,12,22,0)'); v.addColorStop(1, 'rgba(11,15,26,.82)');
  x.fillStyle = v;
  x.fillRect(0, 0, W, h);
  return { layers, P, W, lights };
}
