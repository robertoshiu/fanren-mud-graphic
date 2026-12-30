// 儀式播放：華麗用 WebGL，標準或無法使用 WebGL 時用 2D 版本。文字結果早已寫入紀錄，這裡只是演出。
//  - 任意鍵、點擊、Esc、切到背景都會立即結束；按鍵照常送進輸入框，不攔截。
//  - 每種場面首次完整播放，之後預設 2 秒短版（只播結果揭曉前後）。
import { clamp, el } from './util.js';
import { flatRite } from './rite-flat.js';
import { createGL } from './gl/core.js';
import { ascendRite, breakthroughRite } from './gl/rites.js';

const SEEN = 'fanren-gfx:rites';
export const SHORT = 2;
const BOOT_LIMIT = 1000; // 毫秒；超過就改 2D

const caption = (d) => (d.kind === 'ascend' ? [`飛昇・${d.plane === 'lingjie' ? '靈界' : '仙界'}`, d.plane === 'lingjie' ? '跨越空間節點，踏入靈界' : '雷劫散盡，超脫凡塵'] : d.result === 'fail' ? ['衝關未成', '道基未損，底蘊更厚一分'] : [`破境・${d.to}`, d.from ? `${d.from}圓滿，桎梏應聲而破` : '桎梏應聲而破']);

// 線上版可以接手儀式畫面：make(d, root, prefs) 回傳與 rites.js 相同的 { length, result, draw } 加上 dispose，或回傳 null 用原本的
let deluxe = null;
export const setRite = (make) => { deluxe = make; };
export function createCeremony({ settings, onTrial }) {
  let cur = null;
  let slow = false; // 這台裝置跑不動 3D：之後直接用 2D，不再嘗試
  const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '{}'); } catch { return {}; } };

  function play(d, { force3d = false, full = false } = {}) {
    if (d.kind === 'trial') { onTrial(d); return null; }
    const mode = settings.get('rite');
    if (mode === 'off' || settings.level === 'text' || settings.still || document.hidden) return null;
    cur?.end(true);
    const key = d.kind === 'ascend' ? `ascend-${d.plane}` : `${d.kind}-${d.result}`;
    const s = seen();
    const short = !full && (mode === 'short' || (mode === 'auto' && !!s[key]));
    try { localStorage.setItem(SEEN, JSON.stringify({ ...s, [key]: 1 })); } catch { /* 記不住就下次再播完整版 */ }

    const [big, small] = caption(d);
    const cap = el('div', { class: 'rite-cap' }, el('strong', {}, big), el('span', {}, small));
    const root = el('div', { class: `gfx-rite ${d.result === 'fail' ? 'fail' : ''}`, 'aria-hidden': 'true' }, cap, el('span', { class: 'rite-skip' }, '按任意鍵或點擊跳過'));
    document.body.append(root);
    const me = { mode: '2d', t: 0, short, done: false, frames: 0, busy: 0 };
    let canvas, scene, G = null, raf = 0, last = 0;
    const prefs = { shake: settings.shake, flash: settings.flash };
    const mount = () => {
      canvas?.remove();
      canvas = el('canvas', { class: 'rite-canvas' });
      root.prepend(canvas);
      const dpr = Math.min(1.6, window.devicePixelRatio || 1);
      canvas.width = Math.round(root.clientWidth * dpr); canvas.height = Math.round(root.clientHeight * dpr);
      return dpr;
    };
    const free = () => { try { scene?.dispose?.(); } catch { /* 已釋放 */ } };
    const flat = () => { free(); if (G) G.dispose(); G = null; const dpr = mount(); me.mode = '2d'; scene = flatRite(canvas.getContext('2d'), root.clientWidth, root.clientHeight, dpr, d, prefs); };
    try { scene = slow ? null : deluxe?.(d, root, prefs); } catch (e) { console.warn('[gfx] 原畫儀式無法播放：', e?.message || e); scene = null; }
    if (scene) me.mode = '3d'; else if ((settings.level === 'rich' && !slow) || force3d) {
      try {
        const t0 = performance.now();
        mount();
        G = createGL(canvas);
        scene = (d.kind === 'ascend' ? ascendRite : breakthroughRite)(G, d, prefs);
        scene.draw(0.01, 0);
        G.gl.finish();
        if (performance.now() - t0 > BOOT_LIMIT && !force3d) { slow = true; throw new Error('3D 啟動過慢'); }
        me.mode = '3d';
        canvas.addEventListener('webglcontextlost', () => { if (!me.done) flat(); });
      } catch (e) { console.warn('[gfx] 儀式改用 2D：', e?.message || e); flat(); }
    } else flat();

    // 短版從結果揭曉前 0.4 秒開始，共 2 秒
    const from = short ? Math.max(0, scene.result - 0.4) : 0;
    const until = () => (short ? from + SHORT : scene.length);
    me.t = from;
    me.end = (now = false) => {
      if (me.done) return;
      me.done = true;
      if (cur === me) cur = null;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', skip, true);
      document.removeEventListener('visibilitychange', skip);
      const clean = () => { free(); if (G) G.dispose(); G = null; root.remove(); };
      if (now) clean(); else { root.classList.add('out'); setTimeout(clean, 320); }
      me.resolve?.();
    };
    const skip = () => me.end();
    const frame = (ts) => {
      const gap = (ts - (last || ts)) / 1000, dt = Math.min(0.5, gap); // 用實際時間：跑得慢只會掉格，不會拖長；但單次卡頓最多算半秒，免得一下跳過結果
      last = ts;
      me.t += dt;
      if (me.t >= until()) { me.end(); return; }
      const t0 = performance.now();
      try { scene.draw(me.t, dt); } catch (e) { if (me.mode === '3d') { console.warn('[gfx] 儀式改用 2D：', e?.message || e); const k = me.t / scene.length; flat(); me.t = k * scene.length; } else { me.end(true); throw e; } }
      me.frames++;
      // 開頭 10 格平均間隔超過 90 毫秒：這台裝置跑不動 3D，換 2D 接著播
      me.busy += gap;
      if (me.mode === '3d' && me.frames === 11 && me.busy / 10 > 0.09 && !force3d) {
        slow = true;
        if (!short) { const k = me.t / scene.length; flat(); me.t = k * scene.length; }
      }
      me.cost = Math.max(me.cost || 0, performance.now() - t0);
      cap.classList.toggle('on', me.t >= scene.result + 0.15);
      cap.style.setProperty('--k', clamp((me.t - scene.result) / 0.6, 0, 1).toFixed(2));
      raf = requestAnimationFrame(frame);
    };
    me.finished = new Promise((r) => { me.resolve = r; });
    root.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip, true);
    document.addEventListener('visibilitychange', skip);
    raf = requestAnimationFrame(frame);
    cur = me;
    return me;
  }
  return { play, get current() { return cur; }, skip: () => cur?.end() };
}
