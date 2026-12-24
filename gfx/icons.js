// 圖示：24 格線、1.75 線寬，隨文字變色。用法 icon('inv')。
const P = {
  // 分頁
  status: 'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8M5 21c.5-5 3-7 7-7s6.500 2 7 7', inv: 'M6 9h12l1 11H5zM9 9V7a3 3 0 0 1 6 0v2M9 13h6',
  skills: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6', quest: 'M7 3h10v18l-5-3-5 3zM10 8h4M10 12h4',
  sects: 'M3 10l9-6 9 6M5 10v10M19 10v10M9 20v-6h6v6M3 20h18', map: 'M9 4L3 7v13l6-3 6 3 6-3V4l-6 3zM9 4v13M15 7v13',
  pocket: 'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11a1 1 0 1 0 1 1M16 3l5 5M21 3v5h-5', partner: 'M8 20s-5-3.500-5-8a3.500 3.500 0 0 1 6-2.500M16 20s5-3.500 5-8a3.500 3.500 0 0 0-6-2.500M8 20h8M12 4v6',
  fabao: 'M20 4L9 15M7 13l4 4M5 19l3-3M4 17l3 3M20 4l-1 5-2-2z', puppet: 'M8 4h8v6H8zM6 13h12v7H6zM10 7h.01M14 7h.01M3 14v5M21 14v5M12 10v3',
  cultivate: 'M12 4a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5M12 10c-3 0-4 3-4 5l-4 3c3 2 5 2 8 2s5 0 8-2l-4-3c0-2-1-5-4-5', wuchang: 'M4 5c5-2 11-2 16 0 0 8-3 14-8 16-5-2-8-8-8-16M8 10h3M13 10h3M9 15c2 1.500 4 1.500 6 0',
  news: 'M4 10v4h3l7 5V5L7 10zM17 9a4 4 0 0 1 0 6M19.500 6.500a8 8 0 0 1 0 11', shop: 'M4 9l1-5h14l1 5M4 9a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0A2.700 2.700 0 0 0 20 9M5 12v8h14v-8M10 20v-5h4v5',
  cave: 'M3 20C3 11 7 5 12 5s9 6 9 15zM9 20c0-4 1-6 3-6s3 2 3 6', furnace: 'M7 9h10l1 7a6 6 0 0 1-12 0zM5 9h14M9 21h6M12 6c-2-1.500 1-2 0-4 3 1.500 2 3 1 4',
  // 狀態
  hp: 'M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20', jing: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12M12 9.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5',
  neili: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 3a4.500 4.500 0 0 1 0 9 4.500 4.500 0 0 0 0 9', food: 'M4 11h16a8 8 0 0 1-16 0M9 7c-1-1.500 1-2 0-4M14 7c-1-1.500 1-2 0-4',
  water: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11', body: 'M6 8c2-3 5-2 6 1 1-3 4-4 6-1M5 13c2 6 12 6 14 0M12 9v11', gold: 'M7 6h10l4 6-9 8-9-8zM7 6l5 14 5-14M3 12h18', level: 'M12 3l3 6 6 .8-4.500 4.200 1.200 6L12 17l-5.700 3 1.200-6L3 9.800 9 9z',
  // 靈根
  metal: 'M12 3l8 8-8 10L4 11zM4 11h16', wood: 'M12 21V9M12 13C7 13 5 10 5 5c5 0 7 3 7 8M12 11c0-4 2-6 7-6 0 5-3 7-7 7', aqua: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0',
  fire: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 1-5 1-8', earth: 'M3 19L9 7l4 7 3-5 5 10z', wind: 'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h6', thunder: 'M13 2L5 13h6l-1 9 9-12h-6z',
  ice: 'M12 3v18M4 7.500l16 9M20 7.500l-16 9M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2', dark: 'M19 14A8 8 0 1 1 10 4a7 7 0 0 0 9 10',
  // 物品
  weapon: 'M19 4L8 15M6 12l6 6M4 20l4-4', armor: 'M8 4L3 7l2 5 2-1v9h10v-9l2 1 2-5-5-3a4 4 0 0 1-8 0', head: 'M5 14a7 7 0 0 1 14 0v3H5zM12 7V3M3 20h18', feet: 'M8 4v9l-4 4v3h14v-3l-5-3V4z', belt: 'M3 9h18v6H3zM10 8h4v8h-4z',
  pill: 'M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14M9 10a4 4 0 0 1 3-2', meal: 'M5 12h14l-2 7H7zM8 12c0-5 8-5 8 0', drink: 'M9 3h6v3l3 4v10H6V10l3-4zM6 14h12', book: 'M5 4h13v16H5zM8 4v16M11 9h4M11 13h4', treasure: 'M12 3l7 5-2.500 11h-9L5 8zM12 3v16M5 8h14',
  material: 'M8 3h8l4 7-8 11L4 10zM4 10h16', misc: 'M5 8h14v12H5zM5 8l2-4h10l2 4M10 12h4',
  // 動作
  look: 'M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13M15.500 15.500L21 21', attack: 'M4 4l11 11M20 4L9 15M13 17l4-4M7 13l4 4M4 20l4-4M20 20l-4-4', defend: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', flee: 'M13 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4M12 9l-4 4 4 2v6M12 11l4 2 3-1M8 13l-4 1M12 15l-4 5',
  talk: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5', learn: 'M3 8l9-4 9 4-9 4zM7 10v5c3 2 7 2 10 0v-5M21 8v6', take: 'M12 3v11M8 10l4 4 4-4M4 17v4h16v-4', walk: 'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11M12 7.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5',
  rest: 'M3 18V7M3 14h18v4M21 14a4 4 0 0 0-4-4h-7v4M6.500 9a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3', sit: 'M12 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4M12 8v6M5 19c2-4 5-5 7-5s5 1 7 5zM12 10l-5 4M12 10l5 4', help: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.8.4-1 1-1 1.700M12 16.500h.01', gear: 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200',
  // 地圖標記
  master: 'M12 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6M6 20c0-6 2-9 6-9s6 3 6 9zM19 4v16', inn: 'M4 20V9l8-5 8 5v11M9 20v-5h6v5M4 20h16', safe: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5',
  target: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8M12 12h.01', portal: 'M12 3c4 0 7 4 7 9s-3 9-7 9-7-4-7-9 3-9 7-9M12 7c2 0 3.500 2 3.500 5S14 17 12 17s-3.500-2-3.500-5S10 7 12 7', danger: 'M12 4l9 16H3zM12 10v5M12 17.500h.01',
  scene: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M16 8.500h.01',
};
export const ICONS = Object.freeze(P);
const NS = 'http://www.w3.org/2000/svg';

// 把所有圖示放進頁面一次，之後以 <use> 引用
export function installIcons(doc = document) {
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  for (const [k, d] of Object.entries(P)) {
    const s = doc.createElementNS(NS, 'symbol');
    s.id = `i-${k}`;
    s.setAttribute('viewBox', '0 0 24 24');
    const p = doc.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    s.append(p);
    svg.append(s);
  }
  doc.body.prepend(svg);
}
export function icon(name, cls = '') {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', `ico ${cls}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS(NS, 'use');
  u.setAttribute('href', `#i-${name}`);
  svg.append(u);
  return svg;
}

// 圖示的路徑資料，給樣式遮罩使用
export const iconPath = (name) => P[name] || P.inv;
