// 頭冠、鞋、手套護手、飾品 → 外觀：[造型, 染色]。造型的前兩個字母是種類：cr 冠、bo 靴、gl 手套（換材質）、br 護腕（換材質）、
// mi 護心鏡、be 玉帶、pe 玉珮、ma 面具、ho 浮在身邊的法寶。沒列到的依部位給基本款。
const G = 'w-lingjie-gear/lj-gear-', R = 'renjie/sj-rj-', X = 'xian/sj-', M = 'w-mortal-gear/mortal-t0-', T = 'w-lingjie-tianyuan/huashen-', C = 'w-lingjie-canon/', L = 'w-lingjie-treasure/', S = 'w-xianjie-gear/';
const STEP = ['lianqi', 'lianqi_zhuji', 'jiedan', 'yuanying', 'huashen', 'lianxu', 'heti', 'daxing'];
const HUE = [null, [0.72, 1.04, 0.80], [1.14, 0.98, 0.64], [0.70, 0.90, 1.20], [0.92, 0.76, 1.20], [0.68, 1.02, 1.12], [1.20, 0.80, 0.62], [1.18, 1.10, 0.84]]; // 靈界八階同款，逐階換色（和背包圖示同一組顏色）
const line = (part, look) => Object.fromEntries(STEP.map((s, i) => [`${G}${s}-${part}`, HUE[i] ? [look, HUE[i]] : [look]]));
export const GEARS = {
  // 頭冠
  [`${M}head`]: ['cr_scarf'], [`${R}t1-head`]: ['cr_wood'], [`${R}t2-head`]: ['cr_ice'], [`${R}t3-head`]: ['cr_pearl'], [`${R}t4-head`]: ['cr_xutian', [1.48, 1.50, 1.58]], [`${R}t5-head`]: ['cr_gold'], ...line('crown', 'cr_jade'), [`${T}crown`]: ['cr_jade', [1.08, 0.86, 1.08]],
  [`${X}x1-head`]: ['cr_star'], [`${X}x2-head`]: ['cr_lotus'], [`${X}x3-head`]: ['cr_dipper'], [`${X}x4-head`]: ['cr_tower'], [`${X}x5-head`]: ['cr_time'],
  // 鞋
  [`${M}feet`]: ['bo_straw'], [`${R}t1-feet`]: ['bo_cloth'], [`${R}t2-feet`]: ['bo_wind'], [`${R}t3-feet`]: ['bo_cloud', [0.90, 0.98, 1.10]], [`${R}t4-feet`]: ['bo_xutian'], [`${R}t5-feet`]: ['bo_void'], ...line('boots', 'bo_cloud'), [`${T}boots`]: ['bo_cloud', [1.08, 0.88, 1.08]],
  [`${X}x1-feet`]: ['bo_jade'], [`${X}x2-feet`]: ['bo_jade', [1.10, 1.00, 0.70]], [`${X}x3-feet`]: ['bo_star'], [`${X}x4-feet`]: ['bo_armor'], [`${X}x5-feet`]: ['bo_chaos'],
  // 手套護手
  [`${M}hands`]: ['gl_cloth'], [`${R}t1-hands`]: ['gl_iron'], [`${R}t2-hands`]: ['gl_silk'], [`${R}t3-hands`]: ['gl_gold'], [`${R}t4-hands`]: ['gl_dark'], [`${R}t5-hands`]: ['gl_gold', [1.30, 0.92, 0.84]], ...line('gauntlets', 'gl_rune'),
  [`${X}x1-hands`]: ['gl_jade'], [`${X}x2-hands`]: ['gl_iron', [0.84, 1.02, 1.26]], [`${X}x3-hands`]: ['gl_star'], [`${X}x4-hands`]: ['gl_gold', [1.12, 1.04, 0.92]], [`${X}x5-hands`]: ['gl_dao'],
  // 飾品：護腕、玉帶、護心鏡、玉珮、面具
  [`${M}accessory`]: ['br_cloth'], [`${R}t1-accessory`]: ['br_iron'], [`${R}t2-accessory`]: ['br_dark'], ...line('belt', 'be_jade'), [`${T}belt`]: ['be_jade', [1.08, 0.86, 1.08]],
  [`${R}t3-accessory`]: ['mi_star'], [`${R}t5-accessory`]: ['mi_gold'], [`${X}x1-accessory`]: ['mi_jade'], [`${X}x2-accessory`]: ['mi_gold', [1.08, 1.04, 0.78]], [`${X}x3-accessory`]: ['mi_star', [0.72, 0.84, 1.24]], [`${X}x4-accessory`]: ['mi_nine'],
  [`${R}t4-accessory`]: ['pe_xuan'], [`${X}x5-accessory`]: ['pe_dao'], 'xian/wuchang-mask': ['ma_mask'],
  // 飾品：浮在身邊的法寶
  [`${L}yuanhe-wuji-shan`]: ['ho_mountain'], [`${L}heifeng-qi`]: ['ho_banner_soul'], [`${L}xutian-ding-qianlan`]: ['ho_cauldron', [0.82, 1.00, 1.24]], [`${C}qianlan-ding`]: ['ho_cauldron_blue'], 'w-lingjie-fengyuan-clans/tianpeng-feather': ['ho_feather_gold'], [`${C}wuse-kongque-yu`]: ['ho_feather_peacock'],
  [`${C}shanhe-zhu`]: ['ho_pearl_water'], [`${S}pojie-zhu`]: ['ho_pearl_dark'], [`${C}tiange-fu`]: ['ho_talisman'], [`${C}jiugong-tiangan-tu`]: ['ho_chart'], [`${S}hundun-wanling-bang`]: ['ho_scroll'], [`${S}zhangtian-ping-full`]: ['ho_bottle_jade'], [`${S}suiyue-shendeng`]: ['ho_lamp'],
  'renjie/qingning-jing': ['ho_mirror', [0.72, 1.20, 0.95]], [`${S}xingyue-baojing`]: ['ho_mirror', [0.90, 1.02, 1.38]], 'renjie/hunyuan-bo': ['ho_bowl'], [`${C}guanghan-yi`]: ['ho_armillary'], [`${C}musheng-zhu`]: ['ho_pearl_white', [0.60, 1.20, 0.68]], [`${S}taiyi-danlu`]: ['ho_furnace'],
  [`${C}bikong-san`]: ['ho_umbrella_jade'], [`${C}tiangang-yin`]: ['ho_seal_jade'], [`${C}jinglin-dun`]: ['ho_shield_scale'], [`${C}taiyi-qingshan`]: ['ho_mountain_jade'], [`${C}jindu-jinling-pan`]: ['ho_disc'],
  [`${S}liudao-lunhui-pan`]: ['ho_wheel_six'], [`${C}wuse-bingyan-fabao`]: ['ho_flame_blue'], 'renjie/huangluo-san': ['ho_umbrella'],
};
const BASIC = { head: 'cr_wood', feet: 'bo_cloth', hands: 'gl_cloth', acc: 'pe_xuan' };
export const PARTS = ['head', 'feet', 'hands', 'acc'];
// 手套與護腕的材質：暗、中、亮、鑲邊；紋路 weave 布紋、plate 甲片、star 星點
export const MATS = {
  gl_cloth: [[58, 48, 40], [150, 132, 108], [206, 190, 164], [120, 98, 74], 'weave'], gl_iron: [[34, 38, 44], [108, 116, 126], [206, 214, 222], [66, 72, 80], 'plate'], gl_silk: [[92, 104, 122], [206, 216, 228], [250, 252, 255], [140, 178, 214], 'weave'], gl_gold: [[22, 20, 20], [70, 62, 58], [168, 146, 104], [214, 168, 74], 'plate'],
  gl_dark: [[24, 18, 36], [74, 58, 104], [150, 130, 186], [168, 172, 190], 'weave'], gl_rune: [[26, 28, 32], [74, 78, 82], [138, 142, 144], [196, 164, 92], 'plate'], gl_jade: [[86, 110, 100], [206, 226, 214], [252, 255, 252], [214, 176, 92], 'plate'], gl_star: [[14, 18, 44], [48, 60, 118], [120, 142, 214], [196, 206, 228], 'star'], gl_dao: [[120, 98, 60], [232, 220, 190], [255, 254, 246], [228, 184, 82], 'star'],
  br_cloth: [[62, 50, 40], [158, 138, 110], [210, 194, 166], [112, 88, 64], 'weave'], br_iron: [[36, 40, 46], [116, 124, 134], [214, 220, 228], [78, 84, 92], 'plate'], br_dark: [[16, 18, 24], [58, 64, 78], [138, 148, 168], [150, 118, 66], 'plate'],
};
// 引擎送來的配件代號 → 外觀。kit：{ head, feet, hands, acc }，每個是 [造型, 染色]；什麼都沒戴回傳 null
export function kitOf(worn) {
  if (!worn) return null; const kit = {}; for (const p of PARTS) if (worn[p]) kit[p] = GEARS[worn[p]] || [BASIC[p]];
  return Object.keys(kit).length ? kit : null;
}
