// 物品圖示：依分類與名字現場繪製（48 格座標），品階決定底色與光。掛在背包與商店的每一列前面。
import { mix } from './util.js';

const TAU = Math.PI * 2;
const TONE = [[/赤|火|炎|朱|焰|血|陽/, '#e0633f'], [/冰|寒|霜|雪/, '#8fd0ee'], [/雷|紫|霄/, '#a88af0'], [/金|罡/, '#e3b550'], [/青|木|竹|藤|靈|碧|翠/, '#6cc08a'], [/黑|玄|魔|墨|煞|冥|陰/, '#7a6a9c'], [/星|虛|天|仙/, '#8aa4f0'], [/水|海|潮/, '#5fa9d8']];
const GLOW = { common: '#5d706b', fine: '#5fae7e', rare: '#5aa0dc', legend: '#e6b84f' };
export const toneOf = (n) => TONE.find(([re]) => re.test(n))?.[1] || '#c2b79a';

// 名字與分類 → 圖樣
export function iconOf(name, slot = '', cat = '') {
  const n = String(name);
  const by = [['manual', /秘笈|玉簡|功法|圖譜|經$|訣$|密函|心得/], ['fan', /扇/], ['bell', /鐘|鈴/], ['gourd', /葫蘆|瓶|水袋/], ['cauldron', /鼎|爐/], ['drum', /鼓/], ['spear', /槍|矛|戟/], ['hammer', /錘|鎚/], ['ruler', /尺/], ['flag', /旗|幡/], ['sword', /劍/], ['blade', /刀|刃|匕/], ['whip', /鞭|索/], ['staff', /杖|棍|杵/], ['fist', /拳套|指虎|拳環/],
    ['scarf', /頭巾|帽|斗笠/], ['crown', /冠/], ['boots', /靴|履|鞋/], ['gloves', /手套|護手/], ['belt', /帶$|護腕|腰/], ['feather', /羽|翎/], ['ring', /環|戒|鐲/], ['robe', /袍|衣|甲|裳|霓裳/], ['fur', /皮/], ['blood', /血$|精血|血$/], ['pearl', /珠|內丹|妖丹|核|魂|煞氣/], ['cake', /餅|糧|肉|果脯/], ['pill', /丹|藥|散/], ['fruit', /果/], ['token', /令|牌|面具|信物|契約/], ['crystal', /晶|石|玉|鐵|金精|髓|冰|殘片/], ['wood', /木|竹|枝/], ['herb', /草|花|芝|參|葉|藤/], ['box', /匣|盒|囊/]].find(([, re]) => re.test(n));
  if (by) return by[0];
  return { weapon: 'sword', head: 'crown', body: 'robe', hands: 'gloves', feet: 'boots', accessory: 'ring', armor: 'robe', pill: 'pill', book: 'manual', token: 'token', mat: 'crystal', treasure: 'pearl', pet: 'box' }[slot] || { weapon: 'sword', armor: 'robe', treasure: 'pearl', pill: 'pill', mat: 'crystal', book: 'manual', token: 'token', pet: 'box' }[cat] || 'box';
}

