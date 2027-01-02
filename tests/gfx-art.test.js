// 美術層：物種辨識、服裝、物品圖示的對應規則（不需瀏覽器）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, SPECIES_HEIGHT, speciesOf } from '../gfx/creatures.js';
import { outfitOf, tierOf } from '../gfx/wardrobe.js';
import { ICON_KINDS, iconOf } from '../gfx/items.js';
import { pickLights } from '../gfx/lights.js';
import { auraOf } from '../gfx/boss.js';
import { BEDS, mixOf } from '../gfx/sound.js';
import { attireOf } from '../gfx/attire.js';
import { GESTURES } from '../gfx/figures-xian.js';
import { MOODS } from '../gfx/face.js';
import { VISAGES } from '../gfx/visage.js';
import { createSettings } from '../gfx/settings.js';

test('名字說得出的生物畫成該物種，人與傀儡不套用', () => {
  for (const [name, shape, want] of [['山道灰毛兔', 'beast', 'rabbit'], ['山道頑劣獼猴', 'beast', 'ape'], ['赤牙虎', 'beast', 'cat'], ['玄甲龜', 'beast', 'turtle'], ['火蛟王', 'serpent', 'dragon'], ['赤練蜈蚣', 'serpent', 'centipede'], ['血翼蝠', 'bird', 'bat'], ['月華霜鶴', 'bird', 'crane'], ['寒驪冰蠍', 'insect', 'scorpion']]) assert.equal(speciesOf({ name, shape }), want, name);
  assert.equal(speciesOf({ name: '龍虎道人', shape: 'human' }), null);
  assert.equal(speciesOf({ name: '虎形傀儡', shape: 'golem' }), null);
  for (const s of SPECIES) assert.ok(SPECIES_HEIGHT[s] > 0.3 && SPECIES_HEIGHT[s] < 1.3, s);
});
test('服裝依身分決定，同名永遠同一身；主角依境界換裝', () => {
  assert.equal(outfitOf({ name: '散修茶寮掌櫃' }).role, 'merchant');
  assert.equal(outfitOf({ name: '越國驛卒' }).hat, 'helmet');
  assert.equal(outfitOf({ name: '大禪寺老僧' }).hat, 'bald');
  assert.deepEqual(outfitOf({ name: '張鐵' }), outfitOf({ name: '張鐵' }));
  assert.deepEqual([1, 230, 700, 1000, 2100].map(tierOf), [0, 1, 2, 3, 4]);
});
test('每件物品都有圖示', () => {
  for (const [n, s, c, want] of [['桃木劍', 'weapon', 'weapon', 'sword'], ['粗布麻衣', 'body', 'armor', 'robe'], ['回氣丹', '', 'pill', 'pill'], ['青布頭巾', 'head', 'armor', 'scarf'], ['無名之物', '', '', 'box']]) assert.equal(iconOf(n, s, c), want, n);
  for (const s of ['weapon', 'head', 'body', 'hands', 'feet', 'accessory', 'pill', 'book', 'token', 'mat', 'treasure', 'pet', '']) assert.ok(ICON_KINDS.includes(iconOf('某', s, '')), s);
});
test('光源：合併相鄰、只留最亮的幾處、忽略畫面外', () => {
  const l = (x, r = 40, a = 0.5) => ({ x, y: 80, r, color: '#ffcc88', a });
  assert.equal(pickLights([l(100), l(104), l(500)], 950, 200).length, 2);
  assert.equal(pickLights(Array.from({ length: 30 }, (_, i) => l(i * 60)), 1800, 200).length, 7);
  assert.equal(pickLights([l(-300), l(100, 2)], 950, 200).length, 0);
});
test('首領氣焰依名號取色；聲音預設關閉，每種地貌都有環境聲', () => {
  assert.equal(auraOf({ name: '冥河古屍' }), '#5fe0b0');
  assert.equal(auraOf({ name: '九元道祖' }), '#ffd27a');
  assert.match(auraOf({ name: '某' }), /^#/);
  assert.equal(createSettings({ getItem: () => null, setItem() {} }).get('sound'), false);
  for (const biome of ['mountain', 'sect', 'town', 'grove', 'water', 'cave', 'demon', 'altar', 'ice', 'steppe', 'void', 'volcano']) { const m = mixOf({ biome }, { weather: 'clear' }); assert.ok(Object.keys(m).length && Object.keys(m).every((k) => BEDS[k]), biome); }
  assert.ok(mixOf({ biome: 'grove' }, { weather: 'rain' }).rain > 0 && !mixOf({ biome: 'cave', indoor: true }, { weather: 'rain' }).rain);
});
test('每個人都有自己的神情與站姿，同行不會全部一樣', () => {
  const seen = new Set();
  for (const name of ['散修茶寮掌櫃', '越國驛卒', '大禪寺老僧', '碧眼老祖', '太靈藥童', '古渡水匪', '黑風島船夫', '萬魔宗魔修', '玄黑甲屍', '接引執事', '丹爐匠', '玄冥子', '雪蓮仙子', '張鐵', '李白遠', '沈丹青', '王青石', '趙無極']) { const A = attireOf({ name, shape: 'human' }); assert.ok(MOODS[A.mood] && GESTURES[A.gesture], name); seen.add(`${A.mood}|${A.gesture}`); }
  assert.ok(seen.size >= 10, `只有 ${seen.size} 種組合`);
  for (const look of ['hanli', 'nangongwan', 'quhun', 'yuancha', 'baohua']) { const A = attireOf({ name: look, look }); assert.ok(MOODS[A.mood] && GESTURES[A.gesture], look); }
  for (const tier of [0, 1, 2, 3, 4]) assert.ok(GESTURES[attireOf({ name: '主角', kind: 'player', tier }).gesture]);
});

test('影格庫滿了淘汰舊影格時，不銷毀還有人在用的那一張', async () => {
  // 假畫布：畫到已銷毀的圖就丟錯，與瀏覽器相同
  const ctxOf = () => new Proxy({ drawImage: (c) => { if (!c.width) throw new Error('image source is detached'); }, getTransform: () => ({ a: 5, b: 0, c: 0, d: 5 }), createLinearGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
  const canvas = (w, h) => ({ width: w, height: h, getContext: ctxOf }), had = globalThis.document;
  globalThis.document = { createElement: () => canvas(1, 1) };
  try {
    const { show, useAtelier, newBudget, boxOf } = await import('../gfx/finish.js');
    const jobs = [], worker = { postMessage: (m) => jobs.push(m), terminate() {} }, ctx = ctxOf(), L = { amb: '#fff', ambA: 0, side: 1 };
    const deliver = () => { for (const m of jobs.splice(0)) { const b = { width: Math.ceil(m.box.w * m.k), height: Math.ceil(m.box.h * m.k), close() { this.width = this.height = 0; } }; worker.onmessage({ data: { key: m.key, b } }); } };
    const draw = (who, n) => { newBudget(false); const pose = { step: 0, lean: 0, hop: 0, head: n }; show(ctx, L, { ref: who, who, id: who, dir: 1, box: boxOf(pose), pose, t: 0, loop: false, hq: true, job: {} }, () => {}); };
    useAtelier(worker);
    for (const n of [0, 1, 1]) { draw('舊識', n); deliver(); } // 最後一次用的是背景畫好的圖
    for (let n = 0; n < 90; n++) { draw('別人', n); deliver(); } // 塞滿影格庫
    draw('舊識', 2); // 回來時新姿態還沒畫好，先用舊的頂著
    assert.equal(jobs.length, 1);
  } finally { globalThis.document = had; }
});

test('臉有辨識度與原著考據：18 位要角一人一張臉，錯形與身分修正回歸測試', async () => {
  const { LOOKS } = await import('../core/content/looks.js');
  const { LOOK_ATTIRE } = await import('../gfx/attire-looks.js');
  const face = (a) => attireOf({ shape: 'human', ...a }).vis;
  assert.equal(LOOKS.length, 18);
  for (const look of LOOKS) {
    assert.ok(VISAGES[look], `VISAGES 缺 ${look}`);
    assert.equal(face({ name: look, look }).key, look);
    const A = attireOf({ name: look, look });
    assert.ok(MOODS[A.mood] && GESTURES[A.gesture], look);
  }
  assert.ok(!VISAGES.maliang.freckle && !VISAGES.maliang.smudge, '馬良不得有雀斑或灰痕');
  const hex = LOOK_ATTIRE.baohua.main.slice(1);
  const lum = 0.2126 * parseInt(hex.slice(0, 2), 16) + 0.7152 * parseInt(hex.slice(2, 4), 16) + 0.0722 * parseInt(hex.slice(4, 6), 16);
  assert.ok(lum > 200, `寶花素雅白裙亮度應 > 200，實得 ${lum.toFixed(1)}`);
  assert.equal(outfitOf({ name: '鍾衛娘' }).role, 'fairy');
  assert.equal(outfitOf({ name: '梵聖護壇魔像' }).role, 'demon');
  assert.notEqual(outfitOf({ name: '魚店主（五光雷獸偽大乘）' }).role, 'merchant');
  assert.equal(outfitOf({ name: '芝仙' }).role, 'child');
  assert.equal(speciesOf({ name: '木魁', shape: 'beast' }), 'tree');
  assert.equal(speciesOf({ name: '獅禽獸', shape: 'bird' }), 'raptor');
  assert.equal(speciesOf({ name: '獅禽獸', shape: 'beast' }), 'raptor');
  assert.equal(speciesOf({ name: '冥河骨舟', shape: 'beast' }), 'boneboat');
  for (const [name, kinds] of [['血骨魔君', ['demon', 'void']], ['血影魔尊', ['demon', 'void']], ['夜叉鬼將', ['demon']], ['陰冥渡口鬼卒', ['void']], ['玄黑甲屍', ['void']], ['官道運糧屍傀', ['dead']], ['妖林遊屍', ['dead']]]) assert.ok(kinds.includes(face({ name }).kind), `${name} ${face({ name }).kind}`);
  for (const name of ['衛青羽', '玄冥子', '善屍', '王青石', '鬼靈門死士']) assert.ok(['human', 'slit'].includes(face({ name }).kind), name);
  // 兩百個普通名字：五官組合幾乎不重複，同一個名字每次都一樣
  const sign = (v) => [v.key, v.fringe, v.nk, v.bk, v.whisk, v.hairdo, v.tone, Math.round(v.eh), Math.round(v.jaw / 3)].join();
  for (const female of [false, true]) { const seen = new Set(); for (let i = 0; i < 200; i++) seen.add(sign(face({ name: `${'趙錢孫李周吳鄭王馮陳'[i % 10]}${'青明玉遠山'[(i / 10 | 0) % 5]}${'石月川松'[i / 50 | 0]}`, female }))); assert.ok(seen.size >= 190, `${female ? '女' : '男'} ${seen.size}`); }
});
