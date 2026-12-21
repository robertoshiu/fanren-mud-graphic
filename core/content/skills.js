// 凡人修仙傳・三界篇 基本功定義（純血版）。
// 只保留凡人修仙體系的基本功法：基本內功、六類兵器、輕功、招架、基本法術與讀書識字。
// 各境界的宗門武學（人界／靈界 68 門藝術／仙界仙法）由 content/lingjie-arts.js、xianjie-arts.js、
// xianjie-minghan.js 等純血內容模組於世界啟動時注入。

export const BODY_PARTS = ['頭部', '頸部', '胸口', '後心', '左肩', '右肩', '左臂', '右臂', '腰間', '小腹', '左腿', '右腿'];
export const DEFAULT_DODGE = ['但是$n身子一側，閃了開去。', '可是$n往旁邊一躍，躲過了這一招。', '$n腳步輕移，讓這一招落了空。'];
export const DEFAULT_PARRY_WEAPON = ['$n舉起$w一格，架開了這一招。', '$n手中$w斜斜一撥，化解了攻勢。'];
export const DEFAULT_PARRY_HAND = ['$n雙掌一封，硬生生擋下了這一擊。', '$n側身用手臂一格，卸去了力道。'];

const skills = {
  // ---------- 基本功 ----------
  force: { name: '基本內功', type: 'basic', desc: '吐納天地靈氣、溫養經脈的根本功法；打坐與調息皆賴於此。' },
  sword: {
    name: '基本劍法', type: 'basic',
    actions: ['$N手中$w一挺，直刺$n的$l。', '$N揮動$w，斜斜劈向$n的$l。', '$N將$w一抖，劍尖點向$n的$l。'],
  },
  unarmed: {
    name: '基本拳腳', type: 'basic',
    actions: ['$N揮拳打向$n的$l。', '$N一腳踢向$n的$l。', '$N雙掌齊出，拍向$n的$l。'],
  },
  blade: {
    name: '基本刀法', type: 'basic',
    actions: ['$N掄起$w，一刀劈向$n的$l。', '$N手中$w橫掃，刀光捲向$n的$l。', '$N反手一撩，$w由下往上削向$n的$l。'],
  },
  whip: {
    name: '基本鞭法', type: 'basic',
    actions: ['$N手腕一抖，$w像靈蛇般竄向$n的$l。', '$N將$w舞成一圈，鞭梢抽向$n的$l。', '$N一甩$w，捲向$n的$l。'],
  },
  staff: {
    name: '基本棍法', type: 'basic',
    actions: ['$N手中的$w一抖，棍影重重，點向$n的$l。', '$N將$w橫掃而出，帶著勁風擊向$n的$l。', '$N一招「直搗黃龍」，$w直直捅向$n的$l。'],
  },
  dodge: { name: '基本輕功', type: 'basic' },
  parry: { name: '基本招架', type: 'basic' },
  spells: {
    name: '基本法術', type: 'basic',
    actions: ['$N掐訣低誦，一道靈光凝成光彈射向$n的$l。', '$N指尖靈力流轉，一縷青芒打向$n的$l。', '$N神識一動，靈氣化作氣刃斬向$n的$l。'],
  },
  literate: { name: '讀書識字', type: 'basic', desc: '讀通功法秘笈、看懂丹方陣圖的根本。' },
};

export default skills;