const DRAWN = {
  sword(d) { d.turn(-0.78, () => { d.poly(d.steel, [[-2.6, 8], [-2, -17], [0, -21], [2, -17], [2.6, 8]]); d.line(d.edge, 0.8, [[0, 7], [0, -17]]); d.poly(d.gold, [[-7, 8], [7, 8], [5, 11], [-5, 11]]); d.poly(d.dark, [[-1.6, 11], [1.6, 11], [1.6, 18], [-1.6, 18]]); d.disc(d.tone, 0, 19.4, 2.2); }); },
  blade(d) { d.turn(-0.7, () => { d.poly(d.steel, [[-2, 8], [-3, -8, -7, -18], [3, -21, 5, -10], [5, 0, 3, 8]]); d.line(d.edge, 0.9, [[3.6, 6], [4.6, -8, -3, -18]]); d.poly(d.gold, [[-5, 8], [6, 8], [5, 11], [-4, 11]]); d.poly(d.dark, [[-1.4, 11], [2, 11], [2, 18], [-1.4, 18]]); d.ring(d.gold, 0.4, 20, 2.4, 1.4); }); },
  spear(d) { d.turn(-0.78, () => { d.line('#8d6a42', 2.4, [[0, 21], [0, -9]]); d.poly(d.steel, [[-3.4, -9], [0, -22], [3.4, -9], [0, -7]]); d.poly(d.tone, [[-2, -8], [-6, -2, -4, 3], [0, -2, 4, 3], [6, -2, 2, -8]]); }); },
  staff(d) { d.turn(-0.7, () => { d.line('#5e4426', 4, [[0, 21], [0, -12]]); d.line('#9a7446', 2, [[0, 20], [0, -12]]); d.ring(d.gold, 0, -15, 5.4, 2); d.disc(d.tone, 0, -15, 3); d.line(d.gold, 2, [[-2, 12], [2, 12]]); }); },
  hammer(d) { d.turn(-0.6, () => { d.line('#8d6a42', 3, [[0, 20], [0, -6]]); d.poly(d.steel, [[-11, -17], [11, -17], [12, -5], [-12, -5]]); d.poly(d.gold, [[-3, -18], [3, -18], [3, -4], [-3, -4]]); }); },
  ruler(d) { d.turn(-0.7, () => { d.poly(d.tone, [[-4, -20], [4, -20], [4, 20], [-4, 20]]); for (let i = -16; i <= 16; i += 4) d.line(d.dark, 0.9, [[-4, i], [i % 8 ? -1 : 1.4, i]]); }); },
  whip(d) { d.line(d.dark, 5, [[-14, 15], [-7, 8]]); d.line(d.gold, 1.6, [[-15, 13], [-12, 17]]); d.line(d.tone, 2.4, [[-7, 8], [12, -2, 6, -13], [-4, -21, -9, -9], [-10, 4, 6, 8], [18, 10, 17, 17]]); },
  fist(d) { d.poly(d.tone, [[-12, -8], [-8, -14, 4, -13], [13, -11, 13, 0], [12, 11, 0, 12], [-12, 12, -12, -8]]); for (const x of [-7, -1, 5]) d.line(d.dark, 1.3, [[x, -11], [x + 1, -2]]); d.poly(d.gold, [[-11, 10], [9, 11], [8, 17], [-10, 16]]); },
  fan(d) { for (let i = 0; i < 9; i++) d.turn(-1.2 + i * 0.3, () => d.poly(i % 2 ? d.tone : d.pale, [[-1, 12], [-4.2, -14], [4.2, -14], [1, 12]])); d.disc(d.gold, 0, 13, 2.6); },
  bell(d) { d.poly(d.gold, [[-13, 11], [-9, 5, -8, -5], [-7, -16, 0, -16], [7, -16, 8, -5], [9, 5, 13, 11]]); d.line(d.dark, 1, [[-9.4, 1], [9.4, 1]]); d.ring(d.gold, 0, -18, 2.6, 1.4); d.disc(d.dark, 0, 14, 2.8); },
  drum(d) { d.poly(d.tone, [[-14, -8], [-17, 2, -13, 12], [0, 17, 13, 12], [17, 2, 14, -8]]); d.oval('#efe0ba', 0, -8, 14, 5); d.ring(d.gold, 0, -8, 5, 1); for (const x of [-12, -6, 0, 6, 12]) d.disc(d.gold, x, -1 + (12 - Math.abs(x)) * 0.2, 1.1); },
  gourd(d) { d.disc(d.tone, 0, 8, 10.5); d.disc(d.tone, 0, -6, 6.6); d.line(d.gold, 1.8, [[-5, 0.6], [5, 0.6]]); d.poly(d.gold, [[-2, -16], [2, -16], [2.4, -11], [-2.4, -11]]); d.oval('rgba(255,255,255,.45)', -4, 5, 2.4, 4.4); },
  cauldron(d) { d.poly(d.gold, [[-14, -6], [14, -6], [11, 9, 0, 9], [-11, 9, -14, -6]]); d.line(d.gold, 2.4, [[-11, -7], [-11, -14], [-6, -14]]); d.line(d.gold, 2.4, [[11, -7], [11, -14], [6, -14]]); for (const x of [-7, 0, 7]) d.line(d.gold, 3, [[x, 8], [x * 1.2, 17]]); d.poly(d.tone, [[-5, -8], [-6, -14, 0, -20], [6, -14, 5, -8]]); d.line(d.dark, 1.2, [[-11, 0], [11, 0]]); },
  flag(d) { d.line('#8d6a42', 2.2, [[-10, -20], [-10, 20]]); d.poly(d.tone, [[-9, -17], [2, -21, 15, -15], [9, -8, 14, 1], [2, -3, -9, 3]]); d.disc(d.gold, 1, -9, 3); },
  robe(d) { d.poly(d.tone, [[-6, -16], [6, -16], [18, -7], [14, 2], [9, -1], [11, 18], [-11, 18], [-9, -1], [-14, 2], [-18, -7]]); d.line(d.pale, 2, [[-4, -16], [2, -4], [4, -16]]); d.line(d.gold, 2.6, [[-9.4, 3], [9.4, 3]]); d.line(d.dark, 0.9, [[0, 5], [0, 17]]); },
  crown(d) { d.poly(d.gold, [[-14, 10], [-15, -6], [-8, 1], [-5, -12], [0, -1], [5, -12], [8, 1], [15, -6], [14, 10]]); d.line(d.dark, 1, [[-13, 6], [13, 6]]); d.disc(d.tone, 0, 3, 3); for (const x of [-5, 5]) d.disc(d.pale, x, -13, 1.8); },
  scarf(d) { d.poly(d.tone, [[-14, 4], [-14, -13, 0, -14], [14, -13, 14, 4], [0, -2, -14, 4]]); d.line(d.gold, 2, [[-14, 4], [0, -2, 14, 4]]); d.poly(d.tone, [[-13, 3], [-19, 10, -15, 18], [-10, 14, -9, 3]]); d.disc(d.pale, 0, -3, 2.4); },
  boots(d) { for (const x of [-9, 5]) { d.poly(d.tone, [[x - 5, -14], [x + 4, -14], [x + 4, 4], [x + 12, 8, x + 11, 13], [x - 5, 13]]); d.line(d.pale, 1.8, [[x - 5, -10], [x + 4, -10]]); d.line(d.dark, 2, [[x - 5, 14], [x + 11, 14]]); } },
  gloves(d) { d.poly(d.tone, [[-8, 16], [-9, 0], [-13, -5], [-10, -9], [-6, -4], [-6, -15], [-2, -15], [-1, -6], [0, -17], [4, -17], [4, -6], [6, -14], [10, -13], [9, 4], [7, 16]]); d.line(d.gold, 2.6, [[-8, 11], [7, 11]]); },
  belt(d) { d.line(d.dark, 9, [[-17, 2], [0, 8, 17, 2]]); d.line(d.tone, 6.6, [[-17, 2], [0, 8, 17, 2]]); d.poly(d.gold, [[-6, -3], [6, -3], [6, 11], [-6, 11]]); d.disc(d.pale, 0, 4, 3); },
  ring(d) { d.ring(d.gold, 0, 3, 11, 4); d.poly(d.tone, [[-5, -9], [0, -17], [5, -9], [0, -4]]); d.line(d.pale, 0.9, [[-2, -11], [0, -15]]); },
  feather(d) { d.turn(0.6, () => { d.poly(d.tone, [[0, -20], [10, -8, 5, 9], [0, 14], [-5, 9], [-10, -8, 0, -20]]); d.line(d.pale, 1.2, [[0, -17], [0, 20]]); for (let i = -10; i < 10; i += 4) d.line(d.dark, 0.7, [[0, i], [6, i - 4]]); }); },
  manual(d) { d.poly(d.dark, [[-12, -16], [11, -16], [13, -14], [13, 17], [-12, 17]]); d.poly('#efe5c8', [[-9, -14], [12, -14], [12, 15], [-9, 15]]); d.poly(d.tone, [[-13, -17], [9, -17], [9, 16], [-13, 16]]); d.poly('#f4ead0', [[-7, -13], [-1, -13], [-1, 5], [-7, 5]]); for (let i = -10; i < 4; i += 4) d.line(d.dark, 1, [[-5.6, i], [-2.4, i]]); for (const y of [-12, -4, 4, 12]) d.line(d.gold, 1.1, [[5, y], [9, y]]); },
  pill(d) { d.poly(d.pale, [[-11, 0], [-12, 16, 0, 17], [12, 16, 11, 0], [6, -5], [-6, -5]]); d.poly(d.tone, [[-10, 5], [10, 5], [9, 13], [-9, 13]]); d.poly('#a8432f', [[-5, -11], [5, -11], [6, -5], [-6, -5]]); d.disc(d.tone, 12, 13, 4.6); d.disc('rgba(255,255,255,.6)', 10.6, 11.4, 1.4); },
  pearl(d) { d.glow(d.tone, 0, 0, 20); d.disc(d.tone, 0, 0, 10.5); d.disc('rgba(255,255,255,.75)', -3.6, -4, 3.2); d.ring(d.gold, 0, 0, 15, 1.1); },
  cake(d) { d.oval('#8a5c2e', 0, 7, 15, 8); d.oval('#d9a85c', 0, 3, 15, 8.4); for (const [x, y] of [[-6, 1], [2, -1], [7, 4], [-1, 5]]) d.disc('#8a5c2e', x, y, 1.1); },
  fruit(d) { d.disc(d.tone, -4, 5, 9); d.disc(d.tone, 7, 3, 7.4); d.line('#6d5030', 1.6, [[-4, -3], [0, -14, 4, -15]]); d.poly('#6cb46a', [[3, -15], [10, -21, 16, -14], [9, -11, 3, -15]]); d.disc('rgba(255,255,255,.45)', -7, 2, 2.2); },
  herb(d) { for (const [a, l] of [[-0.6, 17], [0, 21], [0.6, 17], [-1.1, 12], [1.1, 12]]) d.turn(a, () => { d.poly(d.tone, [[0, 12], [-5, 0, 0, 12 - l * 1.5], [5, 0, 0, 12]]); d.line(d.dark, 0.8, [[0, 10], [0, 14 - l * 1.3]]); }); d.disc('#f2c4d2', 0, -14, 3); },
  wood(d) { d.turn(0.5, () => { d.poly('#8d6a42', [[-5, -18], [5, -18], [6, 18], [-6, 18]]); d.oval('#d3b07a', 0, -18, 5, 2.4); for (const x of [-2, 2]) d.line('#5e4426', 0.9, [[x, -13], [x + 1, 14]]); d.line('#6cb46a', 1.8, [[5, -4], [13, -9]]); d.disc('#6cb46a', 13, -10, 2.8); }); },
  crystal(d) { d.poly(mix(d.tone, '#0b1412', 0.35), [[-13, 14], [-9, -4], [-3, 14]]); d.poly(d.tone, [[-6, 15], [-6, -10], [0, -20], [6, -10], [6, 15]]); d.poly(mix(d.tone, '#ffffff', 0.45), [[0, -20], [6, -10], [6, 15], [1, 15], [1, -9]]); d.poly(mix(d.tone, '#0b1412', 0.2), [[5, 15], [10, 0], [14, 15]]); },
  fur(d) { d.poly(d.name.includes('奇') ? '#b98a4a' : '#8a6a4c', [[-13, -14], [-6, -10], [0, -16], [6, -10], [13, -14], [11, 0], [16, 10], [6, 11], [0, 18], [-6, 11], [-16, 10], [-11, 0]]); for (const [x, y] of [[-5, -3], [4, -4], [0, 4], [-5, 7], [6, 6]]) d.line('#4c3826', 1.2, [[x, y], [x + 1, y + 4]]); },
  blood(d) { d.poly('#c23a34', [[0, -18], [13, 2, 9, 11], [0, 20, -9, 11], [-13, 2, 0, -18]]); d.oval('rgba(255,255,255,.45)', -3.6, 6, 2, 4); },
  token(d) { d.poly(d.gold, [[-9, -14], [0, -19], [9, -14], [9, 12], [0, 17], [-9, 12]]); d.poly(d.dark, [[-6, -11], [0, -15], [6, -11], [6, 10], [0, 13], [-6, 10]]); d.line(d.tone, 2, [[-3, -5], [3, -5], [0, -9], [0, 7]]); d.line(d.tone, 1.4, [[-3, 2], [3, 2]]); },
  box(d) { d.poly('#6b4527', [[-15, -4], [15, -4], [14, 14], [-14, 14]]); d.poly('#8d5f36', [[-16, -5], [-13, -13], [13, -13], [16, -5]]); d.line(d.gold, 1.8, [[-15, -4.6], [15, -4.6]]); d.poly(d.gold, [[-3, -7], [3, -7], [3, 1], [-3, 1]]); d.disc(d.tone, 0, -3, 1.6); },
};
export const ICON_KINDS = Object.freeze(Object.keys(DRAWN));

