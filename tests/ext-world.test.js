// 引擎加上圖形版擴充後的整合：四種出身、飛昇玉簡、角色重置、境界表。
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_REALMS } from '../core/fanren-realms.js';
import { realmIndexOfLevel, threeRealmByIndex, UNIFIED_THREE_REALMS } from '../ext/realms.js';
import { createPlayer, enterOriginPrompt, makeWorld } from './_helpers.mjs';

test('四種出身：等級、位面正確，且都拿得到場景資料與擴充分頁', async () => {
  const w = makeWorld({ seed: 33 });
  const list = [['orga', '1', 'renjie', 1, 0], ['orgb', '2', 'lingjie', 987, 5], ['orgc', '3', 'lingjie', 1, 0], ['orgd', '4', 'xianjie', 2027, 9]];
  for (const [id, origin, plane, level, realm] of list) {
    const { player } = await createPlayer(w, { id, name: `修${'甲乙丙丁'[origin - 1]}`, origin });
    assert.equal(w.d.leveling.levelOf(player), level, id);
    assert.equal(realmIndexOfLevel(level), realm);
    assert.match(player.room().zone, new RegExp(`^w-${plane}-`));
    const scene = w.d.view.scene(player, player.room());
    assert.ok(scene.biome && scene.qi && Array.isArray(scene.actors), id);
    assert.equal(w.extraPanels.cave(player).unlocked, false);
    assert.equal(w.extraPanels.furnace(player).opened, false);
  }
});

test('飛昇玉簡：竄改的玉簡不建立角色，合法玉簡落地靈界，不能重複匯入', async () => {
  const w = makeWorld({ seed: 21 });
  const { player: p1 } = await createPlayer(w, { id: 'jadeexp', name: '韓跑跑', origin: '1' });
  w.d.fanren.setLevel(p1, 1000);
  p1.quests.linesDone = [...(p1.quests.linesDone || []), 'w-fanren-feisheng'];
  const jade = w.d.fanren.exportJade(p1);
  assert.equal(w.d.fanren.verifyJade(jade).ok, true);
  const bad = JSON.parse(jade);
  bad.payload.level = 999;

  const { s } = await enterOriginPrompt(w, { id: 'jadeimp', name: '厲飛雨' });
  await s.input('import');
  await s.input(JSON.stringify(bad));
  assert.equal(s.state, 'ascend-import');
  assert.equal(s.player, null);
  await s.input(jade);
  assert.equal(s.state, 'playing');
  assert.equal(w.d.leveling.levelOf(s.player), 1000);
  assert.match(s.player.room().zone, /^w-lingjie-/);
  assert.equal(w.d.lingjie.importJade(s.player, jade, { teleport: true }).ok, false);
});

test('角色重置：保留帳號，等級、洞府、煉寶爐全部清空，存檔也一致', async () => {
  const w = makeWorld({ seed: 5 });
  const { s, player: p } = await createPlayer(w, { id: 'resetme', name: '南宮婉', origin: '4' });
  p.gold = 1e6; p.neili = 50000;
  p.settings.brief = true;
  w.d.caveAbode.open(p);
  w.d.furnace.open(p);
  assert.ok(p.toJSON().cave.unlocked && p.toJSON().furnace.opened, '前提：兩者都已開啟並會存檔');
  await s.input('reset');
  await s.input('reset confirm renjie');
  assert.equal(s.player.id, 'resetme');
  assert.equal(s.player.name, '南宮婉');
  assert.equal(s.player.settings.brief, true);
  assert.equal(w.d.leveling.levelOf(s.player), 1);
  assert.equal(w.extraPanels.cave(s.player).unlocked, false);
  assert.equal(w.extraPanels.furnace(s.player).opened, false);
  const saved = s.player.toJSON();
  assert.ok(!saved.cave?.unlocked && !saved.furnace?.opened);
});

test('14 階境界表：與引擎一致、區間連續、邊界等級對應正確', () => {
  assert.deepEqual(UNIFIED_THREE_REALMS.map((r) => r.name), ['凡人', '練氣', '築基', '結丹', '元嬰', '化神', '煉虛', '合體', '大乘', '真仙', '金仙', '太乙', '大羅', '道祖']);
  assert.deepEqual(UNIFIED_THREE_REALMS.map((r) => r.min), [1, 20, 230, 459, 666, 987, 1111, 1369, 1688, 2027, 2345, 2789, 3456, 4321]);
  assert.ok(ALL_REALMS.length > 0);
  UNIFIED_THREE_REALMS.forEach((r, i) => {
    assert.equal(realmIndexOfLevel(r.min), i);
    assert.equal(threeRealmByIndex(i).name, r.name);
    if (i) { assert.equal(r.min, UNIFIED_THREE_REALMS[i - 1].max + 1); assert.equal(realmIndexOfLevel(r.min - 1), i - 1); }
  });
});
