// 活的場景：流雲、飛鳥、水光、燈火、落花、火山灰、雪、幽火與日月光束。畫在背景與人物之間，每格只畫少量筆觸。
// 位置由固定亂數決定，同一間房每次相同；減少動態時不畫，省電檔減量。
import { mix, rgba, rng } from './util.js';

const TAU = Math.PI * 2;
const { sin, cos } = Math;
const PETAL = { sect: '#f3b7c6', grove: '#e9a9bd', town: '#f0c4a4', altar: '#bfeee0', steppe: '#d6cf96' };

// 一朵橫雲，事先畫好重複使用
function cloudSprite(color, R) {
  const c = document.createElement('canvas'); c.width = 260; c.height = 70;
  const x = c.getContext('2d');
  for (let i = 0; i < 9; i++) { const px = 40 + i * 22 + R.range(-8, 8), r = R.range(16, 34) * (1 - Math.abs(i - 4) / 7); const g = x.createRadialGradient(px, 40, 0, px, 40, r * 1.5); g.addColorStop(0, rgba(color, 0.5)); g.addColorStop(1, rgba(color, 0)); x.save(); x.translate(0, 18); x.scale(1, 0.55); x.fillStyle = g; x.fillRect(px - 60, -20, 120, 120); x.restore(); }
  return c;
}

