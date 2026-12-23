// 把其他來源的存檔轉成圖形版可用的角色資料：文字版封包、單一角色存檔、v129 以前的圖形版封包。
// 純函式、不碰瀏覽器；本版封包的匯出入與檢查在 save-transfer-fanren.js（與文字版共用）。
import { realmIndexOfLevel, UNIFIED_THREE_REALMS } from '../ext/realms.js';
import { fnv1a, stableStringify } from './save-transfer-fanren.js';

export const GFX_PREFIX = 'fanren-gfx:';
export const GFX_APP = 'fanren-mud-graphic';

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
