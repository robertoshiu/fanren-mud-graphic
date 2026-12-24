// 地圖的斜角外觀：板塊圖是 2:1 地磚，總覽是浮空島。只負責畫；點擊、導航與排版由 web/client.js 處理。
// 全部用 SVG，文字清晰、可點擊、可用鍵盤與輔助技術操作。
import { mix } from './util.js';
import { GOLD } from './palette.js';

const HX = 0.92, HY = 0.46; // 每一格往右、往下的投影比例（2:1）
const FLOOR = 46; // 一層樓的高度
export const TILE = { w: 15, h: 7.5, d: 6 }; // 地磚半寬、半高、厚度

// 12 種地貌的地圖配色：頂面、側面
export const TERRAIN = {
  sect: ['#7d8f9c', '#46535f'], town: ['#a08a66', '#5e4f3a'], water: ['#4f86ad', '#2c506c'], cave: ['#6b6a72', '#3a3941'],
  grove: ['#5f8f68', '#35563f'], demon: ['#8a4a52', '#4e262d'], altar: ['#8d7fb0', '#50466b'], mountain: ['#74857a', '#404c45'],
  ice: ['#a9c9d8', '#5f8296'], steppe: ['#a69a5f', '#5f5834'], void: ['#5a4f86', '#322a52'], volcano: ['#a0583c', '#5a2c1e'],
};
const tone = (biome) => TERRAIN[biome] || TERRAIN.mountain;
const P = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

export const skin = {
  reach: 1,
  labelGap: 7,
  at: (x, y, z) => [(x - y) * HX, (x + y) * HY - z * FLOOR],
  depth: (x, y, z) => (x + y) + z * 0.01,

  // 房間地磚。外框必須帶 class="box"：危險、任務、目前位置的顏色由 client.css 依狀態決定
  tile(sv, r, x, y, { cur, n }) {
    const k = n > 1 ? 0.62 : 1, w = TILE.w * k, h = TILE.h * k, d = TILE.d * k, [top, side] = tone(r.biome);
    const g = sv('g', { class: 'iso-tile' },
      sv('polygon', { class: 'hit', points: P([[x, y - h - 5], [x + w + 6, y], [x, y + h + d + 6], [x - w - 6, y]]) }),
      cur ? sv('ellipse', { class: 'm-ring', cx: x, cy: y + 1, rx: w * 1.45, ry: h * 1.45 }) : null,
      sv('polygon', { points: P([[x - w, y], [x, y + h], [x, y + h + d], [x - w, y + d]]), fill: side }),
      sv('polygon', { points: P([[x + w, y], [x, y + h], [x, y + h + d], [x + w, y + d]]), fill: mix(side, '#000000', 0.28) }),
      sv('polygon', { class: 'box', points: P([[x, y - h], [x + w, y], [x, y + h], [x - w, y]]) }));
    g.style.setProperty('--top', cur ? GOLD : top);
    return g;
  },

  // 設施標記：師、店、任、安、宿、侶、淬、藥、傳
  badges(sv, x, y, flags) {
    return sv('g', { class: 'm-badges' }, flags.slice(0, 3).map(([ch], i) => sv('text', { x: x - 9 + i * 7, y: y + 2 }, ch)));
  },

  link(sv, a, b, kind) {
    return sv('line', { class: `m-link iso-link${kind === 'walk' ? '' : ` ${kind}`}`, x1: a[0], y1: a[1] + 1, x2: b[0], y2: b[1] + 1 });
  },

  // 浮空島：top 為文字佔用的高度，島畫在文字下方；空間不足時只畫底框
  island(sv, box, b, { cur, sel, top }) {
    const [face, side] = tone(b.biome);
    const cx = box.x + box.w / 2, room = box.h - top, rx = box.w * 0.38, ry = Math.min(rx * 0.42, Math.max(5, room * 0.3));
    const cy = box.y + Math.min(box.h - ry - 4, top + ry + 2), drop = Math.max(4, Math.min(ry * 1.5, box.y + box.h - cy - 3));
    return sv('g', { class: 'iso-island' },
      sv('rect', { class: `ov-block iso-pad${cur ? ' cur' : ''}${sel ? ' sel' : ''}`, x: box.x, y: box.y, width: box.w, height: box.h, rx: 8 }),
      sv('path', { d: `M${cx - rx},${cy} L${cx},${cy + drop} L${cx + rx},${cy} Z`, fill: side }),
      sv('ellipse', { class: `iso-face${cur ? ' cur' : ''}`, cx, cy, rx, ry, fill: face }),
      cur ? sv('circle', { class: 'ov-dot here', cx, cy, r: 4 }) : null);
  },
  bridge(sv, a, b, l) {
    return sv('line', { class: `ov-link${l.walk ? ' walk iso-bridge' : ' portal iso-beam'}`, x1: a[0], y1: a[1], x2: b[0], y2: b[1] });
  },
};

// 「斜角／平面」切換鈕，選擇記在畫面設定
export function installMap(client, settings) {
  const tools = document.querySelector('.map-tools');
  const btn = client.h('button', { type: 'button', id: 'map-iso' });
  const sync = () => {
    const iso = settings.get('map') !== 'flat' && settings.level !== 'text';
    btn.textContent = iso ? '平面' : '斜角';
    btn.title = iso ? '改用平面地圖' : '改用斜角地圖';
    btn.hidden = settings.level === 'text';
    client.mapSkin(iso ? skin : null);
  };
  btn.addEventListener('click', () => settings.set('map', settings.get('map') === 'flat' ? 'iso' : 'flat'));
  tools?.insertBefore(btn, document.getElementById('map-listbtn'));
  settings.onChange((k) => { if (k === 'map' || k === 'quality') sync(); });
  sync();
}
