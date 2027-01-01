// 原畫目錄：哪個房間用哪張場景、哪個人用哪套原畫。量測值在 cast.gen.js，由工具產生。
import { MEASURED } from './cast.gen.js';
import { PAINTED } from './scenes.gen.js';
import { LOOKS, wearOf } from '../gfx/wear.js';

// ---------- 場景 ----------
// 有專屬原畫的房間；其餘依地貌取通用場景，同地貌以房號左右鏡射、錯開取景
const ROOMS = { 'w-renjie-jingzhou/qixuan-outer-court': { art: 'yard', focus: 0.06 }, 'w-renjie-jingzhou/luori-cliff': { art: 'cliff', focus: 0.10 } };
// 每種地貌：先看房名裡說得明白的字，再依地標與位面從備選裡挑（同一間房每次都一樣）
const RULES = {
  sect: [[/天門|天階|重天|凌霄|金闕|流廊/, 'heavengate'], [/遺址|舊址|廢墟|殘殿|殘壁|古廟十八層/, 'ruin'], [/亭$|外庭|演武/, 'yard'], [/古廟|祖祠|祖神|妖祖|祖殿|佛|禪/, 'temple'], [/藏經|經閣|書|典籍|觀星/, 'library'], [/丹[閣房殿爐室]/, 'alchemy'], [/煉器|化刀|鑄/, 'forge'], [/藏寶|寶閣|禁制/, 'vault'], [/劍坪|劍閣|金劍/, 'swords'], [/冰|寒|雪|廣寒/, 'icehall'], [/幻境|石階殿|蟹道人/, 'crypt'], [/靜居|別院/, 'manor'], [/山門|外門|前庭|玉階|牌坊/, 'gate'], [/廣場|演武/, 'hall'], [/試煉塔|高塔/, 'crypt']],
  altar: [[/傳送|歸途|跨界|雷陣/, 'warp'], [/劍/, 'swords'], [/妖王|血|魔|陰/, 'bloodaltar'], [/飛昇|演法|道祖|玉台|天庭|仙|大羅|輪迴/, 'jadealtar'], [/洞|地宮/, 'crypt'], [/殘碑|古碑|遺/, 'ruin']],
  cave: [[/礦|晶脈|靈脈|晶絲/, 'mine'], [/蛛|蟲|巢/, 'nest'], [/丹[室房窖爐]|火丹/, 'alchemy'], [/煉造|傀|熔/, 'forge'], [/寶庫|秘庫|虛天鼎|總樞/, 'vault'], [/拍賣|市/, 'auction'], [/樹|藤|果/, 'greattree'], [/古廟/, 'temple'], [/劍塚/, 'swords'], [/舊洞府|洞府|靜室|閉關|情報|密會|秘窟|總部|分壇/, 'grotto'], [/石殿|地宮|殿|仙獄|囚|密室|密道|廊|石橋/, 'crypt']],
  water: [[/冥河|冥渡|灰界|黃泉|血色地河/, 'styx'], [/沼/, 'swamp'], [/珊瑚|魔宮|水晶|龍宮|幽泉|海王海|虛空鯨|蜃龍/, 'coral'], [/雷|暴|漩|絕壁|崖|風/, 'storm'], [/瀑|溪|泉谷/, 'falls'], [/碼頭|港|海市|坊市|集市|貨攤|航道|航路|客棧|暗港/, 'harbor'], [/渡/, 'water'], [/洞|窟|潮穴/, 'grotto'], [/島|礁|海/, 'sea'], [/泉|池|潭|靈湖|月/, 'spring'], [/溪|谷/, 'falls']],
  grove: [[/聖樹|靈樹|神樹|木族|核心/, 'greattree'], [/花/, 'flowers'], [/藥|草園|芝|丹閣|百草/, 'herb'], [/妖|獸|狼|蟲|雷紋|禁|魂/, 'wildwood'], [/山門|玉門/, 'gate'], [/舊居|別院/, 'manor'], [/古藥石殿|殿/, 'ruin']],
  town: [[/拍賣|奇物|萬寶|奇珍|鑑定|聚琨/, 'auction'], [/客棧|雜貨|鋪|茶|驛|酒|閣$/, 'inn'], [/煉器/, 'forge'], [/城門|門$|邊城|城牆|南門|鎮外/, 'citygate'], [/仙城|巨城|仙域|仙宮|鎮天台|九元城|金城/, 'immcity'], [/廢墟|魔城/, 'ruin'], [/影族|花鏡/, 'demoncity'], [/坊市|夜|妖市|符籙|市|街|坊/, 'market'], [/府|別苑|別院|外苑|莊|軒|寮|劍館/, 'manor'], [/練武|廣場/, 'town']],
  mountain: [[/溪|彩霞|百藥/, 'falls'], [/山門|關隘|入口|邊關/, 'gate'], [/高牆|堡/, 'citygate'], [/劍/, 'swords'], [/飛舟|碼頭|雲海|觀星|金鵬|鳳台|翎羽/, 'peak'], [/煉器/, 'forge'], [/丹閣|秘庫/, 'alchemy'], [/荒廟/, 'temple'], [/峽|谷|裂|道$|古道|山道|石道|暗道|棧道|秘境|幽/, 'gorge'], [/殿|堂|廳/, 'hallin'], [/亭|軒/, 'manor'], [/碑林/, 'ruin'], [/峰|崖|巔|嶺|台/, 'peak'], [/竹|山道|麓/, 'grove']],
  demon: [[/冥|血色地|鬼潭|魂林|神乳/, 'styx'], [/宮|殿|堂|廳/, 'demonhall'], [/壇|祭|台$/, 'bloodaltar'], [/蛟巢|蟲/, 'nest'], [/鑄場|煉體|煉骨/, 'forge'], [/林|獸谷|禁地/, 'wildwood'], [/骨|鬼|屍|陰風|荒|血原|淵|窟/, 'bonefield'], [/城|塔|營|坊|市/, 'demoncity'], [/門|谷/, 'demon']],
  steppe: [[/沙|荒漠|幻塵/, 'desert'], [/營|帳|哨|堡|前線|前哨|防線|要塞|駐/, 'outpost'], [/戰/, 'battlefield'], [/遺蹟|古碑/, 'ruin'], [/演武|校場|試煉/, 'outpost'], [/雷/, 'battlefield']],
  ice: [[/洞|窟|窖|淵|廊|庫|牢|塚|穴/, 'icecave'], [/殿|宮|閣|樓|丹|院|居/, 'icehall'], [/傳送|古陣/, 'warp']],
  void: [[/橋|航道|舟|渡口|星海|本源|燈塔|亂流/, 'voidbridge'], [/殿|前庭/, 'jadehall'], [/天罡|闕/, 'heavengate'], [/陣/, 'warp']],
  volcano: [[/爐|殿|爐心|小築|鑄/, 'forge'], [/壇|武場/, 'bloodaltar']],
};
// 名字看不出來的，依地標與位面分配
const POOL = {
  sect: { renjie: ['hallin', 'yard', 'hall', 'hallin'], lingjie: ['hallin', 'hall', 'jadehall', 'temple'], xianjie: ['jadehall', 'hall', 'jadehall', 'immcity'] },
  altar: { renjie: ['altar', 'warp'], lingjie: ['altar', 'warp', 'altar'], xianjie: ['jadealtar', 'altar'] }, cave: { any: ['cave', 'grotto', 'crypt', 'cave'] }, grove: { any: ['grove', 'herb', 'wildwood', 'flowers'] },
  water: { any: ['water', 'spring', 'sea', 'falls'] }, town: { renjie: ['town', 'market', 'manor'], lingjie: ['town', 'market', 'manor'], xianjie: ['immcity', 'market', 'town'] }, mountain: { any: ['cliff', 'peak', 'gorge', 'falls'] },
  demon: { any: ['demon', 'bonefield', 'demoncity', 'bloodaltar'] }, steppe: { any: ['steppe', 'battlefield', 'steppe'] }, ice: { any: ['ice'] }, void: { any: ['void', 'voidbridge'] }, volcano: { any: ['volcano'] },
};
const BASE = { sect: 'yard', altar: 'altar', cave: 'cave', grove: 'grove', water: 'water', town: 'town', mountain: 'cliff', demon: 'demon', steppe: 'steppe', ice: 'ice', void: 'void', volcano: 'volcano' };
export const INSIDE = new Set(['cave', 'hallin', 'jadehall', 'library', 'alchemy', 'temple', 'mine', 'grotto', 'crypt', 'vault', 'nest', 'forge', 'coral', 'styx', 'inn', 'auction', 'demonhall', 'icehall', 'icecave']);
const TONE = { blood: [1.18, 0.78, 0.78], ice: [0.86, 1.02, 1.22], fire: [1.26, 0.90, 0.70] }, TONED = new Set(['demon', 'demonhall', 'bloodaltar', 'bonefield', 'demoncity', 'styx', 'ice', 'icehall', 'icecave', 'volcano', 'forge', 'storm']); // 本身已有顏色的不再染
// 水邊畫得比較靠前的，整張往上移一點，人物才站在岸上（單位為畫高）
export const RAISE = { grove: 0.15, alchemy: 0.05, spring: 0.12, styx: 0.17, falls: 0.11 };
export const ARTS = [...new Set([...Object.values(ROOMS).map((r) => r.art), ...Object.values(BASE), ...Object.values(RULES).flat().map((r) => r[1]), ...Object.values(POOL).flatMap((p) => Object.values(p).flat())])];
export function sceneOf(room, scene) {
  if (!room || !scene) return null;
  if (ROOMS[room.id]) return { ...ROOMS[room.id], indoor: scene.indoor };
  const b = scene.biome; if (!BASE[b]) return null;
  const n = Number(scene.seed) || 0, name = String(room.name || ''), realm = String(room.id || '').split('-')[1], pool = POOL[b][realm] || POOL[b].any || Object.values(POOL[b])[0];
  const want = RULES[b].find(([re]) => re.test(name))?.[1] || pool[(n >> 1) % pool.length], art = PAINTED.includes(want) ? want : BASE[b];
  return { art, mirror: n % 2 === 1, focus: ((n >> 1) % 7 - 3) * 0.035, tint: TONED.has(art) ? null : TONE[scene.tone] || null, indoor: scene.indoor || INSIDE.has(art) };
}
export const ROOM_IDS = Object.keys(ROOMS);

