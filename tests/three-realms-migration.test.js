// tests/three-realms-migration.test.js — fanren-mud 舊存檔／飛昇玉簡無損匯入、14 階境界同步、原有存檔封裝與原地 reset。
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GFX_PREFIX, GFX_APP, exportSave, verifyEnvelope, importSaveInto, applyEntriesAtomic,
  importFanrenMudSave, normalizePlayerRecord, resetCharacterInPlace, inspectAscendJade,
  fnv1a, stableStringify,
} from '../web/save-transfer.js';
import { realmIndexOfLevel, UNIFIED_THREE_REALMS } from '../core/fanren-realms.js';
import { buildPackets } from '../gfx/bridge.js';
import { makeWorld, createPlayer, enterOriginPrompt } from './_helpers.mjs';

function mapStore(initial = {}) {
  const m = new Map(Object.entries(initial));
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    dump: () => Object.fromEntries(m),
  };
}

test('fanren-gfx 封裝：checksum 校驗、命名空間匯入、竄改與壞檔原子回滾', () => {
  const src = mapStore({
    'fanren-gfx:p:abcde': JSON.stringify({ id: 'abcde', name: '韓跑跑', level: 12 }),
    'fanren-gfx:state': JSON.stringify({ epoch: 1 }),
    'other-app:key': 'keep',
  });
  const env = exportSave(src);
  assert.equal(env.app, GFX_APP);
  assert.equal(env.kind, 'single-player-save');
  const v = verifyEnvelope(env);
  assert.equal(v.ok, true);

  // 竄改封裝內容 → checksum 失敗
  const tampered = JSON.parse(JSON.stringify(env));
  tampered.payload.entries['fanren-gfx:p:abcde'] = JSON.stringify({ id: 'abcde', name: '韓跑跑', level: 999 });
  assert.equal(verifyEnvelope(tampered).ok, false);

  // 匯入新命名空間（不同 prefix），互不覆寫
  const dst = mapStore();
  const res = importSaveInto(dst, env, { prefix: 'fanren-gfx:copy:' });
  assert.equal(res.ok, true);
  assert.equal(dst.getItem('fanren-gfx:copy:p:abcde'), env.payload.entries['fanren-gfx:p:abcde']);
  assert.equal(dst.getItem('other-app:key'), null);

  // 原子回滾：任一值不是合法 JSON → 全部不寫入並保留原值
  const guard = mapStore({ 'fanren-gfx:p:keep': JSON.stringify({ id: 'keep', level: 3 }) });
  const bad = applyEntriesAtomic(guard, {
    'fanren-gfx:p:keep': JSON.stringify({ id: 'keep', level: 99 }),
    'fanren-gfx:p:broken': 'not-json',
  });
  assert.equal(bad.ok, false);
  assert.deepEqual(JSON.parse(guard.getItem('fanren-gfx:p:keep')), { id: 'keep', level: 3 });
  assert.equal(guard.getItem('fanren-gfx:p:broken'), null);
});

