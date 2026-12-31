// 主角衣裝、兵器與配件清單：每套造型用在哪些衣甲、名稱與說明取自引擎，供圖鑑展示。用法：node tools/attire.mjs
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { createWorld } from '../ext/index.js'; import { LOOKS, WEAR } from '../gfx/wear.js';
const plane = (id) => (/^(xian|w-xianjie)/.test(id) ? 'xianjie' : /^w-lingjie/.test(id) ? 'lingjie' : 'renjie');
// 每套造型的展示場景與題字
const SHOW = { cloth: ['yard', '初入道途'], qing: ['peak', '練氣'], can: ['grove', '築基'], xuan: ['hall', '結丹'], bing: ['ice', '元嬰'], jin: ['temple', '化神'], xian: ['jadealtar', '真仙'], ming: ['styx', '太乙'], ziwei: ['heavengate', '道祖'] };
const CATS = [['sword', '劍'], ['blade', '刀'], ['staff', '棍棒槍尺'], ['whip', '鞭索'], ['spells', '法器'], ['unarmed', '拳套']];
export function arms() { const w = createWorld({ logger() {} }); return CATS.map(([cat, name]) => ({ cat, name, items: [...w.protos].filter(([, p]) => p.weapon?.skill === cat).map(([id, p]) => [id, p.name, p.level || p.minLevel || p.req?.level || p.weapon.level || 0]).sort((a, b) => a[2] - b[2] || (a[0] < b[0] ? -1 : 1)) })); }
const SLOTS = [['head', 'head', '頭冠'], ['feet', 'feet', '鞋'], ['hands', 'hands', '手套'], ['acc', 'accessory', '飾品']];
export function gears() { const w = createWorld({ logger() {} }); return SLOTS.map(([part, slot, name]) => ({ part, name, items: [...w.protos].filter(([, p]) => p.armor?.slot === slot && !p.weapon).map(([id, p]) => [id, p.name, p.level || p.minLevel || p.req?.level || p.armor.level || 0]).sort((a, b) => a[2] - b[2] || (a[0] < b[0] ? -1 : 1)) })); }
export function list() {
  const w = createWorld({ logger() {} }), of = (id) => { const p = w.protos.get(id); return { id, name: p.name, level: p.level || p.minLevel || p.req?.level || p.armor?.level || 0, realm: plane(id), desc: p.desc || '' }; }, plain = [...w.protos].filter(([id, p]) => p.armor?.slot === 'body' && !WEAR[id]).map(([id]) => of(id));
  return ['cloth', ...Object.keys(LOOKS)].map((look) => { const items = look === 'cloth' ? plain : Object.entries(WEAR).filter(([, [l]]) => l === look).map(([id]) => of(id)); return { look, title: SHOW[look][1], art: SHOW[look][0], items }; });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const l = list(); fs.writeFileSync(new URL('../online/attire.gen.js', import.meta.url), `// 由 tools/attire.mjs 產生，請勿手改\nexport const ATTIRE = ${JSON.stringify(l, null, 1)};\n// 兵器：[代號, 名稱, 需求等級]\nexport const WEAPONS = ${JSON.stringify(arms())};\n// 頭冠、鞋、手套、飾品：[代號, 名稱, 需求等級]\nexport const TRIMS = ${JSON.stringify(gears())};\n`); for (const x of l) console.log(x.look, x.title, x.items.map((i) => `${i.name}(${i.level})`).join('、')); }
