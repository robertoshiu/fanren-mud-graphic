// 線上版入口：把原畫繪圖層掛到舞台上。載入失敗、不支援或中途出錯時，遊戲維持原本畫面。
import { createPainter } from './painter.js';
import { createMotion, FALL_MS } from './motion.js';
import { startTitle } from './title.js';
import { createCodex } from './codex.js';
import { startItems } from './itemskin.js';
import { startPanels } from './panels.js';
import { startMap } from './mapart.js';
import { createFlight } from './flight/index.js';
import { createAbode } from './cave/index.js';
import { createRelics } from './relic/index.js';
import { createRites } from './rite/index.js';
import { createSpells, melee, wants } from './spells.js';
import { createDress, stain } from './dress.js';
import { CAST, castOf, dyeOf, EFFECTS, isLead, RAISE, sceneOf } from './catalog.js';

const Q = new URLSearchParams(location.search), base = new URL('.', import.meta.url).href;
const G = window.FANREN_GFX, stage = G?.stage, column = document.querySelector('.console');

async function start() {
  if (!stage || !column || Q.has('classic')) return;
  const canvas = Object.assign(document.createElement('canvas'), { className: 'paint-canvas' }); canvas.setAttribute('aria-hidden', 'true'); canvas.hidden = true; column.prepend(canvas);
  const painter = await createPainter({ canvas, base: `${base}assets/`, wasm: `${base}effekseer/effekseer.wasm`, forceWebGL: Q.has('gl'), catalog: { cast: CAST, effects: EFFECTS, raise: RAISE } });
  let room = null, near = [], off = { x: 0, y: 0 }, box = { w: 0, h: 0 };
  const measure = () => { const c = column.getBoundingClientRect(), s = stage.root.getBoundingClientRect(); off = { x: s.left - c.left, y: s.top - c.top }; box = { w: Math.round(c.width), h: Math.round(c.height) }; };
  const ro = new ResizeObserver(measure); ro.observe(column); ro.observe(stage.root);
  const tint = { sword: [0.45, 0.95, 0.80], claw: [1.0, 0.55, 0.40], fist: [0.75, 0.62, 1.0] }, KIND = { sword: 'sword', blade: 'sword', spear: 'spear', staff: 'spear', claw: 'claw', fist: 'fist', unarmed: 'fist', palm: 'fist', spells: 'spell', whip: 'sword' };

  let flight = null, abode = null, relics = null, rites = null;
  const motion = createMotion({ has: (id, p) => painter.has(id, p), thud: (a) => { if (painter.magic.ready) spells.puff(a.x, a.y, a.size); else painter.play('dust', a.x, a.y - a.size * 0.05, a.size, { glow: 0.1 }); painter.kick(a.x, a.y, 0.5); } });
  // 法術與飛劍：一招的時間軸由 battle 管，這裡換成原畫
  const spells = createSpells({ lite: () => !!stage.settings?.lite }), aimOf = (c, B, sx = 0, sy = 0) => { const p = (r) => [B.x(r) + off.x + sx, B.y(r) + off.y + sy], from = p(c.e.from), to = p(c.e.to); return { from, to, size: B.size, dir: Math.sign(to[0] - from[0]) || 1, dx: B.stance(c.e.from).dx }; };
  const casting = (dt, [sx, sy]) => { const B = stage.battle; if (!painter.magic.ready || !B.on || !B.x) { spells.clear(); return []; } return [...B.cuts.filter((c) => wants(c) || melee(c)).slice(-8).flatMap((c) => spells.live(c, aimOf(c, B, sx, sy))), ...spells.linger(dt)]; };
  const WALK = 760; let walk = null, before = 0; // 走路過場
  const stride = () => { if (!walk) return null; const e = (performance.now() - walk.t0) / WALK; if (e >= 1) { walk = null; return null; } return { ...walk, e: e * e * (3 - 2 * e) }; };

  // 原畫還在路上：先鋪一張宣紙，不讓舊的程式人偶閃現；等太久或抓不到才退回原本畫法
  const paper = Object.assign(document.createElement('div'), { className: 'paint-wait', textContent: '研墨中' }); stage.root.prepend(paper); let timer = 0, since = 0, gave = false; const PATIENCE = 25000;
  const pending = (on) => {
    if (!on || gave) { since = 0; clearTimeout(timer); stage.root.classList.remove('painting'); return; }
    if (!since) { since = performance.now(); timer = setTimeout(() => stage.root.classList.remove('painting'), PATIENCE); }
    stage.root.classList.toggle('painting', performance.now() - since < PATIENCE);
  };
  painter.onFail = () => { gave = true; pending(false); };

  const dress = createDress({ painter, me: () => stage.view.me }), who = (a, ref) => (ref === 'me' || a.kind === 'player' ? dress.now().id : castOf(a, ref)), dyed = (a, ref, id) => stain(painter.image(id), id, ref === 'me' || a.kind === 'player' ? dress.now().dye : null);
  const layer = {
    on: false, painter, fallMs: FALL_MS,
    leave(dir) { walk = dir && !stage.settings?.still ? { dx: dir[0], dy: dir[1], t0: performance.now() } : null; },
    walking() { const g = stride(); return g ? { shift: g.dx * (1 - g.e), enter: g.dx ? 1 : g.e, dir: g.dx < 0 ? -1 : 1 } : null; },
    // 這間房有原畫、而且已經下載好，才切過去；還沒好就先用原本畫法，好了再換
    sync(r, scene, actors) {
      room = sceneOf(r, scene); near = [...new Set((scene?.near || []).map((n) => sceneOf(n, n)?.art).filter(Boolean))];
      if (!room) { pending(false); return false; }
      const cast = new Set([dress.now().id, ...(actors || []).map((a) => castOf(a, a.ref))].filter(Boolean)); cast.forEach(painter.warm);
      const ok = painter.sceneReady(room.art) && [...cast].every((c) => painter.has(c)); pending(!ok); if (ok) { fetchNear(); painter.loadMagic(); }
      if (ok) { measure(); canvas.hidden = false; } else if (!layer.on) canvas.hidden = true;
      return ok;
    },
    width: (a) => { const id = who(a, a.ref), img = id && painter.image(id); return img ? CAST[id].tall * img.width / img.height : 0.4; },
    off() { canvas.hidden = true; },
    figure(a, ref) { const id = who(a, ref); if (!id) return null;
      if (!painter.has(id)) { painter.warm(id); if (gave) return null; } // 剛加入的人原畫還沒到：先不畫，寧可晚一拍也不閃出程式人偶
      // 同一種妖獸：大小與前後各有不同，不像複製貼上（依代號決定，每次都一樣）
      const n = a.shape === 'beast' ? [...String(ref)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) : 0, vary = n ? ((n >> 3) % 21 - 10) / 100 : 0;
      const scale = (a.rank === 'boss' ? 1.14 : a.rank === 'elite' ? 1.06 : 1) * (1 + vary); return { id, scale, tall: scale * CAST[id].tall + CAST[id].fly, dye: ref === 'me' ? dress.now().dye : a.look || isLead(a.name) ? null : dyeOf(a.name), near: n ? ((n >> 9) % 9) / 100 : 0 };
    },
    render({ V, figures, sky, dim, shake, still, look }) {
      if (codex.on || flight?.on || abode?.on || relics?.on || rites?.on) return; // 畫布借給圖鑑或立體舞台了
      const feet = off.y + V.h * 0.885;
      painter.size(box.w, box.h, V.dpr, feet, room.focus);
      const now = performance.now(), dt = Math.min(60, now - (before || now)); before = now; const g = stride(), figs = []; if (!still) motion.tick(dt);
      for (const f of figures) figs.push(...motion.pose({ ...f, x: f.x + off.x + shake[0], y: f.y + off.y + shake[1] + (f.near || 0) * f.size, order: f.order + (f.near || 0) * 8, flash: Math.max((f.flash || 0) * 0.42, f.ref === 'me' ? dress.glow(now) * 0.9 : 0), walk: !!g && f.ref === 'me' }, still ? 0 : dt));
      motion.forget(new Set(figures.map((f) => f.ref)));
      painter.render({ id: room.art, mirror: room.mirror, tint: room.tint, shichen: sky?.shichen ?? 6, weather: sky?.weather, indoor: room.indoor, look, dim, still, figures: figs.sort((p, q) => p.order - q.order).slice(-26), now, slide: g && g.dx ? g : null, spells: casting(dt, shake) });
    },
    // 頭像：宣紙底，裁自待機圖
    face(c, a, ref, px) {
      const id = who(a, ref), img = id && dyed(a, ref, id); if (!img) { if (id) painter.warm(id); return false; }
      const n = Math.round(px * Math.min(2, devicePixelRatio || 1)), key = `${id}|${ref === 'me' ? dress.now().dye || '' : ''}|${n}`; if (c.dataset.art === key) return true;
      c.dataset.art = key; delete c.dataset.k; c.width = c.height = n; const x = c.getContext('2d'), [fx, fy, fs] = CAST[id].face, H = img.height, s = fs * H;
      const g = x.createRadialGradient(n * 0.5, n * 0.4, 0, n * 0.5, n * 0.5, n * 0.75); g.addColorStop(0, '#e6e4db'); g.addColorStop(1, '#9fa3a2'); x.fillStyle = g; x.fillRect(0, 0, n, n);
      x.imageSmoothingQuality = 'high'; x.drawImage(img, fx * H - s / 2, fy * H - s / 2, s, s, 0, 0, n, n); return true;
    },
    // 立繪：整張人物放在所在場景前
    card(a, ref) {
      const id = who(a, ref); let img = id && dyed(a, ref, id); if (!id || (!img && gave)) return false; if (!img) painter.warm(id);
      const d = document.createElement('dialog'), c = document.createElement('canvas'), h = document.createElement('h2'), s = document.createElement('p'), b = document.createElement('button'), back = painter.sceneImage(room?.art || 'yard');
      d.className = 'paint-card'; h.textContent = a.name || '你'; s.textContent = [a.title, a.level ? `Lv${a.level}` : ''].filter(Boolean).join('　'); b.type = 'button'; b.textContent = '關閉'; b.onclick = () => d.close();
      c.width = 720; c.height = 960; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${h.textContent}的立繪`); const x = c.getContext('2d'); x.fillStyle = '#dcdbd3'; x.fillRect(0, 0, 720, 960);
      if (back) { x.globalAlpha = 0.42; const k = 960 / back.height * 1.25; x.drawImage(back, 360 - back.width * k * 0.52, -60, back.width * k, back.height * k); x.globalAlpha = 1; }
      const paint = () => { img = dyed(a, ref, id); if (!img) { if (d.isConnected) setTimeout(paint, 200); return; } const k = Math.min(880 / img.height, 680 / img.width); x.imageSmoothingQuality = 'high'; x.drawImage(img, 360 - img.width * k / 2, 930 - img.height * k, img.width * k, img.height * k); };
      d.append(c, h, s, b); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); paint(); return true;
    },
    // 出手的特效：在刀光該出現的那一刻播一次。回傳 true 表示不必再畫程式刀光
    cut(c, dir, x, y, size) {
      if (wants(c) || (melee(c) && painter.magic.ready)) return painter.magic.ready; // 御劍與術法由 casting() 畫；圖還沒到就先用原本的演出
      const by = castOf(c.e.from === 'me' ? {} : stage.battle.foes.find((f) => f.ref === c.e.from) || stage.view.actors.find((a) => a.ref === c.e.from) || {}, c.e.from), kind = KIND[c.arm] || KIND[CAST[by]?.arm];
      if (!painter.stat.fx || kind === 'spell') return false;
      if (c.t > c.len * 0.26 && !c.fired) {
        c.fired = true; const stab = /thrust|pierce|sting|finger/.test(c.move || '');
        const name = kind === 'spear' ? (c.e.big ? 'heavy' : 'stab') : kind === 'sword' ? (c.e.big ? 'heavy' : stab ? 'stab' : 'slash') : kind === 'claw' ? 'claw' : null, px = x(c.e.to) - dir * size * (kind === 'claw' ? 0.12 : c.e.big ? 0.45 : stab ? 0.70 : 0.55);
        if (name) painter.play(name, px + off.x, y(c.e.to) - size * (kind === 'claw' ? 0.40 : 0.50) + off.y, size, { dir, rot: /rise|uppercut/.test(c.move || '') ? 0.9 : /chop|smash/.test(c.move || '') ? -0.7 : 0, scale: c.e.ally ? 0.7 : 1, color: tint[kind] || tint.sword, glow: c.e.big ? 1.2 : c.e.ally ? 0.4 : 0.7 });
      }
      return true;
    },
    // 打中、架住的那一刻
    land(c, x, y, size, dir) {
      if (painter.magic.ready) {
        const B = stage.battle, P = aimOf(c, B), hit = c.e.result === 'hit'; spells.land(c, P);
        const hand = melee(c), own = wants(c) || hand, shake = !stage.settings || stage.settings.shake; if (hit && own) painter.flare(P.to[0], P.to[1] - size * 0.5, (c.e.big ? 1.1 : c.e.ally ? 0.3 : 0.6) * (hand && !c.e.el ? 0.6 : 1), c.color);
        if (own) { if (shake && c.e.result !== 'dodge') painter.kick(P.to[0], P.to[1] - size * 0.5, !hit ? (hand ? 0.4 : 0) : c.e.big ? 1.5 : c.e.ally ? 0.22 : 0.55); return true; }
      } else if (wants(c)) return false;
      if (!painter.stat.fx) return false;
      const e = c.e, at = [x + off.x - dir * size * 0.10, y + off.y - size * 0.50];
      if (e.result === 'hit') { painter.play('hit', ...at, size, { dir, scale: e.big || e.crit ? 1.35 : e.ally ? 0.7 : 1, color: tint[c.arm === 'sword' ? 'sword' : 'claw'], glow: e.big ? 1 : 0.5 }); if (!stage.settings || stage.settings.shake) painter.kick(...at, e.big ? 1.5 : e.ally ? 0.25 : 0.6); }
      else if (e.result === 'parry') { painter.play('parry', ...at, size, { dir, glow: 0.8, color: [1, 0.85, 0.5] }); painter.kick(...at, 0.4); }
      return true;
    },
  };
  // 目前這間房備妥後，趁空檔一張一張抓隔壁幾間房的場景，走過去時就不必等。全部 60 張約 30 MB，不整包抓
  const fetchNear = () => { if (!navigator.connection?.saveData) (window.requestIdleCallback || setTimeout)(() => near.find((s) => painter.preload(s))); };
  painter.onReady = () => { stage.avatar(); if (!layer.on) stage.syncArt(); if (layer.on) fetchNear(); };
  stage.usePainter(layer);
  // 場景以外的人物（頭像、立繪、首領登場、儀式）一律用原畫；圖沒到先留白
  stage.setSkin((ctx, a, { x, y, size, dir = 1, alpha = 1, rot = 0, pose, shadow = true, bust = false, fit = null }) => {
    const id = who(a, a.kind === 'player' ? 'me' : a.ref || '@'); if (!id) return false;
    const img = dyed(a, a.kind === 'player' ? 'me' : a.ref, id); if (!img) { painter.warm(id); return gave ? false : 'wait'; }
    if (fit && img.width / img.height > 0.85) {                            // 首領登場：寬的（獸、巨物）整隻放進畫面
      const k = Math.min(fit.w / img.width, fit.h / img.height); ctx.save(); ctx.globalAlpha *= alpha; ctx.imageSmoothingQuality = 'high'; ctx.translate(fit.x, fit.y); ctx.scale(dir * k, k); ctx.drawImage(img, -img.width / 2, -img.height / 2); ctx.restore(); return true;
    }
    const c = CAST[id], H = size * (bust ? 1 : c.tall), W = H * img.width / img.height; // 半身像不看身高，頭一律對齊
    if (shadow) { ctx.save(); ctx.globalAlpha *= 0.32 * alpha; ctx.fillStyle = '#04060b'; ctx.beginPath(); ctx.ellipse(x, y + 1, W * 0.34, size * 0.035, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.globalAlpha *= alpha; ctx.imageSmoothingQuality = 'high'; ctx.translate(x, y - ((pose?.hop || 0) + c.fly) * size); ctx.rotate(rot); ctx.scale(dir, 1); ctx.drawImage(img, -c.poses.idle.foot * W, -H, W, H); ctx.restore(); return true;
  });
  stage.avatar();
  // 圖鑑：借用同一塊畫布。入口在登入頁與遊戲的工具列
  let wasHidden = true;
  const codex = createCodex({ self: () => stage.view.me, painter, still: stage.settings?.still, base, borrow: () => { wasHidden = canvas.hidden; canvas.hidden = false; return canvas; }, giveBack: () => { column.prepend(canvas); canvas.hidden = wasHidden; measure(); stage.syncArt(); } });
  const entry = (id, cls, text = '首領圖鑑') => { const b = Object.assign(document.createElement('button'), { type: 'button', id, className: cls, textContent: text }); b.addEventListener('click', () => codex.open()); return b; };
  document.querySelector('.hero-cta')?.append(entry('codex-login', 'hero-link')); document.getElementById('font-face')?.after(entry('codex-game', '', '圖鑑'));
  if (location.hash === '#codex') codex.open();
  // 御劍雲海：地圖分頁多一顆「御劍」，總覽的立體版
  flight = createFlight({ painter, client: window.FANREN_CLIENT, gfx: G, base, borrow: () => { wasHidden = canvas.hidden; canvas.hidden = false; return canvas; }, giveBack: () => { column.prepend(canvas); canvas.hidden = wasHidden; measure(); stage.syncArt(); stage.setMe({}); } });
  { const b = Object.assign(document.createElement('button'), { type: 'button', id: 'map-fly', textContent: '御劍', title: '在雲海上飛行，飛到島上前往' }); b.addEventListener('click', () => flight.open()); document.querySelector('.map-tools')?.prepend(b); }
  // 洞府：洞府分頁多一顆「走進洞府」；登入頁可以先逛三階樣品
  abode = createAbode({ painter, client: window.FANREN_CLIENT, gfx: G, base, borrow: () => { wasHidden = canvas.hidden; canvas.hidden = false; return canvas; }, giveBack: () => { column.prepend(canvas); canvas.hidden = wasHidden; measure(); stage.syncArt(); stage.setMe({}); } });
  { const b = Object.assign(document.createElement('button'), { type: 'button', id: 'dress-login', className: 'hero-link', textContent: '主角衣裝' }); b.addEventListener('click', () => codex.open('dress-xuan')); document.getElementById('codex-login')?.after(b); }
  { const b = Object.assign(document.createElement('button'), { type: 'button', id: 'abode-login', className: 'hero-link', textContent: '洞府樣品' }); b.addEventListener('click', () => abode.open({ demo: 1 })); document.getElementById('codex-login')?.after(b); }
  if (location.hash === '#abode') abode.open({ demo: 3 });
  { const box = document.getElementById('tp-cave'), door = () => { // 分頁每次重畫都會清掉，所以補掛
    const own = abode.live?.established, at = box?.querySelector('.shop-mode'), mine = box?.querySelector('.shop-mode button')?.classList.contains('on'), have = box?.querySelector('#cave-3d'); if (!at || !mine) return; if (have) { if (have.dataset.own === String(!!own)) return; have.remove(); }
    const b = Object.assign(document.createElement('button'), { type: 'button', id: 'cave-3d', className: 'cave-3d', innerHTML: own ? '<b>走進洞府</b><small>立體全景，點房間就能操作</small>' : '<b>先逛樣品洞府</b><small>三階各一座，看看擴建後的模樣</small>' }); b.dataset.own = String(!!own); b.addEventListener('click', () => abode.open(own ? {} : { demo: 1 })); at.after(b); }; if (box) { door(); new MutationObserver(door).observe(box, { childList: true, subtree: true }); } }
  // 法寶閣：細看換成立體模型；登入頁可以看全部樣品與四種儀式
  const lendCanvas = { borrow: () => { wasHidden = canvas.hidden; canvas.hidden = false; return canvas; }, giveBack: () => { column.prepend(canvas); canvas.hidden = wasHidden; measure(); stage.syncArt(); stage.setMe({}); } };
  // 儀式：原畫立體版。素材登入後趁空檔先備好；圖鑑或舞台開著時先收起，儀式才看得到
  rites = createRites({ painter, gfx: G, base, ...lendCanvas, clear: () => { codex.close(); flight.shut(); abode.shut(); relics.shut(); } }); G.setRite?.(rites.make);
  window.FANREN_CLIENT.onData((() => { let once = false; return () => { if (once || navigator.connection?.saveData) return; once = true; setTimeout(() => (window.requestIdleCallback || setTimeout)(() => rites.warm({ kind: 'breakthrough' }).then(() => rites.warm({ kind: 'ascend', plane: 'lingjie' })).then(() => rites.warm({ kind: 'ascend', plane: 'xianjie' })).catch(() => {})), 9000); }; })());
  relics = createRelics({ painter, client: window.FANREN_CLIENT, gfx: G, base, warm: (d) => rites.warm(d), ...lendCanvas }); G.setTreasureView?.((it) => { relics.open(it); return true; });
  { const b = Object.assign(document.createElement('button'), { type: 'button', id: 'relics-login', className: 'hero-link', textContent: '法寶與儀式' }); b.addEventListener('click', () => relics.open(null, { sample: true })); document.getElementById('abode-login')?.after(b); }
  if (location.hash === '#relics') relics.open(null, { sample: true });
  window.FANREN_ART = { dress, layer, painter, codex, spells, flight, abode, relics, rites };
}
startTitle({ base, still: stage?.settings?.still });
if (window.FANREN_GFX?.setItemSkin) startItems({ base, gfx: window.FANREN_GFX }).then(async (it) => { window.FANREN_ITEMS = it; it.panels = await startPanels({ base, items: it }); }).catch((e) => console.warn('[online] 物品原畫沒有載入，沿用原本圖示', e.message)); // 與場景繪圖層無關，沒有 WebGL 也能用
if (window.FANREN_GFX?.setMapArt) startMap({ base, gfx: window.FANREN_GFX, me: () => castOf({ female: stage?.view.me?.female }, 'me') }).then((m) => { window.FANREN_MAP = m; }).catch((e) => console.warn('[online] 地圖原畫沒有載入，沿用向量外觀', e.message));
start().catch((e) => { console.error('[online] 原畫層無法啟動，沿用原本畫面', e); document.querySelector('.paint-canvas')?.remove(); window.FANREN_PAINTED = null; stage?.avatar(); });
