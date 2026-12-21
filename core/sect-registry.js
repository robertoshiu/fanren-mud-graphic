// 三界宗門與流派登錄表（純血修仙版）：
// 由 realms.js 抽離而來的「非境界」資料：可拜師宗門（FAMILIES）、流派名（SCHOOLS）、出身（ORIGINS）
// 與師門名額規則。境界／等級／位面壓制一律由 fanren-realms.js（UNIFIED_THREE_REALMS）提供，
// 本檔僅 re-export，因此全專案仍以 fanren-realms.js 為境界單一真相來源。
export * from './fanren-realms.js';

import { LINGJIE_SECT_FAMILIES, LINGJIE_WORLD_NAME } from './content/lingjie-sects.js';

// 凡人修仙傳・三界篇：可拜師宗門由各界的 sect 內容模組註冊。
// 靈界 22 派（lj-*）於此登錄；人界與仙界宗門由世界守護者 daemon 依板塊資料展開。
export const FAMILIES = {
  ...LINGJIE_SECT_FAMILIES,
};

// 不屬於上列宗門的散修稱號（依 14 階統一境界對應：凡人～道祖）。
export const NO_FAMILY_RANKS = ['平民', '習武之人', '江湖好手', '一方高手', '絕世高手', '傳說強者', '煉虛真人', '合體尊者', '大乘仙人', '真仙散人', '金仙散人', '太乙散人', '大羅散人', '道祖散人'];

// 宗門流派（武功 school 欄位對應的門派名）：靈界宗門名。
export const SCHOOLS = Object.fromEntries(Object.values(LINGJIE_SECT_FAMILIES).map((f, i) => [Object.keys(LINGJIE_SECT_FAMILIES)[i], f.name]));

// 三界四種出身（人界正傳／靈界飛昇／靈界本土／仙界直通）；詳細開局流程見 daemons/lingjie.js。
export const ORIGINS = {
  'fanren-renjie': { name: '人界・凡人正傳', desc: '越國七玄門外院 L1 凡人起步，歷人界飛昇靈界、再登仙界。' },
  'fanren-ascended': { name: '靈界・化神飛昇', desc: 'L987 化神初期自天淵飛昇台起步，自選五行真靈根。' },
  'fanren-mortal': { name: '靈界・本土凡人', desc: 'L1 凡人於人族邊陲小鎮起步，享靈界 3x–5x 修煉加速。' },
  'fanren-xianjie': { name: '仙界・真仙直通', desc: 'L2027 真仙初期於靈寰界落魄山谷起步，直入仙界篇。' },
  'fanren-import': { name: '本傳飛昇玉簡', desc: '匯入 fanren-mud 舊存檔或飛昇玉簡，無損延續角色進度。' },
};

// 師門名額（v129）：人界 4 門、靈界 4 門、仙界 3 門，三界合計最多同時保有 11 門。
export const EXTRA_SECT_WORLDS = Object.freeze([]);
export const SECT_SLOTS_PER_REGION = 2;
export const RENJIE_WORLD_REGION = '凡人修仙傳・人界篇';
export const RENJIE_WORLD_ALIASES = Object.freeze(['凡人修仙・人界篇']);
export const LINGJIE_WORLD_REGION = '凡人修仙傳・靈界篇';
export const XIANJIE_WORLD_REGION = '凡人修仙傳・仙界篇';
export const RENJIE_SECT_SLOTS = 4;
export const LINGJIE_SECT_SLOTS = 4;
export const XIANJIE_SECT_SLOTS = 3;
export const SANJIE_TOTAL_SECT_SLOTS = RENJIE_SECT_SLOTS + LINGJIE_SECT_SLOTS + XIANJIE_SECT_SLOTS; // 11
export const isRenjieWorldRegion = (region) => region === RENJIE_WORLD_REGION || RENJIE_WORLD_ALIASES.includes(region);
export const normalizeSectRegion = (region) => (isRenjieWorldRegion(region) ? RENJIE_WORLD_REGION : region);
export const sectLimit = (region) => (
  isRenjieWorldRegion(region) ? RENJIE_SECT_SLOTS
    : region === LINGJIE_WORLD_REGION ? LINGJIE_SECT_SLOTS
      : region === XIANJIE_WORLD_REGION ? XIANJIE_SECT_SLOTS : 1
);
export const SECT_TOTAL_SLOTS = 13;
export const TOTAL_SECT_SLOTS = 17;
export const SECT_TOTAL_SLOTS_WITH_LINGJIE = TOTAL_SECT_SLOTS;
// 人界 25 派（rj-*）註冊時的舊大界名即時正規化為 RENJIE_WORLD_REGION（冪等）。
export function normalizeRenjieFamilyWorlds() {
  let changed = 0;
  for (const id of Object.keys(FAMILIES)) {
    if (!id.startsWith('rj-')) continue;
    const fam = FAMILIES[id];
    if (!fam || fam.world === RENJIE_WORLD_REGION || !isRenjieWorldRegion(fam.world)) continue;
    FAMILIES[id] = { ...fam, world: RENJIE_WORLD_REGION };
    changed++;
  }
  return changed;
}

// ── 14 階統一境界（凡人→道祖）的屬性成長表：REALMS[realmIndex] 供氣血／精神／內力與技能上限倍率使用。
// 0–8 為凡人～大乘九階；9–13（真仙～道祖）由 IMMORTAL_REALMS 提供（entity.js immortalRealmStat）。
export const REALMS = Object.freeze([
  { id: 'mortal', name: '凡人', exp: 0, neili: 0, hp: 0, jing: 0, mult: 1.0, attrBonus: 0, basicBonus: 0, minLevel: 1, entryLevel: 1 },
  { id: 'lianqi', name: '練氣', exp: 1000, neili: 100, hp: 40, jing: 20, mult: 1.1, attrBonus: 0.2, basicBonus: 0.1, minLevel: 19, entryLevel: 20 },
  { id: 'zhuji', name: '築基', exp: 10000, neili: 300, hp: 120, jing: 60, mult: 1.15, attrBonus: 0.3, basicBonus: 0.15, minLevel: 229, entryLevel: 230 },
  { id: 'jiedan', name: '結丹', exp: 60000, neili: 600, hp: 300, jing: 120, mult: 1.25, attrBonus: 0.5, basicBonus: 0.25, minLevel: 458, entryLevel: 459 },
  { id: 'yuanying', name: '元嬰', exp: 250000, neili: 1200, hp: 600, jing: 250, mult: 1.35, attrBonus: 0.7, basicBonus: 0.35, minLevel: 665, entryLevel: 666 },
  { id: 'huashen', name: '化神', exp: 1000000, neili: 2400, hp: 1200, jing: 500, mult: 1.45, attrBonus: 0.9, basicBonus: 0.45, minLevel: 986, entryLevel: 987 },
  { id: 'lianxu', name: '煉虛', exp: 2500000, neili: 4800, hp: 2400, jing: 1000, mult: 1.55, attrBonus: 1.1, basicBonus: 0.55, minLevel: 1110, entryLevel: 1111 },
  { id: 'heti', name: '合體', exp: 5000000, neili: 9600, hp: 4800, jing: 2000, mult: 1.65, attrBonus: 1.3, basicBonus: 0.65, minLevel: 1368, entryLevel: 1369 },
  { id: 'daxing', name: '大乘', exp: 9000000, neili: 19200, hp: 9600, jing: 4000, mult: 1.8, attrBonus: 1.6, basicBonus: 0.8, minLevel: 1687, entryLevel: 1688 },
]);
