// 三界篇內容組裝：純人界／靈界／仙界共用。不引入任何舊世界 zone、武功或文案。
// 世界掛載順序（見 core/three-realms-index.js）：
//   1) 基本功＋靈界 68 門藝術表（此檔）
//   2) lingjie.install() 掛載靈界八大板塊 168 房主幹＋地淵擴充房、22 派、99 模擬玩家
//   3) lingjie.installRenjie() 掛載人界九大板塊 168 房（24 宗門）
//   4) lingjie.installXianjie() 掛載仙界十五大板塊 336 房（17 勢力、真仙～道祖）
import skills from './skills.js';
import {
  installLingjieArts, lingjieManualItems, LINGJIE_ARTS, LINGJIE_INHERITED_ARTS, LINGJIE_OPPORTUNITY_ARTS,
} from './lingjie-arts.js';
import { PURE_LINGJIE_ITEMS as RAW_PURE_ITEMS } from './lingjie-pure-items.js';

// 三界武功表起手：基本功 ＋ 靈界獨立藝術表（七門本脈繼承藝術與機緣藝術以靈界定義覆蓋）。
export function threeRealmsSkills() {
  const table = installLingjieArts({ ...skills });
  for (const id of [...Object.keys(LINGJIE_INHERITED_ARTS), ...Object.keys(LINGJIE_OPPORTUNITY_ARTS)]) table[id] = LINGJIE_ARTS[id];
  return table;
}

// 通用物品原型（鋼劍、丹藥、妖獸皮、靈界師尊秘笈等）；只含三界 NPC／模擬玩家／宗門商店引用 ids。
export const THREE_REALMS_ITEMS = Object.freeze({
  ...RAW_PURE_ITEMS,
  ...lingjieManualItems(),
});

export const THREE_REALMS_HELP = Object.freeze({
  index: '凡人修仙傳・三界篇：人界（L1–L1110）／靈界（L1–L2026）／仙界（L2027–L4599）。輸入 guide 看導引目錄、help 看指令。',
});

export function threeRealmsContent() {
  return {
    zones: [],
    skills: threeRealmsSkills(),
    emotes: {},
    help: { ...THREE_REALMS_HELP },
    poems: {},
    items: { ...THREE_REALMS_ITEMS },
  };
}

export default threeRealmsContent;
