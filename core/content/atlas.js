// 三界星圖地標表（純血修仙版）：travel、areas 指令用。
// 人界九大板塊／靈界八大板塊／仙界十五大板塊的地標於世界掛載後由
// registerRealmLandmarks() 依實際房間動態登錄（只登錄名稱唯一的房間），
// 因此本檔不帶任何舊世界地名。
export const LANDMARKS = [];

// areas 指令：區域建議等級表，每界 zone 一筆（zone: 區域 id、levels: 建議等級、how: 前往方式）。
export const AREAS = [];

export const ROUTES = {};
export const PLANET_OF_ZONE = {};
export const PLANET_NAMES = { renjie: '人界', lingjie: '靈界', xianjie: '仙界' };
export const PORT_OF_PLANET = {};
export const WORLD_LANDMARKS = [];

// 把某一界的板塊房間登錄為 travel 地標（冪等；重名房間只留第一個並標 alias）。
export function registerZoneLandmarks(world, zoneIds = []) {
  const seen = new Set(LANDMARKS.map(([n]) => n));
  for (const zoneId of zoneIds) {
    const zone = world.zones.get(zoneId);
    if (!zone) continue;
    const ar = AREAS.find((a) => a.zone === zoneId);
    if (!ar) {
      const meta = zone.meta || {};
      AREAS.push({ zone: zoneId, levels: meta.levels || '', how: `${zone.name}（${meta.region || zone.world?.name || ''}）` });
    }
    for (const room of zone.rooms) {
      if (!room?.name) continue;
      if (seen.has(room.name)) { if (!LANDMARKS.some(([n]) => n === room.name)) LANDMARKS.push([room.name, room.id, { alias: true }]); continue; }
      seen.add(room.name);
      LANDMARKS.push([room.name, room.id]);
    }
  }
  return LANDMARKS.length;
}

export default { LANDMARKS, AREAS, ROUTES, PLANET_OF_ZONE, PLANET_NAMES, PORT_OF_PLANET, WORLD_LANDMARKS, registerZoneLandmarks };
