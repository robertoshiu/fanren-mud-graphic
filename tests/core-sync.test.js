// 引擎來源與擴充：core/ 必須原樣來自文字版；定點洞府、煉寶爐隨存檔保留；文字版存檔可無損匯入。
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

test('定點洞府與煉寶爐寫入存檔；重開後洞府房間重建、秘徑掛回原野外格', async () => {
  const w = makeWorld();
  const { player: p } = await createPlayer(w, { id: 'cavesave', name: '韓天尊', origin: '4' });
  p.gold = 1e6;
  const wild = [...w.rooms.values()].find((r) => r.zone.startsWith('w-xianjie-') && w.d.cave.canEstablishHere(p, r).ok);
  w.d.move.teleport(p, wild);
  const res = w.d.cave.establish(p, '天尊洞府');
  assert.equal(res.ok, true, res.msg);
  assert.equal(w.d.cave.resolveCave(p).tier, 3, '仙界開闢三階 10 房');
  w.d.furnace.open(p);
  const data = JSON.parse(JSON.stringify(p.toJSON()));
  assert.equal(data.schemaVersion, SAVE_SCHEMA);
  assert.equal(data.cave.list.length, 1);
  const w2 = makeWorld();
  const q = Player.fromJSON(w2, data);
  assert.equal(q.furnace.opened, true);
  w2.d.cave.onLogin(q);
  assert.equal(w2.room(wild.id).caveExits[res.dir], res.gateId);
  assert.ok(w2.room(res.gateId));
  assert.equal(w2.d.ui.build(q, 'cave').roomCount, 10);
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
