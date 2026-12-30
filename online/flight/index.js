// 御劍雲海：總覽圖的立體版。在三界的雲海上飛行，飛到島前按「前往」，送出的是原本的移動指令；規則、存檔都不變。
// 介面全部是一般網頁元件：不會飛的人可以從清單直接點島，鍵盤與朗讀也能用。
import { castOf } from '../catalog.js';
import { arrange, createPilot } from './pilot.js';
import { createWorld3 } from './world.js';
import { lightAt } from '../painter.js';

const REALM = { renjie: '人界', lingjie: '靈界', xianjie: '仙界' }, realmOf = (id) => /^w-(renjie|lingjie|xianjie)/.exec(id || '')?.[1] || null;
const el = (tag, props = {}, ...kids) => { const { on = {}, ...rest } = props, e = Object.assign(document.createElement(tag), rest); for (const [k, v] of Object.entries(on)) e.addEventListener(k, v); e.append(...kids.flat().filter((k) => k != null)); return e; };

export function createFlight({ painter, client, gfx, base, borrow, giveBack }) {
  let over = null, dlg = null, lent = null, world = null, pilot = null, raf = 0, last = 0, tags = new Map(), pick = null, asked = false, wantRealm = null, slow = 0, lite = false, dpr = 1, foughtBefore = false, near = '', data = null;
  const keys = new Set(), stick = { on: false, id: null, x: 0, y: 0, sx: 0, sy: 0, moved: false }, still = () => !!gfx.settings?.still, hereZone = () => String(gfx.stage.view.room?.id || '').split('/')[0];
  client.onData((t, d) => { if (t !== 'map' || !d?.overview?.blocks?.length) return; const r = realmOf(d.overview.blocks[0].id); if (!r) return; const got = { ...d.overview, realm: r }; if (!dlg?.open) { data = got; return; }
    if (asked) { if (!wantRealm || wantRealm === r) { asked = false; data = got; build(); } return; } if (data?.realm === r) data = got; }); // 人在趕路時，遊戲會順手送來所在界的地圖，不能蓋掉正在看的這一界

  function shell() {
    const tab = (r) => el('button', { type: 'button', className: 'fl-realm', id: `fl-${r}`, textContent: REALM[r], on: { click: () => visit(r) } });
    dlg = el('dialog', { className: 'flight', id: 'flight' });
    over = {
      view: el('div', { className: 'fl-view', tabIndex: 0 }), tags: el('div', { className: 'fl-tags' }), wait: el('p', { className: 'fl-wait', textContent: '雲開霧散中' }), said: el('p', { className: 'fl-said' }), card: el('section', { className: 'fl-card', hidden: true }), list: el('ul', { className: 'fl-list', hidden: true }), hint: el('p', { className: 'fl-hint' }),
    };
    over.said.setAttribute('role', 'status'); over.view.setAttribute('aria-label', '御劍雲海。方向鍵或 WASD 轉向，Shift 加速，空白鍵停下；也可以從右上「島嶼清單」直接選。'); over.view.setAttribute('role', 'application');
    over.listBtn = el('button', { type: 'button', id: 'fl-listbtn', textContent: '島嶼清單', on: { click: () => { over.list.hidden = !over.list.hidden; over.listBtn.setAttribute('aria-expanded', String(!over.list.hidden)); } } }); over.listBtn.setAttribute('aria-expanded', 'false');
    const hold = (id, text, label, code) => { const b = el('button', { type: 'button', id, className: 'fl-hold', textContent: text }); b.setAttribute('aria-label', label); const set = (v) => (e) => { e.preventDefault(); if (v) keys.add(code); else keys.delete(code); }; b.addEventListener('pointerdown', set(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, set(false)); b.addEventListener('contextmenu', (e) => e.preventDefault()); return b; };
    dlg.append(over.view, over.tags, el('header', { className: 'fl-bar' }, el('h2', { textContent: '御劍雲海' }), el('div', { className: 'fl-realms' }, Object.keys(REALM).map(tab)), el('span', { className: 'fl-gap' }), over.listBtn, el('button', { type: 'button', id: 'fl-flat', textContent: '平面地圖', on: { click: () => { shut(); client.openTab('map'); } } }), el('button', { type: 'button', id: 'fl-close', textContent: '收劍', on: { click: shut } })), over.list, over.card, el('div', { className: 'fl-pad' }, hold('fl-boost', '疾', '加速', 'ShiftLeft'), hold('fl-stop', '停', '停下', 'Space')), over.hint, over.wait, over.said);
    dlg.addEventListener('close', done); document.body.append(dlg); steer(); return dlg;
  }

  // ---------- 操作：拖曳轉向、點島自動飛、鍵盤 ----------
  function steer() {
    const v = over.view; v.addEventListener('contextmenu', (e) => e.preventDefault());
    v.addEventListener('pointerdown', (e) => { if (stick.on) return; Object.assign(stick, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, sx: 0, sy: 0, moved: false }); v.setPointerCapture?.(e.pointerId); });
    v.addEventListener('pointermove', (e) => { if (!stick.on || e.pointerId !== stick.id) return; const r = Math.min(innerWidth, innerHeight) * 0.22, dx = e.clientX - stick.x, dy = e.clientY - stick.y; if (Math.hypot(dx, dy) > 9) stick.moved = true; if (!stick.moved) return; stick.sx = Math.max(-1, Math.min(1, dx / r)); stick.sy = Math.max(-1, Math.min(1, -dy / r)); });
    const up = (e) => { if (e.pointerId !== stick.id) return; const tap = stick.on && !stick.moved && e.type === 'pointerup'; Object.assign(stick, { on: false, id: null, sx: 0, sy: 0 }); if (tap) hit(e.clientX, e.clientY); }; v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
    dlg.addEventListener('keydown', (e) => { const c = e.code; if (/^(Arrow|Key[WASD]$|Shift|Space)/.test(c) && !/INPUT|BUTTON|SELECT/.test(e.target.tagName)) { keys.add(c); e.preventDefault(); } }); dlg.addEventListener('keyup', (e) => keys.delete(e.code)); dlg.addEventListener('cancel', () => {}); window.addEventListener('blur', () => keys.clear());
  }
  const label = (x, y) => [...tags].find(([, t]) => { if (t.style.visibility === 'hidden') return false; const b = t.getBoundingClientRect(); return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom; })?.[0]; // 名牌不擋拖曳，輕點時才算點到
  function hit(x, y) { // 點在哪座島上
    if (!world) return; const on = label(x, y); if (on) { fly(on); return; } const b = over.view.getBoundingClientRect(); let best = null, bd = 1e9; for (const i of world.land) { const p = world.where(i, b.width, b.height); if (!p) continue; const r = i.w / p[2] * b.height * 0.52, d = Math.hypot(x - b.left - p[0], (y - b.top - p[1] - r * 0.62)); if (d < r && p[2] < bd) { bd = p[2]; best = i; } } if (best) fly(best.id);
  }
  const has = (...c) => c.some((k) => keys.has(k)), input = () => { const x = (has('ArrowRight', 'KeyD') ? 1 : 0) - (has('ArrowLeft', 'KeyA') ? 1 : 0) + stick.sx, y = (has('ArrowUp', 'KeyW') ? 1 : 0) - (has('ArrowDown', 'KeyS') ? 1 : 0) + stick.sy; return { steer: [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))], gas: has('ShiftLeft', 'ShiftRight') ? 1 : has('Space') ? -1 : 0 }; };
  function fly(id) { if (!pilot) return; if (still()) pilot.jump(id); else pilot.go(id); pick = id; if (id !== near) { over.card.hidden = true; } world.mark(hereZone(), id); const b = data.blocks.find((x) => x.id === id); over.said.textContent = `往${b.short || b.name}飛去`; over.list.hidden = true; over.listBtn.setAttribute('aria-expanded', 'false'); over.view.focus({ preventScroll: true }); }

  // ---------- 換一界、建立世界 ----------
  function visit(r) { if (data?.realm === r) return; const first = { renjie: 'w-renjie-jingzhou', lingjie: 'w-lingjie-mortal', xianjie: 'w-xianjie-zhongtu' }[r]; ask(r === realmOf(hereZone()) ? 'ui map' : `ui map ${first}`, r); }
  function ask(cmd, r) { asked = true; wantRealm = r; over.wait.hidden = false; client.send(cmd); setTimeout(() => { if (asked) { over.wait.textContent = '這裡沒有雲海可看'; } }, 4000); }
  async function build() {
    world?.dispose(); world = null; near = ''; pick = null; over.card.hidden = true; over.wait.hidden = false; over.wait.textContent = '雲開霧散中'; const isles = arrange(data.blocks), cur = hereZone(), me = castOf({ female: gfx.stage.view.me?.female }, 'me') === 'hera' ? 'hera' : 'hero'; pilot = createPilot(isles); pilot.start(isles.some((i) => i.id === cur) ? cur : isles[0].id); lite = !!gfx.settings?.lite || matchMedia('(max-width: 720px), (pointer: coarse)').matches;
    for (const r of Object.keys(REALM)) document.getElementById(`fl-${r}`).setAttribute('aria-pressed', String(r === data.realm));
    const w = createWorld3({ renderer: lent.renderer, noise: lent.noise, base: `${base}assets/`, realm: data.realm, isles, links: data.links || [], look: me, lite, still: still() }); world = w; w.light(...sky()); w.mark(cur, null); names(); fit(); w.stream(pilot.state);
    try { await w.ready; } catch (e) { console.warn('[online] 御劍雲海素材沒有載入', e?.message || e); over.wait.textContent = '雲海載入失敗，請改用平面地圖'; return; }
    if (world !== w) return; over.wait.hidden = true; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function sky() { const s = gfx.stage.view.sky?.shichen ?? 6, L = lightAt(s), lum = L.sun[0] * 0.4 + L.sun[1] * 0.6; return [L, Math.max(0, Math.min(1, (0.85 - lum) / 0.4))]; }
  function names() {
    tags = new Map(); over.tags.replaceChildren(); const cur = hereZone(), rows = [];
    for (const b of data.blocks) { const t = el('button', { type: 'button', className: `fl-tag${b.id === cur ? ' cur' : ''}`, tabIndex: -1, on: { click: () => fly(b.id) } }, el('b', { textContent: b.short || b.name }), el('small', { textContent: b.id === cur ? `${b.levels}・你在這裡` : b.levels })); t.setAttribute('aria-hidden', 'true'); t.style.visibility = 'hidden'; tags.set(b.id, t); over.tags.append(t); rows.push(el('li', {}, el('button', { type: 'button', id: `fl-to-${b.id}`, on: { click: () => fly(b.id) } }, el('b', { textContent: b.name }), el('small', { textContent: `${b.levels}・${b.roomCount} 處${b.id === cur ? '・你在這裡' : ''}` })))); }
    over.list.replaceChildren(...rows);
  }
  // 到了島前：名稱、等級與「前往」
  function card(id) {
    const b = data.blocks.find((x) => x.id === id); if (!b) { over.card.hidden = true; return; } const cur = id === hereZone(), names2 = (data.rooms || []).filter((r) => r.zone === id).slice(0, 5).map((r) => r.name);
    over.card.replaceChildren(el('h3', { textContent: b.name }), el('p', { textContent: `${b.levels}・${b.roomCount} 處${names2.length ? `：${names2.join('、')}…` : ''}` }), el('div', { className: 'fl-go' }, cur ? el('p', { className: 'fl-here', textContent: '你就在這座島上' }) : el('button', { type: 'button', className: 'primary', id: 'fl-go', textContent: `前往「${b.entry}」`, on: { click: () => { const to = b.entry; shut(); client.send(`travel ${to}`); } } }), el('button', { type: 'button', id: 'fl-zone', textContent: '看這裡的地圖', on: { click: () => { shut(); client.openTab('map'); client.send(`ui map ${id}`); } } }))); over.card.hidden = false; over.said.textContent = `到了${b.name}`;
  }

  // ---------- 每格 ----------
  function fit() { const r = over.view.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.75, Math.sqrt(2.6e6 / Math.max(1, r.width * r.height))) * (slow > 1 ? 0.75 : 1); world?.size(Math.max(2, Math.round(r.width)), Math.max(2, Math.round(r.height)), dpr); fit.w = r.width; fit.h = r.height; }
  function frame(t) {
    if (gfx.stage.battle?.on && !foughtBefore) { shut(); return; } // 飛到一半遇敵：收劍回戰場
    raf = requestAnimationFrame(frame); if (!world || !pilot || document.hidden) { last = 0; return; } const ms = Math.min(120, last ? t - last : 16); last = t; const r = over.view.getBoundingClientRect(); if (r.width !== fit.w || r.height !== fit.h) fit();
    // 太慢就降解析度，只降兩次；改尺寸會清空畫布，所以一定排在繪製之前
    frame.sum = (frame.sum || 0) + ms; frame.n = (frame.n || 0) + 1; if (frame.sum > 2500) { if (frame.sum / frame.n > 40 && slow < 2) { slow++; fit(); } frame.sum = frame.n = 0; }
    const s = pilot.step(ms, input()); try { world.render(s, ms); } catch (e) { console.error('[online] 御劍雲海停用', e); over.wait.hidden = false; over.wait.textContent = '這台裝置畫不出雲海，請改用平面地圖'; cancelAnimationFrame(raf); return; }
    world.lift = !over.card.hidden && r.width < 720 ? 0.24 : 0; place(r); const at = s.speed < 45 && s.mode !== 'auto' ? s.near || '' : ''; if (at !== near) { near = at; card(near); } if (pick && s.mode !== 'auto') { pick = null; world.mark(hereZone(), null); }
    over.hint.textContent = s.mode === 'auto' ? '自動飛行中・拖曳可接手' : s.mode === 'hover' ? '拖曳畫面起飛・點島自動飛去' : '';
  }
  // 名牌：近的在上，離太遠或重疊的先收起來
  function place(r) {
    const cur = hereZone(), list = world.land.map((i) => [i, world.where(i, r.width, r.height)]).filter(([, p]) => p).sort((a, b) => a[1][2] - b[1][2]), used = []; const show = new Set();
    for (const [i, p] of list) { if (i.id === near && !over.card.hidden) continue; const must = i.id === cur || i.id === pick; if (p[2] > 460 && !must) continue; const [x, y] = [p[0], Math.max(r.width < 720 ? 158 : 108, p[1])]; if (x < -40 || x > r.width + 40 || p[1] > r.height * 0.92) continue; if (used.some(([a, b]) => Math.abs(a - x) < 118 && Math.abs(b - y) < 40) && !must) continue; used.push([x, y]); show.add(i.id); const t = tags.get(i.id), k = Math.max(0.78, Math.min(1.12, 150 / p[2] + 0.55)); t.style.visibility = 'visible'; t.style.opacity = String(Math.max(0.72, Math.min(1, 1.45 - p[2] / 520))); t.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${k.toFixed(3)})`; }
    for (const [id, t] of tags) if (!show.has(id)) t.style.visibility = 'hidden';
  }

  function open() {
    if (dlg?.open) return; if (!dlg) shell(); lent = painter.lend(); over.view.prepend(borrow()); dlg.showModal(); keys.clear(); slow = 0; foughtBefore = !!gfx.stage.battle?.on; over.view.focus({ preventScroll: true }); const home = realmOf(hereZone()) || 'renjie'; if (data?.realm === home && data.blocks.length) build(); else ask('ui map', null);
  }
  function shut() { if (!dlg?.open) return; dlg.close(); done(); } // 關閉事件會晚一步，畫布要立刻歸還
  function done() { if (!lent) return; cancelAnimationFrame(raf); raf = 0; asked = false; world?.dispose(); world = null; pilot = null; lent?.giveBack(); lent = null; giveBack(); if (data && data.realm !== realmOf(hereZone())) client.send('ui map'); }
  return { open, shut, fly, get on() { return !!dlg?.open; }, get state() { return { ...pilot?.state, realm: data?.realm, near, tris: world?.stat.tris, calls: world?.stat.calls, frames: world?.stat.frames || 0, loaded: world?.land.filter((i) => i.ready).length || 0, isles: world?.land.length || 0, slow, lite }; }, get debug() { return { world, pilot, data }; } };
}
