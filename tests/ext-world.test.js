// 引擎加上圖形版擴充後的整合：四種出身、飛昇玉簡、角色重置、境界表。
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_REALMS } from '../core/fanren-realms.js';
import { realmIndexOfLevel, threeRealmByIndex, UNIFIED_THREE_REALMS } from '../ext/realms.js';
import { createPlayer, enterOriginPrompt, makeWorld } from './_helpers.mjs';

// 找一處可開闢定點洞府的野外格。
function wildRoomFor(w, p, prefix) {
  return [...w.rooms.values()].find((r) => r.zone.startsWith(prefix) && w.d.cave.canEstablishHere(p, r).ok);
}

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
    assert.ok(scene.near.length <= 8 && scene.near.every((n) => n.id && n.name && n.biome && n.seed), `${id} 隔壁房`);
    assert.equal(w.d.ui.build(player, 'cave').established, false);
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
  w.d.move.teleport(p, wildRoomFor(w, p, 'w-xianjie-'));
  assert.equal(w.d.cave.establish(p).ok, true);
  const gateId = w.d.cave.roomId(p.id, 'gate');
  w.d.furnace.open(p);
  assert.ok(p.toJSON().cave.list?.length > 0 && p.toJSON().furnace.opened, '前提：兩者都已開啟並會存檔');
  await s.input('reset');
  await s.input('reset confirm renjie');
  assert.equal(s.player.id, 'resetme');
  assert.equal(s.player.name, '南宮婉');
  assert.equal(s.player.settings.brief, true);
  assert.equal(w.d.leveling.levelOf(s.player), 1);
  assert.equal(w.d.ui.build(s.player, 'cave').established, false);
  assert.equal(w.room(gateId), null, '重置一併拆除洞府房間');
  assert.equal(w.extraPanels.furnace(s.player).opened, false);
  const saved = s.player.toJSON();
  assert.ok(!(saved.cave?.list?.length) && !saved.furnace?.opened);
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

test('法寶閣與星圖：代號都存在、模型齊全、取得判定正確、板塊對應引擎', async () => {
  const { GALLERY, galleryOf, atlasOf } = await import('../ext/daemons/showcase.js');
  const { TREASURES } = await import('../gfx/gl/treasures.js');
  const { shortName } = await import('../gfx/showcase.js');
  const w = makeWorld({ seed: 8 });
  assert.deepEqual(GALLERY.map((g) => g.id).sort(), Object.keys(TREASURES).sort());
  for (const g of GALLERY) for (const id of g.items) assert.ok(w.protos.has(id), `${g.name} 的 ${id} 不存在`);
  const { player: p } = await createPlayer(w, { id: 'relics', name: '韓立', origin: '1' });
  const owned = () => galleryOf(w, p).items.filter((x) => x.owned).map((x) => x.id);
  assert.deepEqual(owned(), ['zhangtian-ping']);
  w.clone('renjie/baling-chi').moveTo(p);
  assert.ok(owned().includes('baling-chi'));
  assert.ok(galleryOf(w, p).items.every((x) => x.desc));
  const before = JSON.stringify(p.toJSON());
  const a = atlasOf(w, p);
  assert.equal(a.here, 'w-renjie-jingzhou');
  assert.deepEqual(a.planes.map((x) => x.blocks.length), [13, 14, 16]);
  for (const x of a.planes) { const n = x.blocks.map(shortName); assert.equal(new Set(n).size, n.length, `${x.plane} 地名重複`); for (const b of x.blocks) assert.ok(w.zones.has(b.id) && b.entry); }
  assert.equal(JSON.stringify(p.toJSON()), before, '取資料不得改動角色');
});

test('程序化模型：頂點有限、法線為單位長度、數量合理', async () => {
  const { TREASURES } = await import('../gfx/gl/treasures.js');
  const { seated, standing } = await import('../gfx/gl/rites.js');
  const check = (name, v) => {
    assert.equal(v.length % 30, 0, `${name} 不是完整三角形`);
    assert.ok(v.length / 10 < 60000, `${name} 頂點過多 ${v.length / 10}`);
    for (let i = 0; i < v.length; i += 10) {
      for (let k = 0; k < 10; k++) assert.ok(Number.isFinite(v[i + k]), `${name} 頂點不是數字`);
      const n = Math.hypot(v[i + 3], v[i + 4], v[i + 5]);
      assert.ok(Math.abs(n - 1) < 0.01 || n === 0, `${name} 法線 ${n}`);
    }
  };
  for (const [id, t] of Object.entries(TREASURES)) for (const p of t.build()) check(id, p.g);
  check('盤坐', seated({})); check('盤坐女', seated({ female: true })); check('站立', standing({}));
});
