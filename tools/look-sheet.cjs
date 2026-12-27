// 要角剪影總表與檢查（需要 playwright）：node tools/look-sheet.cjs <輸出資料夾>
//   looks-large.png：放大三姿態；looks-game.png：遊戲實際大小（桌機 96px、手機 69px、窄帶 36px），日夜，含一般人形對照。
//   自動檢查：12 位都有專屬畫法、三姿態有差異、不超出範圍、腳踩地面、兩兩的剪影與配色差異夠大。
const fs = require('node:fs');
const path = require('node:path');
const { withPage } = require('./_sheet.cjs');
const OUT = path.resolve(process.argv[2] || 'look-sheets');
const NAMES = { hanli: '韓立', nangongwan: '南宮婉', mojuren: '墨居仁', quhun: '曲魂', lihuayuan: '李化元', xiangzhili: '向之禮', yuancha: '元剎', yinyue: '銀月', ziling: '紫靈', dayan: '大衍神君', baohua: '寶花', maliang: '馬良' };
const FEMALE = ['nangongwan', 'yinyue', 'ziling', 'baohua'];

const SCRIPT = `
import { drawFigure, figureColors, POSES } from './gfx/figures.js';
import { LOOK, LOOK_WASH } from './gfx/looks.js';
import { paintLandscape, MARGIN, GROUND } from './gfx/landscape.js';
const NAMES = ${JSON.stringify(NAMES)}, FEMALE = ${JSON.stringify(FEMALE)};
const P0 = { night: false };
const actor = (k) => ({ shape: k === 'quhun' ? 'golem' : 'human', female: FEMALE.includes(k), look: k, weapon: k === 'plain' ? 'sword' : undefined });
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cap = (t) => { const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'text-align:center;padding:2px 0 6px'; return d; };
window.large = () => {
  document.body.replaceChildren(); document.body.style.background = '#c9cbb8'; document.body.style.color = '#111';
  const g = document.createElement('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(4,350px);width:max-content'; document.body.append(g);
  for (const k of Object.keys(NAMES)) {
    const c = cv(350, 200), x = c.getContext('2d');
    ['idle', 'attack', 'hurt'].forEach((q, i) => drawFigure(x, actor(k), { sync: true, loop: false, x: 58 + i * 112, y: 184, size: 145, pose: POSES[q], colors: figureColors(P0, LOOK_WASH[k] || '#6FB4E8') }));
    const d = document.createElement('div'); d.append(c, cap(NAMES[k] + '　' + k)); g.append(d);
  }
};
window.game = () => {
  document.body.replaceChildren(); document.body.style.background = '#223'; document.body.style.color = '#fff';
  for (const [size, w, h] of [[96, 1400, 200], [69, 1400, 138], [36, 1400, 72]]) for (const night of [false, true]) {
    const c = cv(w, h), x = c.getContext('2d');
    const land = paintLandscape({ w, h, dpr: 1, scene: { biome: night ? 'sect' : 'mountain', seed: 77, qi: 'thin' }, sky: { shichen: night ? 0 : 6, night, weather: 'clear' } });
    for (let i = 0; i < 3; i++) x.drawImage(land.layers[i], -MARGIN, 0, land.W, h);
    ['plain', ...Object.keys(NAMES)].forEach((k, i) => drawFigure(x, k === 'plain' ? { shape: 'human', weapon: 'sword' } : actor(k), { sync: true, loop: false, x: 60 + i * 107, y: h * (GROUND + 0.085), size, colors: figureColors(land.P, LOOK_WASH[k] || '#8a93a8') }));
    document.body.append(c, cap(size + 'px ' + (night ? '夜' : '日') + '：一般人形、' + Object.values(NAMES).join('、')));
  }
};
// 剪影遮罩：100 單位高畫在 260×200，腳底 (130,170)
function mask(k, pose, t = 0) {
  const c = cv(260, 200), x = c.getContext('2d', { willReadFrequently: true });
  drawFigure(x, actor(k), { sync: true, loop: false, x: 130, y: 170, size: 100, pose: POSES[pose], colors: figureColors(P0, '#888888'), shadow: false, t });
  const d = x.getImageData(0, 0, 260, 200).data; const m = new Uint8Array(52000), C = new Uint8Array(156000); let n = 0, top = 200, bottom = 0, edge = false;
  for (let i = 0; i < m.length; i++) if (d[i * 4 + 3] > 90) { m[i] = 1; C.set(d.subarray(i * 4, i * 4 + 3), i * 3); n++; const y = (i / 260) | 0, q = i % 260; top = Math.min(top, y); bottom = Math.max(bottom, y); if (q < 2 || q > 257 || y < 2) edge = true; }
  return { m, C, n, top, bottom, edge };
}
const diff = (a, b) => { let u = 0, s = 0; for (let i = 0; i < a.length; i++) { u += a[i] | b[i]; s += a[i] & b[i]; } return 1 - s / u; };
// 兩個角色像不像：同一格都有畫、顏色也接近才算重疊
const unlike = (a, b) => { let u = 0, s = 0; for (let i = 0; i < a.m.length; i++) { u += a.m[i] | b.m[i]; if (a.m[i] & b.m[i] && Math.abs(a.C[i * 3] - b.C[i * 3]) + Math.abs(a.C[i * 3 + 1] - b.C[i * 3 + 1]) + Math.abs(a.C[i * 3 + 2] - b.C[i * 3 + 2]) < 70) s++; } return 1 - s / u; };
window.check = () => {
  const keys = Object.keys(NAMES), out = { missing: keys.filter((k) => !LOOK[k]), noWash: keys.filter((k) => !LOOK_WASH[k]), rows: [], close: [] };
  const M = {};
  for (const k of keys) {
    const [i, a, h] = ['idle', 'attack', 'hurt'].map((q) => mask(k, q)); M[k] = i.m && i;
    out.rows.push({ k, tall: 170 - i.top, foot: i.bottom - 170, edge: i.edge || a.edge || h.edge, moveA: diff(i.m, a.m), moveH: diff(i.m, h.m), same: diff(i.m, mask(k, 'idle').m) });
  }
  const plain = mask('plain', 'idle');
  keys.forEach((a, i) => { if (a !== 'quhun') { const d = unlike(M[a], plain); if (d < 0.2) out.close.push([a, '一般人形', d]); } keys.slice(i + 1).forEach((b) => { const d = unlike(M[a], M[b]); if (d < 0.2) out.close.push([a, b, d]); }); });
  return out;
};`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let bad = 0;
  const fail = (m) => { bad++; console.log('FAIL', m); };
  const errors = await withPage(SCRIPT, { width: 1400, height: 900 }, async (p) => {
    await p.evaluate(() => window.large()); await p.screenshot({ path: path.join(OUT, 'looks-large.png'), fullPage: true });
    await p.evaluate(() => window.game()); await p.screenshot({ path: path.join(OUT, 'looks-game.png'), fullPage: true });
    const r = await p.evaluate(() => window.check());
    if (r.missing.length) fail(`尚未繪製：${r.missing.map((k) => NAMES[k]).join('、')}`);
    if (r.noWash.length) fail(`尚未指定主色：${r.noWash.map((k) => NAMES[k]).join('、')}`);
    for (const x of r.rows) {
      const n = NAMES[x.k];
      if (x.edge) fail(`${n}：超出範圍（左右各 130、上方 170 單位以內）`);
      if (x.tall < 84 || x.tall > 140) fail(`${n}：身高 ${x.tall}，應在 84–140`);
      if (Math.abs(x.foot) > 6) fail(`${n}：腳底離地面 ${x.foot}`);
      if (x.moveA < 0.18 || x.moveH < 0.12) fail(`${n}：姿態變化太小（出招 ${x.moveA.toFixed(2)}、受擊 ${x.moveH.toFixed(2)}）`);
      if (x.same > 0) fail(`${n}：同樣參數兩次畫得不同`);
    }
    for (const [a, b, d] of r.close) fail(`${NAMES[a]} 與 ${NAMES[b] || b} 太像（差異 ${d.toFixed(2)}，至少 0.20）`);
  });
  errors.forEach((e) => fail(`程式錯誤 ${e}`));
  console.log(bad ? `未通過：${bad} 項` : `全部通過；截圖在 ${OUT}`);
  process.exitCode = bad ? 1 : 0;
})();
