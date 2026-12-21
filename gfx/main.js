// gfx/main.js — 凡人修仙傳・三界篇 圖形版啟動器：WS 多人／Browser Local 單機雙模式。
// 職責：組裝 camera／renderer／biomes／paperdoll／vfx／hud／log-dock／7 面板，綁定滑鼠（點地 A* 尋路、右鍵鎖定目標、
// 滾輪縮放、拖曳平移）與鍵盤（1–9／F1–F12 招式熱鍵、Esc 關閉面板），並以 bridge.js 非侵入接上 core 引擎。
import { Camera } from './camera.js';
import { Renderer } from './renderer.js';
import { VfxSystem } from './vfx.js';
import { createHud } from './hud.js';
import { createLogDock } from './log-dock.js';
import { createBridge } from './bridge.js';
import { createAtlasPanel } from './panels/atlas-panel.js';
import { createRealmPanel } from './panels/realm-panel.js';
import { createCompanionPanel } from './panels/companion-panel.js';
import { createCavePanel } from './panels/cave-panel.js';
import { createFurnacePanel } from './panels/furnace-panel.js';
import { createWuchangPanel } from './panels/wuchang-panel.js';
import { createInvSkillPanel } from './panels/inv-skill-panel.js';
import { biomeDef } from './biomes.js';

export function createApp(canvas) {
  const app = {
    mode: 'local', scene: null, map: null, realm: null, cave: null, furnace: null, wuchang: null, lastVitals: null,
    panels: {}, hud: null, log: null, bridge: null, camera: null, renderer: null, vfx: null, local: null, ws: null,
    onScene(s) { this.scene = s; this.renderer.setScene(s); this.camera.setScene(s); if (this.hud && this.lastVitals) this.hud.setVitals(this.lastVitals); if (s) { const me = s.entities.find((e) => e.isPlayer); if (me) this.hud?.setTarget(null); } this.panels.companion?.update(s); this.panels.invskill?.update({ scene: s }); },
    onMap(d) { this.map = d; this.panels.atlas?.update(d); document.querySelectorAll('#plane-tabs .tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.plane === d?.activePlane)); },
    onRealm(d) { this.realm = d; this.panels.realm?.update(d); if (this.hud) this.hud.setRealm(d); },
    onCave(d) { this.cave = d; this.panels.cave?.update(d); },
    onFurnace(d) { this.furnace = d; this.panels.furnace?.update(d); },
    onWuchang(d) { this.wuchang = d; this.panels.wuchang?.update(d); },
    onVitals(v) { this.lastVitals = v; this.hud?.setVitals(v); if (this.local) { this.panels.invskill?.update({ inv: this._invData(), skills: this._skillData() }); } },
    onText(text) { this.bridge?.ingest(text); },
    onVfx(kind, opts) {
      const me = this.scene?.entities?.find((e) => e.isPlayer);
      const tgt = this.scene?.entities?.find((e) => String(e.uid) === String(this.camera.locked));
      const gridW = this.scene?.gridW || 16, gridH = this.scene?.gridH || 16;
      const pos = kind === 'hit' && tgt ? { x: tgt.x / gridW, y: tgt.y / gridH } : { x: (me?.x || gridW / 2) / gridW, y: (me?.y || gridH / 2 - 1) / gridH };
      this.vfx.spawn(kind, { ...opts, ...pos });
    },
    onRawPacket(type) { /* 預留：其他封包 */ },
    sendCommand(text) {
      const line = String(text || '').trim();
      if (!line) return;
      if (this.mode === 'local' && this.local) { this.local.sendLine(line).then(() => this.local.sync()); return; }
      if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ type: 'input', line }));
      else this.log.append('{HIR}尚未連上三界伺服器；請稍候或改用單機模式。{NOR}', 'err');
    },
    closePanels() { for (const p of Object.values(this.panels)) p.close?.(); document.querySelectorAll('.panel-btn').forEach((b) => b.classList.remove('active')); },
    _invData() {
      const p = this.local?.player?.();
      if (!p) return undefined;
      return { items: (p.inv || []).map((it) => ({ name: it.short?.() || it.name || it.protoId, protoId: it.protoId, equipped: it.equipped || null, qty: it.uses || 1 })) };
    },
    _skillData() {
      const p = this.local?.player?.();
      if (!p) return undefined;
      const table = this.local.world.content.skills || {};
      return { items: Object.entries(p.skills || {}).filter(([, v]) => Number(v) > 0).slice(0, 40).map(([id, lv]) => ({ id, name: table[id]?.name || id, lv: Math.round(Number(lv)), enabled: Object.values(p.enabled || {}).includes(id) || Object.values(p.enabledSet || {}).includes(id) })) };
    },
  };
  app.camera = new Camera(canvas);
  app.vfx = new VfxSystem();
  app.renderer = new Renderer(canvas, app.camera, app.vfx);
  app.hud = createHud(app);
  app.log = createLogDock(app);
  app.bridge = createBridge(app, null);
  app.panels = {
    atlas: createAtlasPanel(app), realm: createRealmPanel(app), companion: createCompanionPanel(app),
    cave: createCavePanel(app), furnace: createFurnacePanel(app), wuchang: createWuchangPanel(app), invskill: createInvSkillPanel(app),
  };
  app.hud.installHotkeys();
  return app;
}

