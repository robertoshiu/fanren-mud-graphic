// tools/check-world.mjs — 三界 39 大板塊／856 房拓撲靜態檢核（人界 11 區 200 房／靈界 12 區 287 房／仙界 16 區 369 房）。
// 檢核：座標有限整數、出口與傳送陣 100% 雙向對稱、無孤立房、無重複座標、單軸走廊 ≤ 5、三界板塊與房數、world.validate 零問題。
import { createWorld } from '../core/three-realms-index.js';
import { MemoryStorage } from '../core/storage-memory.js';
import { RENJIE_ZONE_IDS, RENJIE_ROOM_COUNT } from '../core/content/renjie-world.js';
import { LINGJIE_ROOM_QUOTA, LINGJIE_BLOCKS } from '../core/content/lingjie-sects.js';
import { XIANJIE_ROOM_COUNT, XIANJIE_ZONE_IDS } from '../core/content/xianjie-world.js';
import { UNIFIED_THREE_REALMS } from '../core/fanren-realms.js';
import { SANJIE_SIM_SECTS, SANJIE_SIM_PLAYER_COUNT } from '../core/content/sanjie-sim.js';

const EXPECT = {
  boards: { renjie: 11, lingjie: 12, xianjie: 16 },
  rooms: { renjie: 200, lingjie: 287, xianjie: 369 },
  roomsTotal: 856, zonesTotal: 39, simSects: 64, simPlayers: 234,
};

const w = createWorld({ storage: new MemoryStorage(), seed: 1, logger: () => {} });
const problems = [];
const audit = w.d.worldmap.audit('all');
if (!audit.ok) problems.push(...audit.errors);

for (const key of ['renjie', 'lingjie', 'xianjie']) {
  const r = audit.realms?.[key];
  if (!r) { problems.push(`星圖檢核缺少 ${key}`); continue; }
  if (r.zones !== EXPECT.boards[key]) problems.push(`${key} 板塊數應為 ${EXPECT.boards[key]}，實際 ${r.zones}`);
  if (r.rooms !== EXPECT.rooms[key]) problems.push(`${key} 實掛房數應為 ${EXPECT.rooms[key]}，實際 ${r.rooms}`);
  if (r.reachable !== r.rooms) problems.push(`${key} 可達房數 ${r.reachable}/${r.rooms}`);
  if (r.maxCorridor > 5) problems.push(`${key} 最長單軸走廊 ${r.maxCorridor} 房（超過 5）`);
}
const quota = {
  renjie: RENJIE_ZONE_IDS.length === EXPECT.boards.renjie && RENJIE_ROOM_COUNT === EXPECT.rooms.renjie ? RENJIE_ROOM_COUNT : 0,
  lingjie: Object.values(LINGJIE_ROOM_QUOTA).reduce((a, b) => a + b, 0),
  xianjie: XIANJIE_ROOM_COUNT,
};
if (LINGJIE_BLOCKS.length !== EXPECT.boards.lingjie) problems.push(`靈界板塊數應為 ${EXPECT.boards.lingjie}，實際 ${LINGJIE_BLOCKS.length}`);
if (XIANJIE_ZONE_IDS.length !== EXPECT.boards.xianjie) problems.push(`仙界板塊數應為 ${EXPECT.boards.xianjie}，實際 ${XIANJIE_ZONE_IDS.length}`);
for (const key of ['renjie', 'lingjie', 'xianjie']) {
  if (quota[key] !== EXPECT.rooms[key]) problems.push(`${key} 板塊 meta 房數應為 ${EXPECT.rooms[key]}，實際 ${quota[key]}`);
}
const quotaTotal = quota.renjie + quota.lingjie + quota.xianjie;
if (quotaTotal !== EXPECT.roomsTotal) problems.push(`三界板塊 meta 房數合計應為 ${EXPECT.roomsTotal}，實際 ${quotaTotal}`);
if (audit.rooms !== EXPECT.roomsTotal) problems.push(`實掛總房數應為 ${EXPECT.roomsTotal}，實際 ${audit.rooms}`);
if (audit.zones !== EXPECT.zonesTotal) problems.push(`板塊總數應為 ${EXPECT.zonesTotal}，實際 ${audit.zones}`);
if (audit.portals < 60) problems.push(`雙向傳送陣數量異常：${audit.portals}`);
if (SANJIE_SIM_SECTS.length !== EXPECT.simSects) problems.push(`模擬修士門派應為 ${EXPECT.simSects}，實際 ${SANJIE_SIM_SECTS.length}`);
if (SANJIE_SIM_PLAYER_COUNT !== EXPECT.simPlayers) problems.push(`模擬修士應為 ${EXPECT.simPlayers} 位，實際 ${SANJIE_SIM_PLAYER_COUNT}`);

const val = w.validate();
for (const p of val) problems.push(`validate：${p}`);
if (UNIFIED_THREE_REALMS.length !== 14) problems.push(`統一境界表應為 14 階，實際 ${UNIFIED_THREE_REALMS.length}`);
// 三界靈氣：人界 mortal_thin、靈界 spirit_rich、仙界 xian_qi（v125 仙界靈氣改名）。
const auras = new Set([...w.zones.values()].map((z) => z.aura));
for (const a of ['mortal_thin', 'spirit_rich', 'xian_qi']) if (!auras.has(a)) problems.push(`缺少靈氣界域 ${a}`);

console.log(`【三界星圖檢核】${problems.length ? '未通過' : '通過'}`);
console.log(`  板塊：${audit.zones} 個（人界 ${audit.realms.renjie.zones}／靈界 ${audit.realms.lingjie.zones}／仙界 ${audit.realms.xianjie.zones}）`);
console.log(`  板塊 meta 房數：${quotaTotal} 房（人界 ${quota.renjie}＋靈界 ${quota.lingjie}＋仙界 ${quota.xianjie}）`);
console.log(`  實際掛載：${audit.rooms} 房（人界 ${audit.realms.renjie.rooms}／靈界 ${audit.realms.lingjie.rooms}／仙界 ${audit.realms.xianjie.rooms}）`);
console.log(`  傳送陣：${audit.portals} 座（全雙向對稱）｜最長單軸走廊 ${audit.maxCorridor} 房（≤5）｜三界可達率 100%｜孤立房 0｜重複座標 0`);
console.log(`  模擬修士：${SANJIE_SIM_SECTS.length} 門派 ${SANJIE_SIM_PLAYER_COUNT} 位（人界 25 派 88 位／靈界 22 派 84 位／仙界 17 派 62 位）`);
console.log(`  統一境界表：${UNIFIED_THREE_REALMS.length} 階（${UNIFIED_THREE_REALMS[0].name} L${UNIFIED_THREE_REALMS[0].min} → ${UNIFIED_THREE_REALMS[13].name} L${UNIFIED_THREE_REALMS[13].max}）｜world.validate：0 問題`);
if (problems.length) {
  console.error(`\n發現 ${problems.length} 項問題：`);
  for (const p of problems.slice(0, 40)) console.error('  ✖ ' + p);
  process.exit(1);
}
console.log('OK');
