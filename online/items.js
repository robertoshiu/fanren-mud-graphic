// 物品圖示：名字 → 原畫圖示（加上換色與小徽記）。千餘件物品共用一百多張原畫，靠材質、境界與用途區分。
// 這裡只做對應，不碰畫面；畫的部分在 paintIcon。
const has = (re) => (n) => re.test(n), first = (rules, n, fallback) => { for (const [re, v] of rules) if (re.test(n)) return typeof v === 'function' ? v(n) : v; return typeof fallback === 'function' ? fallback(n) : fallback; };
// 境界成套的裝備：同一張原畫換色
const REALM = [[/^練氣/, null], [/^築基/, '#5fae7e'], [/^結丹/, '#e0ac40'], [/^元嬰/, '#4f94dc'], [/^化神/, '#9a78ea'], [/^煉虛/, '#5cc4d8'], [/^合體/, '#e06a3f'], [/^大乘/, '#f0cf70'], [/^真仙/, '#dfe6f2'], [/^金仙/, '#f0b93c'], [/^太乙/, '#58a8f0'], [/^大羅/, '#b46cf0'], [/^道祖|^混沌/, '#e8506a']];
const TIER = [[/^練氣|^凡|粗|麻|布|桃木|基礎|草/, 0], [/^築基|^結丹|精|百鍊|青鋒|清風|寒玉|玄鐵|鐵/, 1], [/^元嬰|^化神|^煉虛|古寶|靈蠶|玄|踏雲|銀/, 2]], tier = (n) => first(TIER, n, 3);
const hue = (n) => first(REALM, n, null);

const SWORD = [[/蜂雲劍/, 'swordset'], [/^煉虛/, 'sword_ice'], [/^結丹/, 'sword_iron'], [/木/, 'sword_wood'], [/冰|寒|霜/, 'sword_ice'], [/雷|電|霄/, 'sword_thunder'], [/魔|血|誅/, 'sword_dark'], [/混沌|道祖|星|虛|^合體/, 'sword_star'], [/丹火|炎|^化神/, 'sword_fire'], [/^元嬰/, 'sword_thunder'], [/^煉虛/, 'sword_ice'], [/金|^大乘|^結丹|仙/, 'sword_gold'], [/鐵|鋼|^練氣/, 'sword_iron']];
const BLADE = [[/月/, 'blade_moon'], [/匕/, 'dagger'], [/柴|鐵刀|^百鍊/, 'blade_iron'], [/血|修羅/, 'blade_blood'], [/魔|玄鐵|烏|殘/, 'blade_dark'], [/仙|金|天|龍|太乙/, 'blade_gold']];
const WEAPON = [[/杖/, (n) => (/竹/.test(n) ? 'staff_bamboo' : /雷|金|仙|道|輪迴|太乙/.test(n) ? 'staff_gold' : 'staff_wood')], [/幡/, (n) => (/血|魔/.test(n) ? 'banner_blood' : 'banner_soul')], [/旗/, 'banner_dragon'], [/葫蘆/, 'gourd_jade'], [/戟/, 'halberd'], [/槍/, 'spear'], [/劍/, (n) => first(SWORD, n, 'sword_jade')], [/匕|刀|刃/, (n) => first(BLADE, n, 'blade_dark')], [/扇/, 'fan_fire'], [/鼓/, 'drum'], [/寶輪/, 'wheel_six'], [/輪/, 'wheel'], [/錘/, 'hammer'], [/尺/, 'ruler'],
  [/拳環|指虎/, 'fist_iron'], [/環/, 'ring_bird'], [/拳/, (n) => ['fist_cloth', 'fist_iron', 'fist_jade', 'fist_gold'][tier(n)]], [/棍/, (n) => (/木/.test(n) ? 'rod_wood' : ['rod_wood', 'rod_iron', 'rod_iron', 'rod_gold'][tier(n)])], [/鞭|索/, (n) => (/麻/.test(n) ? 'whip_rope' : /縛|鎖|仙|神|天|道|金/.test(n) ? 'whip_gold' : 'whip_silk')], [/珠/, 'pearl_dark']];