// ---------- 人物 ----------
// [身高（成人為 1）, 兵器, 離地高度]
const KIND = {
  hero: [1, 'sword'], hera: [0.97, 'sword'], quhun: [1.08, 'fist'], wang: [1.03, 'sword'], youth: [1, 'sword'], maid: [0.95, 'sword'],
  guard: [1.04, 'spear'], robber: [1.01, 'sword'], merchant: [0.96, 'fist'], elder: [0.97, 'spear'], daoist: [1.01, 'palm'], child: [0.74, 'fist'], lady: [0.97, 'palm'], demon: [1.06, 'claw'], mojuren: [0.96, 'palm'],
  dog: [0.56, 'claw'], wolf: [0.70, 'claw'], rabbit: [0.30, 'claw'], monkey: [0.52, 'claw'], boar: [0.58, 'claw'], weasel: [0.34, 'claw'], snake: [0.52, 'claw'], bee: [0.40, 'claw', 0.42], lizard: [0.44, 'claw'], golem: [1.12, 'fist'], bat: [0.50, 'claw', 0.48], hawk: [0.50, 'claw', 0.44],
  hanli: [1.04, 'spells'], nangongwan: [1, 'palm'], lihuayuan: [1.02, 'sword'], xiangzhili: [0.96, 'fist'], yuancha: [1.12, 'claw'], yinyue: [1, 'sword'], ziling: [0.99, 'whip'], dayan: [1, 'palm', 0.03], baohua: [1.02, 'palm'], maliang: [1.06, 'palm'],
  xianwei: [1.07, 'spear'], xianren: [1.03, 'palm'], xiannv: [0.99, 'palm'], huayao: [0.98, 'palm'], wraith: [0.92, 'claw', 0.10], tiger: [0.74, 'claw'], bear: [0.86, 'claw'], turtle: [0.66, 'claw'], dragon: [0.86, 'claw'], spider: [0.56, 'claw'], qilin: [0.92, 'claw'], fish: [0.66, 'claw', 0.16],
  // 首領（實際大小還會再乘首領倍率）
  xuangu: [1.02, 'spear'], gumo: [1.24, 'claw'], sishi: [1.04, 'sword'], mulan: [1.05, 'spear'], yuanyan: [1.12, 'palm'], diyuan: [1.26, 'claw'], qingmu: [1.12, 'palm'], liuji: [1.12, 'palm'], mojiang: [1.18, 'sword'], mozhu: [1.18, 'palm'], baize: [1.06, 'palm'], guhuang: [1.18, 'palm'],
  shuizun: [1.06, 'palm'], yinzun: [1.14, 'palm'], shijin: [1.06, 'sword'], yanzun: [1.08, 'fist'], xuehou: [1.06, 'claw'], huajing: [1.02, 'palm'], dingling: [1.30, 'fist'], hanpo: [0.92, 'claw'], leipeng: [0.98, 'claw', 0.26], mingchong: [1.02, 'claw'], zhuzu: [1.22, 'spear'],
  // 第三批：拆開共用造型的首領與道侶
  yuanyao: [0.97, 'palm'], dongxuan: [0.97, 'whip'], qiaoqian: [0.96, 'sword'], lingyu: [0.98, 'palm'], leshang: [0.97, 'spear'], bingfeng: [1, 'palm'], guimu: [0.94, 'palm'], ganjiu: [1, 'sword'], molady: [0.95, 'sword'], xinru: [0.96, 'palm'], leilan: [1, 'spear'],
  chengtian: [1.03, 'sword'], wangtian: [1.05, 'palm'], xiaojin: [1.06, 'palm'], xiongshan: [1.14, 'fist'], shichuan: [1.04, 'palm'], guqian: [1.10, 'spear'], ekuai: [1.04, 'palm'], tianjiang: [1.10, 'spear'], guhuo: [1.10, 'palm'], jinyuan: [1.02, 'palm'], qiling: [1.06, 'palm', 0.03],
  shiling: [1.22, 'fist'], yecha: [1.14, 'spear'], jiaochi: [1.18, 'spear'], heidao: [1.02, 'sword'], husan: [1.03, 'palm'], heifeng: [1.08, 'palm'], xingmo: [1.16, 'palm'], laozu: [1.02, 'spear'], tianlan: [0.98, 'claw'], sanshou: [1.10, 'claw'], jinjiao: [1.04, 'claw'], jinkui: [1.26, 'fist'], xuankui: [1.26, 'fist'],
  // 第四批：引擎 v157 的新人物
  babi: [1.16, 'sword'], duoyan: [1.08, 'palm'], tiechi: [1.12, 'claw'], jingyi: [0.99, 'palm'], xianxian: [0.97, 'sword'], mukui: [1.34, 'claw'], moyuan: [1.16, 'claw'], anshou: [0.80, 'claw'],
};
for (const k of Object.keys(LOOKS)) { KIND[`hero_${k}`] = KIND.hero; KIND[`hera_${k}`] = KIND.hera; } // 主角的各套衣裝
export const CAST = Object.fromEntries(Object.entries(KIND).filter(([id]) => MEASURED[id]).map(([id, [size, arm, fly = 0]]) => [id, ((tall) => ({
  arm, fly, tall, face: MEASURED[id].face,
  poses: Object.fromEntries(Object.entries(MEASURED[id].poses).map(([p, [h, foot, span]]) => [p, { h: +(tall * Math.min(1.25, Math.max(p === 'down' ? 0.15 : 0.5, h))).toFixed(3), foot: fly ? 0.5 : MEASURED[id].face[2] > 0.5 && p === 'strike' ? 0.45 : foot, shadow: +Math.min(1.1, Math.max(0.34 * tall, span * tall * h * 1.1)).toFixed(2), lift: p === 'down' ? 0 : fly }])),
}))(size * (MEASURED[id].grow || 1))]));
export const EFFECTS = ['slash', 'stab', 'heavy', 'claw', 'fist', 'hit', 'parry', 'dust'];

