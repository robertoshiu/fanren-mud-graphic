// 首領圖鑑：在真正的繪圖層上逐一檢視首領——同一套場景、光線、動作與特效，不是另外做的展示圖。
// 開啟時把場景畫布借過來，關閉後還回去；遊戲本身不受影響。
import { CODEX } from './codex.gen.js';
import { CAST, dressOf } from './catalog.js';
import { ATTIRE, TRIMS, WEAPONS } from './attire.gen.js';
import { armOf } from './armory.js';
import { lookOf } from './dress.js';
import { PACK } from './cast.pack.js';
import { WEAR } from '../gfx/wear.js';
import { createMotion, FALL_MS } from './motion.js';

const REALMS = [['all', '全部'], ['renjie', '人界'], ['lingjie', '靈界'], ['xianjie', '仙界'], ['hero', '主角衣裝']], REALM_CN = { renjie: '人界', lingjie: '靈界', xianjie: '仙界' };
const ACTS = [['idle', '站立'], ['guard', '備戰'], ['strike', '出招'], ['cast', '施法'], ['hurt', '受創'], ['down', '倒下']];
// 主角衣裝：同一座舞台，換成主角站在左邊演、陪練站右邊
const DRESS = ATTIRE.map((a) => { const it = a.items[0]; return { id: `dress-${a.look}`, hero: a.look, wear: a.look === 'cloth' ? null : it.id, name: a.look === 'cloth' ? '布衣' : it.name, title: a.title, level: it.level, realm: 'hero', place: '', zone: '', story: it.desc, aura: '#8fd8c0', scene: { art: a.art, mirror: false, tint: null, indoor: false }, also: a.items.slice(a.look === 'cloth' ? 0 : 1).map((i) => i.name) }; }), RIVAL = 'youth', JADE = 'w-lingjie-treasure/qingzhu-fengyun-sword';
const MOVE = { sword: 'slash', spear: 'thrust', claw: 'pounce', fist: 'punch', palm: 'palm', whip: 'lash', spells: 'cast' }, HITS = { fist: 'fist', sword: 'heavy', spear: 'stab', claw: 'claw' };
// 主角依手上的兵器出招：[招式, 命中特效]
const FORM = { sword: ['slash', 'heavy'], blade: ['chop', 'heavy'], staff: ['thrust', 'stab'], whip: ['lash', null], spells: ['cast', null], unarmed: ['punch', 'fist'] };
const COLS = 7, KEY = 'fanren-codex-marks';
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k === 'on') for (const [e, f] of Object.entries(v)) n.addEventListener(e, f); else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v); n.append(...kids.filter((x) => x != null)); return n; };
const upright = (s) => [...s].map((c) => el('span', { ariaHidden: 'true', className: '（）()'.includes(c) ? 'gap' : '' }, '（）()'.includes(c) ? '' : c)); // 直書：一字一行，不靠字型的直排資訊
// 落款只取頭銜裡最有份量的一段：不重複名號，取最長的
const seal = (x) => { const parts = x.title.replace(/（[^）]*）/g, '').split(/[・／]/).filter(Boolean), fresh = parts.filter((p) => !p.includes(x.name)); return (fresh.length ? fresh : parts).sort((a, b) => b.length - a.length)[0]?.slice(0, 10) || ''; };
const store = { read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* 無法儲存時只在本次開啟有效 */ } } };

