// 其他分頁的圖：功法、法寶、煉寶爐、法寶閣配物品原畫；師父、道侶、靈寵化身配頭像。
// 分頁內容由 client.js 每次整個重畫，這裡只盯著它們補圖，不改內容與按鈕。
import { castOf, dyeOf } from './catalog.js';
import { FACE_CELL, FACE_COLS, FACES, WHO } from './faces.gen.js';
import { COLS, ICONS } from './items.gen.js';
import { iconOf, techOf } from './items.js';

const CAST_OF = new Map(Object.entries(WHO).flatMap(([id, names]) => names.split('|').map((n) => [n, id])));
// 名字 → 頭像；傀儡與靈寵不在名冊裡，由名字判斷
export function faceOf(name) {
  const n = String(name || '').trim(); if (!n) return null;
  const id = CAST_OF.get(n) || (/傀|偶|金甲|鐵甲/.test(n) ? 'golem' : /魔屍|都屍|煉屍|曲魂|鐵屍/.test(n) ? 'quhun' : castOf({ name: n, shape: /獸|蟲|鼠|貂|狼|虎|豹|鳥|鵬|鷹|蛛|蚣|蛇|蛟|龍|猿|蟹|狐|龜|麒麟|犬|熊/.test(n) ? 'beast' : 'human' }, '@1')); const i = FACES.indexOf(id);
  return i < 0 ? null : { id, i, dye: CAST_OF.has(n) ? null : dyeOf(n) };
}