// 線上版會換成原畫：skin(canvas, 物品) 畫好就回傳 true；沒有原畫時照舊現場繪製
let skin = null; const drawn = new WeakMap();
export function setItemSkin(fn) { skin = fn; for (const c of document.querySelectorAll('canvas.item-ico')) if (drawn.has(c)) paintItem(c, drawn.get(c)); }
export function paintItem(canvas, item, px = 38) {
  drawn.set(canvas, item); if (skin?.(canvas, item)) return;
  const { name, slot, cat, quality = 'common' } = item;
  const dpr = Math.min(2, window.devicePixelRatio || 1); canvas.width = canvas.height = px * dpr; canvas.style.width = canvas.style.height = `${px}px`;
  const x = canvas.getContext('2d'), tone = toneOf(name), q = GLOW[quality] || GLOW.common; x.scale((px * dpr) / 48, (px * dpr) / 48); x.translate(24, 24); x.lineCap = x.lineJoin = 'round';
  const g = x.createRadialGradient(0, -4, 2, 0, 0, 30); g.addColorStop(0, mix(q, '#16211f', quality === 'common' ? 0.72 : 0.5)); g.addColorStop(1, '#0d1413'); x.fillStyle = g; x.beginPath(); x.roundRect(-23, -23, 46, 46, 8); x.fill(); x.strokeStyle = q; x.lineWidth = quality === 'common' ? 1 : 1.8; x.globalAlpha = quality === 'common' ? 0.55 : 1; x.stroke(); x.globalAlpha = 1;
  const path = (pts) => { x.beginPath(); pts.forEach((p, i) => (i ? (p.length === 4 ? x.quadraticCurveTo(...p) : x.lineTo(...p)) : x.moveTo(...p))); };
  const shade = (c) => { if (!c.startsWith('#')) return c; const s = x.createLinearGradient(-12, -18, 12, 18); s.addColorStop(0, mix(c, '#ffffff', 0.22)); s.addColorStop(1, mix(c, '#0b1412', 0.34)); return s; };
  const d = { name, tone, steel: mix('#d7e0e6', tone, 0.18), edge: mix('#7d8b94', tone, 0.3), gold: '#d9b25c', dark: '#2a2420', pale: mix(tone, '#fff8e6', 0.72),
    poly(c, pts) { path(pts); x.closePath(); x.fillStyle = shade(c); x.fill(); x.strokeStyle = 'rgba(8,12,12,.65)'; x.lineWidth = 0.8; x.stroke(); }, line(c, w, pts) { path(pts); x.strokeStyle = c; x.lineWidth = w; x.stroke(); }, disc(c, a, b, r) { d.oval(c, a, b, r, r); }, oval(c, a, b, r, s) { x.beginPath(); x.ellipse(a, b, r, s, 0, 0, TAU); x.fillStyle = shade(c); x.fill(); }, ring(c, a, b, r, w) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.strokeStyle = c; x.lineWidth = w; x.stroke(); }, turn(a, f) { x.save(); x.rotate(a); f(); x.restore(); }, glow(c, a, b, r) { const h = x.createRadialGradient(a, b, 0, a, b, r); h.addColorStop(0, `${c}99`); h.addColorStop(1, `${c}00`); x.fillStyle = h; x.fillRect(a - r, b - r, r * 2, r * 2); } };
  DRAWN[iconOf(name, slot, cat)](d);
}

