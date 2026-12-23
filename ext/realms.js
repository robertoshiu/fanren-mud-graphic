// 三界 14 階境界表（圖形版顯示用）：由引擎的境界表組合，另加位面、威壓係數與里程碑說明。
import { ALL_REALMS, ALL_REALM_STAGES, IMMORTAL_REALMS, realmIndexOfLevel } from '../core/fanren-realms.js';

export { realmIndexOfLevel };

const THREE_REALM_MILESTONES = Object.freeze({
  mortal: '越國七玄門／靈界邊陲凡俗起步、維持辟穀前飲食規則',
  lianqi: '拜入人界初期七派／靈界早期七宗、開啟基礎飛劍與靈力吐納',
  zhuji: '開闢個人修仙洞府（cave）、解鎖靈獸契約與基礎煉寶',
  jiedan: '溫養本命法寶（furnace 天火煉寶爐）、參與血色禁地／虛天殿與異火初探',
  yuanying: '瞬移遁術、元嬰傀儡與五子同心魔 deploy 實體、道侶雙修深階',
  huashen: '人界極限、開啟空間節點飛昇靈界；靈界下解鎖完整《驚蟄十二變》',
  lianxu: '靈界天淵青冥衛／異族聖域、法體雙修深度共鳴',
  heti: '雷鳴洗靈池、廣寒界秘境、蠻荒八荒山真靈血池',
  daxing: '火須子／魔光入隊、抗擊魔王馬良與魔劫終局、仙界接引飛昇',
  zhenxian: '靈寰界／北寒仙域、取得無常盟面具（mask，代號貉九／貉十一）與秘市',
  jinxian: '冥寒仙府、大金源萬寶節拍賣、燭龍道與蒼流宮主線',
  taiyi: '太歲府十八層古廟、積鱗空境五城會武、灰界修羅城',
  daluo: '輪迴殿六道輪迴池、彌羅老祖時間法則傳承',
  daozu: '天庭三十六重天、三法合一決戰時間道祖古或今',
});
const THREE_REALM_PLANES = Object.freeze(['renjie', 'renjie', 'renjie', 'renjie', 'renjie', 'renjie', 'lingjie', 'lingjie', 'lingjie', 'xianjie', 'xianjie', 'xianjie', 'xianjie', 'xianjie']);
// 規格 §3.2 威壓係數（凡人 1.00× → 道祖 5.20×，嚴格遞增）。
const THREE_REALM_SUPPRESS = Object.freeze([1, 1.05, 1.12, 1.18, 1.42, 1.72, 2.05, 2.38, 2.75, 3.1, 3.55, 4.05, 4.6, 5.2]);
export const UNIFIED_THREE_REALMS = Object.freeze(ALL_REALM_STAGES.map((s) => {
  const full = ALL_REALMS.find((r) => r.id === s.id) || {};
  const immortal = IMMORTAL_REALMS.find((r) => r.id === s.id) || {};
  return Object.freeze({
    index: s.index,
    id: s.id,
    key: s.key || s.id,
    name: s.name,
    min: s.min,
    max: s.cap,
    cap: s.cap,
    next: s.next,
    nextRealm: s.nextRealm,
    entryLevel: s.min,
    mult: full.mult ?? immortal.mult ?? 1,
    suppress: THREE_REALM_SUPPRESS[s.index] ?? full.suppress ?? immortal.suppress ?? 1,
    plane: s.plane || THREE_REALM_PLANES[s.index],
    milestone: THREE_REALM_MILESTONES[s.id] || '',
  });
}));

// 等級 → 三界 14 階境界列（單一入口；等同 realmStageOfLevel）。
export function threeRealmOfLevel(level) {
  return UNIFIED_THREE_REALMS[realmIndexOfLevel(level)];
}
export function threeRealmByIndex(index) {
  return UNIFIED_THREE_REALMS[Math.max(0, Math.min(UNIFIED_THREE_REALMS.length - 1, Math.round(Number(index) || 0)))];
}
// 裝備／法寶境界需求：needRealm 可以為 stage index 0–13 或境界 id 字串。
export function realmNeedName(need) {
  if (typeof need === 'number') return threeRealmByIndex(need).name;
  return UNIFIED_THREE_REALMS.find((r) => r.id === need || r.name === need)?.name || String(need ?? '');
}
