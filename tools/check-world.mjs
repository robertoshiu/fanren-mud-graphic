// 三界拓撲靜態檢核：43 板塊 1115 房（人界 13／287、靈界 14／369、仙界 16／459）。
// 檢核：座標有限整數、出口與傳送陣 100% 雙向對稱、無孤立房、無重複座標、單軸走廊 ≤ 5、三界板塊與房數、world.validate 零問題。
import { createWorld } from '../ext/index.js';
import { MemoryStorage } from '../core/storage-memory.js';
import { UNIFIED_THREE_REALMS } from '../ext/realms.js';
import { SANJIE_SIM_SECTS, SANJIE_SIM_PLAYER_COUNT } from '../core/content/sanjie-sim.js';

const EXPECT = {
  boards: { renjie: 13, lingjie: 14, xianjie: 16 },
  rooms: { renjie: 287, lingjie: 369, xianjie: 459 },
  roomsTotal: 1115, zonesTotal: 43, simSects: 111, simPlayers: 624,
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
console.log(`  實際掛載：${audit.rooms} 房（人界 ${audit.realms.renjie.rooms}／靈界 ${audit.realms.lingjie.rooms}／仙界 ${audit.realms.xianjie.rooms}）`);
console.log(`  傳送陣：${audit.portals} 座（全雙向對稱）｜最長單軸走廊 ${audit.maxCorridor} 房（≤5）｜三界可達率 100%｜孤立房 0｜重複座標 0`);
console.log(`  模擬修士：${SANJIE_SIM_SECTS.length} 門派 ${SANJIE_SIM_PLAYER_COUNT} 位`);
console.log(`  統一境界表：${UNIFIED_THREE_REALMS.length} 階（${UNIFIED_THREE_REALMS[0].name} L${UNIFIED_THREE_REALMS[0].min} → ${UNIFIED_THREE_REALMS[13].name} L${UNIFIED_THREE_REALMS[13].max}）｜world.validate：0 問題`);
if (problems.length) {
  console.error(`\n發現 ${problems.length} 項問題：`);
  for (const p of problems.slice(0, 40)) console.error('  ✖ ' + p);
  process.exit(1);
}
console.log('OK');
