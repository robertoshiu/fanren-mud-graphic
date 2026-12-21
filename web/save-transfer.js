// web/save-transfer.js — 三界篇單機存檔匯出／匯入、fanren-mud 舊存檔與飛昇玉簡無損遷移、原地重置（純函式，Node 可測試）。
// 使用獨立命名空間 fanren-gfx:，絕不覆寫 fanren-mud 的 fanren-mud: 存檔；任何校驗失敗立即原子回滾，零資料遺失。
import { realmIndexOfLevel, UNIFIED_THREE_REALMS } from '../core/fanren-realms.js';

export const GFX_PREFIX = 'fanren-gfx:';
export const GFX_APP = 'fanren-mud-graphic';
export const GFX_SAVE_KIND = 'single-player-save';
export const GFX_SAVE_VERSION = 1;
export const LEGACY_PREFIXES = Object.freeze(['fanren-mud:']);

export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => stableStringify(v)).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
}

export function fnv1a(text) {
  const s = String(text);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function isManagedSaveKey(key, prefix = GFX_PREFIX) {
  const k = String(key || '');
  return k === `${prefix}state` || k === `${prefix}last` || k.startsWith(`${prefix}p:`) || k.startsWith(`${prefix}slot:`);
}

export function collectSaveEntries(store, prefix = GFX_PREFIX) {
  const out = {};
  if (!store) return out;
  const keys = [];
  if (typeof store.length === 'number' && typeof store.key === 'function') {
    for (let i = 0; i < store.length; i++) keys.push(store.key(i));
  } else {
    keys.push(...Object.keys(store));
  }
  for (const k of keys) {
    if (!k || !isManagedSaveKey(k, prefix)) continue;
    const v = typeof store.getItem === 'function' ? store.getItem(k) : store[k];
    if (typeof v === 'string') out[k] = v;
  }
  return out;
}

export function makeEnvelope(entries, { prefix = GFX_PREFIX } = {}) {
  const sorted = {};
  for (const k of Object.keys(entries).sort()) sorted[k] = entries[k];
  const payload = { prefix, entries: sorted, counts: { players: Object.keys(sorted).filter((k) => k.startsWith(`${prefix}p:`) || k.includes(':p:')).length } };
  return { app: GFX_APP, kind: GFX_SAVE_KIND, version: GFX_SAVE_VERSION, exportedAt: new Date().toISOString(), payload, checksum: fnv1a(stableStringify(payload)) };
}

export function verifyEnvelope(env) {
  if (!env || typeof env !== 'object') return { ok: false, error: '存檔封裝不是有效物件。' };
  if (env.app !== GFX_APP || env.kind !== GFX_SAVE_KIND) return { ok: false, error: `存檔封裝格式不符（app 應為 ${GFX_APP}）。` };
  if (!env.payload || typeof env.payload.entries !== 'object') return { ok: false, error: '存檔封裝缺少 payload.entries。' };
  const expect = fnv1a(stableStringify(env.payload));
  if (String(env.checksum || '') !== expect) return { ok: false, error: '存檔 checksum 不符：檔案已損毀或被竄改。' };
  return { ok: true, entries: env.payload.entries, prefix: env.payload.prefix || GFX_PREFIX };
}

export function exportSave(store, prefix = GFX_PREFIX) {
  return makeEnvelope(collectSaveEntries(store, prefix), { prefix });
}

// 原子寫入：先快照舊值，任何一步失敗全部回滾（零資料遺失）。
export function applyEntriesAtomic(store, entries) {
  const backup = new Map();
  const prevOf = (k) => (typeof store.getItem === 'function' ? store.getItem(k) : store[k]);
  const setOf = (k, v) => (typeof store.setItem === 'function' ? store.setItem(k, v) : (store[k] = v));
  try {
    for (const [k, v] of Object.entries(entries)) {
      if (typeof v !== 'string') throw new Error(`鍵 ${k} 的值不是字串。`);
      JSON.parse(v); // 必須是合法 JSON，否則視為校驗失敗
      backup.set(k, prevOf(k));
    }
    let written = 0;
    for (const [k, v] of Object.entries(entries)) { setOf(k, v); written++; }
    return { ok: true, written };
  } catch (e) {
    for (const [k, v] of backup) {
      try { if (v === null || v === undefined) store.removeItem ? store.removeItem(k) : delete store[k]; else setOf(k, v); } catch { /* 回滾盡力 */ }
    }
    return { ok: false, error: `寫入失敗，已原子回滾：${e?.message || e}` };
  }
}

export function importSaveInto(store, env, { prefix = GFX_PREFIX } = {}) {
  const v = verifyEnvelope(env);
  if (!v.ok) return v;
  const entries = {};
  for (const [k, val] of Object.entries(v.entries)) {
    // 保留來源前綴後的角色/狀態部分，改寫到 fanren-gfx: 命名空間
    const m = k.match(/:((?:p|state|last|slot):?.*)$/);
    const tail = m ? m[1] : null;
    if (!tail) continue;
    entries[`${prefix}${tail}`] = val;
  }
  if (!Object.keys(entries).length) return { ok: false, error: '存檔內沒有任何可還原的項目。' };
  return applyEntriesAtomic(store, entries);
}

// ── fanren-mud 舊存檔／飛昇玉簡無損遷移 ──────────────────────────────────────────
function unwrapEntries(input) {
  if (typeof input === 'string') {
    const s = input.trim();
    if (!s) throw new Error('空白的存檔內容。');
    let obj;
    try { obj = JSON.parse(s); } catch { throw new Error('存檔不是合法 JSON。'); }
    return unwrapEntries(obj);
  }
  if (Array.isArray(input)) return input;
  if (!input || typeof input !== 'object') throw new Error('無法辨識存檔格式。');
  // 1) fanren-mud 單機封裝
  if (input.payload && input.payload.entries) {
    const entries = input.payload.entries;
    if (input.checksum) {
      const expect = fnv1a(stableStringify(input.payload));
      if (input.checksum !== expect) throw new Error('fanren-mud 存檔 checksum 不符（校驗失敗）。');
    }
    return entries;
  }
  // 2) 純 entries map
  const keys = Object.keys(input);
  if (keys.length && keys.every((k) => /:(state|last|p:|slot:)/.test(k))) return input;
  // 3) 單一角色存檔
  if (input.id && (input.name || input.attrs || input.level !== undefined)) return [input];
  throw new Error('無法辨識存檔格式（既非 fanren-mud 封裝，也非角色存檔）。');
}

// 把一筆 fanren-mud 角色存檔正規化為三界篇 14 階統一境界格式；不刪除任何未知欄位（無損）。
export function normalizePlayerRecord(rec) {
  const out = { ...rec };
  const attrs = out.attrs && typeof out.attrs === 'object' ? out.attrs : {};
  for (const k of ['str', 'int', 'con', 'dex', 'luck']) if (!Number.isFinite(Number(attrs[k]))) attrs[k] = 20;
  out.attrs = attrs;
  const skills = out.skills && typeof out.skills === 'object' ? out.skills : {};
  const maxSkill = Math.max(1, ...Object.values(skills).filter((v) => Number.isFinite(Number(v))).map(Number));
  let level = Number(out.level);
  if (!Number.isFinite(level) || level < 1) level = Math.max(1, Math.round(maxSkill));
  out.level = level;
  out.realm = realmIndexOfLevel(level);
  out.realmMode = out.realmMode || 'lingjie';
  out.settings = { brief: false, ...(out.settings || {}) };
  out.quests = out.quests && typeof out.quests === 'object' ? out.quests : { main: { step: 0, progress: {} }, sect: null, bounty: null, done: [] };
  if (!out.fanren || typeof out.fanren !== 'object') out.fanren = {};
  out.fanren.migratedFrom = out.fanren.migratedFrom || 'fanren-mud';
  out.fanren.unifiedRealmIndex = out.realm;
  out.fanren.unifiedRealmName = UNIFIED_THREE_REALMS[out.realm]?.name || '凡人';
  out.cave = out.cave && typeof out.cave === 'object' ? out.cave : null;
  out.furnace = out.furnace && typeof out.furnace === 'object' ? out.furnace : null;
  out.wuchang = out.wuchang && typeof out.wuchang === 'object' ? out.wuchang : null;
  out.titles = Array.isArray(out.titles) ? out.titles : [];
  out.playTime = Number(out.playTime) || 0;
  out.gold = Number.isFinite(Number(out.gold)) ? Math.max(0, Math.round(Number(out.gold))) : 0;
  out.bank = Number.isFinite(Number(out.bank)) ? Math.max(0, Math.round(Number(out.bank))) : 0;
  return out;
}

// 匯入 fanren-mud 舊存檔（角色 JSON、封裝、entries map、陣列）；全部校驗完成才回傳可寫入項目。
export function importFanrenMudSave(input, { targetPrefix = GFX_PREFIX, prefix = GFX_PREFIX } = {}) {
  try {
    const raw = unwrapEntries(input);
    const players = [];
    let stateRaw = null;
    if (Array.isArray(raw)) {
      for (const rec of raw) if (rec && rec.id) players.push(rec);
    } else {
      for (const [k, v] of Object.entries(raw)) {
        if (/:state$/.test(k)) { stateRaw = v; continue; }
        if (/:last$/.test(k)) continue;
        const m = k.match(/:p:([a-z]{3,12})$/);
        if (m) { const rec = typeof v === 'string' ? JSON.parse(v) : v; if (rec) players.push(rec); }
      }
    }
    if (!players.length) return { ok: false, error: '存檔裡找不到任何角色資料。' };
    const entries = {};
    const warnings = [];
    for (const rec of players) {
      if (!rec.id || !/^[a-z]{3,12}$/.test(String(rec.id))) { warnings.push('跳過代號不合法的角色。'); continue; }
      const norm = normalizePlayerRecord(rec);
      entries[`${targetPrefix}p:${norm.id}`] = JSON.stringify(norm);
    }
    if (!Object.keys(entries).length) return { ok: false, error: '沒有可匯入的合法角色。' };
    let state = null;
    if (stateRaw) {
      try { state = JSON.parse(stateRaw); entries[`${targetPrefix}state`] = JSON.stringify({ claims: {}, top: {}, epoch: Date.now(), lingchao: null, ...state }); } catch { warnings.push('世界狀態無法解析，已略過（不影響角色）。'); }
    } else {
      entries[`${targetPrefix}state`] = JSON.stringify({ claims: {}, top: {}, epoch: Date.now(), lingchao: null });
    }
    return { ok: true, players: players.map((p) => String(p.id)), entries, warnings };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}

// 飛昇玉簡：先做結構校驗（HMAC 由引擎 fanren.verifyJade／lingjie.importJade 驗），任何錯誤不落地。
export function inspectAscendJade(input) {
  try {
    let obj = input;
    if (typeof input === 'string') obj = JSON.parse(input.replace(/^ascend\s+import\s+/i, '').trim());
    if (!obj || typeof obj !== 'object') return { ok: false, error: '飛昇玉簡不是有效 JSON。' };
    if (!obj.payload || typeof obj.payload !== 'object') return { ok: false, error: '飛昇玉簡缺少 payload。' };
    if (!obj.hmac) return { ok: false, error: '飛昇玉簡缺少 HMAC。' };
    return { ok: true, jade: obj, payload: obj.payload };
  } catch (e) { return { ok: false, error: `飛昇玉簡解析失敗：${e?.message || e}` }; }
}

// 原地重置：保留帳號 ID、角色名、存檔槽與 UI 偏好；重設修為／門派／裝備／任務，可重選三界開局。
export function resetCharacterInPlace(store, id, { prefix = GFX_PREFIX } = {}) {
  const key = `${prefix}p:${id}`;
  const raw = typeof store.getItem === 'function' ? store.getItem(key) : store[key];
  if (!raw) return { ok: false, error: `找不到角色 ${id} 的存檔。` };
  let rec;
  try { rec = JSON.parse(raw); } catch { return { ok: false, error: '角色存檔不是合法 JSON。' }; }
  const fresh = { ...rec };
  fresh.pwHash = rec.pwHash || '';
  fresh.name = rec.name;
  fresh.id = rec.id;
  fresh.settings = rec.settings || { brief: false };
  fresh.aliases = rec.aliases || {};
  fresh.created = rec.created || Date.now();
  fresh.accounts = rec.accounts;
  fresh.origin = 'fanren-renjie';
  fresh.pendingOriginChoice = true; // 允許 Session 重新選 人界／靈界／仙界 出身
  fresh.level = 1;
  fresh.realm = 0;
  fresh.realmMode = 'lingjie';
  fresh.exp = 0; fresh.pot = 0; fresh.gold = 200; fresh.bank = 0; fresh.contrib = 0;
  fresh.skills = { force: 1, sword: 1, dodge: 1, parry: 1, literate: 1 };
  fresh.pts = 0; fresh.enabled = {}; fresh.enabledSet = {};
  fresh.family = null; fresh.master = null; fresh.families = {};
  fresh.titles = []; fresh.betrayals = 0;
  fresh.quests = { main: { step: 0, progress: {} }, sect: null, bounty: null, done: [], linesDone: [], lines: {}, sects: {} };
  fresh.fanren = null; fresh.body = null; fresh.cave = null; fresh.furnace = null; fresh.wuchang = null;
  fresh.equip = { weapon: null, head: null, body: null, hands: null, feet: null, waist: null, neck: null, finger: null, back: null };
  fresh.inventory = [];
  delete fresh.pendingIntro;
  delete fresh.unequipped;
  if (!fresh.attrs || typeof fresh.attrs !== 'object') fresh.attrs = { str: 20, int: 20, con: 20, dex: 20, luck: 20 };
  const res = applyEntriesAtomic(store, { [key]: JSON.stringify(fresh) });
  if (!res.ok) return res;
  return { ok: true, id, record: fresh, kept: ['id', 'name', 'pwHash', 'settings', 'aliases', 'created', 'slot'], reset: ['level', 'realm', 'skills', 'family', 'inventory', 'quests', 'fanren', 'cave', 'furnace', 'wuchang'] };
}

export default { GFX_PREFIX, GFX_APP, makeEnvelope, verifyEnvelope, collectSaveEntries, exportSave, importSaveInto, applyEntriesAtomic, importFanrenMudSave, normalizePlayerRecord, inspectAscendJade, resetCharacterInPlace, stableStringify, fnv1a };
