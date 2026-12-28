// 登入頁的開場畫：主角立於山前，劍修掠空，鶴群與流雲。選哪一界，畫就換成哪一界。
import { clamp, ease, el } from './util.js';
import { newBudget } from './finish.js';
import { GROUND, paintLandscape, MARGIN } from './landscape.js';
import { createAmbience } from './ambience.js';
import { createLights } from './lights.js';
import { drawFigure, figureColors, POSES } from './figures.js';

const SETS = {
  renjie: { scene: { biome: 'mountain', feature: null, seed: 12, qi: 'thin' }, sky: { shichen: 3, night: false, weather: 'clear' }, tier: 2, wash: '#e2b072' },
  lingjie: { scene: { biome: 'altar', feature: null, seed: 5, qi: 'rich' }, sky: { shichen: 10, night: true, weather: 'clear' }, tier: 3, wash: '#b79cff' },
  xianjie: { scene: { biome: 'sect', feature: null, seed: 21, qi: 'xian' }, sky: { shichen: 9, night: false, weather: 'clear' }, tier: 4, wash: '#e7d18f' },
};
const FADE = 900;

export function createOpening({ settings }) {
  const login = window.FANREN_LOGIN;
  if (!login?.stage || settings.level === 'text' || login.stage.classList.contains('is-entered')) return null;
  const { stage, sky } = login;
  if (globalThis.FANREN_PAINTED?.title) { sky.stop(); return null; } // 線上版自己放主視覺
  const canvas = el('canvas', { class: 'gfx-opening', 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d');
  const ambience = createAmbience(), lights = createLights();
  let w = 0, h = 0, dpr = 1, land = null, old = null, fade = 1, raf = 0, last = 0, t = 0, acc = 0, realm = null, dead = false;

  function snapshot() { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); return c; }
  function paint(swap) {
    const set = SETS[realm] || SETS.renjie;
    if (swap && land && !settings.still) { old = snapshot(); fade = 0; }
    land = paintLandscape({ w, h, dpr, scene: set.scene, sky: set.sky });
    const [base, ...rest] = land.layers.splice(0, 3);
    const x = base.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); for (const c of rest) x.drawImage(c, 0, 0);
    land.layers.unshift(base);
    ambience.setup({ w, h, gy: h * GROUND, scene: set.scene, sky: set.sky, P: land.P, scale: settings.still ? 0 : 1 });
    lights.setup({ raw: land.lights, w, h, night: land.P.night, sun: ambience.sun });
    draw();
  }
  function size() {
    const nw = stage.clientWidth, nh = stage.clientHeight;
    if (!nw || !nh || (nw === w && nh === h)) return;
    w = nw; h = nh; dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    paint(false);
  }
  function draw() {
    if (!land) return;
    const set = SETS[realm] || SETS.renjie, P = land.P, slim = w < 720, s = t / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(land.layers[0], -MARGIN, 0, land.W, h);
    ambience.drawBack(ctx, t); lights.draw(ctx, t, h * 0.9);
    // 遠處御劍而過的人：每十四秒一趟
    const colors = (x) => figureColors(P, set.wash, lights.at(x));
    const k = ((s + 5) % 14) / 6;
    if (!settings.still && k < 1) {
      const fx = w * (1.08 - k * 1.2), fy = h * (0.3 + Math.sin(k * 3) * 0.05), fs = Math.min(h * 0.075, 64);
      ctx.save(); ctx.strokeStyle = '#eaf6ff'; ctx.lineCap = 'round';
      const g = ctx.createLinearGradient(fx, 0, fx + w * 0.16, 0); g.addColorStop(0, 'rgba(214,240,255,.85)'); g.addColorStop(1, 'rgba(214,240,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(fx - fs * 0.55, fy + 2); ctx.quadraticCurveTo(fx + w * 0.05, fy + 1, fx + w * 0.16, fy + Math.cos(k * 3) * 16); ctx.stroke(); ctx.restore();
      drawFigure(ctx, { shape: 'human', name: '御劍人', phase: 1 }, { x: fx, y: fy, size: fs, dir: -1, t, shadow: false, pose: { ...POSES.idle, lean: 0.28, step: 0.4 }, colors: colors(fx) });
    }
    // 鶴群
    if (!settings.still && realm !== 'lingjie') for (let i = 0; i < 3; i++) { const cx = ((s * 17 + i * 74 + w * 0.3) % (w * 1.4)) - w * 0.2, cy = h * (0.2 + i * 0.045) + Math.sin(s * 0.5 + i) * 8, cs = Math.min(h * 0.06, 46); drawFigure(ctx, { shape: 'bird', name: '白鶴', phase: i }, { x: cx, y: cy + cs, size: cs, dir: 1, t, shadow: false, pose: { ...POSES.idle, wing: 0.55 + 0.42 * Math.sin(s * 3.2 + i * 1.7), lean: 0.1 }, colors: colors(cx) }); }
    // 主角：立於右側，衣袂隨風；身旁一柄長劍
    const mx = w * (slim ? 0.66 : 0.72), ms = slim ? Math.min(h * 0.36, w * 0.8) : h * 0.72;
    const L = lights.at(mx), my = h * (slim ? 0.65 : 0.965);
    // 直式畫面：按鈕占了下緣，讓主角站在一塊伸出來的崖石上
    if (slim) { const r = ctx.createLinearGradient(0, my - 8, 0, my + h * 0.2); r.addColorStop(0, P.depth(0.12)); r.addColorStop(1, P.ink); ctx.fillStyle = r; ctx.beginPath(); ctx.moveTo(w + 4, my - 6); ctx.lineTo(w * 0.86, my - 1); ctx.lineTo(w * 0.5, my + 1); ctx.lineTo(w * 0.42, my + 9); ctx.lineTo(w * 0.55, my + h * 0.035); ctx.lineTo(w * 0.62, my + h * 0.09); ctx.lineTo(w * 0.8, my + h * 0.13); ctx.lineTo(w + 4, my + h * 0.26); ctx.closePath(); ctx.fill(); }
    drawFigure(ctx, { shape: 'human', kind: 'player', name: '主角', tier: set.tier, weapon: 'sword' }, { x: mx, y: my, size: ms, dir: -1, t, max: 10, pose: POSES.idle, colors: figureColors(P, '#6FB4E8', L), shade: L.shade });
    ambience.drawFront(ctx, t);
    ctx.drawImage(land.layers[1], -MARGIN, 0, land.W, h);
    // 左側與下緣壓暗，書名與按鈕才清楚
    const g = ctx.createLinearGradient(0, 0, w * (slim ? 1.6 : 0.62), 0); g.addColorStop(0, 'rgba(5,9,16,.66)'); g.addColorStop(1, 'rgba(5,9,16,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const b = ctx.createLinearGradient(0, h * 0.55, 0, h); b.addColorStop(0, 'rgba(5,9,16,0)'); b.addColorStop(1, 'rgba(5,9,16,.8)'); ctx.fillStyle = b; ctx.fillRect(0, h * 0.55, w, h * 0.45);
    if (old && fade < 1) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - ease(fade); ctx.drawImage(old, 0, 0); ctx.restore(); }
  }
  function frame(ts) {
    raf = 0;
    if (dead) return;
    if (stage.classList.contains('is-entered') || settings.level === 'text') { end(); return; }
    raf = requestAnimationFrame(frame);
    if (document.hidden) { last = 0; return; }
    const dt = clamp(ts - (last || ts - 16), 0, 100); last = ts; acc += dt;
    if (acc < 32) return; // 每秒 30 格就夠
    t += acc; if (fade < 1) { fade = Math.min(1, fade + acc / FADE); if (fade >= 1) old = null; } acc = 0;
    newBudget(w < 720); draw();
  }
  function end() {
    if (dead) return;
    dead = true; cancelAnimationFrame(raf); watch.disconnect(); ro.disconnect();
    if (!stage.classList.contains('is-entered')) { canvas.remove(); sky.start(); }
    land = old = null;
  }
  const watch = new MutationObserver(() => { const r = stage.dataset.realm; if (r !== realm) { realm = r; paint(true); if (settings.still) draw(); } });
  const ro = new ResizeObserver(size);
  realm = stage.dataset.realm || 'renjie';
  sky.stop();
  document.getElementById('sky-canvas').after(canvas);
  size();
  watch.observe(stage, { attributes: true, attributeFilter: ['data-realm'] });
  ro.observe(stage);
  if (!settings.still) raf = requestAnimationFrame(frame);
  return { end, get on() { return !dead; } };
}