test('fanren-mud v122 舊存檔無損匯入：補齊 14 階境界欄位、未知欄位保留、原命名空間不動', () => {
  const legacy = {
    id: 'oldmud', name: '韓跑跑', level: 1000, exp: 777, gold: 4321, bank: 12, realmMode: 'lingjie',
    attrs: {}, skills: { force: 900, sword: 850 }, customMarker: { keep: true },
    quests: { linesDone: ['w-fanren-feisheng'] }, inventory: [{ id: 'sword-1' }], fanren: { bottle: { liquid: 33 } },
  };
  const payload = {
    prefix: 'fanren-mud:',
    entries: {
      'fanren-mud:p:oldmud': JSON.stringify(legacy),
      'fanren-mud:state': JSON.stringify({ epoch: 123, claims: {}, top: {} }),
      'fanren-mud:last': 'oldmud',
    },
  };
  const env = { app: 'fanren-mud', kind: 'single-player-save', payload, checksum: fnv1a(stableStringify(payload)) };
  const imp = importFanrenMudSave(env, { targetPrefix: GFX_PREFIX, prefix: GFX_PREFIX });
  assert.equal(imp.ok, true, imp.error);
  assert.deepEqual(imp.players, ['oldmud']);
  assert.ok(imp.entries[`${GFX_PREFIX}p:oldmud`]);
  assert.ok(imp.entries['fanren-gfx:state']);

  // 套用至同一命名空間儲存：原 fanren-mud: 鍵不被改寫（獨立命名空間）
  const store = mapStore({ 'fanren-mud:p:oldmud': JSON.stringify({ id: 'oldmud', level: 5 }) });
  const applied = applyEntriesAtomic(store, imp.entries);
  assert.equal(applied.ok, true);
  assert.deepEqual(JSON.parse(store.getItem('fanren-mud:p:oldmud')), { id: 'oldmud', level: 5 });
  const rec = JSON.parse(store.getItem(`${GFX_PREFIX}p:oldmud`));
  assert.equal(rec.id, 'oldmud');
  assert.equal(rec.name, '韓跑跑');
  assert.equal(rec.level, 1000);
  assert.equal(rec.realm, 5, 'L1000 應落於統一境界索引 5（化神）');
  assert.equal(rec.fanren.unifiedRealmName, UNIFIED_THREE_REALMS[5].name);
  assert.equal(rec.fanren.migratedFrom, 'fanren-mud');
  assert.equal(rec.fanren.bottle.liquid, 33, '既有 fanren 狀態不得遺失');
  assert.deepEqual(rec.customMarker, { keep: true }, '未知欄位必須無損保留');
  assert.equal(rec.attrs.str, 20, '缺漏屬性補預設值');
  assert.ok(Array.isArray(rec.inventory) && rec.inventory[0].id === 'sword-1');
  assert.equal(rec.quests.linesDone[0], 'w-fanren-feisheng');
  const state = JSON.parse(store.getItem(`${GFX_PREFIX}state`));
  assert.equal(state.epoch, 123);

  // 封裝 checksum 被竄改 → 匯入失敗（不落地）
  const badEnv = JSON.parse(JSON.stringify(env));
  badEnv.checksum = '00000000';
  const bad = importFanrenMudSave(badEnv);
  assert.equal(bad.ok, false);
  assert.match(bad.error, /checksum/);

  // 單一角色存檔與雜訊容錯
  const single = importFanrenMudSave(legacy);
  assert.equal(single.ok, true);
  assert.equal(normalizePlayerRecord({ id: 'zzztop', name: 'x', level: 230, attrs: {}, skills: {} }).realm, 2);
  assert.equal(importFanrenMudSave('{"foo":1}').ok, false);
  assert.equal(importFanrenMudSave('not-json').ok, false);
});

test('原地重置（reset）：保留帳號 ID／角色名／密碼雜湊／偏好與存檔槽，重置修為門派裝備任務', () => {
  const store = mapStore();
  const rec = {
    id: 'resetme', name: '南宮婉', pwHash: 'plain$secret', created: 111, aliases: { a: 1 }, accounts: ['x'],
    settings: { brief: true, theme: 'ink' }, level: 900, realm: 5, exp: 123, gold: 99999, bank: 5,
    skills: { force: 99, sword: 88 }, family: 'lj-qingyuan', master: 'x', inventory: [{ id: 'sword-1' }],
    equip: { weapon: { id: 'sword-1' } }, quests: { main: { step: 12 } }, fanren: { level: 900 },
    cave: { unlocked: true }, furnace: { opened: true }, wuchang: { masks: [] }, titles: ['x'], pendingIntro: 1,
  };
  store.setItem(`${GFX_PREFIX}p:resetme`, JSON.stringify(rec));
  const res = resetCharacterInPlace(store, 'resetme');
  assert.equal(res.ok, true, res.error);
  const after = JSON.parse(store.getItem(`${GFX_PREFIX}p:resetme`));
  for (const k of ['id', 'name', 'pwHash', 'created', 'aliases', 'accounts', 'settings']) {
    assert.deepEqual(after[k], rec[k], `重置必須保留 ${k}`);
  }
  assert.equal(after.pendingOriginChoice, true, '重置後可重選三界出身');
  assert.equal(after.level, 1);
  assert.equal(after.realm, 0);
  assert.equal(after.exp, 0);
  assert.equal(after.gold, 200);
  assert.equal(after.family, null);
  assert.equal(after.master, null);
  assert.deepEqual(after.inventory, []);
  assert.equal(after.equip.weapon, null);
  assert.equal(after.fanren, null);
  assert.equal(after.cave, null);
  assert.equal(after.furnace, null);
  assert.equal(after.wuchang, null);
  assert.equal(after.quests.main.step, 0);
  assert.ok(after.skills.force >= 1 && after.skills.force < 10, '修為技能已重置');
  assert.equal(resetCharacterInPlace(store, 'missingid').ok, false);
});