const first = (...ids) => ids.find((id) => CAST[id]) || null;
const BEASTS = [[/鴉|鷲|鳶|鷹|雕|鵰|鵬|鳥|禽|鶴|雀|梟/, 'hawk'], [/魚|鯊|鯤|鯨|鮫|鱘/, 'fish'], [/兔|鼠|松鼠/, 'rabbit'], [/猴|猿|狒|猩|魈/, 'monkey'], [/蛟|龍|螭/, 'dragon'], [/麒麟|狻猊|火獸|炎獸|犼/, 'qilin'], [/虎|豹|獅|貓/, 'tiger'], [/熊|羆/, 'bear'], [/龜|鱉|玄武/, 'turtle'], [/豬|彘|牛|犀|象|鹿|羊|馬/, 'boar'], [/鼬|貂|狐|獾/, 'weasel'], [/蜥|鱷|蟾|鱗|甲/, 'lizard'], [/犬|狗|獒/, 'dog'], [/狼/, 'wolf']];
const SERPENTS = [[/蛟|龍|螭/, 'dragon']], INSECTS = [[/蛛|蠍|蜈|蟻|蚣/, 'spider']], SPIRITS = [[/花|藤|樹|木|草|藥|芝|蓮|竹|參/, 'huayao'], [/魔|妖王|煞/, 'demon']];
const SHAPES = { bird: 'hawk', serpent: 'snake', insect: 'bee', golem: 'golem', spirit: 'wraith' };
const ROLES = [[/青銅.{0,2}傀/, 'dingling'], [/傀/, 'golem'], [/劫修|山賊|劫匪/, 'robber'], [/(?:仙|天|神|星|雷|金)(?:庭|宮)?.{0,3}(?:衛|兵|將|卒)|仙獄|天庭.*(?:巡|守)/, 'xianwei'], [/真仙|仙君|仙尊|天尊|道祖|仙帝|仙王|金仙|太乙|大羅|仙官|上仙/, 'xianren'], [/(?<!善|惡|自我)屍|僵/, 'quhun'], [/童|小兒|幼/, 'child'], [/匪|劫|盜|賊|潑皮|扒手|刀客|刀手|響馬|刺客|水匪/, 'robber'], [/(?<!^)衛|將|卒|兵(?!.*(?:坊|掌櫃))|騎|統領|武師|護院|巡|驛/, 'guard'], [/掌櫃|商|販|店|拍賣|行商|管事|管家|掮客|匠/, 'merchant'], [/魔|煞|鬼|妖|邪|血/, 'demon'], [/老|祖|翁|叟|伯|尊者|太上|真君|天君|醫/, 'elder'], [/道人|真人|上人|散修|和尚|僧|禪|執事|教習|先生/, 'daoist']];

