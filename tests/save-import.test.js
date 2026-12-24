// 存檔匯入：文字版封包、單一角色、v129 以前的圖形版封包；不影響既有的其他角色。
import test from 'node:test';
import assert from 'node:assert/strict';
import { adaptImport } from '../web/edition-graphic.js';
import { fnv1a, makeSaveTransfer, stableStringify } from '../web/save-transfer-fanren.js';
import { importFanrenMudSave, normalizePlayerRecord } from '../web/save-transfer.js';

const text = makeSaveTransfer('fanren-mud', 'fanren-mud:');
const gfx = makeSaveTransfer('fanren-mud-graphic', 'fanren-gfx:');
const rec = (id, x = {}) => ({ id, name: '韓立', level: 120, skills: { sword: 66 }, ...x });
const keep = { 'fanren-gfx:p:other': JSON.stringify(rec('other', { gold: 5 })), 'fanren-gfx:state': '{"epoch":9}' };

test('文字版封包：角色轉入圖形版命名空間，其他角色與世界狀態保留', () => {
  const pkg = text.buildSavePackage({ 'fanren-mud:p:hanli': JSON.stringify(rec('hanli', { custom: { a: 1 } })), 'fanren-mud:state': '{"epoch":1}', 'fanren-mud:last': 'hanli' });
  const out = adaptImport(JSON.stringify(pkg), keep);
  assert.equal(gfx.validateSavePackage(out).ok, true);
  const e = out.payload.entries;
  const h = JSON.parse(e['fanren-gfx:p:hanli']);
  assert.equal(h.skills.sword, 66);
  assert.deepEqual(h.custom, { a: 1 }, '未知欄位要保留');
  assert.equal(JSON.parse(e['fanren-gfx:p:other']).gold, 5);
  assert.equal(e['fanren-gfx:state'], keep['fanren-gfx:state']);
  assert.equal(e['fanren-gfx:last'], 'hanli');
});

test('本版封包不需轉換；單一角色與舊圖形版封包可匯入', () => {
  assert.equal(adaptImport(gfx.buildSavePackage(keep), {}), null);
  assert.ok(adaptImport(rec('solo'), {}).payload.entries['fanren-gfx:p:solo']);
  const payload = { prefix: 'fanren-gfx:', entries: { 'fanren-gfx:p:older': JSON.stringify(rec('older')), 'fanren-gfx:slot:1': '{}' }, counts: { players: 1 } };
  const old = { app: 'fanren-mud-graphic', kind: 'single-player-save', version: 1, payload, checksum: fnv1a(stableStringify(payload)) };
  assert.ok(adaptImport(old, {}).payload.entries['fanren-gfx:p:older']);
});

test('竄改、空白、無法辨識的存檔都拒絕，不產生任何資料', () => {
  const pkg = text.buildSavePackage({ 'fanren-mud:p:hanli': JSON.stringify(rec('hanli')) });
  pkg.payload.entries['fanren-mud:p:hanli'] = JSON.stringify(rec('hanli', { gold: 1e9 }));
  assert.throws(() => adaptImport(pkg, keep), /checksum/);
  assert.throws(() => adaptImport({ foo: 1 }, keep), /無法辨識/);
  assert.equal(adaptImport('不是 JSON', keep), null); // 交由共用檢查回報
  assert.equal(importFanrenMudSave([{ id: 'BAD ID' }]).ok, false);
});

test('舊存檔補齊境界欄位，不刪除任何資料', () => {
  const r = normalizePlayerRecord({ id: 'aaa', name: '韓立', level: 700, foo: 'bar' });
  assert.equal(r.realm, 4);
  assert.equal(r.fanren.unifiedRealmName, '元嬰');
  assert.equal(r.foo, 'bar');
});
