// 兵器 → 外觀：[造型, 染色]。170 件歸成約 56 種造型，同一種的不同階以染色區分。沒列到的依類別給基本款。
const L = 'w-lingjie-treasure/', G = 'w-lingjie-gear/lj-gear-', R = 'renjie/sj-rj-', X = 'xian/sj-', M = 'w-mortal-gear/mortal-t0-';
const TIER = [null, [0.92, 1.05, 0.98], [1.02, 0.96, 1.10], [0.86, 1.02, 1.20], [1.14, 0.98, 0.88], [0.98, 0.88, 1.18], [1.18, 1.06, 0.80], [1.16, 1.12, 1.06]], STEP = ['lianqi', 'lianqi_zhuji', 'jiedan', 'yuanying', 'huashen', 'lianxu', 'heti', 'daxing'];
const line = (cat, look) => Object.fromEntries(STEP.map((s, i) => [`${G}${s}-${cat}`, [look, TIER[i]]]));  // 靈界八階同款，逐階換色
export const ARMORY = {
  // 劍
  'w-lingjie-mortal/peach-wood-sword': ['sw_wood'], [`${M}sword`]: ['sw_wood', [0.78, 0.86, 0.92]], 'common/steel-sword': ['sw_steel'], 'renjie/qingfeng-sword': ['sw_steel', [0.86, 1.04, 1.06]], [`${R}t1-sword`]: ['sw_steel', [0.80, 1.06, 0.98]], 'w-lingjie-tianyuan/huashen-sword': ['sw_steel', [1.08, 1.06, 1.12]], [`${R}t2-sword`]: ['sw_steel', [0.62, 0.66, 0.74]],
  [`${L}qingzhu-fengyun-sword`]: ['sw_jade'], 'xian/qingzhufengyun-jian': ['sw_jade', [0.94, 1.04, 0.92]], [`${X}x1-sword`]: ['sw_jade', [1.06, 1.12, 1.10]], [`${L}qingyuan-gujian`]: ['sw_jade', [0.78, 0.94, 1.14]], [`${R}t4-sword`]: ['sw_jade', [0.72, 0.90, 1.28]],
  ...line('sword', 'sw_rune'), [`${R}t3-sword`]: ['sw_thunder'], 'w-lingjie-fengyuan-clans/zixiao-sword': ['sw_thunder', [0.86, 0.72, 1.28]], 'xian/liuyun-zidian-jian': ['sw_thunder', [0.78, 0.84, 1.36]], 'renjie/hanbing-jian': ['sw_ice'], [`${X}x2-sword`]: ['sw_ice', [0.72, 0.86, 1.10]],
  'xian/jinyuan-fenguang-jian': ['sw_gold'], 'xian/jinyuan-can-jian': ['sw_gold', [0.82, 0.78, 0.70]], [`${X}x3-sword`]: ['sw_gold', [1.10, 1.08, 1.10]], 'w-lingjie-tianyuan/xuantian-zhanling-jian': ['x_zhanling'], 'w-lingjie-canon/xuantian-zhanling-jian': ['x_zhanling'], [`${X}x4-sword`]: ['sw_dark'], [`${R}t5-sword`]: ['sw_dark', [0.80, 0.86, 1.30]], [`${X}x5-sword`]: ['sw_dao'],
  'w-lingjie-canon/wanjian-tu': ['x_wanjian'],
  // 刀
  'common/iron-blade': ['bl_iron'], [`${M}blade`]: ['bl_iron', [0.86, 0.80, 0.72]], 'renjie/xuantie-dao': ['bl_iron', [0.70, 0.74, 0.84]], [`${R}t1-blade`]: ['bl_iron', [1.12, 1.12, 1.16]], [`${R}t2-blade`]: ['bl_frost'], [`${L}qixing-yueren`]: ['bl_frost', [1.06, 1.06, 1.16]], 'xian/yingang-liekong-ren': ['bl_frost', [0.90, 0.98, 1.10]],
  ...line('blade', 'bl_magic'), [`${R}t3-blade`]: ['bl_magic', [0.80, 0.80, 0.86]], [`${L}xueyu-xiuluo-dao`]: ['bl_blood'], 'w-lingjie-mojie/maliang-xueji-dao': ['bl_blood', [0.90, 0.80, 0.94]], [`${R}t4-blade`]: ['bl_blood', [1.14, 0.90, 0.84]], [`${L}qinglong-zhantao`]: ['bl_dragon'], [`${L}xuantian-ruyi-ren`]: ['bl_dragon', [0.94, 0.90, 1.24]], [`${R}t5-blade`]: ['bl_dragon', [1.06, 0.98, 0.82]],
  [`${X}x1-blade`]: ['bl_gold'], [`${X}x2-blade`]: ['bl_gold', [1.08, 1.04, 0.90]], [`${X}x3-blade`]: ['bl_gold', [0.92, 0.96, 1.18]], [`${X}x5-blade`]: ['bl_gold', [1.18, 1.16, 1.16]], [`${X}x4-blade`]: ['st_halberd'], 'w-lingjie-mojie/xuanti-heibi': ['bl_dagger'], 'w-xianjie-gear/mozu-xuefan': ['x_banner', [1.50, 0.62, 0.52]],
  'renjie/wulong-duo': ['bl_duo'], 'w-xianjie-gear/tianhu-huaxuedao': ['bl_fox'], 'w-lingjie-canon/xuanguang-ren': ['bl_frost', [0.62, 0.86, 1.20]],
  // 棍棒槍尺
  [`${M}staff`]: ['st_wood'], [`${R}t1-staff`]: ['st_iron'], [`${R}t2-staff`]: ['st_iron', [0.86, 0.92, 1.06]], ...line('staff', 'st_gold'), [`${R}t3-staff`]: ['st_gold', [0.80, 1.02, 1.20]], [`${R}t5-staff`]: ['st_gold', [1.12, 0.94, 0.86]], [`${X}x1-staff`]: ['st_gold', [1.10, 1.10, 1.14]], [`${X}x2-staff`]: ['st_gold', [1.22, 1.10, 0.80]],
  [`${R}t4-staff`]: ['st_thunder'], [`${L}leiluo-zhentian-gun`]: ['st_thunder', [0.90, 0.92, 1.20]], [`${X}x3-staff`]: ['st_dao'], [`${X}x4-staff`]: ['st_dao', [1.10, 1.02, 0.84]], [`${X}x5-staff`]: ['st_dao', [0.94, 0.90, 1.16]], [`${L}jinlei-zhuzhang`]: ['st_root', [1.20, 1.06, 0.66]], 'xian/dongyi-shenmu-zhang': ['st_root'], 'xian/shikongjie-zhanji': ['st_halberd', [0.84, 0.76, 1.10]],
  [`${L}pingtian-chi`]: ['x_pingtian'], [`${L}baling-chi`]: ['x_baling'], [`${L}potian-chui`]: ['x_hammer'], 'w-lingjie-fengyuan-clans/tianpeng-spear': ['x_spear'],
  'renjie/qingzhu-staff': ['st_bamboo'],
  // 鞭索
  [`${M}whip`]: ['wh_hemp'], [`${R}t1-whip`]: ['wh_hemp', [1.10, 1.12, 1.18]], [`${R}t2-whip`]: ['wh_hemp', [0.92, 1.06, 1.24]], ...line('whip', 'wh_chain'), [`${R}t3-whip`]: ['wh_chain', [1.10, 1.02, 0.90]], [`${R}t4-whip`]: ['wh_chain', [0.90, 0.80, 1.16]], [`${L}bingpo-hanjing-suo`]: ['wh_ice'], [`${L}xuantian-xianteng-bian`]: ['wh_vine'], [`${L}wanling-fulong-bian`]: ['wh_dragon', [0.76, 1.06, 0.90]],
  [`${R}t5-whip`]: ['wh_dragon'], [`${X}x1-whip`]: ['wh_dragon', [1.06, 1.08, 1.12]], [`${X}x2-whip`]: ['wh_dragon', [1.14, 1.06, 0.84]], [`${X}x3-whip`]: ['wh_dragon', [0.86, 0.96, 1.26]], [`${X}x4-whip`]: ['wh_dragon', [1.18, 0.88, 0.80]], [`${X}x5-whip`]: ['wh_dragon', [0.96, 0.82, 1.28]],
  'renjie/lingsi-whip': ['wh_hemp', [1.30, 1.30, 1.42]],
  // 法器
  'common/wand': ['wa_wood'], [`${M}spells`]: ['wa_wood', [0.82, 1.10, 0.80]], [`${R}t1-spells`]: ['wa_wood', [1.06, 0.98, 0.90]], [`${R}t2-spells`]: ['wa_rune'], ...line('spells', 'wa_rune'), [`${R}t3-spells`]: ['wa_fire'], [`${R}t5-spells`]: ['wa_dao', [0.92, 0.98, 1.10]], [`${X}x1-spells`]: ['wa_dao'], [`${X}x2-spells`]: ['wa_thunder'], [`${X}x3-spells`]: ['wa_dao', [0.90, 1.08, 1.04]], [`${X}x4-spells`]: ['wa_dao', [1.16, 0.92, 0.86]], [`${X}x5-spells`]: ['wa_dao', [1.14, 1.08, 0.90]],
  [`${R}t4-spells`]: ['x_banner'], 'renjie/qingjiao-qi': ['x_banner', [0.62, 1.20, 1.16]], [`${L}qiyan-shan`]: ['x_fan'], [`${L}zhenlei-gu`]: ['x_drum'], [`${L}xuantian-hulu`]: ['x_gourd'], 'w-xianjie-gear/xuantian-hulu': ['x_gourd', [1.12, 1.06, 0.84]], 'w-xianjie-gear/zhongshui-zhenlun': ['x_wheel'], 'w-xianjie-gear/zhenyan-baolun': ['x_wheel2'], 'w-xianjie-gear/miexian-zhu': ['x_orb'],
  'renjie/sanyan-shan': ['x_fan', [1.06, 0.80, 0.92]], 'renjie/guiluo-fan': ['x_banner', [0.82, 0.88, 1.00]], 'w-lingjie-canon/wanyao-fan': ['x_banner', [0.88, 1.16, 0.66]],
  // 拳套
  [`${M}unarmed`]: ['ga_cloth'], 'common/knuckles': ['ga_iron'], [`${R}t1-unarmed`]: ['ga_iron', [1.12, 1.12, 1.16]], [`${R}t2-unarmed`]: ['ga_iron', [0.86, 1.00, 1.18]], [`${R}t4-unarmed`]: ['ga_iron', [0.66, 0.68, 0.78]], [`${R}t3-unarmed`]: ['ga_gold'], [`${R}t5-unarmed`]: ['ga_gold', [0.90, 0.88, 1.14]], [`${X}x4-unarmed`]: ['ga_gold', [1.20, 1.06, 0.84]], ...line('unarmed', 'ga_mist'),
  [`${X}x1-unarmed`]: ['ga_dao'], [`${X}x2-unarmed`]: ['ga_dao', [1.10, 1.04, 0.84]], [`${X}x3-unarmed`]: ['ga_dao', [0.86, 1.00, 1.20]], [`${X}x5-unarmed`]: ['ga_dao', [1.16, 1.12, 1.16]], [`${L}jingang-quan-huan`]: ['ga_ring'], [`${L}zhuque-huan`]: ['x_ring'],
};
const BASIC = { sword: 'sw_steel', blade: 'bl_iron', staff: 'st_iron', whip: 'wh_hemp', spells: 'wa_wood', unarmed: 'ga_cloth' };
// arm：{ id, cat }；空手回傳 null
export const armOf = (arm) => (arm?.id ? ARMORY[arm.id] || (BASIC[arm.cat] ? [BASIC[arm.cat]] : null) : null);
