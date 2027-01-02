// 把一間房畫成多層離屏圖：0 天空、1 遠景、2 中景＋地標、3 近景。人物與粒子由 stage.js 疊在中近景之間。
import { rng, noise1 } from './util.js';
import { skyPalette } from './palette.js';
import { collectLights, ground, mist, paperTile, ridge, ridgeLine, sky as paintSky } from './ink.js';
import { cloudSea, frame, heavens, isle, qi } from './scenery.js';
import { FAR, FEATURES, FLOOR, foreground, FRONT, painterOf } from './biomes.js';

export const PARALLAX = [0, 0.18, 0.5, 1];
export const MARGIN = 14; // 視差位移的左右餘裕
export const GROUND = 0.8; // 地面高度（占場景高）

let paper = null;

export function paintLandscape({ w, h, dpr, scene, sky, backdrop = null }) {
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

  const open = !scene?.indoor && !['cave', 'void'].includes(scene?.biome), I = rng(seed + 77);
  const isles = (x) => { if (!['mountain', 'sect', 'altar', 'grove', 'water', 'steppe', 'ice'].includes(scene?.biome)) return; for (const [u, v, s, f] of [[I.range(0.04, 0.24), I.range(0.24, 0.36), 0.3, 0.45], [I.range(0.7, 0.94), I.range(0.2, 0.3), 0.36, 0.34], [I.range(0.42, 0.6), I.range(0.16, 0.26), 0.17, 0.62]]) isle(x, W * u, h * v, h * s * 1.25, P, I, f); };
  let layers;
  const raw = collectLights(() => {
    if (backdrop?.img) {
      const im = backdrop.img, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
      const dusk = !P.night && (sky?.shichen === 9 || sky?.shichen === 10 || sky?.shichen === 2 || sky?.shichen === 3);
      layers = [
        make((x) => { paintSky(x, W, h, P); }),
        make((x) => {
          const sc = Math.max(W / iw, h / ih), dw = iw * sc, dh = ih * sc;
          x.drawImage(im, (W - dw) * 0.5, (h - dh) * 0.5, dw, dh);
          x.save();
          x.globalCompositeOperation = P.night ? 'multiply' : 'source-atop';
          x.fillStyle = P.night ? 'rgba(18,28,62,0.42)' : dusk ? 'rgba(218,136,74,0.22)' : 'rgba(24,36,48,0.14)';
          x.fillRect(0, 0, W, h);
          x.restore();
          mist(x, W, gy - h * 0.12, h * 0.2, P.low, P.night ? 0.36 : 0.42, kit(2).R, 6);
        }),
        make((x) => {
          const k = kit(3);
          const fg = x.createLinearGradient(0, gy - h * 0.04, 0, h);
          fg.addColorStop(0, 'rgba(10,14,22,0)'); fg.addColorStop(1, 'rgba(10,14,22,0.72)');
          x.fillStyle = fg; x.fillRect(0, gy - h * 0.04, W, h - gy + h * 0.04);
          mist(x, W, gy - h * 0.04, h * 0.12, P.low, P.night ? 0.18 : 0.26, k.R, 4);
        }),
        make((x) => { (FRONT[scene?.biome] || foreground)(x, W, h, kit(4)); }),
      ];
      return;
    }
    layers = [
    make((x) => { const k = kit(1); paintSky(x, W, h, P); if (open) { heavens(x, W, h, P, k.R, orbAt(W, h, P, sky?.shichen ?? 6)); qi(x, W, h, P, rng(seed + 31)); } }),
    make((x) => {
      const k = kit(2);
      if (FAR[scene?.biome]) { FAR[scene.biome](x, W, h, k); if (open) { isles(x); cloudSea(x, W, h, gy - h * 0.08, P, k.R, P.night ? 0.4 : 0.55, 0.7); } return; }
      ridge(x, W, h, ridgeLine(W, gy - h * 0.06, h * 0.62, k.R, k.noise, { peaks: 6, sharp: 1.3 }), P.depth(0.88), { fade: 0.72 });
      mist(x, W, gy - h * 0.24, h * 0.16, P.low, P.night ? 0.14 : 0.36, k.R, 6);
      ridge(x, W, h, ridgeLine(W, gy, h * 0.5, k.R, k.noise, { peaks: 5, sharp: 1.15 }), P.depth(0.7), { fade: 0.8, cun: Math.round(W * 0.16), R: k.R });
      isles(x);
      cloudSea(x, W, h, gy - h * 0.1, P, k.R, P.night ? 0.62 : 0.8);
    }),
    make((x) => {
      const k = kit(3);
      painterOf(scene?.biome)(x, W, h, k);
      if (FLOOR[scene?.biome]) FLOOR[scene?.biome](x, W, h, k);
      else ground(x, W, h, gy, P, k.R, k.noise);
      const f = FEATURES[scene?.feature];
      if (f) f(x, W, h, k, k.R() < 0.5 ? 0.13 : 0.87);
    }),
    make((x) => { (FRONT[scene?.biome] || foreground)(x, W, h, kit(4)); if (open && ['mountain', 'sect', 'grove', 'altar'].includes(scene?.biome)) frame(x, W, h, P, rng(seed + 5)); }),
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

// 日月的位置：依時辰由東向西
export function orbAt(W, h, P, shichen) { const t = P.night ? ((shichen + 2) % 12) / 4 : (shichen - 3) / 6, k = Math.max(0, Math.min(1, t)); return { x: W * (0.86 - 0.72 * k), y: h * (0.42 - Math.sin(k * Math.PI) * 0.22) }; }
