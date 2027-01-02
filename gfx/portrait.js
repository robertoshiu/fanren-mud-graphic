// 頭像：把同一個人物的繪圖放大到胸像，圓框襯底。側欄與戰鬥血條共用，外觀永遠與場景一致。
import { drawFigure, figureColors, POSES } from './figures.js';
import { topOf } from './battle.js';
import { skyPalette } from './palette.js';
import { mix, rgba } from './util.js';
import { getPortraitAsset } from './assets.js';

const DAY = skyPalette({ shichen: 6, night: false, weather: 'clear' }, {});
const pose = { ...POSES.idle, arm: 0.05 };
export function paintPortrait(canvas, a, wash, px, settings = null) {
  const hd = getPortraitAsset(a, () => { delete canvas.dataset.k; paintPortrait(canvas, a, wash, px, settings); }, settings);
  const dpr = Math.min(2, window.devicePixelRatio || 1), n = Math.round(px * dpr);
  const key = JSON.stringify([a.name, a.shape, a.look, a.female, a.tier, a.hostile, wash, n, !!hd]);
  if (canvas.dataset.k === key) return;
  canvas.dataset.k = key; canvas.width = canvas.height = n; canvas.style.width = canvas.style.height = `${px}px`;
  const x = canvas.getContext('2d'), r = n / 2;
  x.beginPath(); x.arc(r, r, r - dpr, 0, Math.PI * 2); x.save(); x.clip();
  const g = x.createRadialGradient(r, r * 0.8, 0, r, r, r * 1.2); g.addColorStop(0, mix(wash, '#1a2a2a', 0.45)); g.addColorStop(1, '#0c1413'); x.fillStyle = g; x.fillRect(0, 0, n, n);
  if (hd?.img) {
    const im = hd.img, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const fy = hd.meta?.focusY ?? 0.24, side = Math.min(iw, ih) / 1.35;
    const sx = Math.max(0, Math.min(iw - side, (iw - side) * 0.5)), sy = Math.max(0, Math.min(ih - side, ih * fy - side * 0.46));
    x.drawImage(im, sx, sy, side, side, 0, 0, n, n);
  } else {
    const human = (a.shape || 'human') === 'human' || a.look, tall = topOf({ ...a, rank: null });
    // 人像取頭肩，妖獸取全身
    const size = human ? n * 3.5 : (n * 0.72) / Math.max(0.72, tall), y = human ? n * 0.52 + size * 0.88 : r + (size * tall) / 2;
    drawFigure(x, { ...a, rank: null, weapon: null, arm: null }, { x: r - (human ? n * 0.02 : n * 0.06), y, size, pose, colors: figureColors(DAY, wash, { hostile: a.hostile }), t: 0, shadow: false, sync: true, loop: false });
  }
  x.restore();
  x.strokeStyle = a.hostile ? '#c26a52' : '#c9a75c'; x.lineWidth = 1.6 * dpr; x.stroke();
  x.beginPath(); x.arc(r, r, r - 3.4 * dpr, 0, Math.PI * 2); x.strokeStyle = rgba('#f4e3b4', 0.25); x.lineWidth = dpr * 0.8; x.stroke();
}
