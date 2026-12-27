// 完稿與影格庫。
//  人物細節多，不能每格重畫：先在離屏畫布畫好一格（含環境色、腳下暗部、近處光源、受光邊），之後反覆貼用。
//  待機是一圈首尾相接的動作，存二十格，相鄰兩格淡接；大圖（立繪、開場）不存，由背景連續作畫；出招的姿態先取整，同一招第二次起就不必再畫。
import { mix, newCanvas, rgba } from './util.js';

export const BOX = { x: -98, y: -152, w: 198, h: 168 }; // 以身高 100 為單位的範圍
const WIDE = { x: -132, y: -152, w: 266, h: 168 }; // 跨步、前傾時衣襬與飄帶甩得更遠
export const boxOf = (p) => (p.step > 0.45 || p.lean > 0.12 || p.hop > 0.1 ? WIDE : BOX);
const PERIOD = 3200; // 待機一圈的毫秒數；飄動的頻率都是它的整數倍，首尾相接
const FRAMES = 20; // 一圈存幾格
const MAX_K = 6.5; // 每單位最多幾個像素

const store = new Map(); // 鍵 → 畫布；依使用先後排序
let pixels = 0, spent = 0, limit = 22e6;
let made = 0, cost = 0;
export const spriteStats = () => ({ count: store.size, mpx: +(pixels / 1e6).toFixed(1), made, atelier: !!atelier, avg: +(cost / Math.max(1, made)).toFixed(1) });
// 每格開始時呼叫：重新計算這一格能花多少時間補畫
export function newBudget(small) { spent = 0; owed = Math.max(0, owed - 1); limit = small ? 14e6 : 44e6; }
// 一格最多補畫一張；剛畫完一張貴的，接下來幾格先不補（手機降速時尤其要緊）
let owed = 0;

const pool = []; // 淘汰下來的畫布，尺寸相同就回收
// 還有人拿它頂著用的影格，淘汰時不能銷毀或回收
const held = (c) => { for (const v of last.values()) if (v[0] === c) return true; return false; };
function keep(key, c) {
  store.set(key, c); pixels += c.width * c.height;
  while (pixels > limit && store.size > 12) { const [k, o] = store.entries().next().value; store.delete(k); pixels -= o.width * o.height; if (!held(o)) { if (o.close) o.close(); else if (pool.length < 12) pool.push(o); } }
}
const touch = (key) => { const c = store.get(key); if (c) { store.delete(key); store.set(key, c); } return c; };

