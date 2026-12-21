// web/local-three-realms.js — 單機核心橋接：於瀏覽器（或 Node 測試）內直接跑純血三界引擎，
// 以 BrowserStorage（fanren-gfx: 命名空間）持久化，並把 6 組三界圖形封包推送給 gfx 外殼。
// 不改動任何 core/ 引擎規則；離線單檔 dist/fanren-three-realms-graphic.html 亦由此檔進入核心。
import { createWorld, restoreState } from '../core/three-realms-index.js';
import { Session } from '../core/session.js';
import { fanrenStageOf } from '../core/fanren-realms.js';
import { buildPackets } from '../gfx/bridge.js';
import {
  GFX_PREFIX, applyEntriesAtomic, exportSave as exportGfxSave, importFanrenMudSave, resetCharacterInPlace, inspectAscendJade,
} from './save-transfer.js';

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
  }
  _key(k) { return `${this.prefix}${k}`; }
  async loadPlayer(id) {
    const raw = this.backing.getItem(this._key(`p:${id}`));
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  }
  async savePlayer(id, data) {
    this.backing.setItem(this._key(`p:${id}`), JSON.stringify(data));
    this.backing.setItem(this._key('last'), id);
  }
  async hash(pw) { return `plain$${pw}`; }
  async verify(pw, hash) { return this.passwordless || hash === `plain$${pw}`; }
  async loadState() {
    const raw = this.backing.getItem(this._key('state'));
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  }
  async saveState(obj) { this.backing.setItem(this._key('state'), JSON.stringify(obj)); }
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

export function createLocalClient({ onText, onVitals, onData, onLog, seed = 20270101, storage = null, prefix = GFX_PREFIX } = {}) {
  const store = storage || new PrefixedStorage(null, prefix);
  const logs = [];
  const logger = (...a) => { const s = a.map(String).join(' '); logs.push(s); onLog?.(s); };
  const world = createWorld({ storage: store, seed, logger });
  const conn = {
    cols: 100, kind: 'local',
    send(t) { onText?.(String(t)); },
    data(type, obj) { if (type === 'vitals') onVitals?.(obj); onData?.(type, obj); },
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
      const imp = importFanrenMudSave(raw, { targetPrefix: prefix, prefix });
      if (!imp.ok) return imp;
      const res = applyEntriesAtomic(store.backing, imp.entries);
      if (!res.ok) return res;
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

export default createLocalClient;
