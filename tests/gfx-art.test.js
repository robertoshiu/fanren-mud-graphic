// 美術層：物種辨識、服裝、物品圖示的對應規則（不需瀏覽器）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPECIES, SPECIES_HEIGHT, speciesOf } from '../gfx/creatures.js';
import { outfitOf, tierOf } from '../gfx/wardrobe.js';
import { ICON_KINDS, iconOf } from '../gfx/items.js';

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
