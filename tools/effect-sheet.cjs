// 戰鬥特效總表與檢查（需要 playwright）：node tools/effect-sheet.cjs <輸出資料夾>
//   以正式的 battle.js 播放：九靈根大招、各類武功的招式、飛劍齊出，每列 6 格為同一招的時間序。
//   自動檢查：九靈根火花形狀各不同、飛劍有畫出來且多寡有別、粒子不超過上限、繪製時間、播完後畫面乾淨。
const fs = require('node:fs');
const path = require('node:path');
const { withPage } = require('./_sheet.cjs');
const OUT = path.resolve(process.argv[2] || 'effect-sheets');

const SCRIPT = `
import { createBattle } from './gfx/battle.js';
import { createSparks } from './gfx/particles.js';
import { SPARKS, sparkOf } from './gfx/effects.js';
import { drawFigure, figureColors } from './gfx/figures.js';
import { paintLandscape, MARGIN, GROUND } from './gfx/landscape.js';
const ELS = { metal: '金', wood: '木', water: '水', fire: '火', earth: '土', wind: '風', thunder: '雷', ice: '冰', dark: '暗' };
const CATS = { sword: ['劍', '純陽斬', '疾刺', '迴環'], blade: ['刀', '斷岳', '狂掃', '追魂'], whip: ['鞭', '雷龍', '纏絲'], staff: ['棍槍', '橫掃', '壓頂', '破陣槍'], unarmed: ['拳腳', '拳', '掌', '指', '爪', '腿'], spells: ['術法', '靈珠', '符', '印', '鈴', '雷', '矢', '飛刃', '風', '縛'] };
const W = 360, H = 200, SIZE = 90, AT = [130, 255, 330, 400, 480, 660];
const X = (r) => (r === 'me' ? W * 0.27 : W * 0.72), Y = () => H * (GROUND + 0.085);
function strip(ev, { night = false, limit = 120, dt = 10 } = {}) {
  const sparks = createSparks(() => limit);
  const b = createBattle({ settings: { flash: false, shake: false }, sparks });
  b.shapeOf = (r) => (r === 'me' ? 'human' : 'beast');
  const land = paintLandscape({ w: W, h: H, dpr: 1, scene: { biome: 'mountain', seed: 31, qi: 'thin' }, sky: { shichen: night ? 0 : 6, night, weather: 'clear' } });
  b.push({ fightId: 'x', seq: 0, foes: [{ ref: '@1', name: '狼', shape: 'beast', hostile: true, hp: 100 }], events: [{ t: 'start' }, { t: 'attack', from: 'me', to: '@1', result: 'hit', dmg: 88, left: 60, ...ev }] });
  const frames = []; const costs = []; let t = 0, max = 0, ink = 0, fan = 0;
  const c0 = document.createElement('canvas'); c0.width = W; c0.height = H; const x0 = c0.getContext('2d', { willReadFrequently: true });
  for (const at of AT) {
    while (t < at) { b.step(dt, X, Y, SIZE); sparks.step(dt); t += dt; }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    for (let i = 0; i < 3; i++) x.drawImage(land.layers[i], -MARGIN, 0, land.W, H);
    x.fillStyle = 'rgba(8,12,22,' + (0.2 + b.dim()) + ')'; x.fillRect(0, 0, W, H); // 與 stage.js 相同
    b.drawBanner(x, W, H); // 與 stage.js 相同：招名在人物後面
    for (const [ref, a, d] of [['me', { shape: 'human', weapon: b.unit('me').arm || 'sword' }, 1], ['@1', { shape: 'beast', hostile: true }, -1]]) { const s = b.stance(ref); drawFigure(x, a, { sync: true, loop: false, x: X(ref) + s.dx, y: Y(), size: SIZE, dir: d, pose: s.pose, colors: figureColors(land.P, d > 0 ? '#6FB4E8' : '#D98A6A', { hostile: a.hostile }) }); }
    const t0 = performance.now(); b.draw(x, X, Y, SIZE, W, H); sparks.draw(x); costs.push(performance.now() - t0);
    x0.clearRect(0, 0, W, H); const banner = b.banner, floats = b.floats.splice(0); b.banner = null; b.draw(x0, X, Y, SIZE, W, H); sparks.draw(x0); b.banner = banner; b.floats.push(...floats);
    const d = x0.getImageData(0, 0, W, H).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; ink = Math.max(ink, n); if (at === AT[1]) fan = n; // 飛劍在身後展開的那一格
    max = Math.max(max, sparks.count ?? 0); frames.push(c);
  }
  while (t < 4000) { b.step(16, X, Y, SIZE); sparks.step(16); t += 16; }
  // 取次大值：單次尖峰多半是瀏覽器回收記憶體；真實掉格由 tests/browser/play.cjs perf 檢查
  const worst = costs.sort((a, b) => a - b).at(-2);
  return { frames, worst, max, ink, fan, clean: !sparks.active && b.cuts.length === 0 };
}
const add = (name, r) => { const l = document.createElement('div'); l.textContent = name; l.style.cssText = 'padding:3px 6px'; const g = document.createElement('div'); g.style.cssText = 'display:flex;gap:3px;padding:0 4px'; g.append(...r.frames); document.body.append(l, g); };
window.elements = () => { strip({ cat: 'sword', el: 'fire', big: true, skill: '暖身' }); document.body.replaceChildren(); const out = {}; for (const [el, n] of Object.entries(ELS)) { const r = strip({ cat: 'sword', el, big: true, skill: n + '系試招' }, { limit: 600 }); add(n + '　' + el + '（火花：' + sparkOf(el) + '）', r); out[el] = { spark: sparkOf(el), known: !!SPARKS[sparkOf(el)], ink: r.ink, worst: r.worst, max: r.max, clean: r.clean }; } return out; };
window.cats = (night) => { document.body.replaceChildren(); const out = {}; for (const [cat, [n, ...skills]] of Object.entries(CATS)) for (const skill of skills) { const r = strip({ cat, el: null, skill }, { night }); add(n + '・' + skill, r); out[cat + skill] = { ink: r.ink, clean: r.clean }; } return out; };
window.swords = () => { document.body.replaceChildren(); const out = {}; for (const [n, el, night] of [[0, 'metal', false], [2, 'metal', false], [6, 'wood', false], [12, 'thunder', false], [12, 'thunder', true]]) { const r = strip({ cat: 'sword', el, big: true, skill: '大庚劍陣', ...(n ? { swords: n } : {}) }, { limit: 600, night }); add('飛劍 ' + n + ' 口' + (night ? '（夜）' : ''), r); out[n + (night ? 'n' : '')] = { ink: r.fan, worst: r.worst, max: r.max, clean: r.clean }; } return out; };`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let bad = 0;
  const fail = (m) => { bad++; console.log('FAIL', m); };
  const errors = await withPage(SCRIPT, { width: 2190, height: 900 }, async (p) => {
    const shot = (n) => p.screenshot({ path: path.join(OUT, n), fullPage: true });
    const el = await p.evaluate(() => window.elements()); await shot('elements.png');
    const day = await p.evaluate(() => window.cats(false)); await shot('weapons-day.png');
    const night = await p.evaluate(() => window.cats(true)); await shot('weapons-night.png');
    const sw = await p.evaluate(() => window.swords()); await shot('swords.png');
    const by = {};
    for (const [k, r] of Object.entries(el)) { (by[r.spark] ||= []).push(k); if (!r.known) fail(`${k}：火花 ${r.spark} 沒有定義`); }
    for (const [s, ks] of Object.entries(by)) if (ks.length > 1) fail(`火花形狀重複（${s}）：${ks.join('、')}`);
    if (!(sw['2'].ink > sw['0'].ink * 1.05 && sw['6'].ink > sw['2'].ink * 1.1 && sw['12'].ink > sw['6'].ink * 1.1)) fail(`飛劍多寡看不出差別（0／2／6／12 口：${[0, 2, 6, 12].map((n) => sw[n].ink).join('／')}）`);
    for (const [k, r] of [...Object.entries(el), ...Object.entries(sw)]) { if (r.worst > 6) fail(`${k}：單格繪製 ${r.worst.toFixed(1)}ms，超過 6ms`); if (r.max > 600) fail(`${k}：粒子 ${r.max}`); }
    for (const [k, r] of [...Object.entries(el), ...Object.entries(sw), ...Object.entries(day), ...Object.entries(night)]) if (!r.clean) fail(`${k}：播完仍有殘留`);
    console.log('飛劍覆蓋像素 0／2／6／12 口：', [0, 2, 6, 12].map((n) => sw[n].ink).join('／'), '；最久單格', Math.max(...Object.values(el).map((r) => r.worst), ...Object.values(sw).map((r) => r.worst)).toFixed(1), 'ms');
  });
  errors.forEach((e) => fail(`程式錯誤 ${e}`));
  console.log(bad ? `未通過：${bad} 項` : `全部通過；截圖在 ${OUT}`);
  process.exitCode = bad ? 1 : 0;
})();
