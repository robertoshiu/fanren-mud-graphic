// gfx/bridge.js — 非侵入式 Daemon Hook（雙層解耦 core/ × gfx/）：
//  1) buildPackets(world, player)：由純文字引擎狀態即時組裝 6 組三界圖形封包
//     （gfx_scene／three_realms_map／realm_state／cave_abode／furnace_ui／wuchang_ui），
//     本地單機（web/local-three-realms.js）與 Node WS 伺服器（server/ws.js）共用同一份組裝器。
//  2) ingest(text)：掃描文字輸出中的招式／破境／天劫／法相事件，轉成粒子特效（vfx）觸發，
//     不動任何引擎邏輯，純文字 Telnet 模式完全不受影響。
import { realmIndexOfLevel, threeRealmByIndex, UNIFIED_THREE_REALMS } from '../core/fanren-realms.js';
import { RENJIE_ZONE_META } from '../core/content/renjie-sects.js';
import { LINGJIE_BLOCKS } from '../core/content/lingjie-sects.js';
import { XIANJIE_REGIONS } from '../core/content/xianjie-sects.js';
import { WUCHANG_QUESTS } from '../core/content/xianjie-minghan.js';

export const PLANE_LABEL = { renjie: '人界', lingjie: '靈界', xianjie: '仙界' };

export function planeOfRoom(roomOrZone) {
  const id = typeof roomOrZone === 'string' ? roomOrZone : (roomOrZone?.zone || roomOrZone?.id || '');
  if (String(id).startsWith('w-xianjie')) return 'xianjie';
  if (String(id).startsWith('w-lingjie')) return 'lingjie';
  if (String(id).startsWith('w-renjie')) return 'renjie';
  return 'lingjie';
}

