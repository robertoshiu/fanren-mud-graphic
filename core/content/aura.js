// 凡人修仙傳・三界篇 靈氣（aura）表：人界／靈界／仙界三種靈氣界域。
// 只做資料與 zone overlay；世界 load 會把 z.aura 保留到 w.zones.get(id).aura。
export const AURAS = Object.freeze({
  mortal_thin: {
    id: 'mortal_thin', name: '人界靈氣', short: '人界',
    desc: '凡人修仙傳・人界篇：靈氣初萌而稀薄，修仙系統完整但完整《驚蟄十二變》真靈法相須飛昇靈界方可展開；真靈古羽／精血殘片安全保留。',
    cultivation: true, battle: 'mortal_thin', jingzhe: false, systems: true,
  },
  spirit_rich: {
    id: 'spirit_rich', name: '靈界靈氣', short: '靈界',
    desc: '凡人修仙傳・靈界篇：靈氣充盈，修仙系統全開，《驚蟄十二變》完整真靈法相可用；由飛昇玉簡或本土凡途進入。',
    cultivation: true, battle: 'spirit', jingzhe: true, systems: true,
  },
  xian_qi: {
    id: 'xian_qi', name: '仙界仙靈氣', short: '仙界',
    desc: '凡人修仙傳・仙界篇：仙界 16 大板塊仙靈之氣濃郁遠勝靈界，修仙系統與仙法體系全開，《驚蟄十二變》完整變身可用；仙界另有仙元石與仙術。',
    cultivation: true, battle: 'xian', jingzhe: true, systems: true, xian: true, hybrid: true, bixie: true,
  },
});

export const AURA_RULES = Object.freeze({
  mortal_thin: { systems: true, cultivation: true, jingzhe: false, battle: 'mortal_thin', hybrid: true, bixie: true },
  spirit_rich: { systems: true, cultivation: true, jingzhe: true, battle: 'spirit', hybrid: true, bixie: true },
  xian_qi: { systems: true, cultivation: true, jingzhe: true, battle: 'xian', hybrid: true, bixie: true, xian: true },
});

// 三界板塊前綴 → 靈氣界域。
export function auraForZone(zoneId) {
  const id = String(zoneId || '');
  if (id.startsWith('w-xianjie')) return 'xian_qi';
  if (id.startsWith('w-renjie')) return 'mortal_thin';
  return 'spirit_rich';
}

// 可傳入 zone 物件 map、zone 陣列，或單一 zone；只寫 z.aura，不碰 world/rooms。
export function installAuras(zones) {
  if (!zones) return [];
  const list = Array.isArray(zones) ? zones : (zones instanceof Map ? [...zones.values()] : Object.values(zones));
  const out = [];
  for (const z of list) {
    if (!z || typeof z !== 'object' || !z.id) continue;
    z.aura = auraForZone(z.id);
    out.push(z.id);
  }
  return out;
}

export default AURAS;
