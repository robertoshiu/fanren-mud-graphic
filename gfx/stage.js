// 舞台：場景橫幅與戰鬥舞台共用同一塊畫布。名牌、血條、出口用 DOM 疊上，點擊等同點文字中的同一個連結。
import { clamp, ease, el, lerp, rgba, rng } from './util.js';
import { ELEMENTS, GOLD } from './palette.js';
import { drawFigure, figureColors, POSES, RANK_SCALE, setSkin } from './figures.js';
import { GROUND, MARGIN, paintLandscape, PARALLAX } from './landscape.js';
import { createSparks, createWeather } from './particles.js';
import { createBattle, topOf } from './battle.js';
import { armOf } from './moves.js';
import { createAmbience } from './ambience.js';
import { createLights } from './lights.js';
import { auraOf, createBossIntro, drawAura } from './boss.js';
import { createCards } from './card.js';
import { newBudget, spritesReady } from './finish.js';
import { paintPortrait } from './portrait.js';
import { outfitOf, tierOf } from './wardrobe.js';
import { LOOK_WASH } from './looks.js';

const DIR_CN = { north: '北', south: '南', east: '東', west: '西', northeast: '東北', northwest: '西北', southeast: '東南', southwest: '西南', up: '上', down: '下', enter: '進', out: '出' };
const EDGE = { west: 'l', northwest: 'l', southwest: 'l', east: 'r', northeast: 'r', southeast: 'r' };
// 人物站位：主角在左中，其餘依序由近到遠
const SPOTS = [0.62, 0.75, 0.2, 0.87, 0.5];
const NARROW = [0.42, 0.585, 0.75]; // 右緣留給出口按鈕
const NARROW_EXITS = [0.45, 0.62]; // 右上角有兩個以上的出口按鈕時再讓一格
const TINY = [0.47, 0.68]; // 寬度不足 360 或只剩窄帶
const WASH = { player: '#6FB4E8', puppet: '#A98BB8', partner: '#F2A3B5', sim: '#8FD9C8' };
const FADE_MS = 480;
const WALK_MS = 640; // 往東西南北走時，鏡頭跟著平移的時間
const STEP = { east: [1, 0], west: [-1, 0], north: [0, -1], south: [0, 1], northeast: [1, 0], southeast: [1, 0], northwest: [-1, 0], southwest: [-1, 0], up: [0, -1], down: [0, 1] };
const PLANES = { renjie: '人界', lingjie: '靈界', xianjie: '仙界' };