export function createAmbience() {
  let S = null;
  return {
    get on() { return !!S; },
    get sun() { return S?.sun || null; },
    setup({ w, h, gy, scene, sky, P, scale }) {
      if (!scene || scale <= 0) { S = null; return; }
      const R = rng((scene.seed || 1) * 131 + 7), out = !scene.indoor && !['cave', 'void'].includes(scene.biome), night = !!P.night, calm = !['rain', 'thunder'].includes(sky?.weather);
      const n = (k) => Math.max(1, Math.round(k * Math.min(1, scale)));
      const make = (k, f) => Array.from({ length: n(k) }, (_, i) => f(i));
      S = { w, h, gy, P, biome: scene.biome, night };
      if (out) S.clouds = { img: cloudSprite(mix(P.low, '#ffffff', night ? 0.08 : 0.55), R), list: make(4, () => ({ x: R() * w * 1.4, y: h * R.range(0.04, 0.34), v: R.range(2.2, 6), s: R.range(0.8, 1.7), a: R.range(0.35, 0.8) * (night ? 0.4 : 1) })) };
      if (out && !night && calm && scene.biome !== 'demon') S.birds = { x: R() * w, y: h * R.range(0.14, 0.3), v: R.range(13, 20), list: make(5, (i) => ({ dx: -Math.abs(i - 2) * 13 - R() * 5, dy: (i - 2) * 7 + R() * 4, p: R() * 6 })) };
      const petal = out && calm && PETAL[scene.biome];
      if (petal) S.petals = { color: petal, list: make(scene.biome === 'grove' || scene.biome === 'sect' ? 12 : 6, () => ({ x: R() * w, y: R() * h, v: R.range(9, 20), f: R.range(8, 17), p: R() * 6, s: R.range(1.6, 3) })) };
      if (scene.biome === 'ice') S.snow = make(34, () => ({ x: R() * w, y: R() * h, f: R.range(12, 32), p: R() * 6, s: R.range(0.8, 2.3) }));
      if (scene.biome === 'volcano') S.ash = make(26, () => ({ x: R() * w, y: R() * h, f: R.range(12, 32), p: R() * 6, s: R.range(0.8, 2.2) }));
      if (scene.biome === 'demon' || (night && scene.biome === 'altar')) S.wisps = make(6, () => ({ x: R() * w, y: gy - h * R.range(0.06, 0.4), p: R() * 6, s: R.range(3, 6) }));
      if (night && out && ['grove', 'mountain', 'steppe', 'water', 'sect'].includes(scene.biome)) S.fireflies = make(12, () => ({ x: R() * w, y: gy - h * R.range(0, 0.4), p: R() * 6 }));
      if (scene.biome === 'water' || scene.biome === 'cave') S.ripples = make(scene.biome === 'water' ? 20 : 9, () => ({ x: R() * w, y: gy - h * R.range(0.03, 0.2), l: R.range(8, 34), p: R() * 6 }));
      // 貼地流動的薄霧，走在人物腳前
      if (night || sky?.weather === 'mist' || ['cave', 'demon', 'grove', 'altar'].includes(scene.biome)) S.fog = { img: S.clouds?.img || cloudSprite(mix(P.low, '#ffffff', 0.2), R), a: sky?.weather === 'mist' ? 0.6 : 0.34 };
      // 光束自日月方向斜射；起點與 ink.js 的 luminary 相同
      if (out && calm && sky?.weather !== 'mist') { const t = night ? (((sky?.shichen ?? 6) + 2) % 12) / 4 : ((sky?.shichen ?? 6) - 3) / 6; const k = Math.max(0, Math.min(1, t)); S.sun = { x: w * (0.86 - 0.72 * k), y: h * (0.46 - sin(k * Math.PI) * 0.28), color: night ? '#b9c8f4' : '#ffe9b8', a: night ? 0.05 : 0.12 }; }
    },
    // 人物之後的部分
    drawBack(ctx, t) {
      if (!S) return;
      const { w, h, gy } = S, s = t / 1000;
      ctx.save();
      if (S.sun) for (let i = 0; i < 5; i++) { const a = 0.32 + i * 0.3 + sin(s * 0.12 + i) * 0.03, L = h * 1.7, wd = 0.045 + 0.02 * sin(s * 0.3 + i * 2); ctx.globalAlpha = S.sun.a * (0.6 + 0.4 * sin(s * 0.5 + i * 1.7)); ctx.fillStyle = S.sun.color; ctx.beginPath(); ctx.moveTo(S.sun.x, S.sun.y); ctx.lineTo(S.sun.x + cos(a + wd) * L, S.sun.y + sin(a + wd) * L); ctx.lineTo(S.sun.x + cos(a - wd) * L, S.sun.y + sin(a - wd) * L); ctx.fill(); }
      if (S.clouds) for (const c of S.clouds.list) { const W = 260 * c.s; ctx.globalAlpha = c.a; ctx.drawImage(S.clouds.img, ((c.x + c.v * s) % (w + W * 1.2)) - W, c.y, W, 70 * c.s * 0.8); }
      if (S.birds) { const x = ((S.birds.x + S.birds.v * s) % (w * 1.6)) - w * 0.2, y = S.birds.y + sin(s * 0.4) * 4; ctx.globalAlpha = 0.6; ctx.strokeStyle = S.P.ink; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; for (const b of S.birds.list) { const f = sin(s * 7 + b.p) * 3; ctx.beginPath(); ctx.moveTo(x + b.dx - 5, y + b.dy - f); ctx.quadraticCurveTo(x + b.dx - 2, y + b.dy - 1.6, x + b.dx, y + b.dy); ctx.quadraticCurveTo(x + b.dx + 2, y + b.dy - 1.6, x + b.dx + 5, y + b.dy - f); ctx.stroke(); } }
      if (S.ripples) { ctx.strokeStyle = S.night ? '#cfe0ff' : '#ffffff'; ctx.lineCap = 'round'; ctx.lineWidth = 1.1; for (const r of S.ripples) { const k = 0.5 + 0.5 * sin(s * 1.1 + r.p); ctx.globalAlpha = 0.42 * k; ctx.beginPath(); ctx.moveTo(r.x - r.l * k * 0.5, r.y); ctx.lineTo(r.x + r.l * k * 0.5, r.y); ctx.stroke(); } }
      ctx.restore();
    },
    // 人物之前的部分
    drawFront(ctx, t) {
      if (!S) return;
      const { w, h } = S, s = t / 1000;
      ctx.save();
      if (S.fog) { ctx.globalAlpha = S.fog.a; for (const [v, y, k] of [[9, 0.8, 0], [-6, 0.86, 0.5]]) { const W = w * 1.1; let x = (v * s + k * W) % W; if (x > 0) x -= W; for (; x < w; x += W) ctx.drawImage(S.fog.img, x, h * y, W * 1.08, h * 0.2); } }
      if (S.petals) { ctx.fillStyle = S.petals.color; for (const p of S.petals.list) { const x = (p.x + p.v * s + sin(s + p.p) * 10) % (w + 20) - 10, y = (p.y + p.f * s) % (h + 10) - 5; ctx.globalAlpha = 0.85; ctx.save(); ctx.translate(x, y); ctx.rotate(s * 1.3 + p.p); ctx.scale(1, 0.35 + 0.65 * Math.abs(sin(s * 1.7 + p.p))); ctx.beginPath(); ctx.moveTo(-p.s * 1.7, 0); ctx.quadraticCurveTo(0, -p.s * 1.5, p.s * 1.7, 0); ctx.quadraticCurveTo(0, p.s * 1.1, -p.s * 1.7, 0); ctx.fill(); ctx.restore(); } }
      if (S.snow) { ctx.fillStyle = '#ffffff'; for (const p of S.snow) { ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc((p.x + sin(s * 0.7 + p.p) * 13 + s * 5) % w, (p.y + p.f * s) % h, p.s, 0, TAU); ctx.fill(); } }
      if (S.ash) for (const p of S.ash) { const y = h - ((p.y + p.f * s) % h); ctx.globalAlpha = Math.max(0, 0.95 * (y / h)); ctx.fillStyle = sin(s * 4 + p.p) > 0 ? '#ffb35c' : '#ff7a3a'; ctx.beginPath(); ctx.arc((p.x + sin(s + p.p) * 12) % w, y, p.s * 0.75, 0, TAU); ctx.fill(); }
      if (S.wisps) for (const p of S.wisps) { const x = p.x + sin(s * 0.5 + p.p) * 24, y = p.y + sin(s * 0.9 + p.p * 2) * 9, c = S.biome === 'demon' ? '#ff6d5c' : '#8ff0d0', k = 0.55 + 0.45 * sin(s * 2 + p.p); ctx.fillStyle = c; ctx.globalAlpha = 0.14 * k; ctx.beginPath(); ctx.arc(x, y, p.s * 2.8, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.75 * k; ctx.beginPath(); ctx.moveTo(x - p.s * 0.5, y); ctx.quadraticCurveTo(x - p.s * 0.5, y - p.s, x + sin(s * 5 + p.p) * 2, y - p.s * 2); ctx.quadraticCurveTo(x + p.s * 0.5, y - p.s, x + p.s * 0.5, y); ctx.arc(x, y, p.s * 0.5, 0, Math.PI); ctx.fill(); }
      if (S.fireflies) { ctx.fillStyle = '#e6f59a'; for (const p of S.fireflies) { const k = Math.max(0, sin(s * 1.3 + p.p * 3)); if (!k) continue; const x = p.x + sin(s * 0.6 + p.p) * 26, y = p.y + cos(s * 0.8 + p.p * 2) * 12; ctx.globalAlpha = 0.2 * k; ctx.beginPath(); ctx.arc(x, y, 4.6, 0, TAU); ctx.fill(); ctx.globalAlpha = k; ctx.beginPath(); ctx.arc(x, y, 1.3, 0, TAU); ctx.fill(); } }
      ctx.restore();
    },
  };
}
