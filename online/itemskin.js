// 把背包、商店、倉庫的物品圖示換成原畫；點開物品時，選單上方再放一張大圖。
import { CELL, COLS, ICONS } from './items.gen.js';
import { iconOf } from './items.js';

const AT = Object.fromEntries(ICONS.map((n, i) => [n, [(i % COLS) * CELL, Math.floor(i / COLS) * CELL]]));
// 底色依品階：不用全黑，深色的兵器與墨線才看得清楚
const BACK = { common: ['#7d8c86', '#39453f', '#93a39b'], fine: ['#6fae86', '#1f4b35', '#8fd0a4'], rare: ['#6f9fd4', '#1d3c63', '#96c2f2'], legend: ['#e2b75a', '#6b4311', '#ffe09a'] };

export async function startItems({ base, gfx }) {
  const img = new Image(); img.src = `${base}assets/items.webp`; await img.decode();
  const spare = document.createElement('canvas'), sx = spare.getContext('2d'); spare.width = spare.height = CELL;
  const stamp = (x, icon, tint, left, top, size) => {
    const [u, v] = AT[icon]; let src = img, a = u, b = v;
    if (tint) { // 換色：保留明暗與墨線，只換顏色
      sx.globalCompositeOperation = 'source-over'; sx.globalAlpha = 1; sx.clearRect(0, 0, CELL, CELL); sx.drawImage(img, u, v, CELL, CELL, 0, 0, CELL, CELL);
      sx.globalCompositeOperation = 'color'; sx.globalAlpha = 0.62; sx.fillStyle = tint; sx.fillRect(0, 0, CELL, CELL); sx.globalCompositeOperation = 'destination-in'; sx.globalAlpha = 1; sx.drawImage(img, u, v, CELL, CELL, 0, 0, CELL, CELL); src = spare; a = b = 0;
    }
    x.drawImage(src, a, b, CELL, CELL, left, top, size, size);
  };
  const paint = (canvas, item, px) => draw(canvas, iconOf(item.name, { type: item.type, slot: item.slot }), px, item.quality);
  const draw = (canvas, look, px, quality) => {
    if (!AT[look.icon]) return false;
    const dpr = Math.min(3, window.devicePixelRatio || 1), x = canvas.getContext('2d'), [hi, lo, rim] = BACK[quality] || BACK.common;
    canvas.width = canvas.height = Math.round(px * dpr); canvas.style.width = canvas.style.height = `${px}px`; const k = canvas.width; x.imageSmoothingQuality = 'high';
    const g = x.createRadialGradient(k * 0.42, k * 0.34, k * 0.05, k * 0.5, k * 0.5, k * 0.74); g.addColorStop(0, hi); g.addColorStop(1, lo);
    x.beginPath(); x.roundRect(k * 0.02, k * 0.02, k * 0.96, k * 0.96, k * 0.15); x.fillStyle = g; x.fill(); x.lineWidth = Math.max(1, k * 0.028); x.strokeStyle = rim; x.globalAlpha = 0.8; x.stroke(); x.globalAlpha = 1;
    x.save(); x.shadowColor = 'rgba(6,9,10,.6)'; x.shadowBlur = k * 0.05; x.shadowOffsetY = k * 0.025; const book = look.badge && AT[look.badge]; stamp(x, look.icon, look.tint, k * (book ? 0.05 : 0.07), k * (book ? 0.03 : 0.07), k * 0.86); x.restore();
    if (book) { const r = k * 0.235, c = k * 0.755; x.beginPath(); x.arc(c, c, r, 0, 7); x.fillStyle = '#f0e6cc'; x.fill(); x.lineWidth = Math.max(1, k * 0.025); x.strokeStyle = '#3a2c1c'; x.stroke(); stamp(x, look.badge, null, c - r * 0.84, c - r * 0.84, r * 1.68); }
    canvas.dataset.icon = [look.icon, look.badge].filter(Boolean).join('+'); return true;
  };
  document.body.classList.add('items-painted'); let last = null;
  gfx.setItemSkin((canvas, item) => { canvas.__item = item; return paint(canvas, item, window.innerWidth < 640 ? 44 : 50); });
  // 點開物品：選單標題旁放大圖
  document.addEventListener('click', (e) => {
    const c = e.target.closest?.('.row.has-ico')?.querySelector('.item-ico'); if (!c?.__item) return; last = c.__item;
    const pop = document.getElementById('pop'); if (!pop || pop.hidden || pop.querySelector('.pop-ico')) return; // 選單在同一次點擊裡已經打開，直接加上，不等下一格
    const big = document.createElement('canvas'); big.className = 'pop-ico'; big.setAttribute('aria-hidden', 'true'); if (!paint(big, last, 96)) return; pop.prepend(big);
    const r = pop.getBoundingClientRect(); if (r.bottom > window.innerHeight - 8) pop.style.top = `${Math.max(8, window.innerHeight - 8 - r.height)}px`; // 變高了，別掉出畫面
  });
  return { paint, draw, count: ICONS.length };
}
