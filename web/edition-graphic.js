// 圖形版的版本設定：必須在 local-fanren.js 之前載入（見 local-graphic.js 的匯入順序）。
import { createWorld } from '../ext/index.js';
import { setEdition } from './edition.js';
import { makeSaveTransfer } from './save-transfer-fanren.js';
import { GFX_APP, GFX_PREFIX, importFanrenMudSave } from './save-transfer.js';

const transfer = makeSaveTransfer(GFX_APP, GFX_PREFIX);

// 文字版封包、單一角色存檔、v129 以前的圖形版封包：轉成本版封包，並保留目前其他角色
export function adaptImport(json, current = {}) {
  let obj;
  try { obj = typeof json === 'string' ? JSON.parse(json) : json; } catch { return null; }
  if (transfer.validateSavePackage(obj).ok) return null;
  const r = importFanrenMudSave(obj);
  if (!r.ok) throw new Error(r.error);
  const entries = { ...current, ...r.entries };
  if (current[`${GFX_PREFIX}state`]) entries[`${GFX_PREFIX}state`] = current[`${GFX_PREFIX}state`];
  entries[`${GFX_PREFIX}last`] = r.players[0];
  return transfer.buildSavePackage(entries);
}

setEdition({ app: GFX_APP, prefix: GFX_PREFIX, createWorld, connOptions: { gfx: true }, adaptImport });
