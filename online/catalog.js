// 原畫目錄：哪個房間用哪張場景、哪個人用哪套原畫。量測值在 cast.gen.js，由工具產生。
import { MEASURED } from './cast.gen.js';
import { PAINTED } from './scenes.gen.js';

// ---------- 場景 ----------
// 有專屬原畫的房間；其餘依地貌取通用場景，同地貌以房號左右鏡射、錯開取景
const ROOMS = { 'w-renjie-jingzhou/qixuan-outer-court': { art: 'yard', focus: 0.06 }, 'w-renjie-jingzhou/luori-cliff': { art: 'cliff', focus: 0.10 } };
const BIOME = {
  sect: { art: ['yard', 'hall'] }, mountain: { art: ['cliff'] }, town: { art: ['town'] }, grove: { art: ['grove'] }, cave: { art: ['cave'] }, steppe: { art: ['steppe'] }, water: { art: ['water', 'sea'] }, altar: { art: ['altar'] },
  ice: { art: ['ice'] }, volcano: { art: ['volcano'] }, demon: { art: ['demon'] }, void: { art: ['void'] },
};
const TONE = { blood: [1.18, 0.78, 0.78], ice: [0.86, 1.02, 1.22], fire: [1.26, 0.90, 0.70] };
const HALL = /府|閣|軒|苑|齋|館|祠|殿|堂|院|樓/;
// 還沒畫好的場景，先用相近的加染色頂著
const STAND_IN = { ice: ['cliff', [0.86, 1.02, 1.22]], volcano: ['cave', [1.42, 0.80, 0.56]], demon: ['altar', [0.74, 0.40, 0.42]], void: ['altar', [0.42, 0.45, 0.80]], hall: ['yard', null], sea: ['water', null] };
export const ARTS = ['yard', 'cliff', 'town', 'grove', 'cave', 'steppe', 'water', 'altar', 'ice', 'volcano', 'demon', 'void', 'hall', 'sea'].filter((n) => PAINTED.includes(n));
const GRAND = /主殿|大殿|正殿|宮|山門|金闕|天門|廣場|聖殿|仙殿/, SEA = /海|島|洋|礁|潮|舟|帆|碼頭/;
// 同地貌有多張時：名字說得明白的優先，其餘依房號分配
const pickArt = (room, scene, arts, n) => { const name = room.name || ''; if (arts.length < 2) return arts[0]; if (arts[1] === 'hall') return GRAND.test(name) || n % 3 === 0 ? 'hall' : arts[0]; if (arts[1] === 'sea') return SEA.test(name) || n % 3 === 0 ? 'sea' : arts[0]; return arts[(n >> 2) % arts.length]; };
export function sceneOf(room, scene) {
  if (!room || !scene) return null;
  if (ROOMS[room.id]) return { ...ROOMS[room.id], indoor: scene.indoor };
  const b = scene.biome === 'town' && HALL.test(room.name || '') ? BIOME.sect : BIOME[scene.biome]; if (!b) return null;
  const n = Number(scene.seed) || 0;
  const want = pickArt(room, scene, b.art, n), [art, wash] = PAINTED.includes(want) ? [want, null] : STAND_IN[want]; return { art, mirror: n % 2 === 1, focus: ((n >> 1) % 7 - 3) * 0.035, tint: wash || (['demon', 'ice', 'volcano'].includes(art) ? null : TONE[scene.tone]) || null, indoor: scene.indoor || art === 'cave' };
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
};
export const CAST = Object.fromEntries(Object.entries(KIND).filter(([id]) => MEASURED[id]).map(([id, [tall, arm, fly = 0]]) => [id, {
  arm, fly, tall, face: MEASURED[id].face,
  poses: Object.fromEntries(Object.entries(MEASURED[id].poses).map(([p, [h, foot, span]]) => [p, { h: +(tall * Math.min(1.25, Math.max(p === 'down' ? 0.15 : 0.5, h))).toFixed(3), foot: fly ? 0.5 : MEASURED[id].face[2] > 0.5 && p === 'strike' ? 0.45 : foot, shadow: +Math.min(1.1, Math.max(0.34 * tall, span * tall * h * 1.1)).toFixed(2), lift: p === 'down' ? 0 : fly }])),
}]));
export const EFFECTS = ['slash', 'stab', 'heavy', 'claw', 'fist', 'hit', 'parry', 'dust'];