const ROBE = [[/麻|粗/, 'robe_hemp'], [/冰/, 'armor_ice'], [/魔|冥/, 'armor_dark'], [/甲|鎧/, (n) => (/鐵/.test(n) ? 'armor_iron' : 'armor_gold')], [/火|焰|霓/, 'robe_fire'], [/蠶|仙|絲/, 'robe_silk'], [/金|紫微|輪迴|^大乘|^合體/, 'robe_gold']];
const WEAR = { head: (n) => (/巾|帽/.test(n) ? 'scarf' : /玉|木/.test(n) ? 'crown_jade' : 'crown_gold'), body: (n) => first(ROBE, n, 'robe_blue'), hands: (n) => (/布|絲|蠶/.test(n) ? 'gloves_cloth' : /鐵|^練氣|^築基/.test(n) ? 'bracers' : tier(n) > 2 ? 'fist_gold' : 'fist_jade'), feet: (n) => (/草/.test(n) ? 'sandals' : /布|清風|^練氣/.test(n) ? 'boots_cloth' : 'boots_cloud') };

// 秘笈：封面依屬性，右下角小徽記依招式種類
const COVER = [[/殘|半部|拓本|雙卷/, 'book_old'], [/玉簡/, 'slip_jade'], [/玉書|道祖|天庭|金源|真言|合卷|太一|純陽|金剛|天道|梵聖/, 'book_gold'], [/魔|鬼|屍|煞|冥|陰|幽|蝕|噬|滅|毒|暗|夜叉|無常|瞑/, 'book_dark'], [/血|火|炎|赤|焚|陽|朱|燭龍|修羅|狂|裂嶽|熔/, 'book_red'], [/雷|星|幻|夢|虛|空|紫|月|歲月|時|輪迴|迷|神識|魅|狐/, 'book_purple'], [/木|藤|春|靈|獸|蟲|青|萬妖|毒|草|獼|猿|真靈|丹/, 'book_green'], [/金|仙|聖|皇|九元|道/, 'book_gold']];
const BADGE = [[/劍陣|陣/, 'disc'], [/劍/, 'sword_jade'], [/刀|斬|刃|矢|鉗|針|刺/, 'blade_gold'], [/鞭|鏈/, 'whip_gold'], [/棍|杵|杖/, 'rod_gold'], [/爪/, 'claw'], [/印/, 'seal_jade'], [/拳|掌|手|擊/, 'fist_jade'], [/遁|步|翅|足|舞|迅|疾風/, 'boots_cloud'], [/傀|機/, 'puppet_core'], [/雷|電/, 'pearl_gold'], [/冰|寒|霜/, 'crystal_blue'], [/火|炎|焰|熔|陽/, 'flame_red'], [/毒|蠱/, 'pearl_dark'], [/血/, 'blood'], [/音|曲|吼/, 'bell'], [/瞳|幻|迷|魅|神識|神經|魂|念/, 'eye'], [/時|歲月|光陰|輪|年/, 'wheel_six'], [/空間|虛|域|界/, 'sphere'],
  [/水|海|淵|浪|濤|澤/, 'water_drop'], [/獸|妖|真靈|鵬|龍|鳳|狐|猿|龜|獺|鷹/, 'scale'], [/蟲|蛛|蜉蝣/, 'beetle'], [/木|藤|春|花|蓮/, 'herb_vine'], [/體|盾|甲|身|罩|金剛/, 'armor_gold'], [/寶|器|百脈/, 'cauldron'], [/星|斗/, 'chart'], [/魔|鬼|屍|煞|冥|陰/, 'flame_ghost'], [/符/, 'talisman'], [/丹|元/, 'pill_gold']];

