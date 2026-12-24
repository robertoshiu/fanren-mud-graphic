// 舞台：場景橫幅與戰鬥舞台共用同一塊畫布。名牌、血條、出口用 DOM 疊上，點擊等同點文字中的同一個連結。
import { clamp, ease, el, lerp, rng } from './util.js';
import { ELEMENTS, GOLD } from './palette.js';
import { drawFigure, figureColors, POSES, RANK_SCALE } from './figures.js';
import { GROUND, MARGIN, paintLandscape, PARALLAX } from './landscape.js';
import { createSparks, createWeather } from './particles.js';
import { createBattle, topOf } from './battle.js';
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

const hashWash = (a) => {
  if (LOOK_WASH[a.look]) return LOOK_WASH[a.look];
  if (a.hostile) return '#D98A6A';
  if (WASH[a.kind]) return WASH[a.kind];
  const list = Object.values(ELEMENTS);
  let h = 0;
  for (const c of String(a.name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[h % list.length];
};

export function createStage({ client, settings }) {
  const canvas = el('canvas', { class: 'gfx-canvas', 'aria-hidden': 'true' });
  const labels = el('div', { class: 'gfx-labels' });
  const exitsEl = el('div', { class: 'gfx-exits' });
  const bars = el('div', { class: 'gfx-bars', 'aria-hidden': 'true' });
  const title = el('div', { class: 'gfx-title', 'aria-hidden': 'true' });
  const fold = el('button', { type: 'button', class: 'gfx-fold', 'aria-expanded': 'true', 'aria-label': '收合場景' }, '收合');
  const root = el('section', { class: 'gfx-stage', 'aria-label': '場景' }, canvas, title, exitsEl, labels, bars, fold);
  const ctx = canvas.getContext('2d');
  const weather = createWeather();
  const sparks = createSparks(() => (settings.level === 'rich' ? 600 : settings.lite ? 60 : 120));
  const battle = createBattle({ settings, sparks });

  const V = {
    w: 0, h: 0, dpr: 1, room: null, scene: null, sky: null, actors: [], me: null, land: null, old: null, fade: 1,
    px: 0, tx: 0, raf: 0, last: 0, t: 0, dirty: true, acc: 0, stats: { frames: 0, ms: 0, worst: 0 },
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
  const figure = () => clamp(V.h * 0.5, 34, 104);
  const narrow = () => V.w < 560;

  // ---------- 場景 ----------
  function repaint(transition) {
    if (!visible() || !V.scene) return;
    if (transition && V.land && !settings.still) {
      const c = document.createElement('canvas');
      c.width = canvas.width; c.height = canvas.height;
      c.getContext('2d').drawImage(canvas, 0, 0);
      V.old = c; V.fade = 0;
    }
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
    layout();
    wake();
  }

  const centreExits = () => (V.room?.exits || []).filter((d) => !EDGE[d]).length;
  const spots = () => {
    if (!narrow()) return SPOTS;
    if (V.w < 360 || V.h < 100) return TINY;
    return centreExits() > 1 ? NARROW_EXITS : NARROW;
  };
  const spotX = (i) => spots()[i] * V.w;
  const meX = () => V.w * (battle.on ? (narrow() ? 0.26 : 0.29) : narrow() ? 0.24 : 0.36);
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
    lined = null;
    battle.unit(ref).enter = 0;
    battle.floats = battle.floats.filter((f) => !(f.centre && f.ref === idle));
  }

  // 敵人站右、己方站左
  function battleX(ref) {
    if (ref === 'me') return meX();
    const foes = battle.foes.filter((f) => f.hostile !== false);
    const i = Math.max(0, foes.findIndex((f) => f.ref === ref));
    if (foes.findIndex((f) => f.ref === ref) < 0) { const k = Math.max(0, allies().findIndex((a) => a.ref === ref)); return meX() - V.w * (narrow() ? 0.15 : 0.062) * (k + 1); }
    const n = foes.length;
    const mid = narrow() ? 0.73 : n === 1 ? 0.67 : 0.71; // 單獨一名敵人站在血條左側，不被擋住
    return V.w * (mid + (i - (n - 1) / 2) * Math.min(0.13, 0.4 / n));
  }

  // ---------- DOM 疊層 ----------
  function link(a, cls, ...kids) {
    const b = el('button', { type: 'button', class: cls, 'data-cmd': a.cmd, 'data-kind': a.kind === 'puppet' || a.kind === 'partner' ? 'npc' : a.kind }, ...kids);
    b.addEventListener('click', () => client.activate(b));
    return b;
  }
  function layout() {
    if (!visible()) return;
    title.textContent = V.room?.name || '';
    labels.hidden = battle.on;
    bars.hidden = !battle.on;
    exitsEl.hidden = battle.on;
    if (!battle.on) {
      const size = figure();
      const max = spots().length;
      const shown = V.actors.slice(0, max);
      labels.replaceChildren(...shown.map((a, i) => {
        const b = link(a, `gfx-actor${a.hostile ? ' foe' : ''}`, el('span', { class: 'nm' }, a.name), a.level ? el('span', { class: 'lv' }, `Lv${a.level}`) : '');
        const H = size * topOf(a) + 26;
        b.style.left = `${spotX(i)}px`; b.style.top = `${groundY() - size * topOf(a) - 24}px`; b.style.height = `${Math.max(44, H)}px`;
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
    n.style.left = `${meX()}px`; n.style.top = `${groundY() - size - 24}px`;
    return n;
  }
  const barEls = new Map();
  function drawBars() {
    const list = [{ ref: 'me', name: V.me?.name || '你', side: 'l' }, ...battle.foes.filter((f) => f.hostile !== false).map((f) => ({ ...f, side: 'r' }))];
    const keep = new Set(list.map((x) => x.ref));
    for (const [k, n] of barEls) if (!keep.has(k)) { n.root.remove(); barEls.delete(k); }
    const cols = { l: bars.querySelector('.bl') || bars.appendChild(el('div', { class: 'bl' })), r: bars.querySelector('.br') || bars.appendChild(el('div', { class: 'br' })) };
    for (const x of list) {
      let n = barEls.get(x.ref);
      if (!n) {
        n = { fill: el('i'), pct: el('b') };
        n.name = el('span', { class: 'bn' }, x.name);
        n.root = el('div', { class: `gfx-bar ${x.side}${x.rank ? ` ${x.rank}` : ''}` }, n.name, el('span', { class: 'bt' }, n.fill), n.pct);
        cols[x.side].append(n.root);
        barEls.set(x.ref, n);
      }
      const hp = x.ref === 'me' && V.me ? Math.min(100, Math.round((V.me.hp / Math.max(1, V.me.maxHp)) * 100)) : battle.unit(x.ref).shown;
      n.fill.style.transform = `scaleX(${clamp(hp / 100, 0, 1).toFixed(3)})`;
      const t = `${Math.round(hp)}%`;
      if (n.pct.textContent !== t) n.pct.textContent = t;
      const label = x.charging ? `${x.name}・蓄勢：${x.charging}` : x.name;
      if (n.name.textContent !== label) n.name.textContent = label;
    }
  }

  // ---------- 逐格 ----------
  function drawActor(a, ref, x, o = {}) {
    const wash = o.wash || hashWash(a);
    drawFigure(ctx, a, { x, y: groundY(), size: figure(), colors: figureColors(V.land.P, wash, { hostile: a.hostile, flash: o.flash }), t: settings.still ? 0 : V.t, ...o });
  }
  const player = () => ({ shape: 'human', kind: 'player', female: V.me?.female, weapon: V.me?.weapon ?? 'sword', phase: 0 });

  function draw() {
    const { land, w, h, dpr } = V;
    if (!land) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [sx, sy] = battle.shake();
    const layer = (i) => land.layers[i] && ctx.drawImage(land.layers[i], -MARGIN + V.px * PARALLAX[i] * 12 + sx, sy, land.W, h);
    layer(0); layer(1); layer(2);
    if (V.sky?.weather === 'thunder' && settings.flash && !V.scene.indoor && V.scene.biome !== 'void' && V.t % 9000 < 130) { ctx.fillStyle = 'rgba(214,226,255,.16)'; ctx.fillRect(0, 0, w, h); }
    if (battle.on) {
      ctx.fillStyle = `rgba(8,12,22,${(0.2 + battle.dim()).toFixed(3)})`; ctx.fillRect(0, 0, w, h);
      if (V.storm > 0) storm(w);
      for (const a of [...allies()].reverse()) fighter(a, a.ref, 1);
      const list = battle.foes.map((f) => [f, f.ref]).reverse();
      for (const [f, ref] of list) fighter(f, ref, -1);
      fighter(player(), 'me', 1);
    } else {
      V.actors.slice(0, spots().length).forEach((a, i) => { const x = spotX(i); drawActor({ ...a, phase: i * 1.9 }, a.ref, x, { dir: x > meX() ? -1 : 1 }); });
      drawActor(player(), 'me', meX(), { wash: WASH.player });
    }
    weather.draw(ctx, land.P, V.scene);
    layer(3);
    if (battle.on) battle.draw(ctx, battleX, groundY, figure(), w, h);
    sparks.draw(ctx);
    if (V.fade < 1 && V.old) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1 - ease(V.fade);
      ctx.drawImage(V.old, 0, 0);
      ctx.restore();
    }
  }
  // 高大的首領縮到臉部落在血條下方
  const barsBottom = () => (V.h < 100 ? 30 : narrow() ? 50 : 60);
  const fitSize = (a) => Math.min(figure(), (groundY() - barsBottom()) / (0.86 * (RANK_SCALE[a.rank] || 1)));
  // 雷劫：每 0.6 秒換一道折線，亮度平緩，不閃全畫面
  function storm(w) {
    const n = Math.floor(V.storm / 600), k = Math.min(1, (V.storm % 600) / 380), R = rng(n * 77 + 5), x0 = battleX('me') + (R() - 0.4) * w * 0.34;
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); for (let i = 0; i <= 11; i++) ctx.lineTo(x0 + (R() - 0.5) * 34, (i / 11) * groundY());
    for (const [lw, c, a] of [[13, ELEMENTS.thunder, 0.3], [5, ELEMENTS.thunder, 0.5], [2, '#f7f4ff', 1]]) { ctx.globalAlpha = a * k ** 1.6; ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.stroke(); }
    ctx.restore();
  }
  const ARMS = new Set(['sword', 'blade', 'whip', 'staff']); // 同伴只在使兵器時才拿出來
  function fighter(a, ref, dir) {
    const s = battle.stance(ref);
    if (s.gone) return;
    const x = battleX(ref) + s.dx;
    const wash = ref === 'me' ? WASH.player : hashWash(a);
    const alpha = (1 - s.fall * 0.9) * s.enter;
    const u = battle.unit(ref);
    if (s.dodge > 0) drawActor(a, ref, x, { dir, size: fitSize(a), pose: s.pose, alpha: 0.28 * s.dodge, wash, shadow: false });
    drawActor({ ...a, phase: u.phase, weapon: a.weapon ?? (ARMS.has(u.weapon) ? u.weapon : undefined) }, ref, x - dir * s.dodge * 26 - dir * (1 - s.enter) * 40, { dir, size: fitSize(a), pose: s.pose, alpha, rot: -dir * s.fall * 1.2, flash: s.flash * 0.7, wash });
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
    const t0 = performance.now();
    V.t += step;
    if (V.fade < 1 && (V.fade = Math.min(1, V.fade + step / FADE_MS)) >= 1) V.old = null;
    V.px = lerp(V.px, V.tx, 1 - Math.exp(-step / 120));
    if (!settings.still) weather.step(step, V.w, V.h);
    battle.step(step, battleX, groundY, figure());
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
  // 沒有任何東西在動就停止重畫
  const moving = () => battle.on || V.storm > 0 || sparks.active || V.fade < 1 || Math.abs(V.px - V.tx) >= 0.004 || V.dirty || (!settings.still && (weather.count() > 0 || settings.level === 'rich'));
  function wake() {
    V.dirty = true;
    if (!V.raf && visible() && !document.hidden) { V.last = 0; V.raf = requestAnimationFrame(frame); }
  }

  battle.onAct = callUp;
  V.line = () => allies().map((x) => x.ref);
  battle.guards = (by) => { const a = companions().find((x) => x.ref === by) || allies().find((x) => (by === 'quhun' ? /曲魂/.test(x.name) : x.kind === 'puppet')); return a?.ref; };
  battle.onUpdate = () => { root.classList.add('fighting'); layout(); wake(); };
  battle.onEnd = () => { root.classList.remove('fighting'); barEls.forEach((n) => n.root.remove()); barEls.clear(); layout(); wake(); };

  // ---------- 輸入 ----------
  fold.addEventListener('click', () => settings.set('open', !settings.get('open')));
  function applyOpen() {
    const on = settings.get('open') && settings.level !== 'text';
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
      if (settings.still || settings.level !== 'rich') return;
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
    root, battle, view: V,
    applyOpen,
    setRoom(d) {
      const moved = d.scene && d.scene.seed !== V.scene?.seed;
      V.room = d;
      if (d.scene) { V.scene = d.scene; V.actors = d.scene.actors || []; }
      if (moved) { if (battle.on) { battle.on = false; battle.fightId = null; battle.onEnd(); } sparks.clear(); repaint(true); } else { layout(); wake(); }
    },
    setActors(d) { if (d.seed === V.scene?.seed) { V.actors = d.actors; layout(); wake(); } },
    setSky(d) { V.sky = d; repaint(true); },
    setVitals(d) { V.me = { ...V.me, name: d.name, hp: d.hp, maxHp: d.maxHp }; if (battle.on) wake(); },
    setMe(d) { V.me = { ...V.me, ...d }; wake(); },
    // 天劫降臨：招式名＋數道落雷，之後就是一場正常的戰鬥
    trial(d) { battle.banner = { text: d.name || '天劫降臨', t: 0, len: 2200, color: ELEMENTS.thunder }; V.storm = 2400; wake(); },
    combat(d) {
      if (settings.lite) for (const e of d.events) if (e.swords > 6) e.swords = 6;
      battle.push(d); if (!visible() || document.hidden) battle.skip();
    },
  };
}
export { GOLD };
