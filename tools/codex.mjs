// 首領圖鑑資料：從遊戲世界抽出名號、頭銜、出沒地點與設定，寫成 online/codex.gen.js。node tools/codex.mjs
import fs from 'node:fs/promises';
import { createWorld } from '../core/fanren-index.js';
import { shapeOf } from '../core/content/shapes.js';
import { lookOf } from '../core/content/looks.js';
import { biomeOf } from '../core/daemons/view.js';
import { castOf, sceneOf } from '../online/catalog.js';
import { auraOf } from '../gfx/boss.js';

// 原畫代號 → 代表人物（其餘共用同一套的列為「也用於」）
const LEAD = {
  wang: '王絕楚', mojuren: '奪舍墨居仁', lihuayuan: '李化元', hanpo: '冰川寒魄獸', sishi: '鬼靈門死士', xuangu: '玄骨上人', mulan: '慕蘭法士先鋒', dingling: '虛天護鼎古靈', dayan: '大衍神君殘魂', gumo: '虛天殿古魔殘魂', xiangzhili: '向之禮',
  diyuan: '地淵妖王', qingmu: '青木妖王', leipeng: '雷鵬', nangongwan: '南宮婉', ziling: '紫靈', yinyue: '銀月', zhuzu: '修羅蛛族主', yuancha: '元剎化身', yuanyan: '元魘始祖', baohua: '寶花始祖', liuji: '六極聖祖', mojiang: '呼慶雷', mingchong: '螟蟲之母', maliang: '馬良',
  yanzun: '百里炎', xuehou: '血滴侯', huajing: '花鏡', shijin: '曲鱗', guhuang: '骨皇', yinzun: '陰丞全', shuizun: '馮清水', baize: '白澤', hanli: '輪迴殿主（前世韓立）', mozhu: '魔主',
  qiaoqian: '陳巧倩', chengtian: '程天坤', wangtian: '王天古', dongxuan: '董萱兒', yuanyao: '元瑤', leshang: '樂上師', lingyu: '凌玉靈', bingfeng: '冰鳳', yecha: '銀翅夜叉', tianlan: '天瀾聖獸分身', laozu: '令狐老祖', jinjiao: '金蛟王', jinkui: '鎮塔金剛法傀',
  qiling: '上古星鏡殘靈', heifeng: '黑鳳妖王', jiaochi: '角蚩族主', guimu: '黃泉鬼母', shiling: '陰靈石王', sanshou: '三首魔蛟王', xiongshan: '熊山', xiaojin: '蕭晉寒', guqian: '骨千尋', ekuai: '厄膾', shichuan: '石穿空', husan: '狐三', xuankui: '古洞玄煞傀王', xingmo: '古星舟星魔', heidao: '黑刀',
  mukui: '木魁', moyuan: '合體魔猿', duoyan: '多眼魔', tiechi: '鐵翅魔化身', anshou: '王級暗獸', babi: '多手族戰將八臂尊', jingyi: '彩流罌', xianxian: '纖纖',
  jinyuan: '金元子', tianjiang: '封天都', ganjiu: '甘九真', guhuo: '古或今',
};
const w = await createWorld({}), at = new Map(); for (const r of w.rooms.values()) for (const s of r.spawns || []) if (s.id && !at.has(s.id)) at.set(s.id, r);
const share = {}, rankOf = (p) => ((p.flags || []).includes('boss') ? 'boss' : (p.flags || []).includes('elite') ? 'elite' : null);
for (const p of w.protos.values()) if (!p.type) { const rank = rankOf(p), look = lookOf(p); if (rank || look || Object.values(LEAD).includes(p.name)) (share[castOf({ name: p.name, shape: shapeOf(p), look, female: p.gender === 'female', rank }, '@1')] ??= []).push(p); }
const zones = Object.fromEntries((w.zones ? [...w.zones.values()] : []).map((z) => [z.id, z.name])), tidy = (s) => String(s || '').replace(/（?[^（）]*L\d{2,}[^（）]*）?/g, '').replace(/^[・\s]+|[・\s]+$/g, '');
// 制式套語（「他熟知本地掌故…」「常在此地巡守…」）沒有資訊，拿掉
const story = (p) => { const s = String(p.desc || '').replace(/他熟知本地掌故.*$/, '').replace(/，?常在此地巡守.*$/, '').replace(/，?坐鎮[^，。]*。?$/, '').replace(/，?修為約 L\d+（[^）]*）。?/, '').replace(/（L\d+）/g, '').trim().replace(/[；，][^。；！？」]*$/, (m) => (/[。！？」]$/.test(m) ? m : '。')); return s.length > 24 && !/\+\d+%|傳授基本功|盡得真傳/.test(s) ? s.replace(/^[^：，。]{2,14}：.*?(?:L\d+[^。]*。)+/, '') : ''; };
const list = Object.entries(LEAD).map(([id, name]) => {
  const all = share[id] || [], p = all.filter((x) => x.name === name).sort((a, b) => (id === 'nangongwan' || id === 'ziling' ? 0 : b.level - a.level))[0]; if (!p) throw new Error(`找不到 ${id} ${name}`);
  const room = at.get(p.id), biome = (room && biomeOf(room.id)?.[0]) || 'mountain', seed = (room && w.d.login.roomNum(room.id)) || [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7), { art, mirror = false, tint = null, indoor = false } = sceneOf({ id: room?.id, name: room?.name }, { biome, seed, indoor: false, tone: biome === 'demon' ? 'blood' : null }) || { art: 'cliff' };
  const [, short, sub] = p.name.match(/^(.+?)（(.+)）$/) || [0, p.name, ''];
  return { id, name: short, title: tidy(p.title) || sub, level: p.level, realm: p.id.split('-')[1], place: room?.name || '', zone: (zones[room?.zone] || '').replace(/^凡人修仙傳・.界篇・/, '').replace(/^風元大陸・/, ''), story: story(p) || all.filter((x) => x.name.includes(short)).map(story).find(Boolean) || '', aura: auraOf(p), rank: rankOf(p), female: p.gender === 'female', scene: { art, mirror, tint, indoor }, also: [...new Set(all.map((x) => x.name))].filter((n) => n !== p.name && n !== short) };
}).sort((a, b) => ['renjie', 'lingjie', 'xianjie'].indexOf(a.realm) - ['renjie', 'lingjie', 'xianjie'].indexOf(b.realm) || a.level - b.level);
await fs.writeFile(new URL('../online/codex.gen.js', import.meta.url), `// 由 tools/codex.mjs 產生，請勿手改\nexport const CODEX = [\n${list.map((x) => `  ${JSON.stringify(x)}`).join(',\n')},\n];\n`);
console.log(list.length, '位；', list.filter((x) => !x.place).map((x) => x.name).join('、') || '地點齊全', '；沒有區名：', list.filter((x) => !x.zone).length);
