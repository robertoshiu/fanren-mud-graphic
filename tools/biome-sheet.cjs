// 地貌截圖總表與檢查（需要 playwright）：node tools/biome-sheet.cjs <輸出資料夾> [地貌,地貌…]
//   每種地貌一張：日夜 × 6 天氣共 12 格，另附 5 種地標、不同房號的變化。用正式的繪圖程式與人物，不另外畫。
//   自動檢查：不是空白、人物看得清楚（剪影與背景有明暗差）、同房重畫完全相同、不同地貌不得相同、繪製時間。
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(process.argv[2] || 'biome-sheets');
const ALL = ['sect', 'town', 'water', 'cave', 'grove', 'demon', 'altar', 'mountain', 'ice', 'steppe', 'void', 'volcano'];
const PICK = process.argv[3] ? process.argv[3].split(',') : ALL;

const PAGE = `<!DOCTYPE html><meta charset="utf-8"><body style="margin:0;background:#223;color:#fff;font:13px sans-serif"><script type="module">
import { paintLandscape, MARGIN, GROUND } from './gfx/landscape.js';
import { BIOMES, FEATURES } from './gfx/biomes.js';
import { drawFigure, figureColors } from './gfx/figures.js';
import { createWeather } from './gfx/particles.js';
const W = 470, H = 200;
const WEATHER = ['clear', 'clouds', 'breeze', 'rain', 'thunder', 'mist'];
const TONE = { demon: 'blood', ice: 'ice', volcano: 'fire' };
function cell(scene, sky, figures = true) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  const t0 = performance.now();
  const land = paintLandscape({ w: W, h: H, dpr: 1, scene, sky });
  const ms = performance.now() - t0;
  for (let i = 0; i < 3; i++) x.drawImage(land.layers[i], -MARGIN, 0, land.W, H);
  const y = H * (GROUND + 0.085);
  const before = x.getImageData(0, 0, W, H).data;
  if (figures) {
    drawFigure(x, { shape: 'human', weapon: 'sword' }, { sync: true, loop: false, x: W * 0.36, y, size: 96, colors: figureColors(land.P, '#6FB4E8') });
    drawFigure(x, { shape: 'beast' }, { sync: true, loop: false, x: W * 0.66, y, size: 96, dir: -1, colors: figureColors(land.P, '#D98A6A', { hostile: true }) });
  }
  // 剪影覆蓋處與原背景的平均明暗差
  const after = x.getImageData(0, 0, W, H).data;
  const lum = (d, i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  let n = 0, diff = 0;
  for (let i = 0; i < after.length; i += 4) { const a = lum(after, i), b = lum(before, i); if (Math.abs(a - b) > 4) { n++; diff += Math.abs(a - b); } }
  const wx = createWeather(); wx.setup(W, H, sky, scene, 1); wx.draw(x, land.P, scene);
  x.drawImage(land.layers[3], -MARGIN, 0, land.W, H);
  const d = x.getImageData(0, 0, W, H).data; const set = new Set(); let hash = 0;
  for (let i = 0; i < before.length; i += 52) { set.add((before[i] >> 3 << 10) | (before[i + 1] >> 3 << 5) | (before[i + 2] >> 3)); hash = (Math.imul(hash, 31) + before[i] * 7 + before[i + 1] * 3 + before[i + 2]) | 0; }
  return { c, ms, colors: set.size, hash, contrast: n ? diff / n : 0 };
}
const label = (t) => { const d = document.createElement('div'); d.textContent = t; d.style.cssText = 'grid-column:1/-1;padding:4px 6px'; return d; };
window.sheet = (biome) => {
  document.body.replaceChildren();
  const g = document.createElement('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(3,470px);gap:4px;width:max-content;padding:4px';
  document.body.append(g);
  const rows = [];
  const scene = (o = {}) => ({ biome, feature: null, indoor: biome === 'cave', qi: 'thin', tone: TONE[biome] || null, seed: 101, ...o });
  for (const night of [false, true]) {
    g.append(label(biome + (night ? '　夜' : '　日') + '：' + WEATHER.join('、')));
    for (const weather of WEATHER) { const r = cell(scene(), { shichen: night ? 0 : 6, night, weather, lingchao: false }); g.append(r.c); rows.push({ night, weather, ms: r.ms, colors: r.colors, hash: r.hash, contrast: r.contrast }); }
  }
  g.append(label('同一地貌、不同房號（應各有差異）'));
  const seeds = [202, 303, 404].map((seed) => { const r = cell(scene({ seed }), { shichen: 9, night: false, weather: 'clear' }); g.append(r.c); return r.hash; });
  g.append(label('地標：' + Object.keys(FEATURES).join('、')));
  const marks = {};
  const base = cell(scene({ seed: 505 }), { shichen: 5, night: false, weather: 'clear' }, false).hash;
  for (const f of Object.keys(FEATURES)) { const r = cell(scene({ seed: 505, feature: f }), { shichen: 5, night: false, weather: 'clear' }); g.append(r.c); marks[f] = r.hash !== base; }
  const again = cell(scene(), { shichen: 6, night: false, weather: 'clear' }).hash === rows[0].hash;
  return { biome, own: !!BIOMES[biome], rows, seeds, marks, again, features: Object.keys(FEATURES) };
};
window.ready = true;
</script>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end(PAGE); }
    if (!f.startsWith(path.join(ROOT, 'gfx')) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', 'text/javascript');
    return r.end(fs.readFileSync(f));
  });
  await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
  const b = await chromium.launch();
  let bad = 0;
  const fail = (m) => { bad++; console.log('FAIL', m); };
  try {
    const p = await b.newPage({ viewport: { width: 1430, height: 1000 } });
    p.on('pageerror', (e) => fail(`程式錯誤 ${e.message}`));
    await p.goto(`http://127.0.0.1:${server.address().port}/`);
    await p.waitForFunction(() => window.ready);
    const seen = new Map();
    for (const biome of PICK) {
      const r = await p.evaluate((x) => window.sheet(x), biome);
      await p.screenshot({ path: path.join(OUT, `${biome}.png`), fullPage: true });
      const before = bad;
      if (!r.own) fail(`${biome}：尚未繪製，仍借用其他地貌`);
      for (const c of r.rows) {
        const at = `${biome} ${c.night ? '夜' : '日'} ${c.weather}`;
        if (c.colors < 24) fail(`${at}：近乎空白（${c.colors} 色）`);
        if (c.contrast < (c.night ? 11 : 22)) fail(`${at}：人物看不清楚（明暗差 ${c.contrast.toFixed(1)}）`);
      }
      if (!r.again) fail(`${biome}：同一間房兩次畫得不同`);
      if (new Set(r.seeds).size < r.seeds.length) fail(`${biome}：不同房號畫得相同`);
      const dup = seen.get(r.rows[0].hash);
      if (dup) fail(`${biome}：與 ${dup} 畫面相同`);
      seen.set(r.rows[0].hash, biome);
      const ms = r.rows.map((x) => x.ms).sort((x, y) => x - y);
      if (ms.at(-2) > 150) fail(`${biome}：繪製過慢 ${ms.at(-2).toFixed(0)}ms`);
      const lo = (n) => Math.min(...r.rows.filter((x) => x.night === n).map((x) => x.contrast)).toFixed(0);
      console.log(bad === before ? 'PASS' : '    ', biome, `繪製 ${ms[6].toFixed(0)}ms，人物明暗差 日 ${lo(false)}／夜 ${lo(true)}`);
      if (biome === PICK[0]) { const need = ['gate', 'hall', 'market', 'cave', 'tree', 'altar', 'boat', 'tower', 'bridge', 'peak', 'tent'].filter((f) => !r.features.includes(f)); if (need.length) fail(`地標尚未繪製：${need.join('、')}`); }
      for (const [f, ok] of Object.entries(r.marks)) if (!ok) fail(`${biome}：地標 ${f} 沒有畫出來`);
    }
  } finally { await b.close(); server.close(); }
  console.log(bad ? `未通過：${bad} 項` : `全部通過；截圖在 ${OUT}`);
  process.exitCode = bad ? 1 : 0;
})();
