// 圖形版世界入口：文字版引擎＋本 repo 的擴充（煉寶爐、展示分頁）。定點野外大洞府已改由引擎 core/daemons/cave-abode.js 提供。引擎本體在 core/，由 tools/sync-core.mjs 同步。
import { createWorld as createCoreWorld, restoreState, World, Session } from '../core/fanren-index.js';
import furnace from './daemons/furnace.js';
import furnaceCmds from './commands/furnace.js';
import { galleryOf, atlasOf } from './daemons/showcase.js';
import { withNeighbours } from './daemons/neighbours.js';
import { wornOf } from './daemons/attire.js';

export function createWorld(opts = {}) {
  const w = createCoreWorld({ ...opts, pureLingjie: true, lingjie: true });
  w.registerDaemon('furnace', Object.create(furnace));
  w.registerCommands([...furnaceCmds]);
  w.d.view = withNeighbours(w);
  w.saveFields = ['furnace']; // 隨角色存檔（洞府由引擎存檔）
  w.extraPanels = { furnace: (p) => w.d.furnace.snapshot(p), gallery: (p) => galleryOf(w, p), atlas: (p) => atlasOf(w, p), attire: wornOf }; // 介面分頁
  w.config.name = '凡人修仙傳・三界篇';
  return w;
}

export { restoreState, World, Session };