// 指名：這些人不論以什麼身分出現（首領、師父、道侶）都是同一張臉。每套第一位是本尊，其餘衣色略有深淺
export const NAMED = {
  yuanyao: '元瑤|妍麗|柳眉', dongxuan: '董萱兒|赤練|燕如嫣|朱果兒|孔雀妖修|火月族祭師明燭', qiaoqian: '陳巧倩|慕沛靈|宋玉|聶盈|菡雲芝|鍾衛娘', lingyu: '凌玉靈|文思月|溫青|雲霓|范靜梅|藍藥|卓如婷', leshang: '樂上師|林銀屏|彩鳳族長鳳霓|霓裳草妖|突兀聖禽使|青筱',
  bingfeng: '冰鳳|雪鶯|白素媛|柳水兒|白夢馨|寒髓宮主|白瑤怡|冰魄仙子|玄冰仙子', guimu: '黃泉鬼母|藍鬼婆|紅粉老婦', ganjiu: '甘九真|陸雨晴|蛟三|赤夢', molady: '墨彩環|墨玉珠|墨鳳舞|萬三姑|多寶女', xinru: '辛如音|葉穎|藍顏|梅凝|晶族大祭司|心魅族靈使靈犀', leilan: '雷蘭|靈族聖衛|天鵬族風翎衛',
  chengtian: '程天坤|萬天明|浮雲子|凌嘯風|天星雙聖|天闕堡堡主|化刀塢塢主|洛青海|李元究|公輸久|東方白|萬法長老|劍元長老|黃元子|雷萬鶴|鍾靈道|陸雲風（陸師兄）|無劍子|南隴侯|越宗', wangtian: '王天古|東門圖|魏無涯|溫天仁|合歡老魔|乾老魔|六陰祖師|極陰祖師|煙尊者|呼老怪|六道極聖|天魔宗主|血骨門主|呼延老魔|雲露老魔|王蟬|烏醜|王天勝',
  xiaojin: '蕭晉寒|平遙子|玄冰劍主殘魂|寒驪上人|歐陽長老|雲族長老雲舒', xiongshan: '熊山|歐陽奎山|沙通天|黑風島主|摩鳩|凶司王|蚩融|岳冕|車老妖|赤融|蠻鬍子|巨劍門黑衣巨漢|賈天龍', shichuan: '石穿空|石破空|幽絡|影族聖主|陰剎|影族大長老暗羅|石家老祖', guqian: '骨千尋|陰甲玄鬼王護法|九幽鬼王|鬼霧陰魂王|地淵骨魔|白骨上人',
  ekuai: '厄膾|重鑾|地血老怪|白奉義|公輸鴻|方磐|大衍宗主|百造天傀師|木傀真人|千機子|甲天木', tianjiang: '封天都|公輸天|奇摩子|九元截殺長老|金魁|古傑化身|仙獄首席使|時間仙衛統帥|天鷹統領|陸道友', guhuo: '古或今|時間道祖古或今|白雲道祖|九元道祖|彌羅老祖|光陰漩渦古念|封天道祖法則影', jinyuan: '金元子|木延|禾澤|武陽|無生道人（陸雲）',
  qiling: '上古星鏡殘靈|歲月燈靈|金源核心道靈|五經幻世陣靈|鎖天陣靈|廣寒靈王殘影|天雲晶王|太乙丹爐靈|蠻荒玄冰奇靈|苦靈殘劍靈|水魅聖女汐瀾', shiling: '陰靈石王|黃粱石靈|地龍王裂嶽|晶甲石妖|段天刃', jiaochi: '角蚩族主|角蚩海王元帥|角蚩族奸細', heidao: '黑刀|蘇流|付家護法|陸鳴遠|噬魂統領|影族暗影刺客|影族無聲客|鍾姓黑衣人|陰妖族暗使玄幽', husan: '狐三|柳岐老祖|青狐族大羅', heifeng: '黑鳳妖王|風希|烏羅族餘孽',
  xingmo: '古星舟星魔|逆流魔神|黑天魔祖|地淵七層冥河妖尊|玄陰地淵老魔|吞天聖祖|凌源聖祖化身|奎煥魔魂|不滅天尊|洗煞天尊|陰煞天尊|天鬼玄祖', laozu: '令狐老祖|掩月大長老|付家老祖|白老怪|風老怪|伏凌老祖|鍾吾長老|巨劍門掌門趙老祖|蒼流宮副宮主曲長老|雲龍道人|青元子（渡劫）|青元子|蒼坤上人（血焰分魂）',
  yanzun: '陽剎|火陽族長老', baize: '雲龍化形妖修', yinzun: '太乙灰仙墨雨', gumo: '苦靈島封印古魔|血焰主魂・南隴侯', diyuan: '地淵陰煞獸王', jinjiao: '金蛟王|火蛟王|真龍血池守靈',
  daoist: '翁前輩（翁姓大乘）',
  lihuayuan: '魯衛英',
  dayan: '墨綠聖族長老',
  huajing: '沙夫人',
  mojuren: '許老怪',
  xiangzhili: '向之禮（雲城故人）',
  xuehou: '血影・向之禮',
  mulan: '戎族追獵統領',
  turtle: '圭靈',
  merchant: '黑儒族飛車機師',
  babi: '多手族戰將八臂尊',
  duoyan: '多眼魔',
  tiechi: '鐵翅魔化身',
  jingyi: '彩流罌',
  xianxian: '纖纖',
  mukui: '木魁',
  moyuan: '合體魔猿',
  anshou: '王級暗獸|銀目暗獸',
};
const NAME_OF = new Map(Object.entries(NAMED).flatMap(([id, l]) => l.split('|').map((n) => [n, id]))), LEADS = new Set(Object.values(NAMED).map((l) => l.split('|')[0]));
// 首領：名號 → 專屬造型。先比對全名，再看名號裡的字；只用在首領與菁英，路人不會借用
const LORDS = [
  [/^玄骨上人$/, 'xuangu'], [/虛天殿古魔|血焰古魔|上古古魔/, 'gumo'], [/護鼎古靈|鎮庫古傀|銅/, 'dingling'], [/死士|突襲先鋒/, 'sishi'], [/慕蘭法士/, 'mulan'], [/寒魄獸|冰.*獸/, 'hanpo'],
  [/雷鵬/, 'leipeng'], [/元魘/, 'yuanyan'], [/地淵妖王/, 'diyuan'], [/青木妖王|木族|^鬼木$|靈樹/, 'qingmu'], [/六極/, 'liuji'], [/螟蟲之母|蟲母|蟲后/, 'mingchong'], [/修羅蛛族主|蛛王|蛛后/, 'zhuzu'], [/呼慶雷|魔將|魔帥/, 'mojiang'],
  [/^魔主$|^魔光$|石空解|魔君|魔皇/, 'mozhu'], [/^白澤$/, 'baize'], [/骨皇|照骨|骨王/, 'guhuang'], [/^馮清水$|水之/, 'shuizun'], [/^陰丞全$|^陰栝$|^陰墟$|冥王/, 'yinzun'], [/^曲鱗$|噬金仙/, 'shijin'], [/^百里炎$|烈火老怪|冷焰老祖|炎尊/, 'yanzun'],
  [/血滴侯|^血寒$|血光|血燃老祖/, 'xuehou'], [/^花鏡$/, 'huajing'], [/夜叉/, 'yecha'], [/天瀾聖獸|獅禽獸/, 'tianlan'], [/三首.*蛟/, 'sanshou'], [/玄煞傀王|裂隙傀尊|洗煞池魔衛|巨傀/, 'xuankui'], [/金傀|金剛法傀|守庫仙傀|聚靈塔|渾天傀|祭壇守衛|秘境守衛/, 'jinkui'],
  [/血海|血祭先鋒|血妖帥|血燃|血煞|血影魔|血祀/, 'xuehou'], [/神師$|^呼蘭法師$|紅衣法士|突兀.*長老/, 'mulan'], [/古魔統領/, 'gumo'], [/(?:老祖|大長老|始祖)$/, 'laozu'], [/(?:掌門|門主|宗主|堡主|觀主)$/, 'chengtian'], [/青龍|蜃龍|真龍|騰蛇/, 'dragon'], [/玄武/, 'turtle'],
];

