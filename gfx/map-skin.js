// 地圖的斜角外觀：板塊圖是 2:1 地磚，總覽是浮空島。只負責畫；點擊、導航與排版由 web/client.js 處理。
// 全部用 SVG，文字清晰、可點擊、可用鍵盤與輔助技術操作。
import { mix, rng } from './util.js';
import { TERRAIN, colours, draw, TILE_SETS, ISLE_SETS } from './map-motifs.js';

export { TERRAIN };

const HX = 0.92, HY = 0.46; // 每一格往右、往下的投影比例（2:1）
const FLOOR = 46; // 一層樓的高度
export const TILE = { w: 17, h: 8.5, d: 7 }; // 地磚半寬、半高、厚度

const P = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
// 由房號或板塊代號得出固定的偽亂數，同一地點每次畫得一樣
const seeded = (key) => rng([...String(key)].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261));

// 設施標記：字 → [圖示, 重要性（小者優先）, 樣式]
const MARKS = {
  師: ['master', 1, 'master'], 店: ['shop', 2, 'shop'], 傳: ['portal', 3, 'portal'], 宿: ['inn', 4, 'rest'],
  任: ['quest', 5, 'master'], 侶: ['partner', 6, 'partner'], 淬: ['body', 7, 'master'], 藥: ['pill', 8, 'rest'], 安: ['safe', 9, 'rest'],
};
const markOf = ([ch, note]) => (note === '目前任務目標' ? ['target', 0, 'target'] : MARKS[ch]);