const dark = has(/魔|血|煞|鬼|陰|屍|噬|冥|骨/), cold = has(/冰|寒|雪|霜/), hot = has(/火|炎|焰|焱|赤|陽|朱|熔/), bolt = has(/雷|電/), wet = has(/水|海|河|淵/), wood = has(/木|竹|青|碧|翠|藤/);
const orb = (n) => (cold(n) ? 'pearl_white' : wet(n) ? 'pearl_water' : hot(n) ? 'pearl_fire' : bolt(n) ? 'pearl_gold' : dark(n) || /滅|破/.test(n) ? 'pearl_dark' : /金|山河/.test(n) ? 'pearl_gold' : 'pearl_white');
const gem = (n) => (/魔|血|火|妖/.test(n) ? 'crystal_red' : /紫|雷|幻|界|星|時|混沌|法則|陰/.test(n) ? 'crystal_violet' : wood(n) || /靈/.test(n) ? 'crystal_green' : 'crystal_blue');
const flame = (n) => (/冰|寒/.test(n) ? 'flame_blue' : /鬼|噬|青光/.test(n) ? 'flame_ghost' : /太陰|陰陽|魔|紫/.test(n) ? 'flame_violet' : 'flame_red');
const pill = (n) => (/毒|煞|肅|妖/.test(n) ? 'pill_black' : /玄冰|寒|玉|洗|安魂|辟穀/.test(n) ? 'pill_white' : /金|大羅|道祖|悟道|本源|渡劫/.test(n) ? 'pill_gold' : /血|焱|降塵|獸|化神|合體/.test(n) ? 'pill_red' : /仙|虛|太乙|海|道丹|嬰/.test(n) ? 'pill_violet' : 'pill_green');
// 由上往下比對，越專屬的越前面
const token = (n) => (/魔|血|煞|鬼|屍|合歡/.test(n) ? 'token_red' : /玄鐵|機|骨|毒|無常|九幽|鎮|獸|冥|元武|傀/.test(n) ? 'token_iron' : /楓|玉|月|青|雲|冰|寒|狐|逍遙|流/.test(n) ? 'token_jade' : 'token_gold');
const THINGS = [
  [/毒尾針/, 'stinger'], [/吞寶牙/, 'fang'], [/混元缽/, 'bowl'], [/廣寒儀/, 'armillary'], [/避空傘/, 'umbrella_jade'], [/晶鱗盾/, 'shield_scale'], [/太乙青山/, 'mountain_jade'], [/烏龍奪/, 'duo'], [/萬劍圖/, 'scroll_swords'], [/金光輪/, 'wheel'], [/血脈環/, 'ring_bird'], [/識寶核|吞寶精核/, 'core_beast'], [/修羅毒髓/, 'crystal_violet'], [/白玉寶髓/, 'stone_jade'], [/靈參/, 'herb_ginseng'], [/日記與路線圖/, 'chart'], [/銀色蓮蓬/, 'lotus'],
  [/狼牙/, 'fang_token'], [/令$|令牌$|牌$/, token], [/卵/, 'egg'], [/爪/, 'claw'], [/丹材/, 'herb_ginseng'],
  [/蜂雲劍/, 'swordset'], [/虛天鼎殘|玄天殘(片|刃)|魔寶殘|魔鏡碎/, 'shard'], [/掌天瓶/, 'bottle_jade'], [/乾藍鼎/, 'cauldron_blue'], [/鼎/, 'cauldron'], [/丹爐|熔爐/, 'furnace'], [/玄天葫蘆/, 'gourd_jade'], [/葫蘆/, 'gourd_plain'], [/扇/, 'fan_fire'], [/朱雀環/, 'ring_bird'], [/契約環|溫養環|靈環/, 'collar'], [/尺/, 'ruler'], [/真輪/, 'wheel'], [/齒環|牙輪/, 'gear'], [/魔幡|血幡/, 'banner_blood'], [/幡/, 'banner_soul'], [/黑鳳旗/, 'banner_soul'], [/旗/, 'banner_dragon'], [/傘/, 'umbrella'], [/神燈|燈/, 'lamp'],
  [/輪迴盤/, 'wheel_six'], [/陣盤/, 'disc'], [/神山|五極山$|五極山(?!仙階)/, 'mountain'], [/星砂|沙|砂|粉$/, 'sand'], [/陣圖|圖紙|丹方|座標/, 'chart'], [/圖譜|秘卷|萬靈榜|總綱|無形錄/, 'scroll'], [/玉簡/, 'slip_jade'], [/玉書/, 'book_gold'], [/殘頁|殘卷|上半部|下半部/, 'book_old'], [/^《|真解|解禁篇/, (n) => first(COVER, n, 'book_blue')], [/鏡/, 'mirror'], [/珮|佩/, 'pendant'], [/面具/, 'mask'], [/罩|護罡/, 'armor_ice'], [/孔雀.*(羽|翎)/, 'feather_peacock'], [/羽衣|霓裳/, 'robe_fire'], [/羽|翎/, 'feather_gold'], [/翅|翼/, 'wing'],
  [/黃金蟹傀/, 'crab'], [/金殼甲|本源蛻甲/, 'beetle'], [/靴/, 'boots_cloud'], [/甲$|鎧/, (n) => (/冰/.test(n) ? 'armor_ice' : dark(n) || /刑/.test(n) ? 'armor_dark' : 'armor_gold')], [/核心|靈心|傀核|仙核/, 'puppet_core'], [/傀/, 'puppet'], [/煉屍|屍胚|肉身|遺骸/, 'coffin'], [/同心魔/, 'banner_soul'],
  [/請柬|密函/, 'letter'], [/黃紙符|血脈符|戈符|陽符/, 'talisman'], [/劍符/, 'charm'], [/火印/, 'seal_dark'], [/印/, (n) => (dark(n) ? 'seal_dark' : 'seal_jade')], [/瞳/, 'eye'], [/玉符|信物/, 'token_jade'],
  [/鑰/, 'key'], [/匣/, 'box'], [/靈石袋/, 'pouch'], [/囊/, 'pouch_beast'], [/儀/, 'sphere'], [/碑/, 'stele'], [/鎖/, 'chain'], [/子母刃|啼魂雙刃/, 'dagger'], [/刀/, 'blade_blood'], [/槍/, 'spear'], [/劍意|劍靈/, 'soul'], [/劍/, 'sword_gold'], [/蝌文/, 'needle'],
  [/妖血|淬.*血|精血玉瓶|魔血/, 'blood'], [/精血|真血|血珠/, 'blood_gold'], [/血土|土$|地心乳/, 'earth'], [/內丹|妖丹|魔核|陰核|獸.*核/, 'core_beast'], [/冰核|冰髓|玄冰|寒髓|奇寒/, 'ice_marrow'], [/精火核|焱珠/, 'pearl_fire'], [/道核|煞核/, 'pearl_dark'], [/珠|舍利/, orb],
  [/散$|浴粉/, 'powder'], [/金創藥/, 'pill_bottle'], [/丹/, pill], [/光陰之水|弱水|重水/, 'water_drop'], [/神乳|仙液|靈液|清靈液|仙釀/, 'nectar'], [/問道香/, 'furnace'],
  [/藤/, 'herb_vine'], [/蓮/, 'lotus'], [/藕/, 'lotus_root'], [/芝/, 'herb_lingzhi'], [/草/, (n) => (/天|仙|冰/.test(n) ? 'herb_orchid' : 'herb_grass')], [/果/, (n) => (hot(n) || /萬輪/.test(n) ? 'fruit_red' : 'fruit_green')], [/竹/, 'bamboo'], [/木精|木$|木生/, 'wood'], [/花枝|魚枝|法寶胚/, 'pearl_gold'],
  [/寒絲|晶絲|絲$/, 'silk'], [/煞氣|陰魂|殘魂|魂|靈粹|二氣/, 'soul'], [/焰|火|炎|真光|青光/, flame], [/皮/, (n) => (/上等|奇/.test(n) ? 'hide_fine' : 'hide')], [/逆鱗|鱗/, 'scale'], [/尾骨/, 'tail'], [/骨|京觀/, 'bone'],
  [/仙金|金精/, 'ore_gold'], [/玄鐵|鐵$/, 'ore_iron'], [/劫石|玄煞|黑石/, 'stone_black'], [/暖玉|玄玉|玉$/, 'stone_jade'], [/礦|晶|石|結晶/, gem], [/殘片|碎片|碎塊/, 'shard'], [/米餅/, 'rice_cake'], [/乾糧|餅/, 'bun'], [/仙器|道器|遺寶|法寶/, 'pearl_gold'],
];

