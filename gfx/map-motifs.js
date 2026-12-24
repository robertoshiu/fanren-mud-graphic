// 地圖小景物與配色：斜角地磚與浮空島共用。只產生 SVG path 字串，不碰 DOM 以外的東西。
import { mix } from './util.js';

// 12 種地貌的地圖配色：頂面、側面、點綴色（水墨淡彩，避免螢光色）
export const TERRAIN = {
  sect: ['#6f8591', '#45535e', '#c9ab6a'], town: ['#978265', '#5c4c3b', '#c4785a'],
  water: ['#43718f', '#2a4a63', '#a9d3dc'], cave: ['#706c6e', '#43404a', '#d29a5c'],
  grove: ['#587a5e', '#364e3d', '#9dbb7e'], demon: ['#6c444e', '#43282f', '#c25a5a'],
  altar: ['#726a90', '#474160', '#b9d6ee'], mountain: ['#697b70', '#414e47', '#d8dccd'],
  ice: ['#99b6c4', '#58788b', '#eef7fa'], steppe: ['#8d8456', '#585135', '#c9785a'],
  void: ['#514a73', '#322d4f', '#a99be0'], volcano: ['#744a3c', '#462a23', '#e8894a'],
};

export function colours(biome) {
  const [top, side, accent] = TERRAIN[biome] || TERRAIN.mountain;
  return { top, side, accent, ink: mix(side, '#070a12', 0.55), light: mix(top, '#f4ecd6', 0.62) };
}

