// 單檔打包：內容、大小、離線，以及在沒有畫面的環境中真的能建角與存檔。
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { build, bundle, GFX_BUDGET, GFX_GZIP_BUDGET } from '../tools/bundle.mjs';
import { sanitizePureArtifact } from '../tools/pure-text.mjs';

let page = '', gfxBytes = 0, gfxGzipBytes = 0;
before(async () => { ({ page, gfxBytes, gfxGzipBytes } = await build()); });

test('單檔不引用外部資源；圖形層在預算內；顯示用字已整理', () => {
  assert.ok(page.startsWith('<!DOCTYPE html>'));
  for (const s of page.matchAll(/<script\b[^>]*>/gi)) assert.doesNotMatch(s[0], /\bsrc\s*=/);
  for (const l of page.matchAll(/<link\b[^>]*>/gi)) assert.match(l[0], /href="data:/);
  assert.ok(gfxBytes <= GFX_BUDGET, `圖形層 ${gfxBytes} > ${GFX_BUDGET}`);
  assert.ok(gfxGzipBytes <= GFX_GZIP_BUDGET, `圖形層 gzip ${gfxGzipBytes} > ${GFX_GZIP_BUDGET}`);
  assert.equal(sanitizePureArtifact(page), page);
  assert.match(page, /<title>凡人修仙傳・三界篇｜圖形版<\/title>/);
});

test('dist 是目前原始碼打包的結果', () => {
  assert.equal(fs.readFileSync(new URL('../dist/fanren-three-realms-graphic.html', import.meta.url), 'utf8'), page, '請先執行 npm run build');
});

test('圖形層不匯入引擎；引擎端不匯入圖形層', async () => {
  const gfx = await bundle('gfx/index.js');
  assert.doesNotMatch(gfx, /__defs\["(core|ext|web)\//);
  const engine = await bundle('web/local-graphic.js');
  assert.doesNotMatch(engine, /__defs\["gfx\//);
});

test('連線版頁面不含引擎與登入舞台腳本', async () => {
  const { page: remote } = await build({ local: false });
  assert.doesNotMatch(remote, /window\.FANREN_LOCAL = \{/);
  assert.match(remote, /getElementById\('login-stage'\)\?\.remove\(\)/);
});

test('單機入口在沙盒中建角、收到圖形資料、存檔並重新登入', async () => {
  const js = await bundle('web/local-graphic.js');
  const m = new Map();
  const localStorage = { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  const run = async (lines) => {
    const box = { console: { warn() {}, log() {}, error() {} }, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, localStorage, addEventListener() {}, document: { addEventListener() {}, getElementById: () => null } };
    box.window = box;
    vm.createContext(box);
    vm.runInContext(js, box);
    const got = [];
    const t = box.FANREN_LOCAL.connect((x) => got.push(x));
    await new Promise((r) => { setTimeout(r, 60); });
    for (const l of lines) { t.send(l); await new Promise((r) => { setTimeout(r, 15); }); }
    return got;
  };
  const got = await run(['hanli', 'y', '韓立', '1', '20 20 20 20', 'y', '1', 'save']);
  const room = got.filter((x) => x.t === 'room').at(-1).d;
  assert.equal(room.scene.biome, 'sect');
  assert.ok(got.some((x) => x.t === 'sky'));
  assert.equal(JSON.parse(m.get('fanren-gfx:p:hanli')).name, '韓立');
  m.delete('fanren-gfx:owner');
  const again = await run(['hanli']);
  assert.ok(again.some((x) => x.t === 'room'), '重新登入應回到原處');
});