// 武功：基本功夫配器械，特殊功夫是秘笈封面加徽記，絕招只看招式本身
const BASIC = [[/內功/, 'lotus'], [/劍/, 'sword_iron'], [/拳|掌/, 'fist_cloth'], [/刀/, 'blade_iron'], [/鞭/, 'whip_rope'], [/杖|棍/, 'rod_iron'], [/輕功/, 'boots_cloth'], [/招架/, 'bracers'], [/魔導|法術/, 'staff_wood'], [/機甲|傀/, 'puppet_core'], [/識字/, 'scroll'], [/醫|丹/, 'pill_bottle'], [/煉器/, 'hammer'], [/陣/, 'disc']];
const MOVE = [[/劍|蜂/, 'sword_jade'], [/刀|斬|刃|斷|裂|割/, 'blade_gold'], [/矢|刺|針|箭/, 'needle'], [/鞭|鎖|纏|縛|鏈/, 'chain'], [/爪/, 'claw'], [/拳|掌|勁|撼|崩|砸|擊/, 'fist_jade'], [/印|鎮|封/, 'seal_jade'], [/盾|護|障|壁|甲|罡|屏|罩|金身|守|禦|牆/, 'armor_gold'], [/步|遁|閃|瞬|身法|無痕|迷蹤|潛|直上|速|千里/, 'boots_cloud'], [/翅|羽|鵬/, 'wing'], [/雷|電/, 'pearl_gold'], [/冰|寒|霜|雪/, 'crystal_blue'], [/火|炎|焰|焚|熔/, 'flame_red'], [/水|海|浪|波|淵/, 'water_drop'], [/毒|蝕/, 'pearl_dark'], [/血/, 'blood'], [/木|藤|花|柳|春/, 'herb_vine'], [/音|吼|嚎|聲/, 'bell'], [/幻|魂|念|神識|瞳|視|迷|魅/, 'eye'], [/時|歲月|光陰|輪|流轉/, 'wheel_six'], [/陣|圖|獄|域|空/, 'disc'], [/傀|機/, 'puppet_core'], [/蛛|蟲/, 'beetle'], [/獸|妖|龍|蛟|靈猿|龜|鱗|骨/, 'scale'], [/回|養|元|氣|開脈|周天|運功/, 'lotus'], [/法相|法體|化形|化身|真身|變$|三頭|怒相|加身|覆身|無縫|如山|拱衛|卸|合圍|山|頑凶|鎧/, 'armor_gold'], [/影|風|雲|踏|飛|行$|掠|隱|匿|嵐|遊|無形|換|虹|躍|逍遙|生蓮|隨|遮天/, 'boots_cloud'], [/噬|吞|攝|奪|索命|寂滅|絕殺|滅|歸墟|暗|冥|夜/, 'pearl_dark'], [/魔|鬼|陰|煞|屍/, 'flame_ghost'], [/符|咒|令|禁|術|裁決|帝威|因果/, 'talisman'],
  [/吐納|歸|共鳴|溫|交感|靈脈|引靈|聚靈|借力|斂息|納靈|化生|涅槃|垂靈|合靈|避法|澄清|照靈|鑄靈/, 'lotus'], [/星|斗/, 'chart'], [/陽|日|光|芒|輝/, 'pearl_gold'], [/月/, 'pearl_white'], [/心|惑|辨|識|妄/, 'eye'], [/寶/, 'cauldron'], [/網|絲|牽/, 'silk'], [/潮|湧|澤/, 'water_drop']];
