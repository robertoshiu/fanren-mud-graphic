// 策略 C 雙軌資產載入器：線上懶載入外掛 WebP 立繪與場景，離線或失敗時靜默退回 Canvas 2D 程序繪圖。
const MAX_CACHE = 24;
const stripParen = (s) => String(s || '').replace(/（.*?）|\(.*?\)/g, '').trim();

let manifest = null;
let assetBase = './assets/';
let enabled = true;
let listening = false;
const cache = new Map();
const pending = new Map();
const failed = new Set();

function compileManifest(m) {
  if (!m || typeof m !== 'object') return null;
  const rules = Array.isArray(m.sceneRules) ? m.sceneRules : [];
  const compiled = [];
  for (const r of rules) {
    if (!r?.key || !r?.pattern || !r?.match) continue;
    try { compiled.push({ match: r.match, key: r.key, re: new RegExp(r.pattern) }); } catch { /* 忽略非法正規式 */ }
  }
  return {
    version: m.version || 1,
    portraits: m.portraits && typeof m.portraits === 'object' ? m.portraits : {},
    portraitAliases: m.portraitAliases && typeof m.portraitAliases === 'object' ? m.portraitAliases : {},
    scenes: m.scenes && typeof m.scenes === 'object' ? m.scenes : {},
    _compiledRules: compiled,
  };
}

export function isAssetsEnabled(settings) {
  return settings?.get?.('hdAssets') !== 'off' && typeof location !== 'undefined' && location.protocol !== 'file:';
}

export function initAssets({ settings, onReady, baseUrl = './assets/' } = {}) {
  assetBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  if (!listening && settings?.onChange) {
    listening = true;
    settings.onChange((k) => {
      if (k !== 'hdAssets') return;
      enabled = isAssetsEnabled(settings);
      if (enabled && !manifest) initAssets({ settings, onReady, baseUrl: assetBase });
      else onReady?.();
    });
  }
  enabled = isAssetsEnabled(settings);
  if (!enabled || typeof fetch !== 'function') return Promise.resolve(null);
  return fetch(`${assetBase}manifest.json`, { cache: 'no-cache' })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data) return null;
      manifest = compileManifest(data);
      onReady?.();
      return manifest;
    })
    .catch(() => null);
}

export function setManifestForTest(m) {
  manifest = m ? compileManifest(m) : null;
  enabled = true;
  cache.clear();
  pending.clear();
  failed.clear();
}

export function resolvePortraitKey(a, m = manifest) {
  if (!m || !a) return null;
  if (a.look && m.portraits[a.look]) return a.look;
  const base = stripParen(a.name);
  if (!base) return null;
  const alias = m.portraitAliases[base];
  if (alias && m.portraits[alias]) return alias;
  return m.portraits[base] ? base : null;
}

export function resolveSceneKey(room, scene, m = manifest) {
  if (!m?._compiledRules?.length) return null;
  for (const r of m._compiledRules) {
    const val = r.match === 'room' ? room?.id : r.match === 'area' ? room?.area : r.match === 'biome' ? scene?.biome : r.match === 'feature' ? scene?.feature : '';
    if (val && r.re.test(String(val)) && m.scenes[r.key]) return r.key;
  }
  return null;
}

function loadEntry(relPath, meta, onLoad) {
  if (!relPath) return null;
  if (cache.has(relPath)) {
    const hit = cache.get(relPath);
    cache.delete(relPath);
    cache.set(relPath, hit);
    return hit;
  }
  if (failed.has(relPath) || typeof Image === 'undefined') return null;
  let waiters = pending.get(relPath);
  if (waiters) {
    if (onLoad) waiters.push(onLoad);
    return null;
  }
  waiters = onLoad ? [onLoad] : [];
  pending.set(relPath, waiters);
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const entry = { img, meta };
    pending.delete(relPath);
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(relPath, entry);
    for (const fn of waiters) try { fn(entry); } catch { /* 忽略回呼例外 */ }
  };
  img.onerror = () => {
    pending.delete(relPath);
    failed.add(relPath);
  };
  img.src = assetBase + relPath;
  return null;
}

export function getPortraitAsset(a, onLoad, settings) {
  if (!enabled || settings?.get?.('hdAssets') === 'off' || !manifest) return null;
  const key = resolvePortraitKey(a, manifest);
  const meta = key ? manifest.portraits[key] : null;
  return meta?.file ? loadEntry(meta.file, meta, onLoad) : null;
}

export function getSceneAsset(room, scene, onLoad, settings) {
  if (!enabled || settings?.get?.('hdAssets') === 'off' || !manifest) return null;
  const key = resolveSceneKey(room, scene, manifest);
  const meta = key ? manifest.scenes[key] : null;
  return meta?.file ? loadEntry(meta.file, meta, onLoad) : null;
}

export function assetStats() {
  return {
    enabled,
    loaded: !!manifest,
    portraits: Object.keys(manifest?.portraits || {}).length,
    scenes: Object.keys(manifest?.scenes || {}).length,
    cached: cache.size,
  };
}
