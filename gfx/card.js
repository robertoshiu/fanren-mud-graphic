// 立繪：金框立牌，畫的是同一個人物（同一身衣著），放大到看得清面容與繡紋。
import { clamp, el, mix, rgba } from './util.js';
import { curve, gem, metal, plate, taper, wind } from './cloth.js';
import { drawFigure, figureColors, POSES } from './figures.js';
import { attireOf } from './attire.js';
import { topOf } from './battle.js';
import { newBudget } from './finish.js';
import { skyPalette } from './palette.js';
import { cloud, heavens, qi } from './scenery.js';
import { rng } from './util.js';
import { getPortraitAsset } from './assets.js';

const NIGHT = skyPalette({ shichen: 0, night: true, weather: 'clear' }, {}), DUSK = skyPalette({ shichen: 9, night: false, weather: 'clear' }, {});
// 牌框內側輪廓：上緣如意形
const inner = (c, w, h, m) => { const L = m, R = w - m, T = m + 26, B = h - m - 16; c.moveTo(L, T + 26); c.quadraticCurveTo(L + 6, T + 10, L + 26, T + 6); c.quadraticCurveTo(w * 0.3, T - 2, w * 0.36, T - 14); c.quadraticCurveTo(w * 0.5, T - 32, w * 0.64, T - 14); c.quadraticCurveTo(w * 0.7, T - 2, R - 26, T + 6); c.quadraticCurveTo(R - 6, T + 10, R, T + 26); c.lineTo(R, B - 22); c.quadraticCurveTo(R - 4, B - 4, R - 24, B); c.quadraticCurveTo(w * 0.62, B + 2, w * 0.5, B + 14); c.quadraticCurveTo(w * 0.38, B + 2, L + 24, B); c.quadraticCurveTo(L + 4, B - 4, L, B - 22); c.closePath(); };