function bindCanvas(app, canvas) {
  const cam = app.camera;
  let drag = null;
  const localPos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const entAt = (gx, gy) => (app.scene?.entities || []).find((e) => Math.abs(e.x - gx) <= 0 && Math.abs(e.y - gy) <= 0) || null;

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    const p = localPos(e);
    if (e.button === 1 || e.button === 2) { drag = { x: p.x, y: p.y }; e.preventDefault(); return; }
    if (e.button !== 0) return;
    const g = cam.screenToGrid(p.x, p.y);
    if (!cam.inBounds(g.x, g.y)) return;
    const ent = entAt(g.x, g.y);
    if (ent && !ent.isPlayer) { cam.locked = String(ent.uid); app.hud.setTarget(ent); app.sendCommand(`look ${ent.name}`); return; }
    const me = app.scene?.entities?.find((x) => x.isPlayer);
    if (ent && ent.isPlayer && me) return;
    cam.clickTile(g.x, g.y);
  });
  canvas.addEventListener('mousemove', (e) => {
    const p = localPos(e);
    if (drag) { cam.panBy(p.x - drag.x, p.y - drag.y); drag = { x: p.x, y: p.y }; return; }
    const g = cam.screenToGrid(p.x, p.y);
    cam.hover = cam.inBounds(g.x, g.y) ? g : null;
    const tip = document.getElementById('tooltip');
    if (tip) {
      const ent = cam.hover ? entAt(cam.hover.x, cam.hover.y) : null;
      if (ent) { tip.style.display = 'block'; tip.style.left = `${p.x + 14}px`; tip.style.top = `${p.y + 10}px`; tip.textContent = `${ent.name}｜${ent.realm} L${ent.level}｜${ent.hostile ? '敵對' : ent.isNpc ? '中立' : '玩家'}｜HP ${ent.hpPct}%`; }
      else if (cam.hover && app.scene) { tip.style.display = 'block'; tip.style.left = `${p.x + 14}px`; tip.style.top = `${p.y + 10}px`; tip.textContent = `${app.scene.roomName} (${cam.hover.x},${cam.hover.y})｜${biomeDef(app.scene.biome).name}`; }
      else tip.style.display = 'none';
    }
  });
  window.addEventListener('mouseup', () => { drag = null; });
  canvas.addEventListener('wheel', (e) => { const p = localPos(e); cam.zoomAt(p.x, p.y, e.deltaY); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('dblclick', (e) => { const p = localPos(e); const g = cam.screenToGrid(p.x, p.y); cam.centerOn(g.x, g.y); });
}

async function startLocal(app, injected = null) {
  const mod = injected || await import('../web/local-three-realms.js');
  app.mode = 'local';
  const client = mod.createLocalClient({
    onText: (t) => app.onText(t),
    onVitals: (v) => app.onVitals(v),
    onData: (type, data) => { if (type === 'vitals') return; app.bridge.onPacket(type, data); },
    onLog: (s) => console.warn('[core]', s),
  });
  app.local = client;
  app.bridge.transport = client;
  await client.restore();
  client.start();
  app.log.append('{HIC}【單機・Browser Local 模式】引擎在瀏覽器內運行（零後端）。輸入英文代號開始，依提示選 人界／靈界／仙界 出身。{NOR}', 'sys');
}

async function startWs(app) {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${proto}://${location.host}/ws`);
  app.ws = ws;
  app.mode = 'ws';
  ws.onopen = () => { app.log.append('{HIG}【三界伺服器】已連線（WS 多人模式）。{NOR}', 'sys'); };
  ws.onmessage = (ev) => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch { return; }
    if (msg.type === 'text') app.bridge.ingest(msg.text);
    else if (msg.type === 'vitals') app.onVitals(msg.data);
    else if (msg.type === 'input' && msg.text) { /* noop */ }
    else if (msg.packets) { for (const [k, v] of Object.entries(msg.packets)) app.bridge.onPacket(k, v); }
    else app.bridge.onPacket(msg.type, msg.data ?? msg);
  };
  ws.onclose = () => { app.log.append('{HIR}與三界伺服器的連線已中斷；重新整理可再連。{NOR}', 'err'); };
  ws.onerror = () => { app.log.append('{YEL}WS 連線失敗；若為靜態主機（GitHub Pages）請改用單機模式（?local=1 或單檔版）。{NOR}', 'warn'); };
}