// 景物以「腳下中點」為原點、向上為負，寬約 ±9、高不超過 16。
// 鍵是上色方式，繪製順序固定：m 中間色 → l 亮面 → d 墨色 → k 墨線 → s 亮線 → a 點綴 → g 光暈
const ORDER = ['m', 'l', 'd', 'k', 's', 'a', 'g'];
const MOTIFS = {
  hall: { l: 'M-6 0L-6 -6 6 -6 6 0Z', d: 'M-10 -5Q-6 -7 -4 -11L4 -11Q6 -7 10 -5ZM-6 -11Q-3 -12 -2 -15L2 -15Q3 -12 6 -11ZM-1.5 0L-1.5 -4 1.5 -4 1.5 0Z', a: 'M-2 -15L0 -17 2 -15Z' },
  pagoda: { l: 'M-3 0L-3 -12 3 -12 3 0Z', d: 'M-7 -3L-3 -6 3 -6 7 -3ZM-6 -8L-2.5 -11 2.5 -11 6 -8ZM-5 -12L0 -16 5 -12Z' },
  pine: { k: 'M0 0L0 -5', d: 'M-5 -4L0 -10 5 -4ZM-4 -8L0 -15 4 -8Z' },
  house: { l: 'M-6 0L-6 -5 5 -5 5 0Z', d: 'M-9 -4L-5 -10 4 -10 8 -4ZM-1 0L-1 -3 1.5 -3 1.5 0Z' },
  lantern: { k: 'M0 0L0 -11 4 -11', a: 'M4 -11Q7.5 -8 4 -5.5Q0.5 -8 4 -11Z' },
  wave: { s: 'M-9 -2Q-6 -5 -3 -2Q0 1 3 -2Q6 -5 9 -2M-5 3Q-2 0.5 1 3Q4 5 6 3' },
  reef: { d: 'M-8 0L-5 -7 -2 -4 1 -10 5 -3 8 0Z', l: 'M1 -10L2.5 -5 -0.5 -6Z', s: 'M-10 1Q-7 -1 -4 1M3 2Q6 0 10 2' },
  boat: { d: 'M-9 -3Q0 2 9 -3L6 1Q0 3 -6 1Z', k: 'M0 -1L0 -14', l: 'M1 -13Q8 -8 1 -4Z' },
  cavern: { m: 'M-10 0Q-9 -9 -3 -13L2 -11Q9 -10 10 0Z', d: 'M-4.5 0Q-4.5 -8 0 -8Q4.5 -8 4.5 0Z', a: 'M-1 0Q-2 -3 0.5 -5Q2 -2 1 0Z' },
  stalag: { m: 'M-7 0L-4 -11 -1 0Z', d: 'M-2 1L2 -14 5 1ZM4 0L6.5 -7 9 0Z' },
  rocks: { m: 'M-8 0L-6 -5 -2 -6 1 0Z', d: 'M-1 1L2 -4 6 -3 8 1Z' },
  bamboo: { k: 'M-5 0L-6 -14M0 1L0 -16M5 0L6 -12', a: 'M-6 -12L-11 -10 -7 -14ZM0 -14L5 -13 1 -16ZM6 -10L10 -7 5 -8ZM-5 -7L-1 -8 -4 -5Z' },
  tree: { k: 'M0 0L0 -7', m: 'M-7 -7Q-9 -12 -3 -12Q-1 -17 4 -13Q10 -12 6 -7Q0 -4 -7 -7Z', a: 'M-3 -11Q0 -14 3 -12Q0 -10 -3 -11Z' },
  deadtree: { k: 'M0 0L-1 -7 2 -15M-1 -7L-7 -11 -8 -15M-4 -9L-8 -9M0 -9L6 -12 8 -11M4 -11L5 -15', d: 'M-4 1L0 -3 4 1Z' },
  crags: { d: 'M-9 0L-6 -8 -3 -3 0 -11 3 -2 6 -6 9 0Z', a: 'M-1 -1L0 -6 1 -1Z' },
  rift: { a: 'M-9 2L-3 -1 -1 1 6 -3 9 -2 5 0 0 3 -3 1Z' },
  array: { m: 'M-10 0Q-10 -5 0 -5Q10 -5 10 0Q10 5 0 5Q-10 5 -10 0Z', s: 'M-6 0Q-6 -3 0 -3Q6 -3 6 0Q6 3 0 3Q-6 3 -6 0', g: 'M-4 0L-2 -16 2 -16 4 0Z' },
  pillar: { l: 'M-2 0L-2 -10 2 -10 2 0Z', d: 'M-3.5 -10L0 -13 3.5 -10ZM-3 1L-3 -1 3 -1 3 1Z' },
  peak: { m: 'M-11 0L-2 -16 2 -9 5 -12 11 0Z', l: 'M-2 -16L1 -10 -1 -11 -3 -9 -5 -11Z', d: 'M-2 -16L2 -9 5 -12 11 0 1 0Z' },
  spikes: { l: 'M-7 0L-6 -10 -2 0ZM-3 1L1 -16 4 1Z', m: 'M2 1L7 -9 8 1Z', a: 'M1 -16L2 -5 -1 -3Z' },
  tent: { l: 'M-8 0Q-7 -8 0 -10Q7 -8 8 0Z', d: 'M-9 -5Q-3 -8 0 -13Q3 -8 9 -5Q0 -8 -9 -5ZM-2 0L0 -6 2 0Z', a: 'M-0.8 -13L0 -16 0.8 -13Z' },
  grass: { k: 'M-8 0L-10 -5M-8 0L-7 -6M-8 0L-5 -4M4 2L2 -3M4 2L5 -4M4 2L8 -2' },
  flag: { k: 'M-2 0L-2 -16', a: 'M-2 -16L8 -13 -2 -9Z' },
  shards: { d: 'M-7 -5L-3 -9 0 -5 -4 -1ZM2 -10L5 -16 8 -11 5 -7ZM3 -1L6 -3 8 0 5 2Z', a: 'M-3 -9L-2 -5 -4 -1 -3 -5Z' },
  cone: { m: 'M-11 0L-4 -11 4 -11 11 0Z', d: 'M4 -11L11 0 2 0Z', a: 'M-4 -11Q0 -8 4 -11L2 -13Q0 -11 -2 -13ZM-1 -10L-3 -3 -1 -5 -2 0 1 -6 1 -10Z' },
  stall: { l: 'M-7 0L-7 -5 7 -5 7 0Z', d: 'M-8 -5L-8 -12 -7 -12 -7 -5ZM7 -5L7 -12 8 -12 8 -5Z', a: 'M-9 -9L-6 -14 6 -14 9 -9Q6 -7 3 -9Q0 -7 -3 -9Q-6 -7 -9 -9Z' },
  pavilion: { d: 'M-6 0L-6 -8 -4.5 -8 -4.5 0ZM4.5 0L4.5 -8 6 -8 6 0ZM-10 -7Q-4 -9 0 -14Q4 -9 10 -7Z', l: 'M-7 1L-7 -1 7 -1 7 1Z', a: 'M-1.5 -14L0 -17 1.5 -14Z' },
};

const PAIR = /(-?[\d.]+) (-?[\d.]+)/g;
const move = (d, dx, dy, sx, sy) => d.replace(PAIR, (_, x, y) => `${(dx + x * sx).toFixed(1)} ${(dy + y * sy).toFixed(1)}`);