// 浮空島：頂面不規則、有厚度，下方是參差的懸空岩根。space 是文字下方可用的高度
function isle(sv, b, cx, topY, width, space, cur) {
  const R = seeded(b.id), C = colours(b.biome);
  const scenery = space >= 17 ? space * 0.34 : 0;
  const size = Math.min(1, Math.max(0, ((Number(b.roomCount) || 14) - 14) / 27));
  const rx = width * (0.32 + 0.12 * size);
  const ry = Math.min(rx * 0.4, Math.max(3.5, (space - scenery) * 0.3));
  const cy = topY + scenery + ry;
  const depth = Math.max(1, Math.min(topY + space - cy, ry * 3.2)); // 頂面中心往下到最深岩尖
  const thick = Math.max(2.5, Math.min(7, ry * 0.35));

  // 輪廓：14 個點，半徑各自抖動；前半圈（0–7）同時是崖壁的上緣
  const rim = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2, k = R.range(0.84, 1.08);
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
  const front = rim.slice(0, 8);
  const [right, left] = [front[0], front[7]];

  // 岩根：由左到右交錯的尖與凹，越靠近偏心點越深
  const peakAt = R.range(-0.3, 0.3);
  const roots = [];
  for (let i = 1; i < 10; i++) {
    const u = i / 5 - 1, reach = Math.max(0.2, 1 - Math.abs(u - peakAt) ** 1.5 * 0.7);
    const y = cy + depth * reach * (i % 2 ? R.range(0.8, 1) : R.range(0.42, 0.62));
    roots.push([cx + u * rx * 0.86 + R.range(-0.04, 0.04) * rx, Math.max(y, cy + thick)]);
  }
  const under = [[left[0], left[1] + thick * 0.5], ...roots, [right[0], right[1] + thick * 0.5]];
  // 岩根旁的浮石
  const pebble = (x, y, s) => `M${P([[x - s, y]])}L${P([[x, y - s * 0.7], [x + s, y], [x, y + s]])}Z`;
  const low = (k) => Math.min(topY + space - 3, cy + depth * k);
  const mist = pebble(cx - rx * R.range(0.6, 0.85), low(0.8), Math.min(3, ry * 0.3))
    + pebble(cx + rx * R.range(0.55, 0.82), low(0.66), Math.min(2.4, ry * 0.24));

  const nodes = [
    sv('polygon', { points: P(under), fill: mix(C.side, '#05070d', 0.3) }),
    // 岩根的受光面
    sv('path', { d: `M${P([[cx - rx * 0.5, cy + ry * 0.8]])}L${P([[cx + peakAt * rx, cy + depth * 0.82], [cx - rx * 0.1, cy + ry * 0.8]])}ZM${P([[cx + rx * 0.66, cy + ry * 0.5]])}L${P([[cx + rx * 0.44, cy + depth * 0.62], [cx + rx * 0.24, cy + ry * 0.8]])}Z`, fill: mix(C.side, C.top, 0.3), 'fill-opacity': 0.6 }),
    sv('path', { d: mist, fill: C.top, 'fill-opacity': 0.45 }),
    sv('polygon', { points: P([...front, ...[...front].reverse().map(([x, y]) => [x, y + thick])]), fill: C.side }),
    sv('polygon', { class: `iso-face${cur ? ' cur' : ''}`, points: P(rim), fill: C.top }),
  ];

  if (space >= 17) {
    // 地面紋理：一般是一片受光面；水域是波紋、虛空與火山是裂隙
    const at = (dx, dy) => [cx + dx * rx, cy + dy * ry];
    const special = {
      water: ['s', `M${P([at(-0.7, 0.35)])}Q${P([at(-0.52, 0.05), at(-0.34, 0.35)])}M${P([at(0.02, 0.65)])}Q${P([at(0.2, 0.35), at(0.38, 0.65)])}M${P([at(0.4, 0.05)])}Q${P([at(0.57, -0.25), at(0.74, 0.05)])}`],
      void: ['a', `M${P([at(-0.3, -0.85)])}L${P([at(-0.05, -0.1), at(-0.3, 0.25), at(0.05, 0.98), at(-0.14, 0.25), at(0.12, -0.1)])}Z`],
      volcano: ['a', `M${P([at(-0.75, 0.3)])}L${P([at(-0.3, 0.4), at(-0.1, 0.9), at(-0.22, 0.45)])}Z`],
    }[b.biome];
    nodes.push(sv('path', special
      ? { d: special[1], fill: special[0] === 'a' ? C.accent : 'none', stroke: special[0] === 's' ? C.light : 'none', 'stroke-width': 1 }
      : { d: `M${P([at(-0.72, 0.22)])}Q${P([at(-0.4, 0.82), at(0.25, 0.68)])}Q${P([at(-0.3, 0.55), at(-0.72, 0.22)])}Z`, fill: C.light, 'fill-opacity': 0.22 }));

    const sets = ISLE_SETS[b.biome] || ISLE_SETS.mountain;
    const [main, a, c] = sets[Math.floor(R() * sets.length)];
    const tall = (scenery + ry * 0.9) / 17; // 主景最高只畫到文字下緣
    const s = Math.min(tall * R.range(0.86, 1), rx / 20);
    const swap = R() < 0.5 ? -1 : 1, shift = R.range(-0.14, 0.14) * rx;
    const items = [
      [a, cx - swap * rx * R.range(0.5, 0.62), cy + ry * R.range(0.05, 0.3), s * R.range(0.55, 0.72), swap < 0],
      [main, cx + shift, cy - ry * 0.1, s, R() < 0.5],
    ];
    if (size > 0.2 || R() < 0.5) items.push([c, cx + swap * rx * R.range(0.46, 0.6), cy + ry * R.range(0.15, 0.45), s * R.range(0.5, 0.66), swap > 0]);
    nodes.push(sv('g', { class: 'iso-deco' }, draw(sv, C, items)));
  }

  if (cur) {
    const spark = (dx, dy, s) => {
      const x = cx + dx * rx, y = cy + dy * ry;
      return `M${P([[x, y - s]])}Q${P([[x, y], [x + s, y]])}Q${P([[x, y], [x, y + s]])}Q${P([[x, y], [x - s, y]])}Q${P([[x, y], [x, y - s]])}Z`;
    };
    nodes.push(
      sv('path', { class: 'iso-spark', d: spark(-1.02, -0.7, 3.5) + spark(0.98, -0.95, 2.6) + spark(0.8, 1.3, 2.2) }),
      sv('circle', { class: 'ov-dot here', cx, cy: cy + ry * 0.4, r: Math.min(4, Math.max(2.5, ry * 0.4)) }));
  }
  return nodes;
}

