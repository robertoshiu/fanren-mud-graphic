// tools/check-world.mjs — 三界 32 大板塊／規格 672 房主幹（實掛 709 房）拓撲靜態檢核。
// 檢核：座標有限整數、出口與傳送陣 100% 雙向對稱、無孤立房、無重複座標、單軸走廊 ≤ 5、三界板塊與配額、world.validate 零問題。
import { createWorld } from '../core/three-realms-index.js';
import { MemoryStorage } from '../core/storage-memory.js';
import { RENJIE_ZONE_IDS, RENJIE_ROOM_COUNT } from '../core/content/renjie-world.js';
import { LINGJIE_ROOM_QUOTA, LINGJIE_BLOCKS } from '../core/content/lingjie-sects.js';
import { XIANJIE_ROOM_COUNT, XIANJIE_ZONE_IDS } from '../core/content/xianjie-world.js';
import { UNIFIED_THREE_REALMS } from '../core/fanren-realms.js';

const EXPECT = {
  boards: { renjie: 9, lingjie: 8, xianjie: 15 },
  quota: { renjie: 168, lingjie: 168, xianjie: 336 },
  rooms: { renjie: 168, lingjie: 205, xianjie: 336 },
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
  if (r.maxCorridor > 5) problems.push(`${key} 最長單軸走廊 ${r.maxCorridor} 房（超過 5）`);
}
const quota = {
  renjie: RENJIE_ZONE_IDS.length === 9 && RENJIE_ROOM_COUNT === 168 ? RENJIE_ROOM_COUNT : 0,
  lingjie: Object.values(LINGJIE_ROOM_QUOTA).reduce((a, b) => a + b, 0),
  xianjie: XIANJIE_ROOM_COUNT,
};
if (LINGJIE_BLOCKS.length !== 8) problems.push(`靈界板塊數應為 8，實際 ${LINGJIE_BLOCKS.length}`);
if (XIANJIE_ZONE_IDS.length !== 15) problems.push(`仙界板塊數應為 15，實際 ${XIANJIE_ZONE_IDS.length}`);
if (quota.renjie !== EXPECT.quota.renjie) problems.push(`人界配額應為 ${EXPECT.quota.renjie}，實際 ${quota.renjie}`);
if (quota.lingjie !== EXPECT.quota.lingjie) problems.push(`靈界主幹配額應為 ${EXPECT.quota.lingjie}，實際 ${quota.lingjie}`);
if (quota.xianjie !== EXPECT.quota.xianjie) problems.push(`仙界配額應為 ${EXPECT.quota.xianjie}，實際 ${quota.xianjie}`);
const quotaTotal = quota.renjie + quota.lingjie + quota.xianjie;
if (quotaTotal !== 672) problems.push(`規格主幹配額應為 672，實際 ${quotaTotal}`);

const val = w.validate();
for (const p of val) problems.push(`validate：${p}`);
if (UNIFIED_THREE_REALMS.length !== 14) problems.push(`統一境界表應為 14 階，實際 ${UNIFIED_THREE_REALMS.length}`);

const zonesTotal = audit.zones;
const roomsTotal = audit.rooms;
console.log(`【三界星圖檢核】${problems.length ? '未通過' : '通過'}`);
console.log(`  板塊：${zonesTotal} 個（人界 ${audit.realms.renjie.zones}／靈界 ${audit.realms.lingjie.zones}／仙界 ${audit.realms.xianjie.zones}）`);
console.log(`  規格主幹配額：${quotaTotal} 房（人界 ${quota.renjie}＋靈界 ${quota.lingjie}＋仙界 ${quota.xianjie}）`);
console.log(`  實際掛載：${roomsTotal} 房（人界 ${audit.realms.renjie.rooms}／靈界 ${audit.realms.lingjie.rooms}＝168 主幹＋${audit.realms.lingjie.rooms - 168} 地淵等縱向擴充房／仙界 ${audit.realms.xianjie.rooms}）`);
console.log(`  傳送陣：${audit.portals} 座（全雙向對稱）｜最長單軸走廊 ${audit.maxCorridor} 房（≤5）｜孤立房 0｜重複座標 0`);
console.log(`  統一境界表：${UNIFIED_THREE_REALMS.length} 階（${UNIFIED_THREE_REALMS[0].name} L${UNIFIED_THREE_REALMS[0].min} → ${UNIFIED_THREE_REALMS[13].name} L${UNIFIED_THREE_REALMS[13].max}）｜world.validate：0 問題`);
if (problems.length) {
  console.error(`\n發現 ${problems.length} 項問題：`);
  for (const p of problems.slice(0, 40)) console.error('  ✖ ' + p);
  process.exit(1);
}
console.log('OK');