const first = (...ids) => ids.find((id) => CAST[id]) || null;
const BEASTS = [[/鴉|鷲|鳶|鷹|雕|鵰|鵬|鳥|禽|鶴|雀|梟/, 'hawk'], [/魚|鯊|鯤|鯨|鮫|鱘/, 'fish'], [/兔|鼠|松鼠/, 'rabbit'], [/猴|猿|狒|猩|魈/, 'monkey'], [/蛟|龍|螭/, 'dragon'], [/麒麟|狻猊|火獸|炎獸|犼/, 'qilin'], [/虎|豹|獅|貓/, 'tiger'], [/熊|羆/, 'bear'], [/龜|鱉|玄武/, 'turtle'], [/豬|彘|牛|犀|象|鹿|羊|馬/, 'boar'], [/鼬|貂|狐|獾/, 'weasel'], [/蜥|鱷|蟾|鱗|甲/, 'lizard'], [/犬|狗|獒/, 'dog'], [/狼/, 'wolf']];
const SERPENTS = [[/蛟|龍|螭/, 'dragon']], INSECTS = [[/蛛|蠍|蜈|蟻|蚣/, 'spider']], SPIRITS = [[/花|藤|樹|木|草|藥|芝|蓮|竹|參/, 'huayao'], [/魔|妖王|煞/, 'demon']];
const SHAPES = { bird: 'hawk', serpent: 'snake', insect: 'bee', golem: 'golem', spirit: 'wraith' };
const ROLES = [[/傀/, 'golem'], [/劫修|山賊|劫匪/, 'robber'], [/(?:仙|天|神|星|雷|金)(?:庭|宮)?.{0,3}(?:衛|兵|將|卒)|仙獄|天庭.*(?:巡|守)/, 'xianwei'], [/真仙|仙君|仙尊|天尊|道祖|仙帝|仙王|金仙|太乙|大羅|仙官|上仙/, 'xianren'], [/(?<!善|惡|自我)屍|僵/, 'quhun'], [/童|小兒|幼/, 'child'], [/匪|劫|盜|賊|潑皮|扒手|刀客|刀手|響馬|刺客|水匪/, 'robber'], [/(?<!^)衛|將|卒|兵(?!.*(?:坊|掌櫃))|騎|統領|武師|護院|巡|驛/, 'guard'], [/掌櫃|商|販|店|拍賣|行商|管事|管家|掮客|匠/, 'merchant'], [/魔|煞|鬼|妖|邪|血/, 'demon'], [/老|祖|翁|叟|伯|尊者|太上|真君|天君|醫/, 'elder'], [/道人|真人|上人|散修|和尚|僧|禪|執事|教習|先生/, 'daoist']];

// 首領：名號 → 專屬造型。先比對全名，再看名號裡的字；只用在首領與菁英，路人不會借用
const LORDS = [
  [/^玄骨上人$/, 'xuangu'], [/虛天殿古魔|血焰古魔|上古古魔/, 'gumo'], [/護鼎古靈|鎮庫古傀|銅/, 'dingling'], [/死士|突襲先鋒/, 'sishi'], [/慕蘭法士/, 'mulan'], [/寒魄獸|冰.*獸/, 'hanpo'],
  [/雷鵬/, 'leipeng'], [/元魘/, 'yuanyan'], [/地淵妖王/, 'diyuan'], [/青木妖王|木族|^鬼木$|靈樹/, 'qingmu'], [/六極/, 'liuji'], [/螟蟲之母|蟲母|蟲后/, 'mingchong'], [/修羅蛛族主|蛛王|蛛后/, 'zhuzu'], [/呼慶雷|魔將|魔帥/, 'mojiang'],
  [/^魔主$|^魔光$|石空解|魔君|魔皇/, 'mozhu'], [/^白澤$/, 'baize'], [/骨皇|照骨|骨王/, 'guhuang'], [/^馮清水$|水之/, 'shuizun'], [/^陰丞全$|^陰栝$|^陰墟$|冥王/, 'yinzun'], [/^曲鱗$|噬金仙/, 'shijin'], [/^百里炎$|烈火老怪|冷焰老祖|炎尊/, 'yanzun'],
  [/血滴侯|^血寒$|血光|血燃老祖/, 'xuehou'], [/^花鏡$/, 'huajing'], [/青龍|蜃龍|真龍|騰蛇/, 'dragon'], [/玄武/, 'turtle'],
];

// 引擎送來的人物 → 原畫代號。先看專屬，再看身分；同一個名字每次都是同一套
export function castOf(a, ref) {
  if (ref === 'me' || a.kind === 'player') return first(a.female ? 'hera' : 'hero');
  const name = String(a.name || '');
  if (a.look && CAST[a.look]) return a.look;                      // 要角有專屬原畫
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