export const skin = {
  reach: 1,
  labelGap: 13,
  at: (x, y, z) => [(x - y) * HX, (x + y) * HY - z * FLOOR],
  depth: (x, y, z) => (x + y) + z * 0.01,

  // 房間地磚。外框必須帶 class="box"：危險、任務、目前位置的顏色由 CSS 依狀態決定
  tile(sv, r, x, y, { cur, faint, n }) {
    const k = n > 1 ? 0.62 : 1, w = TILE.w * k, h = TILE.h * k, d = TILE.d * k;
    const R = seeded(r.id), C = colours(r.biome);
    // 同一地貌的地磚深淺略有差別；隔層的地磚越高越亮、越低越暗
    let top = mix(C.top, R() < 0.5 ? '#000000' : '#ffffff', R.range(0, 0.09));
    const z = Number(r.z) || 0;
    if (faint) top = mix(top, z > 0 ? '#e8e2cc' : '#04060c', Math.min(0.5, Math.abs(z) * 0.22));
    const set = TILE_SETS[r.biome] || TILE_SETS.mountain;
    let items = set[Math.floor(R() * set.length)];
    if (r.hasMaster) items = [['pavilion', 0, 1, 0.85]];
    else if (r.hasShop) items = [['stall', 0, 2, 0.82]];
    const flip = R() < 0.5 ? -1 : 1;
    const g = sv('g', { class: 'iso-tile' },
      sv('polygon', { class: 'hit', points: P([[x, y - h - 5], [x + w + 4, y], [x, y + h + d + 4], [x - w - 4, y]]) }),
      cur ? sv('ellipse', { class: 'm-ring', cx: x, cy: y + 2, rx: w * 1.45, ry: h * 1.6 }) : null,
      // 兩個崖面的下緣刻意不齊，像一小塊浮石
      sv('polygon', { class: 'iso-l', points: P([[x - w, y], [x, y + h], [x, y + h + d], [x - w * R.range(0.35, 0.65), y + h * 0.5 + d * R.range(1, 1.7)], [x - w, y + d * 0.7]]), fill: C.side }),
      sv('polygon', { class: 'iso-r', points: P([[x + w, y], [x, y + h], [x, y + h + d], [x + w * R.range(0.35, 0.65), y + h * 0.5 + d * R.range(0.8, 1.4)], [x + w, y + d * 0.7]]), fill: mix(C.side, '#000000', 0.3) }),
      sv('polygon', { class: 'box', points: P([[x - w, y], [x, y - h], [x + w, y], [x, y + h]]) }),
      // 安全區：內緣多一圈鋪石（目前位置已有光圈，不再疊加）
      r.safe && !cur ? sv('polygon', { class: 'iso-paved', points: P([[x - w * 0.74, y], [x, y - h * 0.74], [x + w * 0.74, y], [x, y + h * 0.74]]) }) : null,
      faint ? null : sv('g', { class: 'iso-deco' }, draw(sv, C, items.map(([name, dx, dy, s = 1]) => [name, x + dx * flip * k, y + dy * k, s * k, flip < 0])).slice(0, cur ? 4 : 5)), // 每塊地磚最多 12 個節點
      cur ? sv('path', { class: 'iso-beacon', d: `M${x} ${y - 26}L${x - 6} ${y - 35}L${x} ${y - 40}L${x + 6} ${y - 35}Z`, style: `transform-origin: ${x}px ${y - 12}px` }) : null);
    g.style.setProperty('--top', top);
    return g;
  },

  // 設施標記：浮在地磚上方，最多三個
  badges(sv, x, y, flags) {
    const inn = flags.some(([ch]) => ch === '宿'); // 可休息的地方必定安全，不重複標
    const list = flags.filter(([ch]) => ch !== '安' || !inn).map(markOf).filter(Boolean).sort((a, b) => a[1] - b[1]).slice(0, 3);
    const g = sv('g', { class: 'm-badges iso-badges' }, list.map(([icon, , kind], i) => {
      const bx = x + (i - (list.length - 1) / 2) * 11.4, by = y - 18;
      return sv('g', { class: `k-${kind}` },
        sv('circle', { cx: bx, cy: by, r: 5.6 }),
        sv('use', { href: `#i-${icon}`, x: bx - 4.2, y: by - 4.2, width: 8.4, height: 8.4 }));
    }));
    g.style.transformOrigin = `${x}px ${y - 12}px`; // 縮小地圖時圖示維持大小，由地磚上方往外長
    return g;
  },

  // 連線：步行是石板小徑、非標準方向是踏石、上下樓是梯階
  link(sv, a, b, kind) {
    const at = { x1: a[0], y1: a[1] + 2, x2: b[0], y2: b[1] + 2 };
    return sv('g', { class: `iso-link ${kind}` },
      kind === 'walk' ? sv('line', { class: 'bed', ...at }) : null,
      sv('line', { class: 'way', ...at }));
  },

  // 浮空島：top 為文字佔用的高度，島畫在文字下方；空間太小時只留底框
  island(sv, box, b, { cur, sel, top }) {
    const space = box.h - top - 4;
    return sv('g', { class: 'iso-island' },
      sv('rect', { class: `ov-block iso-pad${cur ? ' cur' : ''}${sel ? ' sel' : ''}`, x: box.x, y: box.y, width: box.w, height: box.h, rx: 8 }),
      space >= 8 ? isle(sv, b, box.x + box.w / 2, box.y + top + 2, box.w, space, cur)
        : cur ? sv('circle', { class: 'ov-dot here', cx: box.x + box.w - 9, cy: box.y + box.h - 7, r: 3 }) : null);
  },

  // 總覽連線：步行是拱起的細石橋，傳送是淡淡的光弧
  bridge(sv, a, b, l) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const lift = l.walk ? Math.min(8, len * 0.08) : Math.min(34, len * 0.2);
    const d = `M${a[0]} ${a[1] + 14}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + 14 - lift * 2} ${b[0]} ${b[1] + 14}`;
    return l.walk
      ? sv('g', { class: 'iso-bridge' }, sv('path', { class: 'bed', d }), sv('path', { class: 'way', d }))
      : sv('path', { class: 'iso-beam', d });
  },
};

