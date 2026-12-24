// 圖形版世界入口：文字版引擎＋本 repo 的擴充（洞府、煉寶爐）。引擎本體在 core/，由 tools/sync-core.mjs 同步。
import { createWorld as createCoreWorld, restoreState, World, Session } from '../core/fanren-index.js';
import caveAbode from './daemons/cave-abode.js';
import furnace from './daemons/furnace.js';
import caveCmds from './commands/cave.js';
import furnaceCmds from './commands/furnace.js';
import { galleryOf, atlasOf } from './daemons/showcase.js';

export function createWorld(opts = {}) {
  const w = createCoreWorld({ ...opts, pureLingjie: true, lingjie: true });
  w.registerDaemon('caveAbode', Object.create(caveAbode));
  w.registerDaemon('furnace', Object.create(furnace));
  w.registerCommands([...caveCmds, ...furnaceCmds]);
  w.saveFields = ['cave', 'furnace']; // 隨角色存檔
  w.extraPanels = { cave: (p) => w.d.caveAbode.snapshot(p), furnace: (p) => w.d.furnace.snapshot(p), gallery: (p) => galleryOf(w, p), atlas: (p) => atlasOf(w, p) }; // 介面分頁
  // 每分鐘結算洞府
  const minute = w.minute.bind(w);
  w.minute = () => {
    minute();
    w.safe(() => w.d.caveAbode.minute());
  };
  w.config.name = '凡人修仙傳・三界篇';
  return w;
}

export { restoreState, World, Session };