export async function startPanels({ base, items }) {
  const sheet = new Image(); sheet.src = `${base}assets/faces.webp`; await sheet.decode();
  const doc = document, make = (cls, px) => { const c = doc.createElement('canvas'), k = Math.round(px * Math.min(3, window.devicePixelRatio || 1)); c.className = `pico ${cls}`; c.width = c.height = k; c.style.width = c.style.height = `${px}px`; c.setAttribute('aria-hidden', 'true'); return c; };
  const item = (look, px, quality) => { const c = make('pico-item', px); return items.draw(c, look, px, quality) ? c : null; };
  const face = (name, px) => {
    const f = faceOf(name); if (!f) return null; const c = make('pico-face', px), x = c.getContext('2d'), k = c.width, g = x.createLinearGradient(0, 0, 0, k); g.addColorStop(0, '#8fa39a'); g.addColorStop(1, '#3a4a4f');
    x.beginPath(); x.arc(k / 2, k / 2, k * 0.485, 0, 7); x.save(); x.clip(); x.fillStyle = g; x.fillRect(0, 0, k, k); x.imageSmoothingQuality = 'high'; x.drawImage(sheet, (f.i % FACE_COLS) * FACE_CELL, Math.floor(f.i / FACE_COLS) * FACE_CELL, FACE_CELL, FACE_CELL, 0, k * 0.02, k, k); x.restore(); x.lineWidth = Math.max(1, k * 0.045); x.strokeStyle = '#c9a75a'; x.stroke(); c.dataset.face = f.id; return c;
  };
  const first = (host, node) => { if (host && node && !host.querySelector(':scope > .pico')) host.prepend(node); };
  const lead = (card, node) => { if (card && node && !card.querySelector(':scope > .pico')) { card.classList.add('has-pico'); card.prepend(node); } }; // 卡片左側的主圖
  const said = (el) => (el?.textContent || '').trim(), until = (s, re) => s.split(re)[0].trim();
  const named = (name, px = 40) => item(iconOf(name), px), GLYPH = (icon, tint = null) => ({ icon, tint, badge: null });
  const chips = (box) => { for (const c of box.querySelectorAll('.mini-chip')) { const n = said(c).replace(/^[^:：]{1,3}[:：]/, '').replace(/\s*✕$|（稀缺）$| ×\d+$/g, ''); if (n && !/（\+\d+%）/.test(said(c))) first(c, named(n, 22)); } };
  const row = (el, cut) => until(said(el), cut);

  const DO = {
    skills(box) {
      let part = ''; for (const el of box.children) { if (el.matches('h2')) { part = said(el); continue; } if (!el.matches('ul')) continue; for (const li of el.children) { const n = said(li.querySelector('.name')); if (n) lead(li, item(techOf(n, /基本/.test(part) ? 'basic' : /絕招/.test(part) ? 'move' : 'art'), 48, /還沒練成/.test(part) ? 'common' : /絕招/.test(part) ? 'rare' : undefined)); if (/還沒練成/.test(part)) li.classList.add('not-yet'); } }
    },
    fabao(box) {
      for (const card of box.querySelectorAll('.fabao-card')) {
        const b = card.querySelector('.card-row > b, .card-row > span'), t = said(b); if (!t) continue;
        if (/輪盤（/.test(t)) first(b, item(GLYPH('wheel'), 36)); else if (/^安全淬體/.test(t)) first(b, item(GLYPH('blood_gold'), 36)); else if (/^異火/.test(t)) first(b, item(iconOf(/未點燃/.test(t) ? '凡火' : t.split('：')[1] || '凡火'), 36)); else lead(card, named(row(b, /（/), 48));
      }
      for (const s of box.querySelectorAll('.slot-row > span')) { const n = said(s).split('：')[1]; if (n && n !== '（空）') first(s, named(n, 30)); }
      for (const p of box.querySelectorAll('.note')) if (/^第二本命：/.test(said(p))) first(p, named(said(p).slice(5), 26)); chips(box);
    },
    furnace(box) {
      const n = box.querySelector('.card .row-main .name'); if (n) lead(n.closest('.card'), /尚未放入/.test(said(n)) ? item(GLYPH('furnace'), 48) : named(said(n), 48));
      for (const b of box.querySelectorAll('.inv-tabs button')) first(b, named(said(b), 24)); const SORT = [[/傷害|暴擊|攻/, 'sword_gold'], [/閃避|速/, 'boots_cloud'], [/甲|減傷|防/, 'armor_gold'], [/氣血|吸血/, 'blood_gold'], [/內力|回/, 'lotus'], [/命中|神識/, 'eye']];
      for (const li of box.querySelectorAll('ul.list > .card')) { const t = said(li); lead(li, item(GLYPH(SORT.find(([re]) => re.test(t))?.[1] || 'crystal_violet'), 40)); }
    },
    gallery(box) { for (const b of box.querySelectorAll('.relic')) { if (b.querySelector('.pico')) continue; b.querySelector('svg')?.remove(); b.prepend(named(said(b.querySelector('.name')), 72)); } },
    partner(box) {
      for (const c of box.querySelectorAll('.partner-card')) { const h = c.querySelector('.card-row > b, .card-row > span'), t = said(h); if (!t || !h.closest('li')) continue; const small = c.classList.contains('compact'), f = face(row(h, /（|〔/), small ? 34 : 52); if (small) first(h, f); else lead(c, f); } chips(box);
    },
    puppet(box) {
      for (const c of box.querySelectorAll('li.puppet-card')) { const h = c.querySelector('.card-row > b, .card-row > span'), t = said(h); if (/（空）/.test(t)) { first(h, item(GLYPH('puppet_core'), 30)); continue; } const n = row({ textContent: t.replace(/^第 \d+ 槽：|^【化身】/, '') }, /（/), small = c.classList.contains('compact'), f = face(n, small ? 34 : 52); if (small) first(h, f); else lead(c, f); }
      for (const p of box.querySelectorAll('.puppet-card > .note')) if (/^【輔助化身】/.test(said(p))) first(p, face(row({ textContent: said(p).slice(6) }, /（|｜/), 34)); chips(box);
    },
    pocket(box) {
      const ROOM = [[/園|圃/, 'herb_orchid'], [/潭|泉|池/, 'water_drop'], [/淬體|煉/, 'furnace'], [/崖|山|峰/, 'mountain'], [/室|閣/, 'scroll']];
      for (const s of box.querySelectorAll('li.fabao-card .card-row > span')) first(s, item(GLYPH(ROOM.find(([re]) => re.test(said(s)))?.[1] || 'lamp'), 30)); for (const s of box.querySelectorAll('li.partner-card .card-row > span')) first(s, face(row(s, /・/), 34)); first(box.querySelector('.fabao-card > .card-row > b'), item(GLYPH('sphere'), 36));
    },
    sects(box) { for (const li of box.querySelectorAll('ul.list > .card')) lead(li, item(iconOf(`${said(li.querySelector('.row-main .name'))}令牌`), 44)); for (const m of box.querySelectorAll('.sect-m-info')) { const b = m.querySelector('b'); first(m, face(said(b), 34)); } },
    cultivate(box) { for (const b of box.querySelectorAll('.fabao-card > b, .fabao-card > .card-row > b')) first(b, item(GLYPH(/元磁/.test(said(b)) ? 'mountain' : /傀儡/.test(said(b)) ? 'puppet_core' : 'lotus'), 36)); },
    wuchang(box) { for (const b of box.querySelectorAll('.fabao-card > b, .fabao-card > .card-row > b')) first(b, item(GLYPH(/飛昇/.test(said(b)) ? 'wing' : 'mask'), 36)); for (const s of box.querySelectorAll('li .card-row > span:first-child')) first(s, item(GLYPH(/^✔/.test(said(s)) ? 'token_gold' : 'token_iron'), 28)); },
    cave(box) { chips(box); },
  };
  const stat = {}, mo = [];
  for (const [id, fn] of Object.entries(DO)) {
    const box = doc.getElementById(`tp-${id}`); if (!box) continue;
    const go = () => { try { fn(box); stat[id] = box.querySelectorAll('.pico').length; } catch (e) { console.warn('[online] 分頁圖示', id, e.message); } }; go(); const o = new MutationObserver(go); o.observe(box, { childList: true }); mo.push(o);
  }
  // 背包分類：線條圖示換成原畫（樣式掛上，重畫也不會掉）
  const CAT = { all: 'pouch', weapon: 'sword_jade', armor: 'robe_blue', treasure: 'bottle_jade', pill: 'pill_gold', mat: 'crystal_blue', book: 'book_blue', token: 'token_gold', pet: 'beetle' }, S = 30, rows = Math.ceil(ICONS.length / COLS);
  doc.head.append(Object.assign(doc.createElement('style'), { textContent: `.inv-cats [data-cat]::before{width:${S}px;height:${S}px;mask:none;-webkit-mask:none;background:url("${base}assets/items.webp") 0 0/${COLS * S}px ${rows * S}px no-repeat}` + Object.entries(CAT).map(([k, n]) => { const i = ICONS.indexOf(n); return `.inv-cats [data-cat="${k}"]::before{background-position:${-(i % COLS) * S}px ${-Math.floor(i / COLS) * S}px}`; }).join('') }));
  return { stat, face, stop: () => mo.forEach((o) => o.disconnect()) };
}