// 圖示說明：與地磚上的標記同一套圖示
const LEGEND = [['master', '師父', 'master'], ['shop', '商店', 'shop'], ['target', '任務目標', 'target'], ['quest', '有任務', 'master'], ['portal', '傳送', 'portal'], ['inn', '可休息', 'rest'], ['safe', '安全區', 'rest'], ['partner', '道侶', 'partner']];
function legend(client) {
  const { h } = client;
  const icon = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', `#i-${n}`); s.append(u); s.setAttribute('aria-hidden', 'true'); return s; };
  return h('div', { class: 'iso-legend iso-badges' },
    LEGEND.map(([n, label, kind]) => h('span', { class: `k-${kind}` }, icon(n), label)),
    h('span', { class: 'edge deadly' }, '紅框：遠強於你'), h('span', { class: 'edge risky' }, '橘框：比你強'), h('span', { class: 'edge inn' }, '綠框：可休息'),
    h('span', null, '拖曳移動、雙指或滾輪縮放，點地點可以走過去。'));
}

// 「斜角／平面」切換鈕，選擇記在畫面設定
export function installMap(client, settings) {
  const tools = document.querySelector('.map-tools');
  const btn = client.h('button', { type: 'button', id: 'map-iso' });
  const note = legend(client);
  document.getElementById('map-wrap')?.after(note);
  const sync = () => {
    const iso = settings.get('map') !== 'flat' && settings.level !== 'text';
    btn.textContent = iso ? '平面' : '斜角';
    btn.title = iso ? '改用平面地圖' : '改用斜角地圖';
    btn.hidden = settings.level === 'text';
    note.hidden = !iso;
    document.getElementById('tp-map')?.classList.toggle('iso', iso);
    client.mapSkin(iso ? skin : null);
  };
  btn.addEventListener('click', () => settings.set('map', settings.get('map') === 'flat' ? 'iso' : 'flat'));
  tools?.insertBefore(btn, document.getElementById('map-listbtn'));
  settings.onChange((k) => { if (k === 'map' || k === 'quality') sync(); });
  sync();
}