function hashUid(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// 依房間所屬板塊與旗標挑程序化地貌（gfx/biomes.js 依此 id 選色盤與動態環境層）。
export function biomeOf(world, room) {
  const zone = room?.zone || '';
  const plane = planeOfRoom(room);
  const flags = Array.isArray(room?.flags) ? room.flags : (room?.flags && typeof room.flags === 'object' ? Object.keys(room.flags).filter((k) => room.flags[k]) : []);
  if (plane === 'xianjie') {
    if (/minghan|冰湖|寒/.test(room?.name || '') || zone.includes('beihan')) return 'xian_frost';
    if (/火|焚|火池/.test(room?.name || '')) return 'xian_flame';
    if (/修羅|魔|灰/.test(room?.name || '')) return 'xian_ash';
    if (/廟|古廟|殿/.test(room?.name || '')) return 'xian_temple';
    return 'xian_cloud';
  }
  if (plane === 'lingjie') {
    if (zone.includes('leiming')) return 'ling_thunder';
    if (zone.includes('feiling')) return 'ling_wild';
    if (zone.includes('diyuan')) return 'ling_demon';
    if (zone.includes('guanghan')) return 'ling_jade';
    if (zone.includes('minghe')) return 'ling_blood';
    if (zone.includes('xuetian')) return 'ling_blood';
    if (zone.includes('wilds')) return 'ling_wild';
    if (zone.includes('mojie')) return 'ling_demon';
    if (zone.includes('lingzu') || zone.includes('fengyuan-clans')) return 'ling_spirit';
    if (zone.includes('tianyuan')) return 'ling_jade';
    return 'ling_mortal';
  }
  if (zone.includes('wubianhai') || zone.includes('neixinghai') || zone.includes('waixinghai') || flags.includes('water') || /海|島|港|江/.test(room?.name || '')) return 'ren_sea';
  if (zone.includes('zhuimo')) return 'ren_mountain';
  if (zone.includes('beiji') || /冰|雪|寒/.test(room?.name || '')) return 'ren_ice';
  if (/山|谷|林|峰|門/.test(room?.name || '')) return 'ren_mountain';
  return 'ren_plain';
}

const ROBE_COLORS = { renjie: ['#5a6f8a', '#6c7f6a', '#7a6a55'], lingjie: ['#2f6f73', '#3b6e52', '#5d5a8c'], xianjie: ['#b08a3e', '#8a6fb0', '#3e7f9e'] };
function robeColor(player, world, idx) {
  const plane = planeOfRoom(player?.room?.());
  const pal = ROBE_COLORS[plane] || ROBE_COLORS.lingjie;
  const fam = player?.family || '';
  return pal[(fam ? hashUid(fam) : hashUid(player?.name || 'x')) % pal.length] || (idx % 2 ? pal[1] : pal[0]);
}

function ringPos(i, gridW, gridH) {
  const cx = Math.floor(gridW / 2), cy = Math.floor(gridH / 2);
  const spots = [[cx + 2, cy], [cx - 2, cy], [cx, cy + 2], [cx, cy - 2], [cx + 2, cy + 2], [cx - 2, cy + 2], [cx + 2, cy - 2], [cx - 2, cy - 2]];
  const s = spots[i % spots.length];
  const off = Math.floor(i / spots.length);
  return [Math.max(1, Math.min(gridW - 2, s[0] + (off && (i % 2 ? 1 : -1) * (off % 2)))), Math.max(1, Math.min(gridH - 2, s[1]))];
}

function deploysOf(l) {
  const out = [];
  const slots = l?.fanren?.slots;
  if (Array.isArray(slots)) for (const sl of slots) { if (sl && (sl.name || sl.unit)) out.push({ name: sl.name || sl.unit, unit: sl.unit || sl.name, hpPct: sl.maxHp ? Math.max(0, Math.round((sl.hp / sl.maxHp) * 100)) : 100 }); }
  return out;
}

function petOf(l) {
  const pets = l?.fanren?.pets;
  if (Array.isArray(pets) && pets.length) return pets[0]?.name || pets[0];
  if (typeof pets === 'string') return pets;
  if (pets?.active) return pets.active;
  return null;
}

function formsOf(l) {
  const f = l?.fanren;
  if (!f) return [];
  const out = [];
  if (Array.isArray(f.blood)) out.push(...f.blood.map((b) => (typeof b === 'string' ? b : b?.name || b?.id)).filter(Boolean));
  if (f.jingzhe?.form) out.push(String(f.jingzhe.form));
  else if (f.form) out.push(String(f.form));
  return [...new Set(out)];
}

export function buildScene(world, player) {
  const room = player?.room?.();
  if (!room) return null;
  const isBig = room.has?.('city') || /主殿|大殿|廣場|market|坊市|傳送殿/.test(room.name || '');
  const gridW = isBig ? 24 : 16;
  const gridH = gridW;
  const plane = planeOfRoom(room);
  const tiles = new Array(gridW * gridH).fill(0);
  const outdoor = room.has?.('outdoor');
  if (!outdoor) for (let i = 0; i < gridH; i++) for (let j = 0; j < gridW; j++) if (i === 0 || j === 0 || i === gridH - 1 || j === gridW - 1) tiles[i * gridW + j] = 1;
  const livings = room.livings ? room.livings() : [];
  const seen = new Set();
  const entities = [];
  const pushEnt = (l, idx) => {
    if (!l || l.dead || seen.has(l)) return;
    seen.add(l);
    const isPlayer = l === player;
    const isNpc = !l.isPlayer;
    const lvl = Number(world?.d?.leveling?.levelOf?.(l) ?? l.level ?? 1) || 1;
    const stage = threeRealmByIndex(realmIndexOfLevel(lvl));
    const [x, y] = isPlayer ? [Math.floor(gridW / 2), Math.floor(gridH / 2)] : ringPos(idx, gridW, gridH);
    const hpMax = Math.max(1, Number(l.maxHp) || 1);
    const deploys = deploysOf(l);
    const swords = (() => {
      if (isPlayer) {
        const nat = l.fanren?.fabao?.natal ? 1 : 0;
        const wheel = Array.isArray(l.fanren?.fabao?.wheel) ? l.fanren.fabao.wheel.length : 0;
        return Math.min(12, 3 + Math.max(nat, 0) * 2 + wheel);
      }
      return /\b劍|道人|真君|老祖|真人/.test(l.name || '') ? 3 : 0;
    })();
    entities.push({
      uid: l.uid || l.id || l.protoId || l.name,
      name: l.name || '修士',
      isPlayer, isNpc,
      hostile: !!(isNpc && (l.has?.('aggressive') || l.rank === 'boss' || l.targets?.includes?.(player))),
      rank: l.rank || null,
      level: lvl,
      realm: stage.name,
      realmIndex: stage.index,
      x, y,
      dir: l === player ? 's' : (idx % 2 ? 'w' : 'e'),
      paperdoll: { robe: isPlayer ? robeColor(player, world, idx) : (ROBE_COLORS[plane][hashUid(l.name || 'n') % 3]), title: l.title || '' },
      swords,
      pet: petOf(l),
      deploys,
      form: formsOf(l)[0] || null,
      forms: formsOf(l),
      hpPct: Math.max(0, Math.min(100, Math.round((Number(l.hp) || hpMax) / hpMax * 100))),
    });
  };
  pushEnt(player, 0);
  let idx = 1;
  for (const l of livings) { if (l === player || l.dead) continue; pushEnt(l, idx++); if (entities.length >= 28) break; }
  return {
    plane, planeLabel: PLANE_LABEL[plane], roomId: room.id, roomName: room.name || room.id,
    biome: biomeOf(world, room), aura: room.aura || world.zones.get(room.zone)?.aura || 'spirit_rich',
    gridW, gridH, tiles,
    entities,
    vfx: [],
    exits: Object.entries(room.exits || {}),
    portals: (room.portals || []).map((po) => ({ to: po.to, label: po.label || world.room(po.to)?.name || po.to })),
  };
}

export function buildMap(world, player) {
  const room = player?.room?.();
  const activePlane = planeOfRoom(room);
  const zonesOf = (plane) => [...(world?.zones?.values?.() || [])].filter((z) => planeOfRoom(z.id) === plane);
  const boards = {
    renjie: RENJIE_ZONE_META.map((m) => ({
      zone: m.zone, name: m.name, levels: m.levels, rooms: m.rooms || world.zones.get(m.zone)?.rooms?.length || 0,
      center: m.center, desc: m.desc || '', mounted: world.zones.has(m.zone),
      portalTo: (world.rooms.get(`${m.zone}/`)) || null,
    })),
    lingjie: LINGJIE_BLOCKS.map((b) => ({
      zone: b.zone, name: b.name, levels: b.levels, rooms: world.zones.get(b.zone)?.rooms?.length || 0,
      center: [b.index * 2, 0, 0], desc: b.desc || '', mounted: world.zones.has(b.zone), aura: b.aura,
    })),
    xianjie: XIANJIE_REGIONS.map((r) => ({
      zone: r.zone, name: r.name, levels: r.levels, rooms: r.rooms || world.zones.get(r.zone)?.rooms?.length || 0,
      center: r.coords || [0, 0, 0], desc: r.desc || '', mounted: world.zones.has(r.zone),
    })),
  };
  const portals = (room?.portals || []).map((po) => ({ to: po.to, name: world.room(po.to)?.name || po.to }));
  return {
    activePlane, currentRoom: room?.id || null, currentZone: room?.zone || null,
    planes: { renjie: { label: '人界', unlocked: zonesOf('renjie').length > 0 }, lingjie: { label: '靈界', unlocked: zonesOf('lingjie').length > 0 }, xianjie: { label: '仙界', unlocked: zonesOf('xianjie').length > 0 } },
    boards, unlockedPortals: portals,
    totals: { zones: world.zones.size, rooms: world.rooms.size },
  };
}

export function buildRealmState(world, player) {
  const L = Math.max(1, Math.round(Number(world?.d?.leveling?.levelOf?.(player) ?? player?.level ?? 1)));
  const stage = threeRealmByIndex(realmIndexOfLevel(L));
  let bodyInfo = {};
  try { bodyInfo = world?.d?.body?.modifiers?.(player) || {}; } catch { bodyInfo = {}; }
  const f = player?.fanren || {};
  let breakthrough = null;
  try { breakthrough = world?.d?.leveling?.status?.(player) || null; } catch { breakthrough = null; }
  return {
    realmIndex: stage.index, realmName: stage.name, realmKey: stage.id, plane: stage.plane,
    level: L, cap: stage.cap, next: stage.next, nextRealm: stage.nextRealm, mult: stage.mult, suppress: stage.suppress,
    milestone: stage.milestone, stages: UNIFIED_THREE_REALMS.map((s) => ({ index: s.index, name: s.name, min: s.min, cap: s.cap, plane: s.plane })),
    bodyLevel: Number(f.body?.tiLevel) || 1,
    resonancePct: Math.round((Number(bodyInfo.ratio) || 0) * 100),
    bodyStage: bodyInfo.stage || null,
    forms: formsOf(player),
    yuanciUnlocked: Boolean(f.yuanci || f.fabao?.yuanci || f.yuanciUnlocked),
    tribulationReady: Boolean(breakthrough?.ready ?? (stage.next ? L >= stage.cap : false)),
    lingchao: world?.state?.lingchao?.active ? { active: true, left: world.state.lingchao.left || 0 } : { active: false, left: 0 },
  };
}

export function buildWuchang(world, player) {
  const s = world?.d?.wuchang?.ensure?.(player) || player?.wuchang || { masks: [], active: null, points: 0, alert: 0, accepted: [], done: {} };
  const active = s.masks?.find?.((m) => m.codename === s.active) || s.masks?.[0] || null;
  const quests = (WUCHANG_QUESTS || []).map((q) => ({
    id: q.id, tier: q.tier || '青', name: q.name, targetName: q.targetName || q.target || '', accepted: (s.accepted || []).includes(q.id), done: Boolean(s.done?.[q.id]),
  }));
  let lots = [];
  try {
    const A = world?.d?.wuchangauction;
    lots = A?.featuredLots ? A.featuredLots() : [];
  } catch { lots = []; }
  return {
    hasMask: Boolean(active || s.masks?.length),
    masks: (s.masks || []).map((m) => ({ tier: m.tier, codename: m.codename, active: m.codename === (active?.codename || s.active) })),
    activeMask: active ? { tier: active.tier, codename: active.codename } : null,
    points: Number(s.points) || 0,
    alert: Math.max(0, Math.min(100, Math.round(Number(s.alert) || 0))),
    quests,
    auction: { cycle: s.auction?.cycle || '未開拍', items: lots.slice(0, 12), myBids: Object.entries(s.auction?.bids || {}).map(([lot, amount]) => ({ lot, amount })) },
    barterOrders: Object.entries(s.barter?.orders || {}).map(([id, o]) => ({ id, ...o })),
  };
}

export function buildPackets(world, player) {
  const packets = {};
  const scene = buildScene(world, player);
  if (scene) packets.gfx_scene = scene;
  packets.three_realms_map = buildMap(world, player);
  packets.realm_state = buildRealmState(world, player);
  try { packets.cave_abode = world.d.caveAbode.snapshot(player); } catch { /* 選配 */ }
  try { packets.furnace_ui = world.d.furnace.snapshot(player); } catch { /* 選配 */ }
  packets.wuchang_ui = buildWuchang(world, player);
  return packets;
}

// 文字 → 特效關鍵字（非侵入 hook：只讀輸出文字，不影響引擎）。
const VFX_RULES = [
  [/大庚劍陣|庚金劍氣|劍雨/, 'dageng', 'high'],
  [/辟邪神雷|九天神雷|辟邪雷/, 'bixie', 'high'],
  [/乾藍冰焰|乾藍/, 'ganlan', 'mid'],
  [/紫羅極火|紫羅|太陽精火/, 'ziluo', 'mid'],
  [/五色寒焰|五彩火池/, 'wuse', 'mid'],
  [/真言化輪|時間法則|時間晶絲/, 'time', 'mid'],
  [/驚蟄十二變|真靈法相|法相|transform/, 'form', 'mid'],
  [/天劫|雷劫|破境|渡劫/, 'tribulation', 'high'],
  [/威壓|境界壓制|鎮壓/, 'suppress', 'low'],
];

export function createBridge(app, transport) {
  return {
    app, transport, seen: 0,
    // 伺服器／本地推送的封包
    onPacket(type, data) {
      if (type === 'gfx_scene') app.onScene?.(data);
      else if (type === 'three_realms_map') app.onMap?.(data);
      else if (type === 'realm_state') app.onRealm?.(data);
      else if (type === 'cave_abode') app.onCave?.(data);
      else if (type === 'furnace_ui') app.onFurnace?.(data);
      else if (type === 'wuchang_ui') app.onWuchang?.(data);
      else if (type === 'vitals') app.onVitals?.(data);
      else if (type === 'mode') app.onMode?.(data);
      app.onRawPacket?.(type, data);
    },
    // 文字輸出：抽出純文字、判斷頻道、觸發特效
    ingest(text) {
      if (!text) return;
      const clean = String(text).replace(/\{[A-Z0-9]+\}/g, '');
      app.onText?.(clean, text);
      for (const [rx, kind, mag] of VFX_RULES) {
        if (rx.test(clean)) app.onVfx?.(kind, { mag });
      }
    },
    // 本地模式：由引擎狀態同步全部封包
    syncLocal(world, player) {
      const pk = buildPackets(world, player);
      for (const [type, data] of Object.entries(pk)) this.onPacket(type, data);
    },
  };
}

export default { buildPackets, buildScene, buildMap, buildRealmState, buildWuchang, createBridge, biomeOf, planeOfRoom };
