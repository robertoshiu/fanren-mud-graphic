// 法寶細看：取代原本的檢視窗。可以任意旋轉、前後翻閱；還沒取得的只看得到剪影，並可打聽來源。
// 登入頁的「法寶與儀式」是樣品展示：二十四件全部開放，並可重播四種儀式。
import { LIST } from './list.gen.js';
import { createRelic3 } from './world.js';

const el = (tag, props = {}, ...kids) => { const { on = {}, ...rest } = props, e = Object.assign(document.createElement(tag), rest); for (const [k, v] of Object.entries(on)) e.addEventListener(k, v); e.append(...kids.flat().filter((k) => k != null)); return e; };
export const RITES = [['破境・成功', { kind: 'breakthrough', result: 'success', from: '練氣', to: '築基', el: 'thunder' }], ['破境・未成', { kind: 'breakthrough', result: 'fail', from: '練氣', to: '築基', el: 'fire' }], ['飛昇靈界', { kind: 'ascend', plane: 'lingjie', result: 'success', from: null, to: '靈界' }], ['飛昇仙界', { kind: 'ascend', plane: 'xianjie', result: 'success', from: null, to: '仙界' }]];

export function createRelics({ painter, client, gfx, base, warm, borrow, giveBack }) {
  let dlg = null, over = null, lent = null, world = null, raf = 0, last = 0, items = [], at = 0, demo = false, lite = false, slow = 0, sum = 0, cnt = 0, busy = null, live = null; const hand = new Map(), drag = { gap: 0 }, still = () => !!gfx.settings?.still;
  client.onData((t, d) => { if (t === 'gallery' && d?.items) live = d.items; });
  function shell() {
    dlg = el('dialog', { className: 'flight relics', id: 'relics' }); const b = (id, textContent, click, more = {}) => el('button', { type: 'button', id, textContent, on: { click }, ...more });
    over = { view: el('div', { className: 'fl-view', tabIndex: 0 }), title: el('h2', { textContent: '法寶閣' }), count: el('span', { className: 'rl-count' }), list: el('ul', { className: 'fl-list', hidden: true }), card: el('section', { className: 'fl-card rl-card' }), wait: el('p', { className: 'fl-wait', textContent: '取寶中' }), said: el('p', { className: 'fl-said' }), rites: el('div', { className: 'fl-realms' }), prev: b('rl-prev', '‹', () => step(-1)), next: b('rl-next', '›', () => step(1)) };
    over.prev.setAttribute('aria-label', '上一件'); over.next.setAttribute('aria-label', '下一件'); over.said.setAttribute('role', 'status'); over.view.setAttribute('role', 'application'); over.view.setAttribute('aria-label', '法寶立體檢視。方向鍵旋轉，加減鍵縮放，上一件與下一件在兩側。'); over.listBtn = b('rl-listbtn', '法寶清單', () => toggle(over.list.hidden)); over.listBtn.setAttribute('aria-expanded', 'false');
    dlg.append(over.view, el('header', { className: 'fl-bar' }, over.title, over.count, over.rites, el('span', { className: 'fl-gap' }), over.listBtn, b('rl-close', '收起', shut)), over.list, over.prev, over.next, over.card, over.wait, over.said); dlg.addEventListener('close', done); document.body.append(dlg); steer();
  }
  const toggle = (v) => { over.list.hidden = !v; over.listBtn.setAttribute('aria-expanded', String(v)); };
  function steer() {
    const v = over.view, gap = () => { const [a, b] = [...hand.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }; v.addEventListener('contextmenu', (e) => e.preventDefault());
    v.addEventListener('pointerdown', (e) => { hand.set(e.pointerId, [e.clientX, e.clientY]); if (hand.size === 2) drag.gap = gap(); v.setPointerCapture?.(e.pointerId); });
    v.addEventListener('pointermove', (e) => { const p = hand.get(e.pointerId); if (!p || !world) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; hand.set(e.pointerId, [e.clientX, e.clientY]); if (hand.size === 2) { const g = gap(); if (drag.gap) world.zoom(g / drag.gap); drag.gap = g; return; } world.orbit(dx * 0.0085, dy * 0.006); });
    const up = (e) => hand.delete(e.pointerId); v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up); v.addEventListener('wheel', (e) => { e.preventDefault(); world?.zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.002)); }, { passive: false });
    v.addEventListener('keydown', (e) => { const k = { ArrowLeft: [0.16, 0], ArrowRight: [-0.16, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (k) { world?.orbit(...k); e.preventDefault(); } else if (/^[+=]$/.test(e.key)) world?.zoom(1.12); else if (e.key === '-') world?.zoom(0.89); else if (e.key === 'PageDown') step(1); else if (e.key === 'PageUp') step(-1); });
  }
  const step = (k) => pick((at + k + items.length) % items.length);
  async function pick(i) {
    at = i; const it = items[i]; toggle(false); const token = busy = {}; card(); try { await world.show(it.id, { locked: !it.owned }); } catch (e) { if (busy === token) { console.warn('[online] 法寶沒有載入', it.id, e?.message || e); world?.clear(); over.said.textContent = `${it.name}載入失敗`; card('這件法寶的立體模型沒有載入，稍後再試。'); } return; } if (busy !== token) return; over.said.textContent = `${it.name}${it.owned ? '' : '，尚未取得'}`; // 先備好下一件，翻閱時不必等
  }
  function card(warn = '') {
    const it = items[at], info = LIST.find((x) => x.id === it.id) || {}; over.count.textContent = demo ? `樣品展示・${at + 1}／${items.length}` : `已得 ${items.filter((x) => x.owned).length}／${items.length}`;
    over.card.replaceChildren(el('h3', { textContent: it.name }, el('span', { className: 'ab-here', textContent: info.realm || '' }), it.owned ? null : el('span', { className: 'ab-here', textContent: '尚未取得' })), el('p', { textContent: warn || it.desc || info.desc || '一件來歷不凡的法寶。' }), ...(it.owned || demo ? [] : [el('div', { className: 'fl-go' }, el('button', { type: 'button', id: 'rl-intel', textContent: '打聽來源', on: { click: () => { shut(); client.send(`intel ${it.name}`); } } }))]));
    [...over.list.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-current', String(i === at)));
  }
  function fit() { const r = over.view.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2, Math.sqrt(3.2e6 / Math.max(1, r.width * r.height))) * (slow ? 0.8 ** slow : 1); world?.size(Math.max(2, Math.round(r.width)), Math.max(2, Math.round(r.height)), dpr); fit.w = r.width; fit.h = r.height; }
  function frame(t) {
    raf = requestAnimationFrame(frame); if (!world || document.hidden) { last = 0; return; } const ms = Math.min(120, last ? t - last : 16); last = t; const r = over.view.getBoundingClientRect(); if (r.width !== fit.w || r.height !== fit.h) fit(); world.side = r.width >= 900 ? 0.16 : 0; world.lift = r.width < 720 ? 0.20 : 0;
    sum += ms; cnt++; if (sum > 2500) { if (sum / cnt > 40 && slow < 2) { slow++; fit(); } sum = cnt = 0; }
    try { world.render(ms); } catch (e) { console.error('[online] 法寶檢視停用', e); over.wait.hidden = false; over.wait.textContent = '這台裝置畫不出立體法寶'; cancelAnimationFrame(raf); }
  }
  async function open(it = null, { sample = false } = {}) {
    if (dlg?.open) return true; if (!dlg) shell(); demo = sample; items = sample ? LIST.map((x) => ({ ...x, owned: true })) : (live || []).map((x) => ({ ...x })); if (!items.length) return false; at = Math.max(0, items.findIndex((x) => x.id === it?.id)); lent = painter.lend(); over.view.prepend(borrow()); dlg.showModal(); slow = sum = cnt = 0; over.wait.hidden = false; over.wait.textContent = '取寶中'; over.title.textContent = demo ? '法寶與儀式' : '法寶閣'; over.view.focus({ preventScroll: true });
    over.rites.replaceChildren(...(demo ? RITES.map(([label, d], i) => el('button', { type: 'button', className: 'fl-realm', id: `rl-rite${i}`, textContent: label, on: { click: async (e) => { const back = items[at], b = e.currentTarget; b.disabled = true; over.said.textContent = `${label}準備中`; await warm(d).catch((x) => console.warn('[online] 儀式素材沒有載入，改用原本的畫面', x?.message || x)); if (!dlg.open) return; shut(); const m = gfx.ceremony.play(d, { full: true }); if (m) m.finished.then(() => setTimeout(() => open(back, { sample: true }), 380)); else open(back, { sample: true }); } } })) : [])); over.list.replaceChildren(...items.map((x, i) => el('li', {}, el('button', { type: 'button', id: `rl-to-${x.id}`, on: { click: () => { pick(i); over.view.focus({ preventScroll: true }); } } }, el('b', { textContent: x.name }), x.owned ? null : el('small', { textContent: '尚未取得' })))));
    lite = !!gfx.settings?.lite || matchMedia('(max-width: 720px), (pointer: coarse)').matches; let w; try { w = createRelic3({ renderer: lent.renderer, noise: lent.noise, base: `${base}assets/`, lite, still: still() }); } catch (e) { console.error('[online] 法寶檢視停用', e); over.wait.textContent = '這台裝置畫不出立體法寶'; return true; } world = w; fit(); const first = pick(at); await Promise.all([w.ready.catch((e) => console.warn('[online] 藏寶閣背景沒有載入', e?.message || e)), first]); if (world !== w) return true; over.wait.hidden = true; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); return true;
  }
  function shut() { if (!dlg?.open) return; dlg.close(); done(); } // 關閉事件會晚一步，畫布要立刻歸還
  function done() { if (!lent) return; cancelAnimationFrame(raf); raf = 0; hand.clear(); busy = null; world?.dispose(); world = null; lent?.giveBack(); lent = null; giveBack(); }
  return { open, shut, step, pick: (id) => pick(items.findIndex((x) => x.id === id)), get on() { return !!dlg?.open; }, get state() { return { demo, id: world?.id || null, want: items[at]?.id, n: items.length, owned: items.filter((x) => x.owned).length, model: world?.facts?.tris || 0, tris: world?.stat.tris, calls: world?.stat.calls, frames: world?.stat.frames || 0, slow, lite }; }, get debug() { return { world, items }; } };
}
