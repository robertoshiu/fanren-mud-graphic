// 走進洞府：洞府分頁的立體版。看得到誰守在哪、石庫有沒有東西、擴建後會多哪幾間；按鈕送出的都是洞府分頁原本的指令。
// 介面全部是一般網頁元件，房間清單可以只用鍵盤操作。還沒有洞府的人可以先逛三階樣品。
import { castOf, dyeOf, isLead } from '../catalog.js';
import { lightAt } from '../painter.js';
import { actionsOf, MAIN, postings, sample, TIERS } from './plan.js';
import { createCave3 } from './world.js';

const el = (tag, props = {}, ...kids) => { const { on = {}, ...rest } = props, e = Object.assign(document.createElement(tag), rest); for (const [k, v] of Object.entries(on)) e.addEventListener(k, v); e.append(...kids.flat().filter((k) => k != null)); return e; };
const KIND = { default: '靈傀', partner: '道侶', puppet: '傀儡', avatar: '化身' };

export function createAbode({ painter, client, gfx, base, borrow, giveBack }) {
  let dlg = null, over = null, lent = null, world = null, raf = 0, last = 0, data = null, live = null, tier = 0, pick = null, who = null, tags = new Map(), lite = false, slow = 0, sum = 0, cnt = 0, foughtBefore = false, waiting = false, shape = '', armed = null, toastAt = 0, askedAt = 0, watcher = null;
  const still = () => !!gfx.settings?.still, preview = () => tier > 0, tabs = (id) => !!document.querySelector(`#tab-${id}:not([hidden]), [data-tab="${id}"]:not([hidden])`), hand = new Map(), drag = { moved: false, x: 0, y: 0, gap: 0 };
  client.onData((t, d) => { if (t !== 'cave' || !d) return; live = d; if (!dlg?.open || preview()) return; if (!d.established) { say('你還沒有洞府'); over.wait.hidden = false; over.wait.textContent = '你還沒有洞府，先在野外開闢一座'; return; } data = d; waiting = false; refresh(); });

  function shell() {
    dlg = el('dialog', { className: 'flight abode', id: 'abode' }); const b = (id, textContent, click, more = {}) => el('button', { type: 'button', id, textContent, on: { click }, ...more });
    over = { view: el('div', { className: 'fl-view', tabIndex: 0 }), tags: el('div', { className: 'fl-tags' }), title: el('h2', { textContent: '洞府' }), which: el('div', { className: 'fl-realms' }), list: el('ul', { className: 'fl-list', hidden: true }), card: el('section', { className: 'fl-card ab-card', hidden: true }), hint: el('p', { className: 'fl-hint' }), wait: el('p', { className: 'fl-wait', textContent: '石門開啟中' }), said: el('p', { className: 'fl-said' }), toast: el('p', { className: 'ab-toast', hidden: true }) };
    over.said.setAttribute('role', 'status'); over.view.setAttribute('role', 'application'); over.view.setAttribute('aria-label', '洞府。方向鍵繞著看，加減鍵遠近，也可以從「房間清單」直接選。'); over.listBtn = b('ab-listbtn', '房間清單', () => toggle(over.list.hidden)); over.listBtn.setAttribute('aria-expanded', 'false');
    dlg.append(over.view, over.tags, el('header', { className: 'fl-bar' }, over.title, over.which, el('span', { className: 'fl-gap' }), b('ab-all', '全景', () => focus(null)), over.listBtn, over.tabBtn = b('ab-tab', '洞府分頁', () => { shut(); client.openTab('cave'); }), b('ab-close', '離開', shut)), over.list, over.card, over.hint, over.toast, over.wait, over.said);
    dlg.addEventListener('close', done); document.body.append(dlg); steer();
  }
  const say = (t) => { over.said.textContent = t; }, toggle = (v) => { over.list.hidden = !v; over.listBtn.setAttribute('aria-expanded', String(v)); };

  // ---------- 操作：拖曳繞看、滾輪或雙指遠近、點選 ----------
  function steer() {
    const v = over.view, pts = () => [...hand.values()], gap = () => { const [a, b] = pts(); return Math.hypot(a[0] - b[0], a[1] - b[1]); }; v.addEventListener('contextmenu', (e) => e.preventDefault());
    v.addEventListener('pointerdown', (e) => { hand.set(e.pointerId, [e.clientX, e.clientY]); if (hand.size === 1) Object.assign(drag, { moved: false, x: e.clientX, y: e.clientY }); if (hand.size === 2) { drag.gap = gap(); drag.moved = true; } v.setPointerCapture?.(e.pointerId); });
    v.addEventListener('pointermove', (e) => { const p = hand.get(e.pointerId); if (!p || !world) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; hand.set(e.pointerId, [e.clientX, e.clientY]); if (hand.size === 2) { const g = gap(); if (drag.gap) world.zoom(drag.gap / g); drag.gap = g; return; } if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) drag.moved = true; if (drag.moved) world.orbit(dx * 0.0062, dy * 0.0045); });
    const up = (e) => { if (!hand.delete(e.pointerId) || hand.size) return; if (!drag.moved && e.type === 'pointerup') tap(e.clientX, e.clientY); }; v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
    v.addEventListener('wheel', (e) => { e.preventDefault(); world?.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022)); }, { passive: false });
    v.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0], ArrowUp: [0, 0.09], ArrowDown: [0, -0.09] }[e.key]; if (k) { world?.orbit(...k); e.preventDefault(); } else if (/^[+=]$/.test(e.key)) world?.zoom(0.88); else if (e.key === '-') world?.zoom(1.14); });
  }
  const label = (x, y) => [...tags].find(([, t]) => { if (t.style.visibility === 'hidden') return false; const b = t.getBoundingClientRect(); return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom; })?.[0]; // 名牌不擋拖曳，輕點時才算點到
  function tap(x, y) { if (!world) return; const on = label(x, y); if (on) { who = null; focus(on); return; } const b = over.view.getBoundingClientRect(), h = world.hit(x - b.left, y - b.top); if (!h) return; who = h.kind === 'person' ? h.id : null; focus(h.key, h.kind === 'prop' ? h.id : null); }
  function focus(key, part = null) {
    if (!world) return; toggle(false); armed = null; if (!key) { pick = null; who = null; over.card.hidden = true; world.overview(); say('洞府全景'); return; }
    if (pick !== key) world.focus(key); pick = key; card(); const r = data.rooms.find((x) => x.key === key) || data.nextTier?.rooms.find((x) => x.key === key); say(`${r?.name || ''}${part ? `・${part}` : ''}`);
  }

  // ---------- 說明卡 ----------
  function run(a) { if (preview()) return; if (a.tab) { shut(); client.openTab(a.tab); return; } askedAt = performance.now(); client.send(a.cmd); setTimeout(() => { if (dlg?.open) client.requestData('cave'); }, 350); }
  const act = (a, i) => { const id = `ab-act-${i}`, off = preview() || !!a.why, ready = armed === a.cmd && a.confirm, b = el('button', { type: 'button', id, className: a.main && !off ? 'primary' : '', disabled: off, textContent: ready ? a.confirm : a.label, title: preview() ? '樣品屋不能操作' : a.why || '', on: { click: () => { if (a.confirm && armed !== a.cmd) { armed = a.cmd; card(); document.getElementById(id)?.focus(); return; } armed = null; run(a); card(); } } }); return a.why && !preview() ? el('span', { className: 'ab-why' }, b, el('small', { textContent: a.why })) : b; };
  function card() {
    const d = data, r = d.rooms.find((x) => x.key === pick), g = !r && d.nextTier?.rooms.find((x) => x.key === pick); if (!r && !g) { over.card.hidden = true; return; } const room = r || g, guards = d.guards.filter((x) => x.roomKey === pick), kept = over.card.querySelector('details')?.open, kids = [el('h3', { textContent: room.name }, pick === d.hereKey ? el('span', { className: 'ab-here', textContent: '你在這裡' }) : null, g ? el('span', { className: 'ab-here', textContent: '尚未開放' }) : null), el('p', { textContent: room.desc })];
    if (pick === 'array_core' || (pick === 'gate' && !d.rooms.some((x) => x.key === 'array_core'))) kids.push(el('p', { className: 'ab-def', textContent: `護洞禁制第 ${d.wardLevel} 重　護府大陣第 ${d.arrayLevel} 重` }));
    if (pick === 'vault' && !preview()) { const count = new Map(); for (const n of d.vault.items) count.set(n, (count.get(n) || 0) + 1); kids.push(count.size ? el('ul', { className: 'ab-loot' }, [...count].slice(0, 12).map(([n, c]) => el('li', { textContent: c > 1 ? `${n} ×${c}` : n })), count.size > 12 ? el('li', { textContent: `另有 ${count.size - 12} 種` }) : null) : el('p', { textContent: '侵入者在洞府裡伏誅後，他們的東西會自動收進來。' })); }
    if (guards.length) kids.push(el('ul', { className: 'ab-guards' }, guards.map((x) => el('li', { className: who === `g:${x.id}` ? 'on' : '' }, el('b', { textContent: x.name }), el('small', { textContent: `${KIND[x.kind] || '護衛'}・L${x.level}・${x.fighting ? '交戰中' : x.alive ? '在崗' : `${x.backMin} 分鐘後歸位`}` }), x.kind === 'default' || preview() ? null : el('button', { type: 'button', textContent: '撤回', on: { click: () => run({ cmd: `cave unguard ${x.name}` }) } })))));
    kids.push(el('div', { className: 'fl-go' }, actionsOf(d, pick, { tabs }).map(act))); const post = r && !preview() ? postings(d, pick) : []; if (post.length) { const x = el('details', { open: !!kept }, el('summary', { textContent: `派人駐守（${post.length}）` }), el('div', { className: 'fl-go' }, post.map((a) => el('button', { type: 'button', textContent: a.label, on: { click: () => run(a) } })))); kids.push(x); }
    if (preview()) kids.push(el('p', { className: 'ab-note', textContent: '這是樣品屋，修為到 L230 後可在野外開闢自己的洞府。' })); const next = el('div', {}, kids); over.card.hidden = false; if (next.innerHTML === over.card.innerHTML) return; const at = over.card.contains(document.activeElement) ? document.activeElement.id : ''; over.card.replaceChildren(...next.childNodes); if (at) document.getElementById(at)?.focus({ preventScroll: true }); // 內容沒變就不重畫，按到一半的按鈕才不會被換掉
  }
  const marks = (r, ghost) => { const n = data.guards.filter((g) => g.roomKey === r.key).length; return [ghost ? '擴建後開放' : '', r.key === data.hereKey ? '你在這裡' : '', n ? `守衛 ${n}` : '', r.key === 'vault' && !preview() && (data.vault.items.length || data.vault.gold) ? '有戰利品' : ''].filter(Boolean).join('・'); };
  function names() {
    tags = new Map(); over.tags.replaceChildren(); const rows = []; for (const [r, ghost] of [...data.rooms.map((x) => [x, false]), ...(data.nextTier?.rooms || []).map((x) => [x, true])]) { const m = marks(r, ghost), t = el('button', { type: 'button', className: `fl-tag${r.key === data.hereKey ? ' cur' : ''}${ghost ? ' ghost' : ''}`, tabIndex: -1, on: { click: () => { who = null; focus(r.key); } } }, el('b', { textContent: r.name }), m ? el('small', { textContent: m }) : null); t.setAttribute('aria-hidden', 'true'); t.style.visibility = 'hidden'; tags.set(r.key, t); over.tags.append(t); rows.push(el('li', {}, el('button', { type: 'button', id: `ab-to-${r.key}`, on: { click: () => { who = null; focus(r.key); over.view.focus({ preventScroll: true }); } } }, el('b', { textContent: r.name }), m ? el('small', { textContent: m }) : null))); }
    over.list.replaceChildren(...rows); over.title.textContent = data.name || '洞府';
    const opts = preview() ? Object.entries(TIERS).map(([n, t]) => [Number(n) === tier, `${t}`, `ab-t${n}`, () => { tier = Number(n); data = sample(tier); pick = null; refresh(); }]) : (data.caves || []).length > 1 ? data.caves.map((c) => [c.active, `${c.index}・${c.name}`, `ab-c${c.index}`, () => { if (!c.active) { pick = null; run({ cmd: `cave select ${c.id}` }); } }]) : [];
    over.which.replaceChildren(...opts.map(([on, textContent, id, click]) => { const x = el('button', { type: 'button', className: 'fl-realm', id, textContent, on: { click } }); x.setAttribute('aria-pressed', String(on)); return x; })); over.tabBtn.hidden = preview();
  }

  // ---------- 資料更新：格局變了才重建，其餘只換人、換標示 ----------
  function folk() {
    const list = []; const female = gfx.stage.view.me?.female; if (data.hereKey) list.push({ ref: 'me', id: castOf({ female }, 'me'), key: data.hereKey, name: '你' });
    for (const g of data.guards) if (g.alive) { const a = { name: g.kind === 'puppet' && !isLead(g.name) ? `${g.name}傀儡` : g.name, kind: 'npc', shape: 'human', female: g.kind === 'partner' }; let id = null; try { id = castOf(a, `g:${g.id}`); } catch { id = null; } list.push({ ref: `g:${g.id}`, id: id || 'golem', key: g.roomKey, name: g.name, dye: isLead(a.name) || g.kind === 'default' ? null : dyeOf(g.name) }); } return list;
  }
  function refresh() {
    const s = JSON.stringify([data.activeId || tier, data.realm, data.tier, data.rooms.map((r) => r.key), (data.nextTier?.rooms || []).map((r) => r.key)]); if (s !== shape || !world) { shape = s; build(); return; } world.loot(!!(data.vault.items.length || data.vault.gold)); world.cast(folk()); names(); if (pick) card();
  }
  async function build() {
    world?.dispose(); world = null; over.wait.hidden = false; over.wait.textContent = '石門開啟中'; over.card.hidden = true; lite = !!gfx.settings?.lite || matchMedia('(max-width: 720px), (pointer: coarse)').matches; let w; try { w = createCave3({ renderer: lent.renderer, noise: lent.noise, base: `${base}assets/`, data, lite, still: still() }); } catch (e) { console.error('[online] 洞府停用', e); over.wait.textContent = '這台裝置畫不出洞府，請改用洞府分頁'; return; } world = w;
    const L = lightAt(gfx.stage.view.sky?.shichen ?? 6), lum = L.sun[0] * 0.4 + L.sun[1] * 0.6; w.light(Math.max(0, Math.min(1, (0.85 - lum) / 0.4))); names(); w.cast(folk()); fit(); if (pick && w.view && tags.has(pick)) { w.focus(pick); card(); } else { pick = null; w.overview(); } w.snap(); w.stream(data.hereKey || 'gate');
    try { await w.ready; } catch (e) { if (world === w) { console.warn('[online] 洞府素材沒有載入', e?.message || e); over.wait.textContent = '洞府素材載入失敗，請改用洞府分頁'; } return; }
    if (world !== w) return; over.wait.hidden = true; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function fit() { const r = over.view.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.75, Math.sqrt(2.6e6 / Math.max(1, r.width * r.height))) * (slow ? 0.8 ** slow : 1); world?.size(Math.max(2, Math.round(r.width)), Math.max(2, Math.round(r.height)), dpr); fit.w = r.width; fit.h = r.height; }
  function frame(t) {
    if (gfx.stage.battle?.on && !foughtBefore) { shut(); return; } // 洞裡打起來了：回到戰場
    raf = requestAnimationFrame(frame); if (!world || document.hidden) { last = 0; return; } const ms = Math.min(120, last ? t - last : 16); last = t; const r = over.view.getBoundingClientRect(); if (r.width !== fit.w || r.height !== fit.h) fit(); world.lift = !over.card.hidden && r.width < 720 ? 0.34 : 0; world.side = !over.card.hidden && r.width >= 900 ? 0.24 : 0;
    sum += ms; cnt++; if (sum > 2500) { if (sum / cnt > 40 && slow < 2) { slow++; fit(); } sum = cnt = 0; } // 太慢就降解析度；改尺寸會清空畫布，所以一定排在繪製之前
    try { world.render(ms, { select: pick, person: who }); } catch (e) { console.error('[online] 洞府停用', e); over.wait.hidden = false; over.wait.textContent = '這台裝置畫不出洞府，請改用洞府分頁'; cancelAnimationFrame(raf); return; }
    place(r); if (toastAt && t > toastAt) { toastAt = 0; over.toast.hidden = true; } over.hint.textContent = pick ? '' : '拖曳繞著看・點房間走近';
  }
  function place(r) { for (const o of world.rooms) { const t = tags.get(o.key); if (!t) continue; const p = pick === o.key || (pick && pick !== o.key && world.view.dist < 45) ? null : world.where(o.cx, o.ghost ? 1.5 : 5.2, o.cz); if (!p || p[0] < -50 || p[0] > r.width + 50 || p[1] < 50 || p[1] > r.height - 10) { t.style.visibility = 'hidden'; continue; } t.style.visibility = 'visible'; t.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, -50%)`; } }
  // 遊戲的回覆印在主畫面的文字區，按下按鈕後把頭兩行轉過來，才知道有沒有成功；平時的旁人動靜不打擾
  function listen() { const out = document.getElementById('out'); if (!out) return; watcher = new MutationObserver((m) => { if (preview() || performance.now() > askedAt + 2500) return; const t = m.filter((x) => x.target.classList?.contains('page') || x.target === out).flatMap((x) => [...x.addedNodes]).map((n) => n.textContent).join('').split('\n').map((s) => s.trim()).filter((s) => s && !/^>/.test(s)).slice(0, 2).join('\n').slice(0, 160); if (!t) return; over.toast.textContent = t; over.toast.hidden = false; askedAt = 0; toastAt = performance.now() + 5200; }); watcher.observe(out, { childList: true, subtree: true }); }

  function open({ demo = 0 } = {}) {
    if (dlg?.open) return; if (!dlg) shell(); lent = painter.lend(); over.view.prepend(borrow()); dlg.showModal(); slow = sum = cnt = 0; shape = ''; pick = who = armed = null; tier = demo; foughtBefore = !!gfx.stage.battle?.on; over.wait.hidden = false; over.wait.textContent = '石門開啟中'; over.card.hidden = true; over.toast.hidden = true; over.view.focus({ preventScroll: true }); listen();
    if (tier) { data = sample(tier); refresh(); return; } if (live?.established) { data = live; refresh(); client.requestData('cave'); return; } waiting = true; client.requestData('cave'); setTimeout(() => { if (waiting && dlg.open) over.wait.textContent = '等不到洞府資料，請改用洞府分頁'; }, 5000);
  }
  function shut() { if (!dlg?.open) return; dlg.close(); done(); } // 關閉事件會晚一步，畫布要立刻歸還
  function done() { if (!lent) return; cancelAnimationFrame(raf); raf = 0; waiting = false; watcher?.disconnect(); watcher = null; hand.clear(); world?.dispose(); world = null; lent?.giveBack(); lent = null; giveBack(); }
  return { open, shut, focus, get on() { return !!dlg?.open; }, get live() { return live; }, get state() { return { tier: data?.tier, realm: data?.realm, preview: preview(), pick, rooms: world?.rooms.length || 0, loaded: world?.rooms.filter((r) => r.ready).length || 0, people: world ? [...world.people.values()].map((p) => [p.name, p.key, p.o.visible]) : [], tris: world?.stat.tris, calls: world?.stat.calls, frames: world?.stat.frames || 0, missing: world?.stat.missing || 0, slow, lite }; }, get debug() { return { world, data }; }, MAIN };
}