const hashWash = (a) => {
  if (LOOK_WASH[a.look]) return LOOK_WASH[a.look];
  if (a.rank === 'boss') return auraOf(a);
  if (a.hostile) return '#D98A6A';
  if (WASH[a.kind]) return WASH[a.kind];
  const list = Object.values(ELEMENTS);
  let h = 0;
  for (const c of String(a.name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[h % list.length];
};

export function createStage({ client, settings, sound = null }) {
  const canvas = el('canvas', { class: 'gfx-canvas', 'aria-hidden': 'true' });
  const labels = el('div', { class: 'gfx-labels' });
  const exitsEl = el('div', { class: 'gfx-exits' });
  const bars = el('div', { class: 'gfx-bars', 'aria-hidden': 'true' });
  const title = el('div', { class: 'gfx-title', 'aria-hidden': 'true' });
  const fold = el('button', { type: 'button', class: 'gfx-fold', 'aria-expanded': 'true', 'aria-label': '收合場景' }, '收合');
  const root = el('section', { class: 'gfx-stage', 'aria-label': '場景' }, canvas, title, exitsEl, labels, bars, fold);
  const ctx = canvas.getContext('2d');
  const weather = createWeather();
  const ambience = createAmbience();
  const lights = createLights();
  const intro = createBossIntro();
  const sparks = createSparks(() => (settings.level === 'rich' ? 600 : settings.lite ? 60 : 120));
  const battle = createBattle({ settings, sparks });

  const V = {
    w: 0, h: 0, dpr: 1, room: null, scene: null, sky: null, actors: [], me: null, land: null, old: null, fade: 1,
    art: null, px: 0, tx: 0, raf: 0, last: 0, t: 0, dirty: true, acc: 0, stats: { frames: 0, ms: 0, worst: 0 },
  };

  // ---------- 版面 ----------
  const visible = () => settings.level !== 'text' && settings.get('open') && V.w > 0 && V.h > 30;
  function measure() {
    const r = root.getBoundingClientRect();
    const on = settings.level !== 'text' && settings.get('open');
    const w = on ? Math.round(r.width) : 0, h = on ? Math.round(canvas.parentElement.clientHeight) : 0;
    const dpr = Math.min(settings.level === 'rich' ? 2 : settings.lite ? 1 : 1.5, window.devicePixelRatio || 1);
    if (w === V.w && h === V.h && dpr === V.dpr) return;
    Object.assign(V, { w, h, dpr });
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    repaint(false);
  }
  const groundY = () => V.h * (GROUND + 0.085);
  const figure = () => (battle.on ? clamp(V.h * (narrow() ? 0.5 : 0.52), 34, 250) : clamp(V.h * (narrow() ? 0.52 : 0.56), 34, 230));
  const narrow = () => V.w < 560;

  // ---------- 場景 ----------
  // 把目前畫面留成一張底，換景時用來過場。walk 時主角不拍進去，另外畫成一路走著
  function snapshot(walk) {
    V.slide = null;
    if (V.art?.on) { if (walk) V.art.leave(walk); if (walk) for (const d of [60, 240, 420]) setTimeout(() => sound?.play('step'), d); return; } // 原畫場景自己平移或溶接
    if (!V.land || settings.still || !visible()) return;
    if (walk) { V.noMe = true; draw(); V.noMe = false; }
    const c = document.createElement('canvas');
    c.width = canvas.width; c.height = canvas.height;
    c.getContext('2d').drawImage(canvas, 0, 0);
    V.old = c; V.fade = 0; V.slide = walk;
    if (walk) for (const d of [60, 240, 420]) setTimeout(() => sound?.play('step'), d);
    if (walk) { root.classList.add('walking'); setTimeout(() => root.classList.remove('walking'), WALK_MS * 0.75); }
  }
  function repaint(transition) {
    if (!visible() || !V.scene) return;
    if (transition === true) snapshot(null);
    V.land = paintLandscape({ w: V.w, h: V.h, dpr: V.dpr, scene: V.scene, sky: V.sky });
    // 只有華麗畫質有視差；其餘把三層背景合成一張，每格少畫兩張全幅圖
    if (settings.level !== 'rich') {
      const [base, ...rest] = V.land.layers.splice(0, 3);
      const x = base.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0);
      for (const c of rest) x.drawImage(c, 0, 0);
      V.land.layers.unshift(base, null, null);
    }
    weather.setup(V.w, V.h, V.sky, V.scene, settings.still ? 0 : settings.level === 'rich' ? 3 : settings.lite ? 0.5 : 1);
    ambience.setup({ w: V.w, h: V.h, gy: V.h * GROUND, scene: V.scene, sky: V.sky, P: V.land.P, scale: settings.still ? 0 : settings.lite ? 0.5 : 1 });
    lights.setup({ raw: V.land.lights, w: V.w, h: V.h, night: V.land.P.night, sun: ambience.sun });
    sound?.scene(V.scene, V.sky);
    layout();
    wake();
  }

  const centreExits = () => (V.room?.exits || []).filter((d) => !EDGE[d]).length;
  const spots = () => {
    if (!narrow()) return SPOTS;
    if (V.w < 360 || V.h < 100) return TINY;
    return centreExits() > 1 ? NARROW_EXITS : NARROW;
  };
  // 站位：線上版的妖獸體寬不一，寬的往外讓，避免遮住旁人
  const spread = () => {
    const xs = spots().map((k) => k * V.w), n = Math.min(xs.length, V.actors.length), fs = figure(), half = V.actors.slice(0, n).map((a) => (V.art.width?.(a) || 0.4) * fs * 0.40), me = meX();
    for (const s of [1, -1]) {
      const list = [...Array(n).keys()].filter((i) => (xs[i] - me) * s > 0).sort((a, b) => (xs[a] - xs[b]) * s); let edge = me + s * fs * 0.17;
      for (const i of list) { const lo = edge + s * half[i]; if ((lo - xs[i]) * s > 0) xs[i] = lo; edge = xs[i] + s * half[i]; }
      const over = s > 0 ? edge - (V.w - 8) : 8 - edge; if (over > 0 && list.length) list.forEach((i, k) => { xs[i] -= s * over * (k + 1) / list.length; }); // 放不下就一起往內擠
    }
    return xs;
  };
  const spotX = (i) => (V.art?.on ? spread()[i] : spots()[i] * V.w);
  const meX = () => V.w * (battle.on ? (narrow() ? 0.31 : 0.345) : narrow() ? 0.24 : 0.36);
  // 傀儡與道侶在戰鬥中站在主角身後
  // 站位有限時，由最近出手的同伴輪番上場（換下最久沒動的那位）
  const companions = () => V.actors.filter((a) => a.kind === 'puppet' || a.kind === 'partner');
  let line = [];
  let lined = null; // 站位每格會問很多次，名單或上場順序沒變就沿用
  const allies = () => {
    if (lined && lined.of === V.actors && lined.slim === narrow()) return lined.list;
    const all = companions(), max = narrow() ? 1 : 4;
    line = line.filter((r) => all.some((a) => a.ref === r)).slice(0, max);
    for (const a of all) if (line.length < max && !line.includes(a.ref)) line.push(a.ref);
    lined = { of: V.actors, slim: narrow(), list: line.map((r) => all.find((a) => a.ref === r)) };
    return lined.list;
  };
  function callUp(ref) {
    if (!companions().some((a) => a.ref === ref) || allies().some((a) => a.ref === ref)) return;
    const idle = line.reduce((m, r) => (battle.unit(r).poseT > battle.unit(m).poseT ? r : m), line[0]);
    line[line.indexOf(idle)] = ref;
    lined = null; newFrame();
    battle.unit(ref).enter = 0;
    battle.floats = battle.floats.filter((f) => !(f.centre && f.ref === idle));
  }

  // 敵人站右、己方站左，各分前後兩排錯開：[x（占寬）, 0 前排／1 後排]
  const ALLY_SPOTS = [[0.232, 1], [0.145, 0], [0.075, 1], [0.03, 0]];
  const FOE_SPOTS = [[[0.67, 0]], [[0.655, 0], [0.835, 1]], [[0.64, 0], [0.785, 1], [0.905, 0]], [[0.63, 0], [0.745, 1], [0.85, 0], [0.94, 1]], [[0.62, 0], [0.72, 1], [0.81, 0], [0.89, 1], [0.96, 0]]];
  const FOE_SLIM = [[[0.72, 0]], [[0.69, 0], [0.9, 1]], [[0.65, 0], [0.8, 1], [0.94, 0]]];
  const BACK = 0.86; // 後排縮小的比例
  // 主角正在打的對手站到最前面
  let order = [];
  let cast = null; // 本格的敵人名單與站位；每格開始時清空，格內只算一次
  const spots1 = new Map();
  const newFrame = () => { cast = null; spots1.clear(); };
  const foesNow = () => (cast ||= lineUp());
  const lineUp = () => {
    const list = battle.foes.filter((f) => f.hostile !== false);
    order = order.filter((r) => list.some((f) => f.ref === r));
    for (const f of list) if (!order.includes(f.ref)) order.push(f.ref);
    const alive = (r) => !(battle.unit(r).falling >= 1);
    const first = battle.focus && order.includes(battle.focus) && alive(battle.focus) ? battle.focus : order.find(alive);
    if (first && order[0] !== first) order = [first, ...order.filter((r) => r !== first)];
    return order.map((r) => list.find((f) => f.ref === r));
  };
  function spotOf(ref) {
    let s = spots1.get(ref);
    if (!s) spots1.set(ref, (s = findSpot(ref)));
    return s;
  }
  function findSpot(ref) {
    if (ref === 'me') return [meX() / V.w, 0];
    const foes = foesNow(), i = foes.findIndex((f) => f.ref === ref);
    if (i < 0) { const k = Math.max(0, allies().findIndex((a) => a.ref === ref)); return narrow() ? [0.1, 1] : ALLY_SPOTS[k] || ALLY_SPOTS[3]; }
    const table = narrow() ? FOE_SLIM : FOE_SPOTS, row = table[Math.min(table.length, foes.length) - 1];
    return row[Math.min(i, row.length - 1)];
  }
  // 換位時滑過去，不瞬移
  function battleX(ref) {
    const u = battle.unit(ref), to = spotOf(ref)[0];
    if (u.spot == null || u.spotW !== V.w) { u.spot = to; u.spotW = V.w; }
    return u.spot * V.w;
  }
  const battleY = (ref) => groundY() - (battle.on && spotOf(ref)[1] ? V.h * 0.05 : 0);

  // ---------- DOM 疊層 ----------
  const tall1 = (a, ref) => (V.art?.on && V.art.figure(a, ref)?.tall) || topOf(a); // 頭頂高度（以成人為 1）
  function link(a, cls, ...kids) {
    const b = el('button', { type: 'button', class: cls, 'data-cmd': a.cmd, 'data-kind': a.kind === 'puppet' || a.kind === 'partner' ? 'npc' : a.kind }, ...kids);
    b.addEventListener('click', () => client.activate(b));
    return b;
  }
  function layout() {
    if (!visible()) return;
    title.textContent = V.room?.name || '';
    title.hidden = battle.on; // 戰鬥時把頂端讓給血條；地名在右側面板與文字裡都有
    labels.hidden = battle.on;
    bars.hidden = !battle.on;
    exitsEl.hidden = battle.on;
    if (!battle.on) {
      const size = figure();
      const max = spots().length;
      const shown = V.actors.slice(0, max);
      labels.replaceChildren(...shown.map((a, i) => {
        const b = link(a, `gfx-actor${a.hostile ? ' foe' : ''}`, el('span', { class: 'nm' }, a.name), a.level ? el('span', { class: 'lv' }, `Lv${a.level}`) : '');
        b.dataset.ref = a.ref;
        const top = tall1(a, a.ref), H = size * top + 26;
        b.style.left = `${spotX(i)}px`; b.style.top = `${groundY() - size * top - 24}px`; b.style.height = `${Math.max(44, H)}px`;
        b.setAttribute('aria-label', `${a.name}${a.level ? `，${a.level} 級` : ''}${a.hostile ? '，敵對' : ''}`);
        return b;
      }), V.actors.length > max ? el('span', { class: 'gfx-extra' }, `＋${V.actors.length - max}`) : '', meTag(size));
      const groups = { l: [], r: [], c: [] };
      for (const d of V.room?.exits || []) groups[EDGE[d] || 'c'].push(d);
      exitsEl.replaceChildren(...Object.entries(groups).map(([k, ds]) => el('div', { class: `ex ex-${k}` }, ds.map((d) => {
        const lv = V.room.danger?.[d];
        const b = el('button', { type: 'button', class: `gfx-exit ${lv || ''}`, 'aria-label': `往${DIR_CN[d] || d}${lv === 'deadly' ? '，非常危險' : lv === 'risky' ? '，有危險' : ''}` }, DIR_CN[d] || d);
        b.addEventListener('click', () => client.send(d));
        return b;
      }))));
    } else drawBars();
  }
  function meTag(size) {
    const n = el('span', { class: 'gfx-me' }, '你');
    n.style.left = `${meX()}px`; n.style.top = `${groundY() - size * tall1(player(), 'me') - 20}px`;
    return n;
  }
  // 有原畫的人用原畫頭像
  const portrait = (c, a, ref, px) => { if (!V.art?.face?.(c, a, ref, px)) paintPortrait(c, a, ref === 'me' ? WASH.player : hashWash(a), px); };
  const barEls = new Map();
  function drawBars() {
    // 只列主角與正在打的對手；其他敵人的血量畫在各自腳下
    const list = [{ ref: 'me', name: V.me?.name || '你', side: 'l' }, ...foesNow().slice(0, 1).map((f) => ({ ...f, side: 'r' }))];
    const keep = new Set(list.map((x) => x.ref));
    for (const [k, n] of barEls) if (!keep.has(k)) { n.root.remove(); barEls.delete(k); }
    const cols = { l: bars.querySelector('.bl') || bars.appendChild(el('div', { class: 'bl' })), r: bars.querySelector('.br') || bars.appendChild(el('div', { class: 'br' })) };
    for (const x of list) {
      let n = barEls.get(x.ref);
      if (!n) {
        n = { fill: el('i'), pct: el('b') };
        n.name = el('span', { class: 'bn' }, x.name);
        n.root = el('div', { class: `gfx-bar ${x.side}${x.rank ? ` ${x.rank}` : ''}` }, n.name, el('span', { class: 'bt' }, n.fill), n.pct, n.face = el('canvas', { class: 'face' }));
        cols[x.side].append(n.root);
        barEls.set(x.ref, n);
      }
      portrait(n.face, x.ref === 'me' ? player() : x, x.ref, narrow() ? 30 : 44);
      const hp = x.ref === 'me' && V.me ? Math.min(100, Math.round((V.me.hp / Math.max(1, V.me.maxHp)) * 100)) : battle.unit(x.ref).shown;
      n.fill.style.transform = `scaleX(${clamp(hp / 100, 0, 1).toFixed(3)})`;
      const t = `${Math.round(hp)}%`;
      if (n.pct.textContent !== t) n.pct.textContent = t;
      const label = x.charging ? `${x.name}・蓄勢：${x.charging}` : x.name;
      if (n.name.textContent !== label) n.name.textContent = label;
      n.root.classList.toggle('boss', x.rank === 'boss'); n.root.classList.toggle('rage', x.rank === 'boss' && hp < 30);
    }
  }

  // ---------- 逐格 ----------
  // 平時就帶著兵器的人：守衛、劫修、修士與魔修；掌櫃、書吏、老者不帶
  const carried = (a) => (a.shape === 'human' && !a.look && a.arm && ['guard', 'robber', 'youth', 'daoist', 'demon'].includes(outfitOf(a).role) ? armOf(a.arm) : null);
  function drawActor(a, ref, x, o = {}) {
    if (V.art?.on) {
      const cel = V.art.figure(a, ref);
      if (o.shadow === false && cel) return; // 閃身殘影由原畫層自己處理
      if (cel) { cels.push({ ...cel, ref, u: battle.on ? battle.unit(ref) : null, fighting: battle.on, beast: a.shape !== 'human' && !a.look, x, y: battle.on ? battleY(ref) : groundY(), size: (o.size ? Math.min(o.size, figure()) : figure()) * cel.scale, dir: o.dir || 1, alpha: o.enter ?? 1, flash: o.flash, order: cels.length * 0.2, aura: battle.on && a.rank === 'boss' && !settings.lite ? auraOf(a) : null }); return; }
    }
    const wash = o.wash || hashWash(a);
    const { lit, shade, spark } = lights.at(battle.on ? battleX(ref) : x);
    drawFigure(ctx, a, { x, y: battle.on ? battleY(ref) : groundY(), size: figure(), shade, colors: figureColors(V.land.P, wash, { hostile: a.hostile, flash: o.flash, lit, spark }), max: battle.on ? (narrow() ? 1.4 : settings.level === 'rich' ? 3 : 2.3) : settings.level === 'rich' ? 4 : 3, t: settings.still ? 0 : V.t, ...o });
  }
  const player = () => ({ shape: 'human', kind: 'player', name: V.me?.name || '你', tier: V.me?.tier || 0, female: V.me?.female, wear: V.me?.wear || null, weapon: V.me?.weapon ?? 'sword', phase: 0 });

  // ---------- 原畫繪圖層（只有線上版會掛上；離線單檔沒有，下面這些都不會執行） ----------
  // art = { layer, on, sync(room, scene), figure(actor, state), render(frame) }；人物有原畫就交給它，沒有就照舊畫在這張畫布上
  function usePainter(art) { V.art = art; syncArt(); battle.cutSkin = art ? (c, dir, x, y, size) => V.art?.on && art.cut(c, dir, x, y, size, V) : null; battle.onLand = art ? (c, x, y, size, dir) => (V.art?.on ? art.land(c, x, y, size, dir) : false) : null; wake(); }
  function syncArt() {
    const a = V.art; if (!a) return;
    let on = false;
    try { on = settings.level !== 'text' && a.sync(V.room, V.scene, V.actors); } catch (e) { console.error('[gfx] 原畫層停用', e); V.art = null; battle.cutSkin = null; a.off?.(); }
    battle.fallMs = on ? a.fallMs : 620; battle.endMs = on ? a.fallMs * 0.9 : 700; battle.overhead = on; // 傷害浮在本人頭上
    if (a.on !== on) { a.on = on; root.classList.toggle('painted', on); document.body.classList.toggle('gfx-painted', on); V.old = V.slide = null; V.fade = 1; measure(); layout(); }
  }
  let cels = []; // 本格要交給原畫層的人物
  function drawArt() {
    const { w, h, dpr } = V;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); cels = [];
    if (battle.on) {
      if (intro.covers) { intro.draw(ctx, w, h, V.land.P); return; }
      if (V.storm > 0) storm(w);
      battle.drawBanner(ctx, w, h);
      const all = [...allies().map((a) => [a, a.ref, 1]), ...foesNow().map((f) => [f, f.ref, -1]), [player(), 'me', 1]], layerOf = ([, ref]) => (battle.stance(ref).striking ? 4 : 0) + (ref === 'me' ? 2 : spotOf(ref)[1] ? 0 : 1);
      all.map((c) => [layerOf(c), c]).sort((p, q) => p[0] - q[0]).forEach(([, c]) => fighter(...c));
    } else {
      const go = V.art.walking(V.t);
      V.actors.slice(0, spots().length).forEach((a, i) => { const x = spotX(i); drawActor({ ...a, phase: i * 1.9, weapon: carried(a) }, a.ref, x + (go ? go.shift * w : 0), { dir: x > meX() ? -1 : 1, enter: go ? go.enter : 1 }); });
      drawActor(player(), 'me', meX(), { wash: WASH.player, dir: go?.dir || 1 });
    }
    const [sx, sy] = battle.on ? battle.shake() : [0, 0];
    V.art.render({ V, figures: cels, sky: V.sky, dim: battle.on ? battle.dim() * 0.7 : 0, shake: [sx, sy], still: settings.still, look: V.px });
    weather.draw(ctx, V.land.P, V.scene);
    if (battle.on) { plates(); battle.draw(ctx, battleX, battleY, figure(), w, h); }
    sparks.draw(ctx);
    if (battle.on) intro.draw(ctx, w, h, V.land.P);
  }

  function draw() {
    const { land, w, h, dpr } = V;
    if (!land) return;
    if (V.art?.on) { drawArt(); return; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (battle.on && intro.covers) { intro.draw(ctx, w, h, land.P); return; }
    const [sx, sy] = battle.shake();
    // 走動過場：舊景往反方向退出，新景從前方推入
    const walking = V.fade < 1 && V.old && V.slide, e = V.fade * V.fade * (3 - 2 * V.fade);
    if (walking) { ctx.save(); ctx.translate(V.slide[0] * (1 - e) * w, V.slide[1] * (1 - e) * h); }
    const layer = (i) => land.layers[i] && ctx.drawImage(land.layers[i], -MARGIN + V.px * PARALLAX[i] * 12 + sx, sy, land.W, h);
    layer(0); layer(1); layer(2);
    if (!battle.on) ambience.drawBack(ctx, V.t);
    lights.flashes = battle.on && !settings.lite ? battle.glows(battleX) : [];
    if (V.sky?.weather === 'thunder' && settings.flash && !V.scene.indoor && V.scene.biome !== 'void' && V.t % 9000 < 130) { ctx.fillStyle = 'rgba(214,226,255,.16)'; ctx.fillRect(0, 0, w, h); }
    if (battle.on) {
      ctx.fillStyle = `rgba(8,12,22,${(0.2 + battle.dim()).toFixed(3)})`; ctx.fillRect(0, 0, w, h);
      if (!settings.lite) lights.draw(ctx, settings.still ? 0 : V.t, groundY());
      if (V.storm > 0) storm(w);
      battle.drawBanner(ctx, w, h);
      // 後排先畫；正在出手的人畫在最上面
      const all = [...allies().map((a) => [a, a.ref, 1]), ...foesNow().map((f) => [f, f.ref, -1]), [player(), 'me', 1]];
      const layerOf = ([, ref]) => (battle.stance(ref).striking ? 4 : 0) + (ref === 'me' ? 2 : spotOf(ref)[1] ? 0 : 1);
      for (const [, c] of all.map((c) => [layerOf(c), c]).sort((p, q) => p[0] - q[0])) fighter(...c);
      battle.drawTrails(ctx);
    } else {
      lights.draw(ctx, settings.still ? 0 : V.t, groundY());
      V.actors.slice(0, spots().length).forEach((a, i) => { const x = spotX(i); drawActor({ ...a, phase: i * 1.9, weapon: carried(a) }, a.ref, x, { dir: x > meX() ? -1 : 1 }); });
      if (!V.noMe && !walking) drawActor(player(), 'me', meX(), { wash: WASH.player });
    }
    weather.draw(ctx, land.P, V.scene);
    if (!battle.on || !narrow()) ambience.drawFront(ctx, V.t);
    layer(3);
    if (battle.on) plates();
    if (battle.on) battle.draw(ctx, battleX, battleY, figure(), w, h);
    sparks.draw(ctx);
    if (battle.on) intro.draw(ctx, w, h, land.P);
    if (walking) {
      ctx.restore();
      const [dx, dy] = V.slide;
      ctx.drawImage(V.old, -dx * e * w, -dy * e * h, w, h);
      // 兩景相接處抹一道霧
      const at = dx ? (dx > 0 ? w * (1 - e) : w * e) : dy > 0 ? h * (1 - e) : h * e, r = dx ? w * 0.16 : h * 0.3;
      const g = dx ? ctx.createLinearGradient(at - r, 0, at + r, 0) : ctx.createLinearGradient(0, at - r, 0, at + r);
      g.addColorStop(0, rgba(land.P.low, 0)); g.addColorStop(0.5, rgba(land.P.low, dx ? 0.75 : 0.95)); g.addColorStop(1, rgba(land.P.low, 0));
      ctx.fillStyle = g; if (dx) ctx.fillRect(at - r, 0, r * 2, h); else ctx.fillRect(0, at - r, w, r * 2);
      const s = Math.sin(V.t * 0.016), q = Math.round(s * 5) / 5;
      drawActor(player(), 'me', meX(), { wash: WASH.player, dir: dx < 0 ? -1 : 1, loop: false, pose: { ...POSES.idle, step: 0.25 + 0.75 * Math.abs(q), lean: 0.14, arm: 0.12 + q * 0.16, off: 0.1 - q * 0.2, hop: Math.abs(s) * 0.02 } });
    } else if (V.fade < 1 && V.old) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1 - ease(V.fade);
      ctx.drawImage(V.old, 0, 0);
      ctx.restore();
    }
  }
  // 高大的首領縮到臉部落在血條下方
  const barsBottom = () => (V.h < 100 ? 26 : 40);
  const fitSize = (a, ref) => Math.min(figure(), (groundY() - barsBottom()) / (0.94 * (RANK_SCALE[a.rank] || 1)))
    * (spotOf(ref)[1] ? BACK : 1) * (a.shape === 'beast' && foesNow().length > 2 ? 0.86 : 1);
  // 腳下名牌：同伴只寫名字，其他敵人再加一條細血條
  const plated = new Map();
  function plates() {
    if (V.h < 130) return;
    const base = groundY(), fs = narrow() ? 10 : 12;
    ctx.save();
    ctx.font = `${fs}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,10,14,.9)';
    const put = (a, x, wide, color, hp) => {
      const key = `${a.name}|${Math.round(wide)}`;
      let fit = plated.get(key);
      if (!fit) {
        let name = String(a.name || '');
        while (name.length > 2 && ctx.measureText(name).width > wide) name = `${name.replace(/…$/, '').slice(0, -1)}…`;
        plated.set(key, (fit = [name, ctx.measureText(name).width / 2 + 4]));
      }
      const [name, half] = fit;
      const y = Math.min(V.h - 5, base + (hp == null ? 17 : 22)), px = clamp(x, half, V.w - half);
      ctx.strokeText(name, px, y); ctx.fillStyle = color; ctx.fillText(name, px, y);
      if (hp == null) return;
      const bw = Math.min(wide, 58), by = y - fs - 4;
      ctx.fillStyle = 'rgba(6,10,14,.85)'; ctx.fillRect(px - bw / 2 - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = '#ff8a63'; ctx.fillRect(px - bw / 2, by, bw * clamp(hp / 100, 0, 1), 3);
    };
    const foes = foesNow();
    foes.slice(1).forEach((f) => { const u = battle.unit(f.ref); if (!(u.dead && u.falling >= 1)) put(f, battleX(f.ref), V.w * (narrow() ? 0.17 : 0.095), '#f3c2ae', u.shown); });
    if (!narrow()) allies().forEach((a) => put(a, battleX(a.ref), V.w * 0.082, '#c9d6e0', null));
    ctx.restore();
  }
  // 雷劫：每 0.6 秒換一道折線，亮度平緩，不閃全畫面
  function storm(w) {
    const n = Math.floor(V.storm / 600), k = Math.min(1, (V.storm % 600) / 380), R = rng(n * 77 + 5), x0 = battleX('me') + (R() - 0.4) * w * 0.34;
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); for (let i = 0; i <= 11; i++) ctx.lineTo(x0 + (R() - 0.5) * 34, (i / 11) * groundY());
    for (const [lw, c, a] of [[13, ELEMENTS.thunder, 0.3], [5, ELEMENTS.thunder, 0.5], [2, '#f7f4ff', 1]]) { ctx.globalAlpha = a * k ** 1.6; ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke(); }
    ctx.restore();
  }
  // 每種主色一張淡光，畫一次重複用
  const halos = new Map();
  function halo(color) {
    let c = halos.get(color);
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, rgba(color, 0.26)); g.addColorStop(1, rgba(color, 0));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    halos.set(color, c);
    return c;
  }
  function fighter(a, ref, dir) {
    const s = battle.stance(ref);
    if (s.gone) return;
    const x = battleX(ref) + s.dx;
    const wash = ref === 'me' ? WASH.player : hashWash(a);
    const alpha = (1 - s.fall * 0.9) * s.enter;
    const u = battle.unit(ref);
    // 手上的兵器跟著這一招走；還沒出過手時用場景資料裡的兵器
    u.arm ??= a.weapon || a.arm ? armOf(a.weapon || a.arm) : null;
    const size = fitSize(a, ref), who = { ...a, phase: u.phase, weapon: u.arm, out: u.arm === 'whip' && battle.cuts.some((c) => c.e.from === ref && c.t > c.len * 0.2) };
    if (s.dodge > 0) drawActor(who, ref, x, { dir, size, pose: s.pose, loop: false, alpha: 0.28 * s.dodge, wash, shadow: false });
    if (!V.art?.on && a.rank === 'boss' && !settings.lite && !settings.still && !u.falling) drawAura(ctx, x, battleY(ref), size * topOf(a), wash, V.t, u.shown < 30);
    // 身後一團淡光，把人物從背景托出來
    if (!settings.lite && !V.art?.on) {
      const gr = size * 0.72;
      ctx.globalAlpha = alpha; ctx.drawImage(halo(wash), x - dir * s.dodge * size * 0.3 - gr, battleY(ref) - size * (0.5 + (s.pose.hop || 0)) - gr, gr * 2, gr * 2); ctx.globalAlpha = 1;
    }
    // 記下兵器尖端走過的路，畫成殘影
    const trace = s.striking && !settings.still && !V.art?.on ? (c, x0, y0, x1, y1) => { const m = c.getTransform(), at = (px, py) => [(m.a * px + m.c * py + m.e) / V.dpr, (m.b * px + m.d * py + m.f) / V.dpr]; const [p0, p1] = [at(x0, y0), at(x1, y1)]; u.trail.push({ t: 0, x0: p0[0], y0: p0[1], x1: p1[0], y1: p1[1] }); } : null;
    drawActor(who, ref, x - dir * s.dodge * size * 0.3 - dir * (1 - s.enter) * 40, { enter: s.enter, dir, size, pose: s.pose, loop: s.steady, alpha: alpha * (1 - s.fade), rot: -dir * s.fall * 1.2, flash: s.flash * 0.5, wash, trace });
  }

  function frame(ts) {
    V.raf = 0;
    if (!visible() || document.hidden) return;
    const dt = Math.min(100, ts - (V.last || ts - 16));
    V.last = ts;
    // 標準畫質下只有氣氛粒子時，降到 30 格省電
    const calm = !battle.on && V.fade >= 1 && Math.abs(V.px - V.tx) < 0.004;
    V.acc += dt;
    if (calm && settings.level !== 'rich' && V.acc < 32 && !V.dirty) { V.raf = requestAnimationFrame(frame); return; }
    const step = V.acc;
    V.acc = 0;
    newFrame(); newBudget(narrow());
    const t0 = performance.now();
    V.t += step;
    if (V.fade < 1 && (V.fade = Math.min(1, V.fade + step / (V.slide ? WALK_MS : FADE_MS))) >= 1) V.old = V.slide = null;
    V.px = lerp(V.px, V.tx, 1 - Math.exp(-step / 120));
    if (!settings.still) weather.step(step, V.w, V.h);
    if (battle.on) for (const ref of ['me', ...allies().map((a) => a.ref), ...foesNow().map((f) => f.ref)]) { const u = battle.unit(ref); if (u.spot != null) u.spot = lerp(u.spot, spotOf(ref)[0], 1 - Math.exp(-step / 130)); }
    battle.ceiling = barsBottom() + 14;
    intro.step(step);
    battle.step(step, battleX, battleY, figure());
    sparks.step(step);
    V.storm = Math.max(0, (V.storm || 0) - step);
    draw();
    if (battle.on) drawBars();
    V.dirty = false;
    const ms = performance.now() - t0;
    V.stats.frames++; V.stats.ms += ms; V.stats.worst = Math.max(V.stats.worst, ms);
    V.onFrame?.(step, ms);
    if (moving() && !V.raf) V.raf = requestAnimationFrame(frame); // onFrame 裡切換畫質時可能已經排好下一格
  }
  spritesReady(() => { if (!moving()) wake(); }); // 畫面靜止時，背景畫好也要換上
  // 沒有任何東西在動就停止重畫
  const moving = () => battle.on || V.storm > 0 || sparks.active || V.fade < 1 || Math.abs(V.px - V.tx) >= 0.004 || V.dirty || (!settings.still && (weather.count() > 0 || ambience.on || settings.level === 'rich' || V.art?.on));
  function wake() {
    V.dirty = true;
    if (!V.raf && visible() && !document.hidden) { V.last = 0; V.raf = requestAnimationFrame(frame); }
  }

  // 側欄名字前的頭像，與場景裡的主角同一身打扮
  const face = el('canvas', { class: 'who-face', 'aria-hidden': 'true' });
    function avatar() { if (V.me?.name) portrait(face, player(), 'me', 58); if (battle.on) drawBars(); }
  // 立繪：點自己的頭像，或場景人物選單裡的「立繪」
  const cards = createCards({ settings });
  const faceBtn = el('button', { type: 'button', class: 'who-btn', 'aria-label': '看自己的立繪', title: '立繪' }, face);
  document.querySelector('.panel.who')?.prepend(faceBtn);
  faceBtn.addEventListener('click', () => V.art?.card?.(player(), 'me') || cards.open({ ...player(), realm: document.querySelector('.panel.who')?.innerText.match(/(練氣|築基|結丹|元嬰|化神|煉虛|合體|大乘|真仙|金仙|太乙|大羅|道祖)[^\s・]*/)?.[0] }, WASH.player));
  const pop = document.getElementById('pop'); let picked = null;
  labels.addEventListener('click', (e) => { const ref = e.target.closest('.gfx-actor')?.dataset.ref; picked = ref ? V.actors.find((x) => x.ref === ref) : null; }, true);
  if (pop) new MutationObserver(() => { const a = picked; if (!a || pop.querySelector('.card-open') || !pop.querySelector('button')) return; const b = el('button', { type: 'button', class: 'card-open' }, '立繪'); b.addEventListener('click', () => { pop.hidden = true; V.art?.card?.(a, a.ref) || cards.open({ ...a, weapon: carried(a) }, hashWash(a)); }); picked = null; (pop.querySelector('.btns') || pop).append(b); }).observe(pop, { childList: true, subtree: true });
  // 進入新地區：題上地名
  const regionEl = el('div', { class: 'gfx-region', 'aria-hidden': 'true' });
  root.append(regionEl);
  let regionT = 0;
  function region(d) {
    if (settings.level === 'text' || battle.on) return;
    clearTimeout(regionT);
    regionEl.replaceChildren(el('small', {}, PLANES[/^w-(\w+?)-/.exec(d.area || '')?.[1]] || ''), el('strong', {}, String(d.zone).replace(/^.*?・/, '')), el('span', {}, d.name || ''));
    sound?.play('region');
    regionEl.classList.remove('on'); void regionEl.offsetWidth; regionEl.classList.add('on');
    regionT = setTimeout(() => regionEl.classList.remove('on'), 3200);
  }
  battle.onAct = callUp;
  V.line = () => allies().map((x) => x.ref);
  battle.guards = (by) => { const a = companions().find((x) => x.ref === by) || allies().find((x) => (by === 'quhun' ? /曲魂/.test(x.name) : x.kind === 'puppet')); return a?.ref; };
  const seen = (ref) => (ref === 'me' ? null : V.actors.find((a) => a.ref === ref) || battle.foes.find((f) => f.ref === ref));
  battle.shapeOf = (ref) => seen(ref)?.shape || 'human';
  battle.headOf = (ref) => { const a = seen(ref); return a ? topOf(a) * (spotOf(ref)[1] ? BACK : 1) + 0.1 : 1.1; };
  // 戰鬥時舞台加高；連續打怪時不要一高一低，結束後過一會兒才收回
  let settle = 0;
  const tall = (on) => { clearTimeout(settle); if (on) root.classList.add('tall'); else settle = setTimeout(() => root.classList.remove('tall'), 7000); };
  // 首領登場：每名首領完整演一次。動畫關閉、減少動態或舞台太小時不演
  function announce() {
    const f = foesNow().find((x) => x.rank === 'boss' && x.hostile !== false);
    if (!f || announced === battle.fightId) return;
    announced = battle.fightId;
    if (settings.get('rite') === 'off' || settings.still || !visible() || V.h < 90 || document.hidden) return;
    const ms = intro.begin(f, hashWash(f));
    if (!ms) return;
    battle.hold = ms;
    root.classList.add('intro'); setTimeout(endIntro, ms + 200);
    sound?.play('boss');
  }
  let announced = null;
  function endIntro() { root.classList.remove('intro'); if (intro.skip()) battle.hold = 0; }
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { if (intro.on) endIntro(); }, { capture: true, passive: true });
  battle.onSound = (kind, o) => { if (!sound || o.ally) return; if (kind === 'swing') sound.swing(o.arm, o.el, o.big, o.beast); else sound.play(kind, o.big); };
  battle.onUpdate = () => { sound?.fight(true); regionEl.classList.remove('on'); newFrame(); root.classList.add('fighting'); tall(true); layout(); announce(); wake(); };
  battle.onEnd = () => { sound?.fight(false); endIntro(); tall(false); order = []; newFrame(); root.classList.remove('fighting'); barEls.forEach((n) => n.root.remove()); barEls.clear(); layout(); wake(); };

  // ---------- 輸入 ----------
  fold.addEventListener('click', () => settings.set('open', !settings.get('open')));
  function applyOpen() {
    const on = settings.get('open') && settings.level !== 'text';
    syncArt();
    root.classList.toggle('closed', !on);
    root.hidden = settings.level === 'text';
    fold.textContent = on ? '收合' : '場景';
    fold.setAttribute('aria-expanded', String(on));
    fold.setAttribute('aria-label', on ? '收合場景' : '展開場景');
    const stick = client.nearBottom();
    measure();
    if (on) { repaint(false); if (battle.on) layout(); }
    if (stick) client.toBottom();
  }
  if (window.matchMedia('(pointer: fine)').matches) {
    root.addEventListener('pointermove', (e) => {
      if (settings.still || (settings.level !== 'rich' && !V.art?.on)) return;
      const r = root.getBoundingClientRect();
      V.tx = clamp(((e.clientX - r.left) / r.width - 0.5) * -2, -1, 1);
      wake();
    });
    root.addEventListener('pointerleave', () => { V.tx = 0; wake(); });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { battle.skip(); wake(); } });
  new ResizeObserver(() => { const stick = client.nearBottom(); measure(); if (stick) client.toBottom(); }).observe(root);
  settings.onChange(() => { applyOpen(); wake(); });

  return {
    root, battle, settings, view: V, setSkin, usePainter, syncArt, avatar,
    applyOpen,
    setRoom(d) {
      const moved = d.scene && d.scene.seed !== V.scene?.seed;
      const from = V.room, dir = d.num ? Object.entries(from?.exitMap || {}).find(([, n]) => n === d.num)?.[0] : null;
      if (moved && !battle.on) snapshot(STEP[dir] || null);
      if (d.zone && d.zone !== from?.zone) region(d);
      V.room = d;
      if (d.scene) { V.scene = d.scene; V.actors = d.scene.actors || []; }
      syncArt();
      if (moved) { if (battle.on) { battle.on = false; battle.fightId = null; battle.onEnd(); } sparks.clear(); repaint('kept'); } else { layout(); wake(); }
    },
    setActors(d) { if (d.seed === V.scene?.seed) { V.actors = d.actors; syncArt(); layout(); wake(); } },
    // 換房後緊接著會送來天象：平移過場進行中就沿用已拍好的底，不要重拍而打斷鏡頭
    setSky(d) { V.sky = d; repaint(V.slide && V.fade < 1 ? 'kept' : true); },
    setVitals(d) { V.me = { ...V.me, name: d.name, hp: d.hp, maxHp: d.maxHp, tier: tierOf(Number(d.power) || 0) }; avatar(); if (battle.on) wake(); },
    setMe(d) { V.me = { ...V.me, ...d }; avatar(); wake(); },
    // 天劫降臨：招式名＋數道落雷，之後就是一場正常的戰鬥
    trial(d) { battle.banner = { text: d.name || '天劫降臨', t: 0, len: 2200, color: ELEMENTS.thunder }; V.storm = 2400; sound?.play('thunder', true); wake(); },
    combat(d) {
      if (settings.lite) for (const e of d.events) if (e.swords > 6) e.swords = 6;
      battle.push(d); if (!visible() || document.hidden) battle.skip();
    },
  };
}
export { GOLD };
