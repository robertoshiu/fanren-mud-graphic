// 地圖的原畫外觀：房間是一塊塊水墨浮石，總覽是 43 座各自不同的浮空島，底下是三界各自的雲海。
// 沿用 gfx/map-skin.js 的投影、狀態與接口；點擊、導航、清單、朗讀都不受影響。圖抓不到時維持原本的向量外觀。
import { castOf } from './catalog.js';
import { FACE_CELL, FACE_COLS, FACES } from './faces.gen.js';
import { ISLE, PAGE, TILE } from './map.gen.js';

// 地名 → 地磚。先看最後一段（「魔界聖域・寶花殿」看「寶花殿」），再看全名；第一個符合的為準
const RULES = [[/傳送|跨界|接引|光門|飛昇(?!殘)/, 'portal'], [/客棧|酒|茶|驛/, 'inn'], [/坊市|市集|街|巷|暗市|小會|坊$|拍賣|鋪|珍寶/, 'street'], [/藥|靈草|圃|靈田|果樹|花園/, 'herbs'], [/竹/, 'bamboo'], [/煉器|鍛|淬劍|鑄|劍爐|工坊|傀儡爐/, 'forge'], [/丹|爐|鼎/, 'furnace'],
  [/藏經|書|經閣|典籍|殘簡/, 'library'], [/觀星|星台|星辰|儀星|天機|星圖|星元/, 'star'], [/橋/, 'bridge'], [/渡|港|埠|碼頭|船|舟/, 'dock'], [/瀑/, 'falls'], [/牢|獄|囚|鎖|禁室/, 'prison'], [/擂|校場|演武|試煉|練功|雷坪|鬥|武場|比武|武坪/, 'arena'], [/營|帳|哨|前線|戰場|防線|防區/, 'camp'],
  [/墓|塚|陵|葬/, 'tomb'], [/骨|骸/, 'bones'], [/血.*(海|河|湖|淵|沼)/, 'lava'], [/血.*(壇|祭|池|台|陣|地)|魔壇|祭魂/, 'blood'], [/祠|廟|寺/, 'shrine'], [/塔/, 'pagoda'], [/礦|靈脈|晶/, 'mine'], [/碑|柱|遺址|古址|殘域/, 'stele'], [/泉|池/, 'spring'], [/門$|城門|關$|關隘|關口|隘|城牆|壁壘|要塞|堡/, 'gate'], [/宮|皇/, 'palace'], [/殿|堂|廳|總壇/, 'hall'], [/壇|祭|陣/, 'altar'],
  [/洞(?!府)|窟|穴|巢|坑|地淵/, 'cavern'], [/廊/, 'corridor'], [/閣|樓/, 'library'], [/亭|軒|台$/, 'pavilion'], [/院|庭|苑|園|洞府|府$|居$|室$|寮/, 'garden'], [/雷/, 'thunder'], [/火|熔|炎/, 'lava'], [/毒|瘴|沼/, 'swamp'], [/隙|裂|虛空|太虛/, 'rift'], [/島|礁|岸|灘|灣|濱/, 'reef'], [/海|湖|潭|溪|河|川|水/, 'lake'],
  [/崖|壁/, 'cliff'], [/林|森|樹/, 'forest'], [/山|峰|嶺|麓/, 'peak'], [/原$|荒|漠|坡|草/, 'steppe'], [/村|鎮|宅|城|坪|房|戶/, 'house'], [/道|徑|路|谷|口|峽|階/, 'path']];