export function techOf(name, kind = 'art') {
  const n = String(name || ''); if (kind === 'art') return iconOf(n, { type: 'book' }); return { icon: first(kind === 'basic' ? BASIC : MOVE, n, kind === 'basic' ? 'book_old' : 'slip_jade'), tint: null, badge: null };
}
const ALIAS = { armor_dark: ['armor_iron', '#8d4be0'] }; // 魔甲：鐵甲換紫光
// 回傳 { icon, tint, badge }。type：book／weapon／armor／pill…（引擎的分類），slot：裝備部位
// 商店的列沒有標分類，從名字猜
const GUESS = [[/秘笈$/, 'book'], [/(劍|刀|刃|槍|戟|鞭|索|棍|杖|錘|拳套|指虎|拳環|匕)$/, 'weapon'], [/(冠|頭巾)$/, 'head'], [/(袍|衣|甲)$/, 'body'], [/(手套|護手)$/, 'hands'], [/(靴|履)$/, 'feet']];
export function iconOf(name, where) { const r = look(name, where), a = ALIAS[r.icon]; return a ? { ...r, icon: a[0], tint: a[1] } : r; }
function look(name, { type = '', slot = '' } = {}) {
  const n = String(name || '').replace(/（[^）]*）/g, ''); if (!type && !slot) { const g = first(GUESS, n, ''); if (g === 'book' || g === 'weapon') type = g; else slot = g; }
  const book = type === 'book' || /秘笈$/.test(n);
  if (book) { const t = n.replace(/[《》]|秘笈|宗門|.{2,6}鎮派$/g, ''), cover = first(COVER, n, 'book_blue'); return { icon: cover, tint: null, badge: first(BADGE, t, null) }; }
  const wear = { head: 'head', body: 'body', hands: 'hands', feet: 'feet' }[slot];
  const plain = first(THINGS, n, null);
  if (wear && !(plain && /旗|鼎|山|珠$|盤|榜|燈|傘|瓶|圖|符|火|焰/.test(n) && !/冠/.test(n))) return { icon: WEAR[wear](n), tint: hue(n), badge: null };
  if (/帶$|護腕/.test(n)) return { icon: /護腕/.test(n) ? 'bracers' : 'belt_jade', tint: hue(n), badge: null };
  if (type === 'weapon' || slot === 'weapon') { const icon = first(WEAPON, n, null); if (icon) return { icon, tint: /^sword/.test(icon) && !/^結丹/.test(n) ? null : hue(n), badge: null }; }
  if (type === 'pill' && !plain) return { icon: pill(n), tint: null, badge: null };
  return { icon: plain || { weapon: 'sword_iron', armor: 'robe_blue', pill: 'pill_green', book: 'book_blue', food: 'bun', drink: 'gourd_plain' }[type] || 'box', tint: null, badge: null, vague: !plain };
}