export function paintCard(ctx, w, h, a, { t = 0, wash = '#7fc4ff', back = null, hd = null } = {}) {
  const human = (a.shape || 'human') === 'human' || a.look, A = human ? attireOf(a) : null, glow = A?.glow || wash, P = a.hostile ? DUSK : NIGHT, M = 16;
  ctx.save(); ctx.beginPath(); inner(ctx, w, h, M); ctx.save(); ctx.clip();
  if (back) ctx.drawImage(back, 0, 0, w, h);
  // 身後靈光與流光飄帶
  ctx.globalCompositeOperation = 'lighter'; for (const [r, k] of [[w * 0.62, 0.17], [w * 0.3, 0.15]]) { const g = ctx.createRadialGradient(w * 0.5, h * 0.36, 0, w * 0.5, h * 0.36, r); g.addColorStop(0, rgba(glow, k)); g.addColorStop(1, rgba(glow, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
  for (let i = 0; i < 3; i++) { const q = wind(curve([-w * 0.1, h * (0.75 - i * 0.2), w * 0.35, h * (0.2 + i * 0.12), w * 0.55, h * (0.95 - i * 0.18), w * 1.1, h * (0.28 + i * 0.16)], 22), t, i * 2, 22); for (const [W, k] of [[26, 0.07], [9, 0.13], [2, 0.5]]) taper(ctx, q, W, i === 1 ? '#ffdc9a' : glow, k); }
  ctx.globalCompositeOperation = 'source-over';
  const push = 1 + Math.sin(t * 0.0006) * 0.012;
  if (hd?.img) {
    const im = hd.img, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const sc = Math.max(w / iw, h / ih) * push, dw = iw * sc, dh = ih * sc, fy = hd.meta?.focusY ?? 0.25;
    const dx = (w - dw) * 0.5, dy = clamp(h * 0.26 - dh * fy, h - dh, 0);
    ctx.drawImage(im, dx, dy, dw, dh);
    const edge = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.22, w * 0.5, h * 0.48, h * 0.62);
    edge.addColorStop(0, 'rgba(6,12,24,0)'); edge.addColorStop(1, 'rgba(6,12,24,0.42)');
    ctx.fillStyle = edge; ctx.fillRect(0, 0, w, h);
  } else {
    // 立繪取到腰下，把手勢、神情都放進畫面；鏡頭隨呼吸微微推移
    const tall = topOf({ ...a, rank: null }), size = (human ? h * 1.1 : Math.min(h * 0.62 / Math.max(0.6, tall), w * 0.84)) * push, y = human ? h * 1.268 : h * 0.62 + size * tall * 0.5;
    drawFigure(ctx, { ...a, rank: null, weapon: human ? a.weapon || null : null, ref: `card:${a.name}` }, { x: w * 0.47, y, size, t, shadow: false, max: 20, view: human ? { x: -36, y: -128, w: 76, h: 112 } : null, pose: human ? POSES.idle : { ...POSES.idle, step: 0.35 }, gesture: human ? A.gesture : null, colors: figureColors({ ...P, night: false, low: P.low }, wash, { hostile: a.hostile, lit: { color: glow, k: 0.34 } }) });
  }
  const R = rng(9); for (let i = 0; i < 46; i++) { const s = t * 0.00002 * (6 + (i % 5) * 3), x = (R() + Math.sin(t * 0.0004 + i) * 0.02) * w, yy = ((R() - s) % 1 + 1) % 1 * h; ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * 0.0012 + i)); ctx.fillStyle = i % 3 ? '#ffe2a0' : glow; ctx.beginPath(); ctx.arc(x, yy, 0.6 + (i % 4) * 0.5, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  let g = ctx.createLinearGradient(0, h * 0.66, 0, h); g.addColorStop(0, 'rgba(6,12,30,0)'); g.addColorStop(1, 'rgba(6,12,30,.92)'); ctx.fillStyle = g; ctx.fillRect(0, h * 0.6, w, h * 0.4);
  ctx.restore();
  // 金框
  g = ctx.createLinearGradient(0, 0, w, h); for (const [k, c] of [[0, '#fff3cc'], [0.2, '#c99a48'], [0.42, '#ffe9b0'], [0.62, '#8d642a'], [0.8, '#f6d58c'], [1, '#b0843c']]) g.addColorStop(k, c); ctx.beginPath(); inner(ctx, w, h, M); ctx.strokeStyle = 'rgba(8,16,36,.9)'; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = g; ctx.lineWidth = 4.4; ctx.stroke(); ctx.beginPath(); inner(ctx, w, h, M + 7); ctx.lineWidth = 1; ctx.stroke();
  const m = metal('#d9b25c'); for (const [x, yy, sx, sy] of [[M, M + 32, 1, 1], [w - M, M + 32, -1, 1], [M, h - M - 20, 1, -1], [w - M, h - M - 20, -1, -1]]) { ctx.save(); ctx.translate(x, yy); ctx.scale(sx, sy); plate(ctx, (c) => { c.moveTo(-9, -9); c.quadraticCurveTo(10, -16, 34, -9); c.quadraticCurveTo(18, -4, 12, 4); c.quadraticCurveTo(4, 14, 0, 38); c.quadraticCurveTo(-12, 14, -9, -9); c.closePath(); }, m, -8, -10, 20, 22, 0.8); taper(ctx, curve([2, 24, 0, 6, 8, -3, 24, -8], 7), 2.2, m.hi); ctx.restore(); }
  gem(ctx, w * 0.5, M + 6, 7, glow); gem(ctx, w * 0.5, h - M - 3, 6, glow); ctx.restore();
  // 直式名牌
  const name = String(a.name || ''), sub = String(a.title || a.realm || ''), fs = clamp(h * 0.29 / Math.max(3, name.length), 14, 32), px = w - M - 26 - fs, py = Math.min(h * 0.53, h - M - 74 - name.length * fs * 1.14), ph = name.length * fs * 1.14 + 34; g = ctx.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, 'rgba(10,26,62,.92)'); g.addColorStop(1, 'rgba(6,14,36,.92)'); ctx.fillStyle = g; ctx.strokeStyle = '#d9b25c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.roundRect(px, py, fs + 16, ph, 5); ctx.fill(); ctx.stroke(); ctx.textAlign = 'center'; ctx.font = `700 ${fs}px "Noto Serif TC","Songti TC","PMingLiU",serif`; g = ctx.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, '#fffbe8'); g.addColorStop(0.5, '#f0cc80'); g.addColorStop(1, '#fff0c4'); ctx.fillStyle = g; [...name].forEach((ch, i) => ctx.fillText(ch, px + fs / 2 + 8, py + 14 + fs * 0.9 + i * fs * 1.14)); for (const q of [py + 8, py + ph - 8]) gem(ctx, px + fs / 2 + 8, q, 2.6, '#ffe2a0');
  if (sub) { ctx.font = `600 ${Math.min(17, w * 0.72 / sub.length * 1.2)}px "Noto Serif TC","Songti TC",serif`; ctx.fillStyle = '#f4dfae'; ctx.shadowColor = '#04081a'; ctx.shadowBlur = 6; ctx.fillText(sub, w * 0.5, h - M - 34); ctx.shadowBlur = 0; }
}
export function cardBack(w, h, a, wash) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), P = a.hostile ? DUSK : NIGHT, R = rng([...String(a.name)].reduce((s, q) => s * 31 + q.charCodeAt(0) | 0, 7) >>> 0), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P.top); g.addColorStop(0.5, P.mid); g.addColorStop(1, mix(P.mid, P.low, 0.5)); x.fillStyle = g; x.fillRect(0, 0, w, h); heavens(x, w, h * 0.62, { ...P, night: true }, R, { x: w * 0.27, y: h * 0.2 }); { const q = x.createLinearGradient(0, h * 0.42, 0, h); q.addColorStop(0, rgba(P.mid, 0)); q.addColorStop(0.3, rgba(P.mid, 0.95)); q.addColorStop(1, mix(P.mid, P.low, 0.4)); x.fillStyle = q; x.fillRect(0, h * 0.42, w, h * 0.58); }; qi(x, w, h, { ...P, night: true }, R); for (let i = 0; i < 6; i++) cloud(x, R() * w, h * R.range(0.68, 0.98), w * 0.9, h * 0.2, P, R, 0.7); return c; }

