// 生物與服裝總表（需要 playwright）：node tools/cast-sheet.cjs <輸出資料夾>
//   creatures.png 每種生物的待機、出招、受擊；people.png 各種身分與主角五個境界。自動檢查：每種都畫得出來、彼此不同。
const fs = require('node:fs');
const path = require('node:path');
const { withPage } = require('./_sheet.cjs');
const OUT = path.resolve(process.argv[2] || 'cast-sheets');
const SCRIPT = `
import { drawFigure, figureColors, POSES } from './gfx/figures.js';
import { SPECIES } from './gfx/creatures.js';
import { GUARD } from './gfx/moves.js';
import { skyPalette } from './gfx/palette.js';
const NAME = { rabbit: '灰毛兔', ape: '頑劣獼猴', cat: '赤牙虎', bear: '鐵背熊', fox: '赤尾妖狐', boar: '野山豬', ox: '荒牛', elephant: '蠻荒巨象', rodent: '靈田灰鼠', lizard: '天雷電蜥', turtle: '玄甲龜', toad: '月華玉蟾', kirin: '天庭玉麟', whale: '北冥虛鯨', fish: '海王血鯊', squid: '海王巨章', clam: '魁星島妖蚌', bat: '血翼蝠', crane: '月華霜鶴', phoenix: '天靈冰鳳雛', raptor: '落雲鐵鷹', crow: '寒鴉', centipede: '赤練蜈蚣', dragon: '火蛟王', spider: '魔焰魔蛛', scorpion: '寒驪冰蠍', crab: '潮穴巨蟹妖', moth: '忘川冥蝶', beetle: '鐵甲蟲', wolf: '青毛靈狼', snake: '竹林青竹蛇' };
const PEOPLE = ['散修茶寮掌櫃', '越國驛卒', '巡城仙衛', '大禪寺枯瘦老僧', '碧眼老道', '太靈藥童', '古渡水匪', '黑風島船夫', '萬魔宗魔修', '玄黑甲屍', '接引執事', '丹爐匠', '玄冥子', '韓紫漪', '雪蓮仙子', '張鐵', '李白遠', '冰魄仙子', '血骨魔君', '沈丹青'];
const P = { day: skyPalette({ shichen: 6, night: false, weather: 'clear' }, {}), night: skyPalette({ shichen: 0, night: true, weather: 'clear' }, {}) };
function cell(a, pose, o = {}) { const c = document.createElement('canvas'); c.width = o.w || 170; c.height = o.h || 170; const x = c.getContext('2d', { willReadFrequently: true }); const N = o.night ? P.night : P.day; const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, N.mid); g.addColorStop(1, N.low); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); drawFigure(x, a, { sync: true, loop: false, x: c.width / 2, y: c.height - 14, size: 118, pose, colors: figureColors(N, o.wash || '#8fb0c8', { hostile: a.hostile }), t: 900 }); return c; }
const ink = (a) => { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d', { willReadFrequently: true }); drawFigure(x, a, { sync: true, loop: false, x: 100, y: 180, size: 110, colors: figureColors(P.day, '#8fb0c8'), t: 900, shadow: false }); const d = x.getImageData(0, 0, 200, 200).data; let n = 0, s = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { n++; s = (s * 31 + i + (d[i - 3] >> 4) * 7 + (d[i - 1] >> 4)) % 1000003; } return [n, s]; };
const grid = (list, cols) => { const g = document.createElement('div'); g.style.cssText = 'display:grid;gap:4px;padding:4px;width:max-content;grid-template-columns:repeat(' + cols + ',max-content)'; for (const [n, ...cs] of list) { const d = document.createElement('div'); d.append(...cs); d.append(Object.assign(document.createElement('div'), { textContent: n })); g.append(d); } document.body.replaceChildren(g); };
window.creatures = () => { grid(SPECIES.map((s) => { const a = { shape: 'beast', name: NAME[s], hostile: true }; return [s + ' ' + NAME[s], cell(a, POSES.idle), cell(a, POSES.attack, { night: true })]; }), 6); return SPECIES.map((s) => [s, NAME[s], ...ink({ shape: 'beast', name: NAME[s] })]); };
window.people = () => { const f = (n) => /漪|仙子|女/.test(n); grid([...PEOPLE.map((n, i) => [n, cell({ shape: 'human', name: n, female: f(n), weapon: i % 3 ? null : 'sword' }, POSES.idle, { night: i % 2, w: 130 })]), ...[0, 1, 2, 3, 4].map((t) => ['主角・境界 ' + t, cell({ shape: 'human', kind: 'player', name: '主角', tier: t, weapon: 'sword' }, GUARD.sword, { w: 190, wash: '#6FB4E8' })])], 10); return PEOPLE.map((n) => [n, n, ...ink({ shape: 'human', name: n, female: f(n) })]); };`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let bad = 0;
  const errors = await withPage(SCRIPT, { width: 2120, height: 900 }, async (p) => {
    for (const k of ['creatures', 'people']) {
      const r = await p.evaluate((n) => window[n](), k);
      await p.screenshot({ path: path.join(OUT, `${k}.png`), fullPage: true });
      const seen = new Map();
      for (const [s, n, count, sum] of r) { if (count < 300) { bad++; console.log('FAIL', s, n, '幾乎空白', count); } if (seen.has(sum)) { bad++; console.log('FAIL', s, '與', seen.get(sum), '剪影相同'); } seen.set(sum, s); }
      console.log(k, r.length, '種');
    }
  });
  for (const e of errors) { bad++; console.log('FAIL 程式錯誤', e); }
  console.log(bad ? `未通過：${bad} 項` : `全部通過；截圖在 ${OUT}`);
  process.exitCode = bad ? 1 : 0;
})();