export function createCodex({ painter, borrow, giveBack, still, base, self = () => null }) {
  let marks = store.read(), realm = 'all', cur = CODEX[0], act = 'idle', night = false, hurtBad = false, freeze = !!still, raf = 0, held = false, last = 0, clock = 0, slow = 0, me = null, foe = null, stop = null, motion = null;
  let female = false, arm = JADE; const trim = { head: '', feet: '', hands: '', acc: '' }; const suit = (x) => dressOf({ female, wear: x.wear }), faceId = (x) => (x.hero ? suit(x).id : x.id);
  const shown = () => (realm === 'hero' ? DRESS : CODEX.filter((x) => realm === 'all' || x.realm === realm));
  // 台上兩人：左邊是主角，右邊是對手；選到的那位負責演
  const catOf = (id) => WEAPONS.find((x) => x.items.some(([k]) => k === id))?.cat || 'unarmed', form = () => FORM[catOf(arm)], held2 = (id) => { const g = WEAPONS.find((x) => x.items.some(([k]) => k === id)); return g ? armOf({ id, cat: g.cat }) : null; }, mine = () => { const v = self(); return v?.name ? lookOf(v) : lookOf(v, armOf({ id: JADE })); };
  const cast2 = () => (cur.hero ? { left: { id: lookOf({ female, wear: cur.wear, gear: trim }, held2(arm)) }, right: { id: RIVAL } } : { left: { id: mine() }, right: { id: cur.id } });

  // ---------- 版面 ----------
  const view = el('div', { className: 'cx-view' }), wait = el('p', { className: 'cx-wait' }, '研墨中'), name = el('h2', { className: 'cx-name', id: 'cx-name' }), title = el('p', { className: 'cx-title' });
  const meta = el('dl', { className: 'cx-meta' }), story = el('p', { className: 'cx-story' }), also = el('p', { className: 'cx-also' });
  const mark = el('button', { type: 'button', id: 'cx-mark', className: 'cx-mark', on: { click: () => toggleMark() } }), note = el('textarea', { id: 'cx-note', rows: 3, placeholder: '哪裡不滿意？例如：刀太像日本刀、臉太年輕', on: { input: () => { marks[cur.id] = { ...marks[cur.id], note: note.value }; store.write(marks); } } }), noteBox = el('label', { className: 'cx-note', htmlFor: 'cx-note' }, '想怎麼改', note);
  const tally = el('button', { type: 'button', id: 'cx-copy', className: 'cx-copy', on: { click: () => copyList() } }), said = el('p', { className: 'cx-said', role: 'status', ariaLive: 'polite' }), sheet = el('textarea', { id: 'cx-sheet', className: 'cx-sheet', readOnly: true, hidden: true, rows: 5, ariaLabel: '修改清單' });
  const acts = el('div', { className: 'cx-acts', role: 'group', ariaLabel: '動作' }, ...ACTS.map(([k, t]) => el('button', { type: 'button', id: `cx-act-${k}`, on: { click: () => perform(k) } }, t)));
  const toggle = (id, on, off, get, set) => { const b = el('button', { type: 'button', id, className: 'cx-toggle', on: { click: () => { set(!get()); paintToggle(); } } }), paintToggle = () => { b.textContent = get() ? on : off; b.setAttribute('aria-pressed', String(get())); }; paintToggle(); return b; };
  const opts = el('div', { className: 'cx-opts' },
    toggle('cx-freeze', '定格：開', '定格：關', () => freeze, (v) => { freeze = v; perform(act); }),
    toggle('cx-night', '夜', '日', () => night, (v) => { night = v; }),
    toggle('cx-rage', '重傷', '滿血', () => hurtBad, (v) => { hurtBad = v; }),
    toggle('cx-female', '女修', '男修', () => female, (v) => { female = v; if (cur.hero) { fillStrip(); select(cur); } }));
  const tabs = el('div', { className: 'cx-tabs', role: 'group', ariaLabel: '界別' }, ...REALMS.map(([k, t]) => el('button', { type: 'button', id: `cx-realm-${k}`, on: { click: () => { realm = k; if (!shown().includes(cur)) select(shown()[0]); fillStrip(); } } }, t)));
  const review = el('div', { className: 'cx-review' }, mark, noteBox, tally, sheet, said), ladies = opts.querySelector('#cx-female');
  // 穿戴：兵器、頭冠、鞋、手套、飾品，每一件都能試
  const again = () => { painter.warm(cast2().left.id); perform(act); }, label = ([id, name, lv]) => el('option', { value: id }, lv ? `${name}　L${lv}` : name);
  const rack = el('select', { id: 'cx-arm', on: { change: () => { arm = rack.value; again(); } } }, el('option', { value: '' }, '空手'), ...WEAPONS.map((g) => el('optgroup', { label: g.name }, ...g.items.map(label))));
  const picks = TRIMS.map((g) => { const s = el('select', { id: `cx-${g.part}`, on: { change: () => { trim[g.part] = s.value; again(); } } }, el('option', { value: '' }, '不戴'), ...g.items.map(label)); return [g, s]; });
  const dressUp = (level) => { for (const [g, s] of picks) { const l = g.items.filter((x) => (level > 0 ? x[2] > 0 && x[2] <= level : x[0].includes('mortal-t0'))); s.value = trim[g.part] = level < 0 ? '' : (l.at(-1) || g.items[0])[0]; } again(); };
  const closet = el('div', { className: 'cx-closet', role: 'group', ariaLabel: '穿戴' }, ...[['兵器', rack], ...picks.map(([g, s]) => [g.name, s])].map(([t, s]) => el('label', { htmlFor: s.id }, el('span', {}, t), s)), el('div', { className: 'cx-pair' }, el('button', { type: 'button', id: 'cx-match', on: { click: () => dressUp(cur.level || 0) } }, '配成一套'), el('button', { type: 'button', id: 'cx-strip', on: { click: () => dressUp(-1) } }, '配件全部卸下')));
  const head = el('strong', {}, '首領圖鑑');
  const strip = el('div', { className: 'cx-strip', role: 'listbox', ariaLabel: '首領', tabIndex: 0 });
  const step = (d) => { const l = shown(), i = l.indexOf(cur); select(l[(i + d + l.length) % l.length]); };
  const dialog = el('dialog', { className: 'cx', 'aria-labelledby': 'cx-name' },
    el('div', { className: 'cx-top' }, head, tabs, el('button', { type: 'button', id: 'cx-close', className: 'cx-close', ariaLabel: '關閉圖鑑', on: { click: () => dialog.close() } }, '關閉')),
    view, el('div', { className: 'cx-side' }, closet, meta, story, also, review),
    el('div', { className: 'cx-bar' }, el('button', { type: 'button', id: 'cx-prev', className: 'cx-step', ariaLabel: '上一位', on: { click: () => step(-1) } }, '‹'), acts, opts, el('button', { type: 'button', id: 'cx-next', className: 'cx-step', ariaLabel: '下一位', on: { click: () => step(1) } }, '›')), strip);
  view.append(wait, el('div', { className: 'cx-sign' }, name, title)); document.body.append(dialog);
  dialog.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.target.matches('textarea')) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); step(d); } });
  dialog.addEventListener('close', shut);

  // 衣裝的頭像直接裁自站姿原畫
  function suitFace(id, dye) { const [, , w, h] = PACK[id].idle, [fx, fy, fs] = CAST[id].face, s = fs * h * 1.5, k = 100 / s, W = w, H = h * 2 + 4, x = fx * h - s / 2, y = Math.max(0, fy * h - s * 0.42); return `background-color:#c9cac4;background-image:${dye ? 'linear-gradient(transparent 62%,rgba(10,120,104,.5) 76%)' : 'none'},url("${base}assets/cast/${id}.idle.webp");background-size:auto,${W * k}% ${H * k}%;background-position:0 0,${x / (W - s) * 100}% ${y / (H - s) * 100}%`; }
  function fillStrip() {
    strip.replaceChildren(...shown().map((x) => { const i = CODEX.indexOf(x); return el('button', { type: 'button', id: `cx-item-${x.id}`, className: 'cx-item', role: 'option', on: { click: () => select(x) } }, Object.assign(el('span', { className: 'cx-face' }), { style: x.hero ? suitFace(suit(x).id, suit(x).dye) : `background-image:url("${base}assets/codex.webp");background-size:${COLS * 100}% ${Math.ceil(CODEX.length / COLS) * 100}%;background-position:${(i % COLS) / (COLS - 1) * 100}% ${Math.floor(i / COLS) / (Math.ceil(CODEX.length / COLS) - 1) * 100}%` }), el('span', { className: 'cx-label' }, x.name)); }));
    for (const [k] of REALMS) tabs.querySelector(`#cx-realm-${k}`).setAttribute('aria-pressed', String(k === realm)); head.textContent = realm === 'hero' ? '主角衣裝' : '首領圖鑑'; lit(false);
  }
  function lit(scroll = true) {
    for (const b of strip.children) { const id = b.id.slice(8), on = id === cur.id; b.setAttribute('aria-selected', String(on)); b.classList.toggle('marked', !!marks[id]?.on); if (on && scroll) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: still ? 'auto' : 'smooth' }); }
    const n = Object.values(marks).filter((m) => m.on).length; tally.hidden = !n; tally.textContent = `複製修改清單（${n}）`;
  }
  function fillText() {
    name.replaceChildren(...upright(cur.name)); name.setAttribute('aria-label', cur.name); title.replaceChildren(...upright(seal(cur))); title.setAttribute('aria-label', cur.title);
    meta.replaceChildren(...[['頭銜', cur.title], ['等級', `L${cur.level}`], ['界別', REALM_CN[cur.realm]], ['出沒', cur.place], ['地區', cur.zone]].map(([k, v]) => (cur.hero ? [{ 頭銜: '境界', 等級: '需求' }[k] || k, k === '等級' && !cur.level ? '不限' : k === '界別' ? null : v] : [k, v])).filter(([, v]) => v).flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));
    story.textContent = cur.story; story.hidden = !cur.story; also.textContent = cur.also.length ? `${cur.hero === 'cloth' ? '適用' : '同一套造型也用於'}：${cur.also.join('、')}${cur.hero ? '（色調各有不同）' : ''}` : ''; review.hidden = !!cur.hero; ladies.hidden = !cur.hero; closet.hidden = !cur.hero; dialog.classList.toggle('dressing', !!cur.hero); acts.querySelector('#cx-act-cast').hidden = !cur.hero; also.hidden = !cur.also.length;
    const m = marks[cur.id] || {}; mark.textContent = m.on ? '已標記要修改' : '標記要修改'; mark.setAttribute('aria-pressed', String(!!m.on)); noteBox.hidden = !m.on; note.value = m.note || ''; sheet.hidden = true; said.textContent = '';
  }
  function toggleMark() { const m = marks[cur.id] || {}; marks[cur.id] = { ...m, on: !m.on }; store.write(marks); fillText(); lit(false); if (!m.on) note.focus(); }
  async function copyList() {
    const text = ['首領圖鑑修改清單', ...CODEX.filter((x) => marks[x.id]?.on).map((x, i) => `${i + 1}. ${x.name}：${marks[x.id].note?.trim() || '（未填說明）'}`)].join('\n');
    try { await navigator.clipboard.writeText(text); said.textContent = '已複製，貼回對話就能照著改。'; } catch { sheet.value = text; sheet.hidden = false; sheet.focus(); sheet.select(); said.textContent = '這裡不能自動複製，請全選上方文字後手動複製。'; }
  }

  // ---------- 演出 ----------
  const unit = () => ({ pose: null, poseT: 0, poseLen: 1, move: null, falling: 0, dodge: 0, flash: 0, dx: 0, push: 0, shown: 100 });
  function select(x) { if (!x) return; cur = x; painter.warm(x.hero ? cast2().left.id : x.id); fillText(); lit(); perform(act === 'down' || (act === 'cast' && !x.hero) ? 'idle' : act); }
  function perform(k) {
    act = k; me = unit(); foe = unit(); stop = null; for (const [a] of ACTS) acts.querySelector(`#cx-act-${a}`).setAttribute('aria-pressed', String(a === k)); if (motion) motion.forget(new Set());
    const attack = (u, move) => Object.assign(u, { pose: 'attack', move, poseLen: 1000, poseT: 0 });
    const star = cur.hero ? me : foe, other = cur.hero ? foe : me, dir = cur.hero ? 1 : -1, arm = CAST[faceId(cur)].arm;
    if (k === 'strike') stop = { by: attack(star, cur.hero ? form()[0] : MOVE[arm] || 'palm'), to: other, dir, at: 0.5, hit: cur.hero ? form()[1] : undefined, spell: cur.hero && catOf(rack.value) === 'spells' };
    if (k === 'cast') stop = { by: attack(star, 'cast'), to: other, dir, at: 0.5, spell: true };
    if (k === 'hurt') stop = { by: attack(other, 'chop'), to: star, dir: -dir, at: 0.5 };
    if (k === 'down') star.falling = 0.001;
  }
  function advance(dt, spot) {
    const { left, right } = cast2(), star = cur.hero ? me : foe;
    for (const u of [me, foe]) { u.flash *= Math.exp(-dt / 90); u.push *= Math.exp(-dt / 160); if (u.pose === 'hurt') u.poseT += dt; }
    if (stop) {
      const { by, to, dir } = stop, k = by.poseT / by.poseLen, hold = freeze && k >= 0.62; if (!hold) by.poseT += dt; const reach = Math.max(0, Math.abs(spot.foe - spot.me) - spot.size * 0.72);
      by.dx = stop.spell ? 0 : dir * reach * (k < 0.34 ? -0.05 * Math.sin(k / 0.34 * Math.PI) : k < 0.5 ? ((k - 0.34) / 0.16) ** 2 : k < 0.86 ? 1 : Math.max(0, 1 - (k - 0.86) / 0.14));
      if (k >= stop.at && !stop.done) {
        stop.done = true; Object.assign(to, { pose: 'hurt', poseT: 0, poseLen: 300, flash: 1, push: 1 }); const foeHit = to === foe, x = foeHit ? spot.foe : spot.me, y = spot.y - spot.size * (foeHit ? Math.min(1, CAST[right.id].tall) : 1) * 0.55, arm = CAST[(foeHit ? left : right).id].arm, kind = stop.hit !== undefined ? stop.hit : foeHit && !cur.hero ? 'heavy' : HITS[arm];
        if (kind && !stop.spell) painter.play(kind, x - dir * spot.size * 0.4, y, spot.size, { dir, glow: 0.9, color: foeHit ? [0.45, 0.95, 0.80] : [1, 0.55, 0.4] }); painter.play('hit', x, y, spot.size, { dir, scale: 1.2, glow: 0.7 }); painter.kick(x, y, 1);
      }
      if (freeze && to.pose === 'hurt' && to.poseT > 360) to.poseT = 360;                                        // 定格：停在受創最清楚的一瞬
      if (by.poseT > by.poseLen + 900 && !freeze) perform(act);                                                  // 沒有定格就一直循環，看得到完整起落
      to.dx = dir * to.push * spot.size * 0.10;
    }
    if (star.falling) { star.falling = Math.min(freeze ? 0.5 : 1.55, star.falling + dt / FALL_MS); if (star.falling >= 1.55) perform('down'); }
    star.shown = hurtBad ? 20 : 100;
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); const w = view.clientWidth, h = view.clientHeight; if (!w || !h || document.hidden) { last = 0; return; }
    const dt = Math.min(60, now - (last || now)); last = now; clock += dt; const slim = w < 560, size = Math.min(h * 0.50, w * (slim ? 0.40 : 0.30)), feet = h * (slim ? 0.90 : 0.88), S = cur.scene, { left, right } = cast2(), spot = { me: w * (slim ? 0.20 : 0.30), foe: w * (slim ? 0.66 : 0.64), y: feet, size };
    const ready = painter.sceneReady(S.art) && painter.has(right.id) && painter.has(left.id); for (const x of [left.id, right.id]) if (!painter.has(x)) painter.warm(x); wait.hidden = ready; slow = ready ? 0 : slow + dt; const say = slow > 25000 ? '這張畫載入太久，請檢查網路或換一位再回來' : '研墨中'; if (wait.textContent !== say) wait.textContent = say;
    if (ready) { motion.tick(dt); advance(dt, spot); }
    const one = (id, ref, u, x, dir, extra) => motion.pose({ id, ref, u: u.falling ? { ...u, falling: Math.min(1, u.falling) } : u, fighting: act !== 'idle', beast: CAST[id].poses.guard == null, x: x + u.dx, y: feet, size, dir, alpha: u.falling > 1 ? 0 : 1, flash: u.flash * 0.42, order: 1, ...extra }, dt);
    const figs = ready ? [...one(left.id, 'me', me, spot.me, 1, { order: act === 'hurt' !== !!cur.hero ? 3 : 1 }), ...one(right.id, 'foe', foe, spot.foe, -1, { size: size * (cur.hero ? 1 : 1.14), order: 2, aura: cur.hero ? null : cur.aura })] : [];
    painter.size(w, h, Math.min(2, devicePixelRatio || 1), feet, 0.05);
    painter.render({ id: S.art, mirror: S.mirror, tint: S.tint, indoor: S.indoor, shichen: night ? 0 : 6, weather: 'clear', figures: figs.sort((p, q) => p.order - q.order), now, look: Math.sin(clock * 0.00025) * 0.5 });
  }

  function open(id) {
    if (dialog.open) return; const at = [...CODEX, ...DRESS].find((x) => x.id === id); female = !!self()?.female; if (self()?.arm?.id) arm = self().arm.id; rack.value = arm; ladies.textContent = female ? '女修' : '男修'; if (at) realm = at.hero ? 'hero' : realm === 'hero' ? 'all' : realm; motion = createMotion({ has: (i, p) => painter.has(i, p), thud: (a) => { painter.play('dust', a.x, a.y - a.size * 0.05, a.size, { glow: 0.1 }); painter.kick(a.x, a.y, 0.6); } });
    view.prepend(borrow()); held = true; dialog.showModal(); fillStrip(); select(at || cur); last = 0; raf = requestAnimationFrame(frame);
  }
  function shut() { if (!held) return; held = false; cancelAnimationFrame(raf); raf = 0; giveBack(); }
  return { open, close: () => { if (!dialog.open) return; dialog.close(); shut(); }, get on() { return dialog.open; }, dialog, perform, wield: (id, gear) => { arm = id || ''; rack.value = arm; for (const [g, s] of gear ? picks : []) s.value = trim[g.part] = gear[g.part] || ''; painter.warm(cast2().left.id); }, select: (id) => { const x = [...CODEX, ...DRESS].find((y) => y.id === id); if (x && !shown().includes(x)) { realm = x.hero ? 'hero' : 'all'; fillStrip(); } select(x); }, get state() { return { id: cur.id, act, freeze, foe, me, left: cast2().left.id, arm }; } };
}
