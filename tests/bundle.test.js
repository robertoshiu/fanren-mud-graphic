// tests/bundle.test.js — npm run build 單檔輸出（dist/fanren-three-realms-graphic.html）與離線環境完整啟動驗證。
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist', 'fanren-three-realms-graphic.html');
let html = '';

before(() => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools', 'bundle.mjs')], { cwd: ROOT, encoding: 'utf8' });
  assert.match(out, /已產出單檔 dist\/fanren-three-realms-graphic\.html/);
  assert.ok(fs.existsSync(DIST), 'npm run build 未輸出單檔');
  html = fs.readFileSync(DIST, 'utf8');
});

test('單檔離線 HTML：零外部 script／stylesheet 相依、內嵌引擎與七大面板', () => {
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.length > 800_000, `單檔過小（${html.length} bytes）`);
  assert.match(html, /<title>[^<]*凡人修仙傳[^<]*三界篇[^<]*<\/title>/);
  // 只允許 data: 圖示；不得有 src= 或外部 stylesheet
  const scripts = [...html.matchAll(/<script\b[^>]*>/gi)].map((m) => m[0]);
  assert.equal(scripts.length, 2, '應為兩段內嵌腳本（單機引擎＋圖形外殼）');
  assert.ok(scripts.every((s) => !/\bsrc\s*=/.test(s)), '單檔不得有外部 script src');
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  assert.ok(links.every((l) => /href="data:/i.test(l)), '單檔不得有外部 link href');
  assert.ok(html.includes('window.__FANREN_LOCAL__ = true'));
  assert.ok(html.includes('__FANREN_LOCAL_MOD__'));
  assert.ok(html.includes('--ink: #0c1018') && html.includes('--gold: #d9b86c') && html.includes('--cyan: #5cc8b8'), '水墨玄金主題色票');
  for (const panel of ['atlas-panel.js', 'realm-panel.js', 'companion-panel.js', 'cave-panel.js', 'furnace-panel.js', 'wuchang-panel.js', 'inv-skill-panel.js']) {
    assert.ok(html.includes(`gfx/panels/${panel}`), `缺少面板 ${panel}`);
  }
  assert.ok(html.includes('three_realms_map') && html.includes('cave_abode') && html.includes('furnace_ui') && html.includes('wuchang_ui'));
});

test('離線 vm sandbox（無 DOM／無網路）啟動引擎並透過單機橋接產生六組三界封包', async () => {
  const m = html.match(/<script>\s*window\.__FANREN_LOCAL__ = true;([\s\S]*?)<\/script>/);
  assert.ok(m, '找不到內嵌單機引擎腳本');
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON,
    parseInt, parseFloat, isFinite, isNaN, Number, String, Boolean, Array, Object, Map, Set, WeakMap,
    Promise, Error, TypeError, RangeError, RegExp, Symbol, Uint8Array, TextEncoder, TextDecoder,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(m[1], sandbox, { timeout: 30000 });
  const mod = sandbox.__FANREN_LOCAL_MOD__;
  assert.ok(mod && typeof mod.createLocalClient === 'function', '單檔未暴露 createLocalClient');
  assert.equal(typeof mod.PrefixedStorage, 'function');
  assert.equal(typeof mod.vitalsOf, 'function');

  const texts = [], packets = {};
  let vitals = null;
  const client = mod.createLocalClient({
    onText: (t) => texts.push(String(t)),
    onVitals: (v) => { vitals = v; },
    onData: (type, data) => { packets[type] = data; },
  });
  assert.equal(typeof client.storage.prefix, 'string');
  assert.equal(client.storage.prefix, 'fanren-gfx:');
  client.start();
  for (const line of ['testaa', 'y', '韓跑跑', '1', 'r', 'y', '1']) await client.sendLine(line);
  const p = client.player();
  assert.ok(p, '單機模式應完成建角');
  assert.equal(p.name, '韓跑跑');
  assert.equal(p.room().id, 'w-renjie-jingzhou/qixuan-outer-court');

  const pk = client.sync();
  assert.ok(pk && pk.gfx_scene, 'sync 應回傳 gfx_scene 等封包');
  for (const key of ['gfx_scene', 'three_realms_map', 'realm_state', 'cave_abode', 'furnace_ui', 'wuchang_ui']) {
    assert.ok(packets[key], `離線模式缺少封包 ${key}`);
  }
  assert.equal(packets.gfx_scene.plane, 'renjie');
  assert.equal(packets.gfx_scene.gridW, 24);
  assert.equal(packets.gfx_scene.tiles.length, 24 * 24);
  assert.ok(packets.gfx_scene.entities.some((e) => e.isPlayer && e.name === '韓跑跑'));
  assert.ok(packets.gfx_scene.entities.length >= 2, '場景應含房內 NPC／模擬修士');
  assert.equal(packets.three_realms_map.boards.renjie.length, 13);
  assert.equal(packets.three_realms_map.boards.lingjie.length, 14);
  assert.equal(packets.three_realms_map.boards.xianjie.length, 16);
  assert.equal(packets.three_realms_map.totals.zones, 43);
  assert.equal(packets.three_realms_map.totals.rooms, 1115);
  assert.equal(packets.realm_state.realmIndex, 0);
  assert.equal(packets.realm_state.realmName, '凡人');
  assert.equal(packets.realm_state.stages.length, 14);
  assert.equal(packets.cave_abode.grid.length, 16);
  assert.equal(packets.furnace_ui.flames[0].id, 'mortal');
  assert.ok(packets.furnace_ui.activeFlame === 'mortal');
  assert.ok(Array.isArray(packets.wuchang_ui.quests));
  assert.equal(vitals.name, '韓跑跑');
  assert.ok(vitals.hp > 0 && vitals.maxHp > 0);

  // 單機存檔封裝（fanren-gfx: 命名空間）可匯出
  const env = client.exportSave();
  assert.equal(env.app, 'fanren-mud-graphic');
  assert.ok(Object.keys(env.payload.entries).some((k) => k.startsWith('fanren-gfx:p:')));

  // 文字指令軌（look）仍可正常驅動引擎並同步封包
  const before = texts.length;
  await client.command('look');
  assert.ok(texts.length > before, 'look 應輸出文字');
  assert.ok(texts.some((t) => t.includes('七玄門外院')));
});