// 沒有線索時依地貌輪著用；同名地磚在魔、冰、虛空、火山地貌換成該地的樣子
const BIOME = { sect: ['hall', 'pavilion', 'garden'], town: ['house', 'street', 'garden'], water: ['reef', 'lake', 'dock'], cave: ['cavern', 'stalag', 'mine'], grove: ['forest', 'bamboo', 'herbs'], demon: ['crags', 'deadtree', 'spire'], altar: ['altar', 'stele', 'star'], mountain: ['peak', 'cliff', 'path'], ice: ['spikes', 'snowpeak', 'icehall'], steppe: ['steppe', 'camp', 'path'], void: ['shards', 'rift', 'stele'], volcano: ['volcano', 'lava', 'furnace'] };
const LOCAL = {
  ice: { peak: 'snowpeak', cliff: 'spikes', path: 'snowpeak', hall: 'icehall', palace: 'icehall', forest: 'spikes', garden: 'icehall', steppe: 'snowpeak', library: 'icehall', corridor: 'icehall', mine: 'spikes', stalag: 'spikes' },
  demon: { hall: 'spire', palace: 'spire', peak: 'crags', cliff: 'crags', path: ['deadtree', 'crags', 'bones'], forest: 'deadtree', steppe: ['deadtree', 'bones'], garden: ['spire', 'tomb'], library: 'spire', corridor: 'spire', lake: 'swamp', spring: 'swamp', altar: ['blood', 'stele', 'spire'], house: 'tomb', pavilion: ['blood', 'arena'] },
  void: { peak: 'shards', cliff: 'shards', path: 'shards', forest: 'shards', steppe: 'shards', reef: 'shards', lake: 'rift', house: 'shards', garden: 'shards' },
  volcano: { peak: 'volcano', cliff: 'volcano', path: 'lava', spring: 'lava', lake: 'lava', steppe: 'lava', forest: 'lava' },
  cave: { peak: 'stalag', cliff: 'stalag', path: 'cavern', forest: 'stalag', steppe: 'stalag' },
};
const hash = (s) => [...String(s)].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
export function tileOf(r) {
  const name = String(r.name || ''), tail = name.split('・').pop(), biome = r.biome || 'mountain', hit = (s) => RULES.find(([re]) => re.test(s))?.[1], set = BIOME[biome] || BIOME.mountain;
  let t = hit(tail) || hit(name); if (r.hasShop && t !== 'inn') t = t === 'street' ? 'street' : 'shop'; t ||= set[hash(r.id) % set.length];
  if (/^w-xianjie/.test(r.id) && (t === 'palace' || (t === 'hall' && biome === 'sect' && hash(r.id) % 3 === 0))) t = 'cloudhall';
  const there = LOCAL[biome]?.[t] || t; return Array.isArray(there) ? there[hash(r.id) % there.length] : there;
}
export const worldOf = (id) => /^w-(renjie|lingjie|xianjie)/.exec(id || '')?.[1] || 'lingjie';

const W = 28, H = 14, D = 10; // 浮石的半寬、半高、厚度，比向量版略大
const P = (l) => l.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const rim = (x, y, w, h, d, o) => P([[x - w - o, y], [x, y - h - o], [x + w + o, y], [x + w + o, y + d * 0.7], [x, y + h + d + o], [x - w - o, y + d * 0.7]]); // 浮石的外輪廓

