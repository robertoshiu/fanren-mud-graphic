// 線上版入口：把原畫繪圖層掛到舞台上。載入失敗、不支援或中途出錯時，遊戲維持原本畫面。
import { createPainter } from './painter.js';
import { CAST, castOf, EFFECTS, SCENES } from './catalog.js';

const Q = new URLSearchParams(location.search), base = new URL('.', import.meta.url).href;
const G = window.FANREN_GFX, stage = G?.stage, column = document.querySelector('.console');

async function start() {
  if (!stage || !column || Q.has('classic')) return;
  const canvas = Object.assign(document.createElement('canvas'), { className: 'paint-canvas' }); canvas.setAttribute('aria-hidden', 'true'); canvas.hidden = true; column.prepend(canvas);
  const painter = await createPainter({ canvas, base: `${base}assets/`, wasm: `${base}effekseer/effekseer.wasm`, forceWebGL: Q.has('gl'), catalog: { scenes: SCENES, cast: CAST, effects: EFFECTS } });
  let room = null, off = { x: 0, y: 0 }, box = { w: 0, h: 0 };
  const measure = () => { const c = column.getBoundingClientRect(), s = stage.root.getBoundingClientRect(); off = { x: s.left - c.left, y: s.top - c.top }; box = { w: Math.round(c.width), h: Math.round(c.height) }; };
  const ro = new ResizeObserver(measure); ro.observe(column); ro.observe(stage.root);
  const tint = { sword: [0.45, 0.95, 0.80], claw: [1.0, 0.55, 0.40], fist: [0.75, 0.62, 1.0] };

  const layer = {
    on: false, painter,
    // 這間房有原畫、而且已經下載好，才切過去；還沒好就先用原本畫法，好了再換
    sync(r, scene, actors) {
      room = r && SCENES[r.id] ? { ...SCENES[r.id], id: r.id, indoor: scene?.indoor } : null;
      if (!room) return false;
      const cast = new Set(['me', ...(actors || [])].map((a) => castOf(a === 'me' ? { female: stage.view.me?.female } : a, a === 'me' ? 'me' : a.ref)).filter(Boolean)); cast.forEach(painter.warm);
      const ok = painter.sceneReady(room.art) && [...cast].every((c) => painter.has(c));
      if (ok) { measure(); canvas.hidden = false; } else if (!layer.on) canvas.hidden = true;
      return ok;
    },
    off() { canvas.hidden = true; },
    figure(a, ref) { const id = castOf(a, ref); if (!id || !painter.has(id)) return null; 
      // 同一種妖獸：大小與前後各有不同，不像複製貼上（依代號決定，每次都一樣）
      const n = a.shape === 'beast' ? [...String(ref)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) : 0, vary = n ? ((n >> 3) % 21 - 10) / 100 : 0;
      const scale = (a.rank === 'boss' ? 1.14 : a.rank === 'elite' ? 1.06 : 1) * (1 + vary); return { id, scale, tall: scale * CAST[id].poses.idle.h, near: n ? ((n >> 9) % 9) / 100 : 0 };
    },
    render({ V, figures, sky, dim, shake, still, look }) {
      const feet = off.y + V.h * 0.885;
      painter.size(box.w, box.h, V.dpr, feet, room.focus);
      const at = (f) => ({ ...f, x: f.x + off.x + shake[0], y: f.y + off.y + shake[1] + (f.near || 0) * f.size, order: (f.order || 0) + (f.near || 0) * 8, rot: (f.rot || 0) + (f.pose === 'hurt' && !f.rot ? f.dir * 0.10 : 0), flash: (f.flash || 0) * 0.8 });
      painter.render({ id: room.art, shichen: sky?.shichen ?? 6, weather: sky?.weather, indoor: room.indoor, look, dim, still, figures: figures.map(at), now: performance.now() });
    },
    // 頭像：宣紙底，裁自待機圖
    face(c, a, ref, px) {
      const id = castOf(a, ref), img = id && painter.image(id); if (!img) { if (id) painter.warm(id); return false; }
      const n = Math.round(px * Math.min(2, devicePixelRatio || 1)), key = `${id}|${n}`; if (c.dataset.art === key) return true;
      c.dataset.art = key; c.width = c.height = n; const x = c.getContext('2d'), [fx, fy, fs] = CAST[id].face, H = img.height, s = fs * H;
      const g = x.createRadialGradient(n * 0.5, n * 0.4, 0, n * 0.5, n * 0.5, n * 0.75); g.addColorStop(0, '#e6e4db'); g.addColorStop(1, '#9fa3a2'); x.fillStyle = g; x.fillRect(0, 0, n, n);
      x.imageSmoothingQuality = 'high'; x.drawImage(img, fx * H - s / 2, fy * H - s / 2, s, s, 0, 0, n, n); return true;
    },
    // 立繪：整張人物放在所在場景前
    card(a, ref) {
      const id = castOf(a, ref), img = id && painter.image(id); if (!img) return false;
      const d = document.createElement('dialog'), c = document.createElement('canvas'), h = document.createElement('h2'), s = document.createElement('p'), b = document.createElement('button'), back = painter.sceneImage(room?.art || 'yard');
      d.className = 'paint-card'; h.textContent = a.name || '你'; s.textContent = [a.title, a.level ? `Lv${a.level}` : ''].filter(Boolean).join('　'); b.type = 'button'; b.textContent = '關閉'; b.onclick = () => d.close();
      c.width = 720; c.height = 960; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${h.textContent}的立繪`); const x = c.getContext('2d'); x.fillStyle = '#dcdbd3'; x.fillRect(0, 0, 720, 960);
      if (back) { x.globalAlpha = 0.42; const k = 960 / back.height * 1.25; x.drawImage(back, 360 - back.width * k * 0.52, -60, back.width * k, back.height * k); x.globalAlpha = 1; }
      const k = Math.min(880 / img.height, 680 / img.width); x.imageSmoothingQuality = 'high'; x.drawImage(img, 360 - img.width * k / 2, 930 - img.height * k, img.width * k, img.height * k);
      d.append(c, h, s, b); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return true;
    },
    // 出手的特效：在刀光該出現的那一刻播一次。回傳 true 表示不必再畫程式刀光
    cut(c, dir, x, y, size) {
      const me = c.e.from === 'me', who = me ? 'hero' : castOf(stage.battle.foes.find((f) => f.ref === c.e.from) || stage.view.actors.find((a) => a.ref === c.e.from) || {}, c.e.from), arm = c.arm || CAST[who]?.arm, kind = arm === 'sword' || arm === 'blade' ? 'sword' : CAST[who]?.arm === 'claw' ? 'claw' : !arm || arm === 'unarmed' || arm === 'fist' ? 'fist' : null;
      if (!kind || c.e.swords || !painter.stat.fx) return false;
      if (c.t > 0 && !c.fired) {
        c.fired = true;
        const name = kind === 'sword' ? (c.e.big ? 'heavy' : 'slash') : kind, px = kind === 'sword' ? x(c.e.to) - dir * size * (c.e.big ? 0.45 : 0.55) : x(c.e.to) - dir * size * 0.12;
        painter.play(name, px + off.x, y(c.e.to) - size * 0.52 + off.y, size, { dir, scale: c.e.ally ? 0.7 : 1, color: tint[kind], glow: c.e.big ? 1.3 : c.e.ally ? 0.4 : 0.8 });
      }
      return true;
    },
  };
  // 目前這間房備妥後，再趁空檔抓其他場景，走過去時就不必等
  painter.onReady = () => { stage.avatar(); if (!layer.on) stage.syncArt(); if (layer.on) (window.requestIdleCallback || setTimeout)(() => Object.values(SCENES).forEach((s) => painter.preload(s.art))); };
  stage.usePainter(layer);
  window.FANREN_ART = { layer, painter, SCENES };
}
start().catch((e) => { console.error('[online] 原畫層無法啟動，沿用原本畫面', e); document.querySelector('.paint-canvas')?.remove(); });
