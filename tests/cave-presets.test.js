// tests/cave-presets.test.js — 洞府四種對稱預設格局：開闢即選、一鍵易型、只收變動格位費用、拆換需確認、靈草保留。
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAVE_PRESETS, CAVE_FACILITIES, findCavePreset } from '../ext/daemons/cave-abode.js';
import { strip } from '../core/text.js';
import { makeWorld, createPlayer } from './_helpers.mjs';

test('洞府預設格局：四種格局皆在格網內、對稱、設施合法且各有主打', () => {
  assert.deepEqual(Object.keys(CAVE_PRESETS), ['array', 'garden', 'puppet', 'balanced']);
  const count = (pr, type) => pr.cells.filter((c) => c[2] === type).length;
  for (const pr of Object.values(CAVE_PRESETS)) {
    const keys = new Set();
    for (const [x, y, type] of pr.cells) {
      assert.ok(x >= 0 && x < 16 && y >= 0 && y < 16, `${pr.key} (${x},${y}) 在格網內`);
      assert.ok(CAVE_FACILITIES[type], `${pr.key} 設施 ${type} 合法`);
      keys.add(`${x},${y}`);
    }
    assert.equal(keys.size, pr.cells.length, `${pr.key} 沒有重疊格位`);
    // 幾何對稱：佔用格位以中心點對稱。
    for (const [x, y] of pr.cells) assert.ok(keys.has(`${15 - x},${15 - y}`), `${pr.key} (${x},${y}) 有中心對稱格`);
  }
  assert.ok(count(CAVE_PRESETS.array, 'array') >= 8, '靈脈聚靈府以聚靈大陣為主');
  assert.ok(count(CAVE_PRESETS.garden, 'garden') >= 8 && count(CAVE_PRESETS.garden, 'alchemy') >= 2, '百草丹廬以藥園丹房為主');
  assert.ok(count(CAVE_PRESETS.puppet, 'puppet') >= 4 && count(CAVE_PRESETS.puppet, 'ward') >= 6, '大衍傀儡府以傀儡室與禁制為主');
  for (const t of ['array', 'garden', 'alchemy', 'puppet', 'ward', 'path']) assert.ok(count(CAVE_PRESETS.balanced, t) >= 2, `四象均衡府含 ${t}`);
  assert.equal(findCavePreset('百草').key, 'garden');
  assert.equal(findCavePreset('四象均衡府').key, 'balanced');
});

test('洞府預設格局：cave open <格局> 開闢即套用、cave preset 易型收費與確認、靈草保留、無退費套利', async () => {
  const w = makeWorld({ seed: 43 });
  const cave = w.d.caveAbode;
  const { player: p, s, out } = await createPlayer(w, { id: 'cavepre', name: '厲飛雨', origin: '4' });
  const cmd = async (line) => { out.length = 0; await s.input(line); return strip(out.join('')); };
  p.gold = 200000;

  // 未開闢：快照列出四種格局與預估花費。
  const snap0 = cave.snapshot(p);
  assert.equal(snap0.presets.length, 4);
  assert.ok(snap0.presets.every((pr) => pr.cost > 0 && pr.removes === 0));

  // 開闢並直接套用百草丹廬：收取建造費、格網與靈藥園格位同步。
  const gold0 = p.gold;
  const expect = snap0.presets.find((pr) => pr.key === 'garden').cost;
  assert.match(cave.open(p, 'garden'), /洞府開闢[\s\S]*百草丹廬/);
  const c = cave.ensure(p);
  assert.equal(p.gold, gold0 - expect);
  assert.equal(cave.snapshot(p).preset, 'garden');
  const gardens = CAVE_PRESETS.garden.cells.filter((x) => x[2] === 'garden');
  assert.equal(c.plots.length, gardens.length);
  for (const [x, y, type] of CAVE_PRESETS.garden.cells) assert.equal(c.grid[y][x], type);

  // 種一株靈草；再次套用同格局 → 已是此格局。
  const [gx, gy] = gardens[0];
  assert.match(cave.plant(p, gx, gy), /種下/);
  assert.match(cave.applyPreset(p, 'garden'), /已是/);

  // 改套四象均衡府：會拆換既有設施 → 先預覽、需 yes。
  const preview = cave.applyPreset(p, 'balanced');
  assert.match(preview, /cave preset balanced yes/);
  assert.equal(cave.snapshot(p).preset, 'garden', '未確認不變動');
  const plan = cave.presetPlan(c, CAVE_PRESETS.balanced);
  const before = p.gold;
  assert.match(cave.applyPreset(p, 'balanced', true), /洞府易型/);
  assert.equal(p.gold, before - plan.net, '淨支出＝新建費－拆換退費');
  assert.equal(cave.snapshot(p).preset, 'balanced');

  // 換回百草丹廬，再拆光：總靈石不會比一開始多（無免費格局＋退費套利）。
  await cmd('cave preset garden yes');
  assert.equal(cave.snapshot(p).preset, 'garden');
  for (const [x, y] of CAVE_PRESETS.garden.cells) cave.remove(p, x, y);
  assert.ok(p.gold < gold0, '套用格局後拆光也拿不回超過投入的靈石');

  // 靈草保留：仍是靈藥園的格位，已種的靈草不因易型而消失。
  await cmd('cave preset garden');
  const plot = c.plots.find((pl) => pl.x === gx && pl.y === gy);
  plot.planted = true; plot.plantedPulse = 123456789; plot.stage = 0;
  cave.build(p, 'ward', 0, 0); // 自訂一格，與格局不同
  assert.equal(cave.snapshot(p).preset, null, '多一格即為自訂格局');
  cave.applyPreset(p, 'garden', true);
  const kept = c.plots.find((pl) => pl.x === gx && pl.y === gy);
  assert.equal(kept.planted, true);
  assert.equal(kept.plantedPulse, 123456789);

  // 靈石不足：拒絕且不動格網。
  p.gold = 10;
  const msg = cave.applyPreset(p, 'puppet', true);
  assert.match(msg, /需淨支出/);
  assert.equal(cave.snapshot(p).preset, 'garden');

  // 指令列：cave preset 無參數列出四種格局。
  const list = await cmd('cave preset');
  for (const pr of Object.values(CAVE_PRESETS)) assert.match(list, new RegExp(pr.name));
});