// items：[景物名, x, y, 倍率, 是否左右翻轉]；同一種上色合併成一個 path，節點數固定
export function draw(sv, C, items) {
  const paths = {};
  for (const [name, x, y, s = 1, flip] of items) {
    for (const [k, d] of Object.entries(MOTIFS[name])) paths[k] = (paths[k] || '') + move(d, x, y, flip ? -s : s, s);
  }
  const paint = {
    m: { fill: mix(C.side, C.light, 0.16) }, l: { fill: C.light },
    // 墨色剪影勾一道淡邊，在深色夜空前仍看得出形狀
    d: { fill: C.ink, stroke: mix(C.top, C.light, 0.35), 'stroke-width': 0.6, 'stroke-linejoin': 'round' },
    k: { fill: 'none', stroke: mix(C.ink, C.light, 0.18), 'stroke-width': 1.3 }, s: { fill: 'none', stroke: C.light, 'stroke-width': 1.1 },
    a: { fill: C.accent }, g: { fill: C.accent, 'fill-opacity': 0.42 },
  };
  return ORDER.filter((k) => paths[k]).map((k) => sv('path', { d: paths[k], ...paint[k] }));
}

// 地磚景物：每種地貌三款，依房號挑選。座標以地磚中心為原點（頂面半寬 17、半高 8.5）
export const TILE_SETS = {
  sect: [[['hall', 0, 1, 0.82]], [['pagoda', -5, 0, 0.8], ['pine', 7, 2, 0.6]], [['pine', -7, 1, 0.7], ['pine', 5, -2, 0.55], ['rocks', 4, 4, 0.55]]],
  town: [[['house', 0, 1, 0.9]], [['house', -5, 1, 0.68], ['house', 6, -1, 0.56]], [['house', 3, 0, 0.75], ['lantern', -10, 2, 0.7]]],
  water: [[['wave', 0, 0]], [['reef', 0, 1, 0.8]], [['boat', 0, 0, 0.75], ['wave', 0, 3, 0.8]]],
  cave: [[['cavern', 0, 1, 0.85]], [['stalag', 0, 1, 0.8]], [['rocks', 0, 2, 0.9], ['stalag', 5, -1, 0.5]]],
  grove: [[['bamboo', 0, 1, 0.8]], [['tree', -5, 1, 0.75], ['pine', 7, 1, 0.65]], [['pine', -7, 1, 0.65], ['pine', 0, -1, 0.85], ['pine', 8, 2, 0.5]]],
  demon: [[['deadtree', 0, 1, 0.85]], [['crags', 0, 1, 0.85]], [['rift', 0, 1], ['deadtree', -7, 0, 0.55]]],
  altar: [[['array', 0, 0, 0.9]], [['pillar', -9, 1, 0.8], ['pillar', 9, 1, 0.8], ['rift', 0, 2, 0.5]], [['array', 0, 1, 0.75], ['pillar', 0, 1, 0.7]]],
  mountain: [[['peak', 0, 2, 0.85]], [['peak', 4, 1, 0.65], ['pine', -8, 2, 0.6]], [['rocks', -3, 2], ['pine', 6, 0, 0.65]]],
  ice: [[['spikes', 0, 2, 0.8]], [['spikes', -7, 2, 0.5], ['spikes', 6, 0, 0.6]], [['peak', 0, 2, 0.7]]],
  steppe: [[['tent', 0, 1, 0.85]], [['grass', 0, 1]], [['flag', -4, 1, 0.75], ['grass', 3, 1, 0.8]]],
  void: [[['shards', 0, 2, 0.85]], [['rift', 0, 1]], [['shards', 3, 0, 0.6], ['rift', -3, 3, 0.7]]],
  volcano: [[['cone', 0, 2, 0.85]], [['rift', 0, 1]], [['crags', 2, 1, 0.65], ['rift', -3, 3, 0.6]]],
};

// 浮空島景物：每種地貌兩組 [主景, 左側, 右側]，依板塊代號挑選
export const ISLE_SETS = {
  sect: [['hall', 'pine', 'pagoda'], ['pagoda', 'hall', 'pine']], town: [['house', 'house', 'house'], ['house', 'lantern', 'house']],
  water: [['reef', 'boat', 'wave'], ['boat', 'reef', 'reef']], cave: [['cavern', 'stalag', 'rocks'], ['cavern', 'rocks', 'stalag']],
  grove: [['bamboo', 'tree', 'pine'], ['tree', 'pine', 'bamboo']], demon: [['deadtree', 'crags', 'rift'], ['crags', 'deadtree', 'deadtree']],
  altar: [['array', 'pillar', 'pillar'], ['array', 'pillar', 'rocks']], mountain: [['peak', 'peak', 'pine'], ['peak', 'pine', 'peak']],
  ice: [['spikes', 'peak', 'spikes'], ['peak', 'spikes', 'spikes']], steppe: [['tent', 'flag', 'tent'], ['tent', 'grass', 'flag']],
  void: [['shards', 'shards', 'rift'], ['shards', 'rift', 'shards']], volcano: [['cone', 'rift', 'crags'], ['cone', 'crags', 'cone']],
};
