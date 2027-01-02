// 人物服裝：依名字裡的身分決定衣色、冠帽、鬍鬚、甲冑與配件；同一個名字永遠同一身。
// 這裡只判斷身分與基本配色；實際造型規格在 attire.js，十二位要角在 attire-looks.js。
import { mix } from './util.js';

// 傳統色：衣料主色與相稱的腰帶、襟色
const SILK = [['#3f6f8f', '#d8c48a'], ['#5a7d5c', '#e2d7b0'], ['#7a5b86', '#d9c7e6'], ['#8c5a48', '#ecd2a6'], ['#4c5f7c', '#c9d6e6'], ['#9a7a3e', '#f0e2b8'], ['#547f7f', '#e8dcc0'], ['#6d4f63', '#e3b9b0'], ['#7f8a8f', '#5f86a8'], ['#a56f55', '#f3e0c4']];
const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

// 身分判斷：第一個命中為準
const ROLES = [
  ['corpse', /(?<!善|惡|自我)屍|僵/], ['child', /童|小兒|幼|芝仙/], ['monk', /僧|佛|禪|羅漢|和尚|方丈|梵(?!.*魔)/], ['boatman', /船夫|艄公|渡者|漁|擺渡/], ['robber', /匪|劫修|盜|截胡|私販|刺客|殺手|死士|暗/],
  ['guard', /(?<!^)衛(?!娘|修士)|將|卒|兵(?!.*(?:坊|掌櫃))|騎|甲士|統領|武師|驛|巡(?!.*(?:修士|女修))|守將|元帥/], ['smith', /匠|爐|鑄|煉器/], ['merchant', /掌櫃|商|販|店(?!.*(?:偽大乘|雷獸|孔雀|魔))|拍賣|行商|管事/], ['demon', /魔|煞|鬼|妖|冥|幽|修羅|陰|血|羅剎|夜叉|邪|始祖|聖祖/],
  ['elder', /老|祖|翁|叟|婆|尊者|道祖|太上|真君|天君/], ['clerk', /執事|判官|說書|教習|教頭|先生|書生|塾/], ['fairy', /仙子|仙姑|聖女|宮主|娘|夫人/], ['daoist', /道人|真人|上人|散人|子$/],
];
const cache = new Map();
export function outfitOf(a) {
  const key = `${a.name}|${a.female ? 1 : 0}|${a.tier ?? ''}`;
  let o = cache.get(key);
  if (o) return o;
  const h = hash(a.name), role = a.kind === 'player' ? 'hero' : ROLES.find(([, re]) => re.test(a.name || ''))?.[0] || (h % 5 ? 'youth' : 'daoist');
  const [silk, trim] = SILK[h % SILK.length];
  o = { role, h, silk, trim, tier: a.tier || 0, white: false, beard: 0, hat: null, armor: false, cape: false };
  const set = { corpse: { silk: '#3c4a4a', trim: '#8c7a4a', hat: 'official' }, child: { hat: 'buns' }, monk: { silk: '#b8742c', trim: '#7d2f22', hat: 'bald', beard: h % 3 === 0 ? 2 : 0, white: h % 3 === 0 }, boatman: { silk: '#6d6248', hat: 'bamboo', straw: true },
    robber: { silk: '#38353c', trim: '#8f2f2a', hat: h % 2 ? 'bamboo' : 'scarf', mask: true }, guard: { silk: mix(silk, '#38414a', 0.45), armor: true, hat: 'helmet', cape: h % 2 === 0 }, smith: { silk: '#6b4a35', trim: '#c99a5a', hat: 'scarf', beard: h % 2 }, merchant: { hat: 'cap', beard: 1, silk: mix(silk, '#a8743c', 0.35), wide: true },
    demon: { silk: ['#4a2238', '#3a2a4e', '#5c1f26', '#2e3a3c'][h % 4], trim: '#c9584a', horn: h % 3 !== 0, collar: true, cape: true, hat: 'none' }, elder: { white: true, beard: a.female ? 0 : 2, hat: 'crown', silk: mix(silk, '#8a8f94', 0.25) }, clerk: { hat: 'official', beard: h % 2 }, fairy: { silk: mix(silk, '#e8dcec', 0.45), ribbon: true, hat: 'pins' }, daoist: { hat: 'crown', beard: h % 2, silk: mix(silk, '#d9dcd6', 0.25) },
    youth: { hat: h % 3 ? 'knot' : 'band' }, hero: { silk: ['#3f6d92', '#35699a', '#2f6fa3', '#5a63a8', '#efe6d2'][Math.min(4, a.tier || 0)], trim: ['#cfe0ec', '#dbe8f0', '#e6c36a', '#f0dca0', '#fff4d0'][Math.min(4, a.tier || 0)], hat: (a.tier || 0) >= 2 ? 'crown' : 'knot', cape: (a.tier || 0) >= 1 } }[role];
  Object.assign(o, set);
  if (a.female && !['monk', 'corpse', 'guard', 'robber'].includes(role)) { o.beard = 0; if (o.hat === 'cap' || o.hat === 'knot' || o.hat === 'band') o.hat = 'pins'; o.ribbon = true; }
  if (/冰|雪|寒|霜/.test(a.name)) o.silk = mix(o.silk, '#a9cfe6', 0.5); else if (/火|炎|焰|赤|朱/.test(a.name)) o.silk = mix(o.silk, '#b8452e', 0.5); else if (/金/.test(a.name)) o.silk = mix(o.silk, '#c9a04a', 0.35); else if (/白/.test(a.name)) o.silk = mix(o.silk, '#e6e6e2', 0.55); else if (/黑|墨|玄/.test(a.name)) o.silk = mix(o.silk, '#22242e', 0.55); else if (/青|碧|翠|芝/.test(a.name)) o.silk = mix(o.silk, '#3f8f78', 0.4);
  cache.set(key, o);
  return o;
}
// 主角的境界層次：0 練氣、1 築基、2 元嬰、3 化神飛昇、4 真仙
export const tierOf = (level) => (level >= 2027 ? 4 : level >= 987 ? 3 : level >= 666 ? 2 : level >= 230 ? 1 : 0);
