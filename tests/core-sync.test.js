// 引擎來源與擴充：core/ 必須原樣來自文字版；洞府、煉寶爐隨存檔保留；文字版存檔可無損匯入。
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkCore } from '../tools/sync-core.mjs';
import { makeWorld, createPlayer } from './_helpers.mjs';
import { Player } from '../core/entity.js';
import { SAVE_SCHEMA } from '../core/save-schema.js';
import { importFanrenMudSave } from '../web/save-transfer.js';

test('core/ 與記錄的文字版提交一致，沒有本地修改或外加檔案', () => {
  const r = checkCore();
  assert.deepEqual(r.problems, []);
  assert.match(r.commit, /^[0-9a-f]{40}$/);
});

test('世界為 v141 的 1115 房；擴充 daemon 與指令已掛上', () => {
  const w = makeWorld();
  assert.equal(w.rooms.size, 1115);
  assert.deepEqual(w.validate(), []);
  for (const c of ['cave', 'furnace', 'pocket', 'mask']) assert.ok(w.cmds.get(c), c);
});

test('洞府與煉寶爐寫入存檔；重開後離線收益照常結算，舊的拍數時間戳不會一次補滿', async () => {
  const w = makeWorld();
  const { player: p } = await createPlayer(w, { id: 'cavesave', name: '韓天尊', origin: '4' });
  p.gold = 1e6;
  w.d.caveAbode.open(p);
  w.d.caveAbode.build(p, 'array', 1, 1);
  w.d.furnace.open(p);
  const data = JSON.parse(JSON.stringify(p.toJSON()));
  assert.equal(data.schemaVersion, SAVE_SCHEMA);
  const w2 = makeWorld();
  const q = Player.fromJSON(w2, data);
  assert.equal(q.furnace.opened, true);
  w2.skip(60);
  assert.equal(w2.d.caveAbode.settle(q, true).minutes, 60);
  q.cave.settledPulses = 1234; // v129 以前記的是開機後拍數
  assert.equal(w2.d.caveAbode.settle(q, true), null);
});

test('文字版存檔匯入：背包、功法、任務、隨身空間完整保留', async () => {
  const w = makeWorld();
  const { player: p } = await createPlayer(w, { id: 'textsave', name: '韓立', origin: '1' });
  p.level = 120; p.gold = 777; p.skills.sword = 66;
  p.pocket = { opened: true, returnRoom: p.room().id };
  const rec = JSON.parse(JSON.stringify(p.toJSON()));
  const r = importFanrenMudSave(rec);
  assert.equal(r.ok, true);
  const q = Player.fromJSON(makeWorld(), JSON.parse(r.entries['fanren-gfx:p:textsave']));
  const back = JSON.parse(JSON.stringify(q.toJSON()));
  for (const k of ['name', 'level', 'gold', 'skills', 'inventory', 'quests', 'pocket', 'partner', 'location']) {
    if (k !== 'location') assert.deepEqual(back[k], rec[k], k);
  }
  assert.equal(q.savedLocation, rec.location);
});
