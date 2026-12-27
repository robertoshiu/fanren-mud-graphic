// 線上版原畫層的純邏輯：目錄對得上世界、人物對應不亂代、素材齊全。畫面由 tests/browser/online.cjs 檢查。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAST, castOf, EFFECTS, SCENES } from '../online/catalog.js';
import { createWorld } from '../core/fanren-index.js';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../online/assets');
const has = (f) => fs.existsSync(path.join(DIR, f));

test('目錄裡的房間都存在於世界', async () => {
  const w = await createWorld({});
  for (const id of Object.keys(SCENES)) assert.ok(w.rooms.get(id), id);
});
test('每張場景、每個姿勢、每種特效的檔案都在', () => {
  for (const { art } of Object.values(SCENES)) for (const e of ['.webp', '.normal.webp', '.depth.webp']) assert.ok(has(`scenes/${art}${e}`), art + e);
  for (const [id, c] of Object.entries(CAST)) for (const p of Object.keys(c.poses)) for (const e of ['.webp', '.n.webp']) assert.ok(has(`cast/${id}.${p}${e}`), `${id}.${p}${e}`);
  for (const e of EFFECTS) assert.ok(JSON.parse(fs.readFileSync(path.join(DIR, `fx/${e}.json`), 'utf8')).efk, e);
});
test('人物對應：主角分男女，要角與沒畫過的生物不拿別人代替', () => {
  assert.equal(castOf({}, 'me'), 'hero');
  assert.equal(castOf({ female: true }, 'me'), 'hera');
  assert.equal(castOf({ look: 'quhun', shape: 'golem' }, '@1'), 'quhun');
  assert.equal(castOf({ look: 'nangongwan', shape: 'human', female: true }, '@1'), null);
  assert.equal(castOf({ name: '落日峰青毛狼', shape: 'beast' }, '@1'), 'wolf');
  assert.equal(castOf({ name: '青竹野犬', shape: 'beast' }, '@1'), 'dog');
  assert.equal(castOf({ name: '血線蛟', shape: 'serpent' }, '@1'), null);
  assert.equal(castOf({ name: '王絕楚', shape: 'human' }, '@1'), 'wang');
});
test('人物與場景素材不超過規格上限', () => {
  const kb = (d) => fs.readdirSync(path.join(DIR, d)).reduce((n, f) => n + fs.statSync(path.join(DIR, d, f)).size, 0) / 1024;
  assert.ok(kb('scenes') / new Set(Object.values(SCENES).map((s) => s.art)).size < 1229, '場景每張 1.2 MB');
  for (const id of Object.keys(CAST)) assert.ok(fs.readdirSync(path.join(DIR, 'cast')).filter((f) => f.startsWith(`${id}.`)).reduce((n, f) => n + fs.statSync(path.join(DIR, 'cast', f)).size, 0) < 1.5 * 1048576, id);
});