test('飛昇玉簡：HMAC 驗證、竄改拒絕、Session 建立角色時貼上玉簡無損落地靈界', async () => {
  const w = makeWorld({ seed: 21 });
  const exp = await createPlayer(w, { id: 'jadeexp', name: '韓跑跑', origin: '1' });
  const p1 = exp.player;
  p1.level = 1000;
  w.d.fanren.setLevel(p1, 1000);
  p1.quests.linesDone = [...(p1.quests.linesDone || []), 'w-fanren-feisheng'];
  assert.equal(w.d.fanren.hasAscendQualification(p1), true);
  const jade = w.d.fanren.exportJade(p1);
  assert.ok(typeof jade === 'string' && jade.length > 100);
  assert.equal(w.d.fanren.verifyJade(jade).ok, true);
  const payload = JSON.parse(jade).payload;
  assert.equal(payload.level, 1000);
  assert.equal(payload.realm.name, '化神');

  // 結構檢查與竄改
  assert.equal(inspectAscendJade(jade).ok, true);
  assert.equal(inspectAscendJade('{"payload":{}}').ok, false);
  const tampered = JSON.parse(jade);
  tampered.payload.level = 999;
  const tamperedStr = JSON.stringify(tampered);
  assert.equal(w.d.fanren.verifyJade(tamperedStr).ok, false);

  // 新 Session：於出身選單輸入 import，先貼竄改玉簡（失敗且不落地），再貼合法玉簡（成功落地靈界）
  const { s: s2, out: out2 } = await enterOriginPrompt(w, { id: 'jadeimp', name: '厲飛雨' });
  assert.equal(s2.state, 'origin');
  await s2.input('import');
  assert.equal(s2.state, 'ascend-import');
  await s2.input(tamperedStr);
  assert.equal(s2.state, 'ascend-import', '竄改玉簡不得建立角色');
  assert.equal(s2.player, null);
  assert.ok(out2.some((t) => t.includes('匯入失敗')), '應提示 HMAC／匯入失敗');
  await s2.input(jade);
  assert.equal(s2.state, 'playing');
  const p2 = s2.player;
  assert.ok(p2 && p2.name === '厲飛雨');
  assert.equal(w.d.leveling.levelOf(p2), 1000);
  assert.equal(w.d.lingjie.isActive(p2), true);
  assert.match(p2.room().zone, /^w-lingjie-/);
  assert.equal(w.d.fanren.fanrenOf?.(p2)?.bottle?.liquid ?? p2.fanren.bottle.liquid, 1);
  const pk = buildPackets(w, p2);
  assert.equal(pk.realm_state.realmIndex, 5);
  assert.equal(pk.realm_state.realmName, '化神');
  assert.equal(pk.realm_state.level, 1000);
  assert.equal(pk.realm_state.stages.length, 14);

  // 重複匯入同一角色應被拒絕
  const again = w.d.lingjie.importJade(p2, jade, { teleport: true });
  assert.equal(again.ok, false);
});

test('三界出身（人／靈／仙）皆建立於統一境界表對應等級與起點', async () => {
  const w = makeWorld({ seed: 33 });
  const expected = [
    ['renjie', '1', 'renjie', 1, 0],
    ['ascended', '2', 'lingjie', 987, 5],
    ['local', '3', 'lingjie', 1, 0],
    ['xianjie', '4', 'xianjie', 2027, 9],
  ];
  for (const [id, origin, plane, level, realmIndex] of expected) {
    const { player } = await createPlayer(w, { id, name: ['修甲', '修乙', '修丙', '修丁'][Number(origin) - 1], origin });
    assert.equal(w.d.leveling.levelOf(player), level, `${id} 起始等級`);
    assert.equal(realmIndexOfLevel(w.d.leveling.levelOf(player)), realmIndex, `${id} 境界索引`);
    const pk = buildPackets(w, player);
    assert.equal(pk.gfx_scene.plane, plane, `${id} 位面`);
    assert.equal(pk.realm_state.realmIndex, realmIndex);
    assert.equal(pk.realm_state.realmName, UNIFIED_THREE_REALMS[realmIndex].name);
  }
});