let edge = null;
export function render(L, box, k, side, hq, paint) {
  const w = Math.max(1, Math.ceil(box.w * k)), h = Math.max(1, Math.ceil(box.h * k)), at = pool.findIndex((q) => q.width === w && q.height === h), c = at >= 0 ? pool.splice(at, 1)[0] : newCanvas(w, h);
  const x = c.getContext('2d'); if (at >= 0) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); }
  x.setTransform(k, 0, 0, k, -box.x * k, -box.y * k); x.save(); paint(x); x.restore();
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-atop';
  const Y = (y) => (y - box.y) * k, X = (q) => (q - box.x) * k;
  // 環境色與腳下暗部一次疊完
  const foot = L.foot ?? 0.42; let g = x.createLinearGradient(0, Y(-70), 0, Y(0)); g.addColorStop(0, rgba(L.amb, L.ambA || 0)); g.addColorStop(1, rgba(mix(L.amb, '#050812', 0.8), Math.min(0.85, foot + (L.ambA || 0) * 0.5))); x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (L.lit) { g = x.createLinearGradient(X(side * 34), 0, X(-side * 26), 0); g.addColorStop(0, rgba(L.lit.color, 0.42 * L.lit.k)); g.addColorStop(0.45, rgba(L.lit.color, 0.1 * L.lit.k)); g.addColorStop(1, rgba(L.lit.color, 0)); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  // 受光邊：剪影減去位移後的自己，只留一道細邊
  if (hq && L.rim) {
    edge ||= newCanvas(w, h); edge.width = w; edge.height = h; const e = edge.getContext('2d'), off = Math.min(2.2, Math.max(1, k * 0.5)) * side;
    e.drawImage(c, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = L.rim; e.fillRect(0, 0, w, h);
    e.globalCompositeOperation = 'destination-out'; e.drawImage(c, -off, Math.min(1.2, Math.max(0.6, k * 0.3)));
    x.globalAlpha = L.rimA ?? 0.85; x.drawImage(edge, 0, 0);
  }
  return c;
}

// 背景作畫：把還沒有的影格交出去，畫好前先用上一格
let atelier = null, onReady = null;
const pending = new Set(), live = new Map();
export function useAtelier(w) {
  atelier = w;
  const quit = (why) => { console.warn('[gfx] 背景作畫停用，改在主畫面作畫', why); atelier = null; pending.clear(); w.terminate(); };
  w.onmessage = ({ data }) => { pending.delete(data.key); if (data.err) { quit(data.err); return; } const L = live.get(data.key); if (L) { const o = last.get(L.ref); live.delete(data.key); last.set(L.ref, [data.b, L.box, L.who, L.k]); if (o && o[0] !== data.b && o[4]) o[0].close?.(); last.get(L.ref)[4] = true; } else if (store.has(data.key)) data.b.close(); else { keep(data.key, data.b); made++; } onReady?.(); };
  w.onerror = (e) => { e.preventDefault?.(); quit(e.message); };
}
export const spritesReady = (fn) => { onReady = fn; };
export const atelierOn = () => !!atelier;

const last = new Map(); // 每個人最近一次用的影格：補畫來不及時先頂著
// paint(ctx, t)：在人物座標裡畫 t 時刻的樣子。o：{ id 身分與裝扮、ref 哪一個人、pose、t、dir、box、hq }
export function show(ctx, L, o, paint) {
  const m = ctx.getTransform(), k = Math.min(o.max || MAX_K, Math.round(Math.hypot(m.c, m.d) * 20) / 20);
  if (k < 0.05) return;
  const side = (L.side || 1) * o.dir, box = o.box, light = `${L.amb}${L.ambA}${L.lit ? L.lit.color + L.lit.k.toFixed(2) : ''}|${side}`;
  let pose = ''; for (const q in o.pose) pose += `${Math.round(o.pose[q] * 14)},`;
  const base = `${o.id}|${k}|${light}|${pose}`;
  const frames = k > 2.4 ? 16 : FRAMES;
  const get = (n) => {
    const key = `${base}|${n}`; let c = touch(key);
    if (c) return c;
    const old = last.get(o.ref), spare = !o.sync && old && old[2] === o.who && old[3] > k * 0.6, at = 900 + (n / frames) * PERIOD, hq = o.hq && (o.loop || !!atelier);
    if (atelier && spare) { if (!pending.has(key) && pending.size < 10) { pending.add(key); atelier.postMessage({ key, L: { amb: L.amb, ambA: L.ambA, foot: L.foot, lit: L.lit, rim: L.rim, rimA: L.rimA }, box, k, side, hq, at, job: o.job }); } return null; }
    if ((spent > 0 || owed > 0) && spare) return null;
    const t0 = performance.now(); c = render(L, box, k, side, hq, (x) => paint(x, at)); { const d = performance.now() - t0; spent += d; cost += d; made++; if (d > 4) owed = Math.min(4, Math.round(d / 5)); }
    keep(key, c); return c;
  };
  const put = (c, b) => { if (c.width) ctx.drawImage(c, b.x, b.y, b.w, b.h); };
  // 大圖連續作畫：畫好一張換一張，永遠是真的在動
  if (atelier && o.loop && k > 3.2) {
    const old = last.get(o.ref), key = `~${base}`;
    if (old && old[2] === o.who && Math.abs(old[3] - k) < 0.01) {
      if (!pending.has(key)) { pending.add(key); live.set(key, { ref: o.ref, box, who: o.who, k }); atelier.postMessage({ key, L: { amb: L.amb, ambA: L.ambA, foot: L.foot, lit: L.lit, rim: L.rim, rimA: L.rimA }, box, k, side, hq: o.hq, at: 900 + (o.t % PERIOD), job: o.job }); }
      put(old[0], old[1]); return;
    }
  }
  const v = o.loop ? ((((o.t % PERIOD) + PERIOD) % PERIOD) / PERIOD) * frames : 0, i = Math.floor(v) % frames, f = v - Math.floor(v), a = get(i);
  // 受擊與招式的閃光：同一格再疊亮一次，不另存版本
  const shine = (c, b) => { const s = Math.min(1, (L.flash || 0) * 1.1 + (L.spark || 0) * 0.4); if (s < 0.03) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= s; put(c, b); ctx.restore(); };
  if (!a) { const q = last.get(o.ref); put(q[0], q[1]); shine(q[0], q[1]); return; }
  put(a, box); last.set(o.ref, [a, box, o.who, k]); if (last.size > 40) last.delete(last.keys().next().value);
  if (o.loop && f > 0.02) { const b = get((i + 1) % frames); if (b) { const g = ctx.globalAlpha; ctx.globalAlpha = g * f; put(b, box); ctx.globalAlpha = g; } }
  shine(a, box);
}