// 背包與商店每次更新都會重畫清單：盯著它們，替每一列補上圖示
export function installItems(client) {
  const info = new Map();
  client.onData((t, d) => { if (t === 'inv' && d?.items) { info.clear(); for (const it of d.items) info.set(it.name, it); } });
  const SLOT = { 右手: 'weapon', 左手: 'weapon', 頭部: 'head', 身體: 'body', 手部: 'hands', 腳部: 'feet', 飾品: 'accessory', 兵器: 'weapon', 防具: 'armor', 丹藥: 'pill', 書籍: 'book' };
  const add = (box) => {
    for (const row of box.querySelectorAll('button.row, .sell-row, .card')) {
      if (row.querySelector('.item-ico')) continue;
      const n = row.querySelector('.name'); if (!n) continue;
      const name = n.textContent.trim(), it = info.get(name), tag = row.querySelector('.tag')?.textContent.trim();
      const c = document.createElement('canvas'); c.className = 'item-ico'; c.setAttribute('aria-hidden', 'true');
      paintItem(c, { name, slot: it?.slot || SLOT[tag] || '', cat: it?.cat, type: it?.type, quality: it?.quality || /q-(\w+)/.exec(row.className)?.[1] });
      row.classList.add('has-ico'); row.prepend(c);
    }
  };
  for (const id of ['tp-inv', 'tp-shop']) { const box = document.getElementById(id); if (!box) continue; add(box); new MutationObserver(() => add(box)).observe(box, { childList: true, subtree: true }); }
}
