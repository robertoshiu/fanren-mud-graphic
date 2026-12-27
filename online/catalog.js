// 原畫目錄：哪個房間用哪張場景、哪個人用哪套原畫。量測值在 cast.gen.js，由工具產生。
import { MEASURED } from './cast.gen.js';

// ---------- 場景 ----------
// 有專屬原畫的房間；其餘依地貌取通用場景，同地貌以房號左右鏡射、錯開取景
const ROOMS = { 'w-renjie-jingzhou/qixuan-outer-court': { art: 'yard', focus: 0.06 }, 'w-renjie-jingzhou/luori-cliff': { art: 'cliff', focus: 0.10 } };
// tint 為整體染色：還沒有專屬原畫的地貌，先用相近場景加上該地的色調
const BIOME = {
  sect: { art: 'yard' }, mountain: { art: 'cliff' }, town: { art: 'town' }, grove: { art: 'grove' }, cave: { art: 'cave' }, steppe: { art: 'steppe' }, water: { art: 'water' }, altar: { art: 'altar' },
  ice: { art: 'cliff', tint: [0.86, 1.02, 1.22] }, volcano: { art: 'cave', tint: [1.42, 0.80, 0.56] }, demon: { art: 'altar', tint: [0.74, 0.40, 0.42] }, void: { art: 'altar', tint: [0.42, 0.45, 0.80] },
};
const TONE = { blood: [1.18, 0.78, 0.78], ice: [0.86, 1.02, 1.22], fire: [1.26, 0.90, 0.70] };
const HALL = /府|閣|軒|苑|齋|館|祠|殿|堂|院|樓/;
export const ARTS = ['yard', 'cliff', 'town', 'grove', 'cave', 'steppe', 'water', 'altar'];
export function sceneOf(room, scene) {
  if (!room || !scene) return null;
  if (ROOMS[room.id]) return { ...ROOMS[room.id], indoor: scene.indoor };
  const b = scene.biome === 'town' && HALL.test(room.name || '') ? BIOME.sect : BIOME[scene.biome]; if (!b) return null;
  const n = Number(scene.seed) || 0;
  return { art: b.art, mirror: n % 2 === 1, focus: ((n >> 1) % 7 - 3) * 0.035, tint: b.tint || TONE[scene.tone] || null, indoor: scene.indoor || b.art === 'cave' };
}
export const ROOM_IDS = Object.keys(ROOMS);

// ---------- 人物 ----------
// [身高（成人為 1）, 兵器, 離地高度]
const KIND = {
  hero: [1, 'sword'], hera: [0.97, 'sword'], quhun: [1.08, 'fist'], wang: [1.03, 'sword'], youth: [1, 'sword'], maid: [0.95, 'sword'],
  guard: [1.04, 'spear'], robber: [1.01, 'sword'], merchant: [0.96, 'fist'], elder: [0.97, 'spear'], daoist: [1.01, 'palm'], child: [0.74, 'fist'], lady: [0.97, 'palm'], demon: [1.06, 'claw'], mojuren: [0.96, 'palm'],
  dog: [0.56, 'claw'], wolf: [0.70, 'claw'], rabbit: [0.30, 'claw'], monkey: [0.52, 'claw'], boar: [0.58, 'claw'], weasel: [0.34, 'claw'], snake: [0.52, 'claw'], bee: [0.40, 'claw', 0.42], lizard: [0.44, 'claw'], golem: [1.12, 'fist'], bat: [0.50, 'claw', 0.48], hawk: [0.50, 'claw', 0.44],
};
export const CAST = Object.fromEntries(Object.entries(KIND).filter(([id]) => MEASURED[id]).map(([id, [tall, arm, fly = 0]]) => [id, {
  arm, fly, tall, face: MEASURED[id].face,
  poses: Object.fromEntries(Object.entries(MEASURED[id].poses).map(([p, [h, foot, span]]) => [p, { h: +(tall * Math.min(1.25, Math.max(p === 'down' ? 0.15 : 0.62, h))).toFixed(3), foot: tall < 0.72 && p === 'strike' ? 0.45 : foot, shadow: +Math.min(1.1, Math.max(0.34 * tall, span * tall * h * 1.1)).toFixed(2), lift: p === 'down' ? 0 : fly }])),
}]));
export const EFFECTS = ['slash', 'stab', 'heavy', 'claw', 'fist', 'hit', 'parry', 'dust'];

const first = (...ids) => ids.find((id) => CAST[id]) || null;
const BEASTS = [[/兔|鼠|松鼠/, 'rabbit'], [/猴|猿|狒|猩/, 'monkey'], [/豬|彘|牛|犀|象|鹿|羊|馬/, 'boar'], [/鼬|貂|狐|獾|貓/, 'weasel'], [/蜥|鱷|龜|蟾|鱗|甲|龍|蛟|螭/, 'lizard'], [/犬|狗|獒/, 'dog']];
const SHAPES = { bird: 'hawk', serpent: 'snake', insect: 'bee', golem: 'golem', spirit: 'demon' };
const ROLES = [[/(?<!善|惡|自我)屍|僵/, 'quhun'], [/童|小兒|幼/, 'child'], [/匪|劫|盜|賊|潑皮|扒手|刀客|刀手|響馬|刺客|水匪/, 'robber'], [/(?<!^)衛|將|卒|兵(?!.*(?:坊|掌櫃))|騎|統領|武師|護院|巡|驛/, 'guard'], [/掌櫃|商|販|店|拍賣|行商|管事|管家|掮客|匠/, 'merchant'], [/魔|煞|鬼|妖|邪|血/, 'demon'], [/老|祖|翁|叟|伯|尊者|太上|真君|天君|醫/, 'elder'], [/道人|真人|上人|散修|和尚|僧|禪|執事|教習|先生/, 'daoist']];

// 引擎送來的人物 → 原畫代號。先看專屬，再看身分；同一個名字每次都是同一套
export function castOf(a, ref) {
  if (ref === 'me' || a.kind === 'player') return first(a.female ? 'hera' : 'hero');
  const name = String(a.name || '');
  if (a.look === 'quhun') return first('quhun');
  if (a.look === 'mojuren') return first('mojuren', 'elder', 'youth');
  if (name === '王絕楚') return first('wang', 'youth');
  if (/蝠/.test(name)) return first('bat', 'wolf');
  if (a.shape && a.shape !== 'human' && !a.look) return a.shape === 'beast' ? first(BEASTS.find(([re]) => re.test(name))?.[1], 'wolf') : first(SHAPES[a.shape], a.shape === 'bird' ? 'bat' : null, 'wolf');
  const role = ROLES.find(([re]) => re.test(name))?.[1];
  if (a.female || /(?:仙子|夫人|侍女|姑)$/.test(name)) return role === 'quhun' ? first('quhun') : /夫人|娘|仙子|宮主|聖女|仙姑|掌櫃|婆/.test(name) || a.look ? first('lady', 'maid') : first('maid');
  return first(role, 'youth');
}
// 同一套原畫的不同人：衣色略有冷暖深淺差異
export function dyeOf(name) { let h = 7; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const q = (n) => 1 + ((h >> n) % 25 - 12) / 100; return [q(2), q(9), q(16)]; }
