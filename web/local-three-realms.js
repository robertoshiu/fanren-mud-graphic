// web/local-three-realms.js — 單機核心橋接：於瀏覽器（或 Node 測試）內直接跑純血三界引擎，
// 以 BrowserStorage（fanren-gfx: 命名空間）持久化，並把 6 組三界圖形封包推送給 gfx 外殼。
// 不改動任何 core/ 引擎規則；離線單檔 dist/fanren-three-realms-graphic.html 亦由此檔進入核心。
import { createWorld, restoreState } from '../ext/index.js';
import { Session } from '../core/session.js';
import { fanrenStageOf } from '../core/fanren-realms.js';
import { buildPackets } from '../ext/packets.js';
import {
  GFX_PREFIX, applyEntriesAtomic, exportSave as exportGfxSave, importFanrenMudSave, resetCharacterInPlace, inspectAscendJade,
} from './save-transfer.js';
import { createSaveGuard } from './save-guard.js';
import { createOwnership, showSaveError } from './save-ui.js';

const memoryBacking = () => {
  const m = new Map();
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  };
};

export class PrefixedStorage {
  constructor(backing = null, prefix = GFX_PREFIX) {
    this.backing = backing || (typeof localStorage !== 'undefined' ? localStorage : memoryBacking());
    this.prefix = prefix;
    this.passwordless = true; // 單機模式：不設密碼（存檔在本機瀏覽器）
    this.guard = createSaveGuard({ store: this.backing, prefix });
    this.frozen = false; // 匯入或還原後等待重新載入：舊世界不得再寫回去
    this.onSave = null; // (error|null) => void
  }
  // 瀏覽器由 save-ui 決定擁有權；測試與記憶體模式直接取得
  claim() { return this.guard.acquire(); }
  guarded(fn) {
    if (this.frozen) return;
    try {
      fn();
      this.onSave?.(null);
    } catch (e) {
      this.onSave?.(e);
      throw e;
    }
  }
  async loadPlayer(id) { return this.guard.load(id); }
  async savePlayer(id, data) {
    this.guarded(() => {
      this.guard.save(id, data);
      this.guard.write(`${this.prefix}last`, id);
    });
  }
  async hash(pw) { return `plain$${pw}`; }
  async verify(pw, hash) { return this.passwordless || hash === `plain$${pw}`; }
  async loadState() {
    try { return JSON.parse(this.backing.getItem(`${this.prefix}state`) || 'null'); } catch { return null; }
  }
  async saveState(obj) { this.guarded(() => this.guard.write(`${this.prefix}state`, JSON.stringify(obj))); }
}

export function vitalsOf(world, p) {
  if (!p) return null;
  const L = world.d.leveling?.levelOf?.(p) ?? p.level ?? 1;
  let body = null;
  try { body = world.d.body?.modifiers?.(p) || null; } catch { body = null; }
  let performs = [];
  try { performs = world.d.skills?.performStatus?.(p) || []; } catch { performs = []; }
  return {
    name: p.name, hp: p.hp, maxHp: p.maxHp, jing: p.jing, maxJing: p.maxJing, neili: p.neili, maxNeili: p.maxNeili,
    food: p.food, maxFood: p.maxFood, water: p.water, maxWater: p.maxWater, gold: p.gold,
    level: L, realm: fanrenStageOf(L), body, resonancePct: Math.round((Number(body?.ratio) || 0) * 100),
    lingchao: { active: !!world.d.nature?.lingchaoActive?.(), left: world.state?.lingchao?.left || 0, bonus: world.d.nature?.lingchaoBonus?.() || 1 },
    performs: performs.map((x) => (typeof x === 'string' ? { name: x, cmd: `perform ${x}` } : x)),
  };
}

export function createLocalClient({ onText, onVitals, onData, onLog, seed = 20270101, storage = null, prefix = GFX_PREFIX, claimed = false } = {}) {
  const store = storage || new PrefixedStorage(null, prefix);
  if (!claimed) store.claim?.(); // 瀏覽器由 launch() 先取得擁有權
  const logs = [];
  const logger = (...a) => { const s = a.map(String).join(' '); logs.push(s); onLog?.(s); };
  const world = createWorld({ storage: store, seed, logger });
  const conn = {
    cols: 100, kind: 'local',
    send(t) { onText?.(String(t)); },
    data(type, obj) { onData?.(type, obj); },
    echo() {}, prompt() {}, close() {},
  };
  const session = new Session(world, conn);
  let lastVitals = null;
  const client = {
    world, session, storage: store, prefix, conn, logs,
    started: false,
    start() { if (!this.started) { this.started = true; session.start(); } },
    sendLine(line) { return session.input(line); },
    player() { return session.player; },
    // 本地同步：把 6 組封包與血條資料推送給 gfx 外殼
    sync() {
      const p = session.player;
      if (!p) return null;
      lastVitals = vitalsOf(world, p);
      onVitals?.(lastVitals);
      const pk = buildPackets(world, p);
      for (const [type, data] of Object.entries(pk)) onData?.(type, data);
      return pk;
    },
    async restore() { await restoreState(world); },
    async save() { const p = session.player; if (p) await world.d.login?.save?.(p); await store.saveState(world.state); },
    exportSave() { return exportGfxSave(store.backing, prefix); },
    importLegacySave(raw) {
      store.guard.assertOwner();
      const imp = importFanrenMudSave(raw, { targetPrefix: prefix, prefix });
      if (!imp.ok) return imp;
      const res = applyEntriesAtomic(store.backing, imp.entries);
      if (!res.ok) return res;
      store.frozen = true; // 重新載入前，線上角色不得覆寫剛匯入的資料
      return { ok: true, players: imp.players, warnings: imp.warnings, message: `已無損匯入 ${imp.players.length} 位角色（fanren-mud → fanren-gfx:）；重新登入該代號即可延續進度。` };
    },
    resetCurrent() {
      const p = session.player;
      if (!p) return { ok: false, error: '尚未登入角色。' };
      return resetCharacterInPlace(store.backing, p.id, { prefix });
    },
    inspectJade(raw) { return inspectAscendJade(raw); },
    // 給 WS 模式對稱的介面：本地直接跑 Session 指令，並回傳封包
    async command(cmd) { const r = await session.input(cmd); this.sync(); return r; },
  };
  return client;
}

// 瀏覽器單機模式的完整啟動：先取得唯一寫入權，再建立世界、開始時間流動，並接上離開頁面時的存檔。
export async function launch(handlers = {}) {
  let client = null;
  const store = new PrefixedStorage();
  const own = createOwnership(store.guard, () => client?.world || null);
  await own.claim();
  let queued = false;
  // 引擎推送房間或血條時，合併到下一個微任務同步一次畫面資料
  const sync = () => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => { queued = false; client?.sync(); });
  };
  client = createLocalClient({
    ...handlers, storage: store, claimed: true,
    onData: (type, data) => {
      if (type === 'room' || type === 'vitals') sync();
      handlers.onData?.(type, data);
    },
  });
  store.onSave = (e) => showSaveError(e, () => handlers.onExport?.(client));
  await client.restore();
  if (own.lost) return client;
  client.world.start();
  const save = () => { if (!own.lost) client.world.saveAll().catch(() => {}); };
  window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && save());
  own.watch();
  client.start();
  return client;
}

export default createLocalClient;