export function createMapSkin({ base, vector, me = () => null, wrap }) {
  const at = (n) => `${base}assets/map/${n}.webp`, url = {}; for (const n of Object.keys(PAGE)) url[n] = at(n);
  // 從大圖切出一格：巢狀 svg 的 viewBox 就是那一格
  const pic = (sv, page, [x, y, w, h], X, Y, k, flip) => sv('g', { class: 'pic', transform: flip ? `translate(${(X * 2 + w * k).toFixed(1)} 0) scale(-1 1)` : null }, sv('svg', { x: X.toFixed(1), y: Y.toFixed(1), width: (w * k).toFixed(1), height: (h * k).toFixed(1), viewBox: `${x} ${y} ${w} ${h}` }, sv('image', { href: url[page], width: PAGE[page][0], height: PAGE[page][1] })));
  // 目前位置：主角頭像做成的圖釘。尖端在 (x, y)
  const pin = (sv, x, y) => {
    const i = Math.max(0, FACES.indexOf(me())), n = FACE_CELL, id = 'map-me-clip', r = 9, cy = y - 15;
    const g = sv('g', { class: 'me-pin', style: `transform-origin:${x}px ${y}px` }, sv('path', { class: 'pin', d: `M${x} ${y}L${x - 5} ${cy + 7}A${r + 1.6} ${r + 1.6} 0 1 1 ${x + 5} ${cy + 7}Z` }), sv('clipPath', { id }, sv('circle', { cx: x, cy, r })), sv('circle', { class: 'pin-back', cx: x, cy, r }),
      sv('g', { 'clip-path': `url(#${id})` }, sv('svg', { x: x - r, y: cy - r, width: r * 2, height: r * 2, viewBox: `${(i % FACE_COLS) * n} ${Math.floor(i / FACE_COLS) * n} ${n} ${n}` }, sv('image', { href: `${base}assets/faces.webp`, width: n * FACE_COLS, height: n * Math.ceil(FACES.length / FACE_COLS) }))));
    return g;
  };
  const world = (id) => { const w = worldOf(id); if (wrap && wrap.dataset.world !== w) wrap.dataset.world = w; };
  return {
    ...vector, labelGap: 20,
    tile(sv, r, x, y, { cur, faint, n, dz = 0 }) {
      world(r.id); const k = n > 1 ? 0.62 : 1, w = W * k, h = H * k, d = D * k, name = tileOf(r), c = TILE[name]; if (!c) return vector.tile(sv, r, x, y, { cur, faint, n, dz }); const q = w / c[4], top = (c[6]) * q, flip = hash(r.id) % 2 === 1 && !/gate|arena|portal|bridge/.test(name);
      const left = flip ? (c[2] - c[5]) * q : c[5] * q;
      return sv('g', { class: `iso-tile art${faint ? (dz > 0 ? ' above' : ' below') : ''}` },
        sv('polygon', { class: 'hit', points: P([[x, y - h - 3], [x + w + 3, y], [x, y + h + d], [x - w - 3, y]]) }), cur ? sv('ellipse', { class: 'm-ring', cx: x, cy: y + 4, rx: w * 1.5, ry: h * 1.7 }) : null,
        sv('polygon', { class: 'box', points: rim(x, y, w, h, d, 3) }), pic(sv, 'tiles', c, x - left, y - top, q, flip), cur ? pin(sv, x, y - Math.max(20, top - 2)) : null);
    },
    // 設施標記貼在浮石正面的岩壁上：不擋景物，也不蓋住上方房間的地名
    badges: (sv, x, y, flags) => sv('g', { transform: 'translate(0 41)' }, vector.badges(sv, x, y, flags)),
    link(sv, a, b, kind) { const p = { x1: a[0], y1: a[1] + 3, x2: b[0], y2: b[1] + 3 }; return sv('g', { class: `iso-link art ${kind}` }, sv('line', { class: 'bed', ...p }), sv('line', { class: 'way', ...p }), kind === 'walk' ? sv('line', { class: 'seam', ...p }) : null); },
    // 浮空島：放在文字下方，稍微往上探到文字後面；當前的島有光暈與頭像
    island(sv, box, b, state) {
      const c = ISLE[String(b.id).replace(/^w-/, '')]; if (!c) return vector.island(sv, box, b, state); world(b.id);
      const { cur, sel, top } = state, wide = box.w >= 176, room = Math.max(26, box.h - top), k = wide ? Math.min((box.w - 112) / c[3], box.h * 1.1 / c[4]) : Math.min(box.w * 0.96 / c[3], room * 1.2 / c[4]), w = c[3] * k, h = c[4] * k, x = wide ? box.x + box.w - w / 2 - 5 : box.x + box.w / 2, // 格子夠寬就放在文字右邊
        y0 = box.y + box.h - h - 1;
      return sv('g', { class: 'iso-island art' }, sv('rect', { class: `ov-block iso-pad${cur ? ' cur' : ''}${sel ? ' sel' : ''}`, x: box.x, y: box.y, width: box.w, height: box.h, rx: 8 }), sv('ellipse', { class: `isle-glow${cur ? ' cur' : ''}`, cx: x, cy: y0 + h * 0.55, rx: w * 0.5, ry: h * 0.36 }),
        pic(sv, c[0], c.slice(1), x - w / 2, y0, k), cur ? pin(sv, x, y0 + h * 0.42) : null);
    },
  };
}

// 先把圖抓到，再換外觀；總覽的大圖等真的要看時才由瀏覽器下載
export async function startMap({ base, gfx, me }) {
  const wrap = document.getElementById('map-wrap'); if (!wrap || !gfx?.setMapArt) return null;
  const im = new Image(); im.src = `${base}assets/map/tiles.webp`; await im.decode();
  for (const w of ['renjie', 'lingjie', 'xianjie']) wrap.style.setProperty(`--sky-${w}`, `url("${base}assets/map/sky-${w}.webp")`);
  const skin = gfx.setMapArt((vector) => createMapSkin({ base, vector, me, wrap })); document.getElementById('tp-map')?.classList.add('map-painted'); return { skin, tiles: Object.keys(TILE).length };
}
