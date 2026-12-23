// gfx/renderer.js — HTML5 Canvas 2.5D 等角主渲染循環：程序化地磚、建築牆體、出口／傳送陣標記、
// 修士紙娃娃（依深度排序）、環境粒子、粒子特效（VFX）與懸停／選取高亮。
import { TILE_W, TILE_H, bakeBiome, biomeDef, makeAmbient, stepAmbient, drawAmbient } from './biomes.js';
import { drawEntity } from './paperdoll.js';

const DIR_POS = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0], up: [0, -1], down: [0, 1], northeast: [1, -1], northwest: [-1, -1], southeast: [1, 1], southwest: [-1, 1] };

export class Renderer {
  constructor(canvas, camera, vfx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = camera;
    this.vfx = vfx;
    this.scene = null;
    this.biomeId = null;
    this.baked = null;
    this.ambient = [];
    this.lastTs = 0;
    this.running = false;
    this.avatarOverride = null;
  }

  resize() {
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const w = this.canvas.clientWidth || 960, h = this.canvas.clientHeight || 540;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this.dpr = dpr;
  }

  setScene(scene) {
    if (!scene) return;
    const prevBiome = this.biomeId;
    this.scene = scene;
    this.biomeId = scene.biome || 'ling_mortal';
    if (prevBiome !== this.biomeId || !this.baked) {
      this.baked = bakeBiome(this.biomeId);
      const { w, h } = this.camera.viewSize();
      this.ambient = makeAmbient(this.biomeId, w, h);
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = (ts) => {
      if (!this.running) return;
      const dt = Math.min(64, ts - (this.lastTs || ts));
      this.lastTs = ts;
      try { this.draw(ts, dt); } catch (e) { if (typeof console !== 'undefined') console.error('[renderer]', e); }
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(loop);
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(loop);
  }

  stop() { this.running = false; }

  draw(ts, dt) {
    const ctx = this.ctx;
    const cam = this.camera;
    this.resize();
    const dpr = this.dpr || 1;
    const W = this.canvas.width, H = this.canvas.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const vw = W / dpr, vh = H / dpr;
    ctx.clearRect(0, 0, vw, vh);
    // 背景墨色漸層
    const bg = ctx.createLinearGradient(0, 0, 0, vh);
    bg.addColorStop(0, '#131c2b'); bg.addColorStop(1, '#0a0e15');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, vw, vh);

    const scene = this.scene;
    if (!scene) return;
    const def = biomeDef(this.biomeId);
    const gw = scene.gridW || 16, gh = scene.gridH || 16;
    const tiles = scene.tiles || [];

    // 可見範圍（粗略）：掃全格網（16×16／24×24 成本低）
    if (this.baked && this.baked.tiles) {
      for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
          const p = cam.gridToScreen(x, y);
          if (p.x < -TILE_W || p.x > vw + TILE_W || p.y < -TILE_H * 2 || p.y > vh + TILE_H * 2) continue;
          const code = tiles[y * gw + x] || 0;
          const variant = this.baked.tiles[(x + y * 3) % this.baked.tiles.length];
          ctx.drawImage(variant, Math.round(p.x - TILE_W / 2), Math.round(p.y - TILE_H / 2));
          if (code === 1) ctx.drawImage(this.baked.wall, Math.round(p.x - TILE_W / 2), Math.round(p.y - TILE_H / 2 - 14));
        }
      }
    } else {
      // 無 DOM（罕見）退路：純色菱形
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const p = cam.gridToScreen(x, y);
        ctx.fillStyle = ((x + y) % 2) ? def.top2 : def.top;
        ctx.beginPath(); ctx.moveTo(p.x, p.y - TILE_H / 2); ctx.lineTo(p.x + TILE_W / 2, p.y); ctx.lineTo(p.x, p.y + TILE_H / 2); ctx.lineTo(p.x - TILE_W / 2, p.y); ctx.closePath(); ctx.fill();
      }
    }

    // 出路／傳送陣標記（棋盤邊緣）
    ctx.save();
    ctx.font = '11px "Noto Serif TC", serif'; ctx.textAlign = 'center';
    for (const [dir] of scene.exits || []) {
      const d = DIR_POS[dir]; if (!d) continue;
      const ex = Math.max(0, Math.min(gw - 1, Math.floor(gw / 2) + d[0] * (gw / 2 - 1)));
      const ey = Math.max(0, Math.min(gh - 1, Math.floor(gh / 2) + d[1] * (gh / 2 - 1)));
      const p = cam.gridToScreen(ex, ey);
      ctx.fillStyle = 'rgba(92,200,184,0.85)'; ctx.fillText(`⤢ ${dir}`, p.x, p.y - 6);
    }
    for (const po of scene.portals || []) {
      const p = cam.gridToScreen(Math.floor(gw / 2) + 1, Math.floor(gh / 2) + 1);
      ctx.fillStyle = 'rgba(217,184,108,0.9)'; ctx.fillText(`陣→${po.label || ''}`, p.x, p.y - 14);
    }
    ctx.restore();

    // 玩家路徑預覽
    const pl = cam.player;
    if (pl.path && pl.path.length) {
      ctx.save();
      let x = pl.gx, y = pl.gy;
      ctx.strokeStyle = 'rgba(92,200,184,0.65)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath();
      const p0 = cam.gridToScreen(x, y); ctx.moveTo(p0.x, p0.y);
      for (const st of pl.path) { x += st.dx; y += st.dy; const p = cam.gridToScreen(x, y); ctx.lineTo(p.x, p.y); }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    }

    // 懸停格高亮
    if (cam.hover && cam.inBounds(cam.hover.x, cam.hover.y)) {
      const p = cam.gridToScreen(cam.hover.x, cam.hover.y);
      ctx.save(); ctx.strokeStyle = 'rgba(240,215,154,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - TILE_H / 2); ctx.lineTo(p.x + TILE_W / 2, p.y); ctx.lineTo(p.x, p.y + TILE_H / 2); ctx.lineTo(p.x - TILE_W / 2, p.y); ctx.closePath(); ctx.stroke();
      ctx.restore();
    }

    // 建物裝飾（依房間名推測：殿宇立柱、藥圃、陣台）
    this._drawDecor(ctx, scene, cam, ts);

    // 修士（依 x+y 深度排序）
    const ents = [...(scene.entities || [])];
    for (const e of ents) if (e.isPlayer) { e.x = pl.fx; e.y = pl.fy; }
    ents.sort((a, b) => (a.x + a.y) - (b.x + b.y));
    const lockedUid = cam.locked;
    for (const ent of ents) {
      const p = cam.gridToScreen(ent.x, ent.y);
      const override = ent.isPlayer && this.avatarOverride ? { ...ent, ...this.avatarOverride } : ent;
      drawEntity(ctx, override, p.x, p.y, cam.zoom, ts, { selected: lockedUid && String(ent.uid) === String(lockedUid) });
    }

    // 目標鎖定線
    if (cam.locked) {
      const me = cam.gridToScreen(pl.fx, pl.fy);
      const tgt = ents.find((e) => String(e.uid) === String(cam.locked));
      if (tgt) {
        const tp = cam.gridToScreen(tgt.x, tgt.y);
        ctx.save(); ctx.strokeStyle = 'rgba(224,98,90,0.7)'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(me.x, me.y - 22); ctx.lineTo(tp.x, tp.y - 22); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      }
    }

    // 環境粒子與霧氣
    stepAmbient(this.ambient, dt, vw, vh, this.biomeId);
    drawAmbient(ctx, this.ambient, this.biomeId, ts);
    ctx.fillStyle = def.fog; ctx.fillRect(0, 0, vw, vh);

    // 粒子特效（以螢幕座標為舞台；命中特效可用格網座標）
    if (this.vfx) this.vfx.draw(ctx, cam, scene);
  }

  _drawDecor(ctx, scene, cam, ts) {
    const name = scene.roomName || '';
    const gw = scene.gridW, gh = scene.gridH;
    ctx.save();
    if (/大殿|主殿|正殿|聖殿|皇殿|仙宮/.test(name)) {
      // 殿宇立柱（左前／右前）
      for (const [x, y] of [[3, 3], [gw - 4, 3], [3, gh - 4], [gw - 4, gh - 4]]) {
        const p = cam.gridToScreen(x, y);
        const g = ctx.createLinearGradient(p.x - 7, 0, p.x + 7, 0);
        g.addColorStop(0, '#6a2018'); g.addColorStop(0.5, '#c9a04a'); g.addColorStop(1, '#6a2018');
        ctx.fillStyle = g; ctx.fillRect(p.x - 7, p.y - 54, 14, 54);
        ctx.fillStyle = '#d9b86c'; ctx.beginPath(); ctx.moveTo(p.x - 12, p.y - 54); ctx.lineTo(p.x + 12, p.y - 54); ctx.lineTo(p.x, p.y - 64); ctx.closePath(); ctx.fill();
      }
    } else if (/藥園|藥圃|藥田|靈田/.test(name)) {
      for (let i = 0; i < 5; i++) {
        const x = 3 + ((i * 3) % (gw - 6)), y = 4 + ((i * 5) % (gh - 8));
        const p = cam.gridToScreen(x, y);
        ctx.fillStyle = 'rgba(90,160,90,0.55)'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 4, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a7e07a'; for (let k = 0; k < 3; k++) { ctx.fillRect(p.x - 8 + k * 7, p.y - 14 - (k % 2) * 4, 2, 10); }
      }
    } else if (/傳送|飛昇台|裂隙|陣台/.test(name)) {
      const p = cam.gridToScreen(Math.floor(gw / 2) + 1, Math.floor(gh / 2) + 1);
      const r = 26 + Math.sin(ts / 400) * 3;
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, r);
      g.addColorStop(0, 'rgba(160,240,255,0.85)'); g.addColorStop(0.6, 'rgba(92,200,184,0.45)'); g.addColorStop(1, 'rgba(92,200,184,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(217,184,108,0.85)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (/池|湖|海|泉|溪/.test(name)) {
      for (let i = 0; i < 6; i++) {
        const x = 2 + (i * 5) % (gw - 4), y = 2 + (i * 3) % (gh - 4);
        const p = cam.gridToScreen(x, y);
        ctx.fillStyle = 'rgba(70,150,190,0.35)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 24, 12, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
}

export default Renderer;