export function createCards({ settings }) {
  const canvas = el('canvas', { class: 'card-canvas' }), close = el('button', { type: 'button', class: 'card-close', 'aria-label': '關閉立繪' }, '✕'), d = el('dialog', { class: 'gfx-card', 'aria-label': '人物立繪' }, canvas, close);
  document.body.append(d); let raf = 0, cur = null;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; cur = null; };
  d.addEventListener('close', stop); d.addEventListener('click', () => d.close());
  return {
    open(a, wash) {
      const h = Math.min(innerHeight * 0.9, 820), w = Math.min(innerWidth * 0.92, h * 0.62), H = Math.min(h, w / 0.62), dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * dpr; canvas.height = H * dpr; canvas.style.width = `${w}px`; canvas.style.height = `${H}px`; const ctx = canvas.getContext('2d'), back = cardBack(Math.round(w), Math.round(H), a, wash), t0 = performance.now(); cur = a; let last = 0;
      let hd = getPortraitAsset(a, (loaded) => { if (cur === a) { hd = loaded; if (settings.still) frame(performance.now()); } }, settings);
      const frame = (ts) => { if (cur !== a) return; if (!settings.still) raf = requestAnimationFrame(frame); if (ts - last < 32 && !(settings.still && hd)) return; last = ts; newBudget(innerWidth < 640); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, H); paintCard(ctx, w, H, a, { t: settings.still ? 0 : ts - t0 + 900, wash, back, hd }); };
      if (!d.open) d.showModal(); frame(performance.now()); close.focus();
    },
    get on() { return d.open; },
  };
}