// 引擎送來的人物 → 原畫代號。先看專屬，再看身分；同一個名字每次都是同一套
const nameId = (name) => NAME_OF.get(name) || NAME_OF.get(name.replace(/（.*$/, '')) || null; // 「狐三（天狐聖城）」也是狐三
export const isLead = (name) => LEADS.has(name);
// 主角穿什麼就畫什麼：{ id 原畫, dye 染色 }。沒有對應造型就是布衣
export function dressOf(a) {
  const who = a?.female ? 'hera' : 'hero', [look, dye = null] = wearOf(a?.wear) || [], id = `${who}_${look}`;
  return look && CAST[id] ? { id, dye } : { id: first(who, 'hero'), dye: look === 'qing' ? dye : null };
}
export function castOf(a, ref) {
  if (ref === 'me' || a.kind === 'player') return dressOf(a).id;
  const name = String(a.name || '');
  if (a.look && CAST[a.look]) return a.look;                      // 要角有專屬原畫
  { const id = nameId(name); if (id && CAST[id]) return id; }
  if ((a.rank || a.lord) && !a.look) { const id = LORDS.find(([re]) => re.test(name))?.[1]; if (id && CAST[id]) return id; }
  if (name === '王絕楚') return first('wang', 'youth');
  if (/蝠/.test(name)) return first('bat', 'wolf');
  if (a.shape && a.shape !== 'human' && !a.look) {
    const hit = (list) => first(list.find(([re]) => re.test(name))?.[1]);
    if (a.shape === 'beast') return hit(BEASTS) || first(['wolf', 'tiger', 'bear', 'qilin'][hash(name) % 4], 'wolf'); // 名字看不出物種的走獸，依名字固定分到四種
    return hit({ serpent: SERPENTS, insect: INSECTS, spirit: SPIRITS }[a.shape] || []) || first(SHAPES[a.shape], a.shape === 'bird' ? 'bat' : a.shape === 'spirit' ? 'demon' : null, 'wolf');
  }
  const role = ROLES.find(([re]) => re.test(name))?.[1];
  if (a.female || /(?:仙子|夫人|侍女|姑)$/.test(name)) return role === 'quhun' ? first('quhun') : role === 'xianren' || role === 'xianwei' || /仙子|仙姬|宮主|聖女|天女/.test(name) ? first('xiannv', 'lady', 'maid') : /夫人|娘|仙子|宮主|聖女|仙姑|掌櫃|婆/.test(name) || a.look ? first('lady', 'maid') : first('maid');
  return first(role, role === 'xianwei' ? 'guard' : role === 'xianren' ? 'elder' : null, 'youth');
}
// 同一套原畫的不同人：衣色略有冷暖深淺差異
const hash = (name) => { let h = 7; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export function dyeOf(name) { const h = hash(name), q = (n) => 1 + ((h >> n) % 25 - 12) / 100; return [q(2), q(9), q(16)]; }
