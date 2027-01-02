// tests/assets-dual-track.test.js — 策略 C 雙軌資產載入器、manifest 檢核與 HTTP 靜態安全路由
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initAssets, resolvePortraitKey, resolveSceneKey, setManifestForTest, assetStats } from '../gfx/assets.js';
import { startHttp } from '../server/http.js';
import { makeWorld } from './_helpers.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('assets/manifest.json 合法、正規表達式可編譯且通過 build-asset-manifest --check', () => {
  const mPath = path.join(ROOT, 'assets', 'manifest.json');
  assert.ok(fs.existsSync(mPath), 'assets/manifest.json 應存在');
  const m = JSON.parse(fs.readFileSync(mPath, 'utf8'));
  assert.equal(m.version, 1);
  assert.ok(Array.isArray(m.sceneRules) && m.sceneRules.length >= 24);
  for (const r of m.sceneRules) {
    assert.ok(['room', 'area', 'biome', 'feature'].includes(r.match));
    assert.doesNotThrow(() => new RegExp(r.pattern));
  }
  const out = execFileSync('node', ['tools/build-asset-manifest.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.match(out, /檢核通過/);
});

test('resolvePortraitKey / resolveSceneKey 優先序與離線 file:// 安全降級', async () => {
  setManifestForTest({
    version: 1,
    portraits: {
      baohua: { file: 'portraits/baohua.webp', focusY: 0.24 },
      'rj-mo-caihuan': { file: 'portraits/rj-mo-caihuan.webp', focusY: 0.24 },
    },
    portraitAliases: { '寶花始祖': 'baohua', '墨彩環': 'rj-mo-caihuan' },
    scenes: {
      'scene-xutian': { file: 'scenes/scene-xutian.webp' },
      'biome-ice': { file: 'scenes/biome-ice.webp' },
    },
    sceneRules: [
      { match: 'room', pattern: 'xutian', key: 'scene-xutian' },
      { match: 'biome', pattern: '^ice$', key: 'biome-ice' },
    ],
  });
  assert.equal(resolvePortraitKey({ look: 'baohua', name: '別人' }), 'baohua');
  assert.equal(resolvePortraitKey({ name: '寶花始祖（分身）' }), 'baohua');
  assert.equal(resolvePortraitKey({ name: '墨彩環' }), 'rj-mo-caihuan');
  assert.equal(resolvePortraitKey({ name: '路人甲' }), null);

  assert.equal(resolveSceneKey({ id: 'w-renjie-waixinghai/xutian-inner-hall' }, { biome: 'ice' }), 'scene-xutian', 'room 規則應優先於 biome');
  assert.equal(resolveSceneKey({ id: 'w-renjie-beiji/some-ice-plain' }, { biome: 'ice' }), 'biome-ice');
  assert.equal(resolveSceneKey({ id: 'w-renjie-yueguo/unknown' }, { biome: 'mountain' }), null);
  assert.equal(assetStats().portraits, 2);

  // file:// 下 initAssets 應靜默跳過，不丟錯
  const prevLoc = globalThis.location;
  globalThis.location = { protocol: 'file:' };
  try {
    const res = await initAssets({ settings: { get: () => 'auto' } });
    assert.equal(res, null);
    assert.equal(assetStats().enabled, false);
  } finally {
    globalThis.location = prevLoc;
    setManifestForTest(null);
  }
});

test('HTTP /assets/manifest.json 回 200 且路徑穿越被拒絕', async () => {
  const w = makeWorld({ seed: 11 });
  const srv = await startHttp(w, { port: 0, host: '127.0.0.1' }, () => {});
  try {
    const port = srv.address().port;
    const ok = await fetch(`http://127.0.0.1:${port}/assets/manifest.json`);
    assert.equal(ok.status, 200);
    const json = await ok.json();
    assert.equal(json.version, 1);

    const bad1 = await fetch(`http://127.0.0.1:${port}/assets/../package.json`);
    assert.ok(bad1.status === 403 || bad1.status === 404, `應拒絕穿越，實得 ${bad1.status}`);
    const bad2 = await fetch(`http://127.0.0.1:${port}/assets/%2e%2e/package.json`);
    assert.ok(bad2.status === 403 || bad2.status === 404, `應拒絕編碼穿越，實得 ${bad2.status}`);
    const bad3 = await fetch(`http://127.0.0.1:${port}/assets/secret.js`);
    assert.equal(bad3.status, 404);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
});