export async function boot() {
  const canvas = document.getElementById('scene');
  if (!canvas) return null;
  const app = createApp(canvas);
  bindCanvas(app, canvas);
  // 面板按鈕
  document.querySelectorAll('.panel-btn').forEach((b) => b.addEventListener('click', () => {
    const key = b.dataset.panel;
    const p = app.panels[key];
    if (!p) return;
    const wasOpen = p.el?.classList.contains('open');
    app.closePanels();
    if (!wasOpen) {
      p.open();
      b.classList.add('active');
      const refresh = { atlas: 'map atlas', realm: 'realm aura', companion: 'deploy', cave: 'cave', furnace: 'furnace', wuchang: 'mask', invskill: 'inv' }[key];
      if (refresh) app.sendCommand(refresh);
    }
  }));
  document.querySelectorAll('#plane-tabs .tab-btn').forEach((b) => b.addEventListener('click', () => app.sendCommand(`map ${b.dataset.plane}`)));
  // 模式：單檔版（__FANREN_LOCAL__）或 ?local=1 走單機；否則連 WS，若 WS 不可用且可用本地核心則自動回退
  const params = new URLSearchParams(location.search);
  const forceLocal = params.get('local') === '1' || location.protocol === 'file:';
  let localMod = globalThis.__FANREN_LOCAL_MOD__ || null;
  if (!localMod) { try { localMod = await import('../web/local-three-realms.js'); } catch { localMod = null; } }
  const localAvailable = !!localMod;
  if (globalThis.__FANREN_LOCAL__ || (forceLocal && localAvailable)) await startLocal(app, localMod);
  else if (location.protocol === 'file:' && localAvailable) await startLocal(app, localMod);
  else {
    try { await startWs(app); } catch { if (localAvailable) await startLocal(app, localMod); }
  }
  // 主循環：鏡頭平滑、VFX 更新、渲染
  let last = 0;
  const loop = (ts) => {
    const dt = Math.min(64, ts - (last || ts));
    last = ts;
    app.camera.update(dt);
    app.vfx.update(dt);
    try { app.renderer.draw(ts, dt); } catch (e) { console.error('[main]', e); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return app;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => boot());
  else boot();
}

export default boot;

