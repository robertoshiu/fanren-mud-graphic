// gfx/camera.js — 2.5D 等角投影、鏡頭平移縮放、螢幕↔格網換算、點地 A*／BFS 尋路與玩家沿路移動。
export const TILE_W = 64;
export const TILE_H = 32;

export function findPath(grid, gridW, gridH, from, to) {
  if (!from || !to) return null;
  const key = (x, y) => y * gridW + x;
  const blocked = (x, y) => x < 0 || y < 0 || x >= gridW || y >= gridH || grid[key(x, y)] === 1;
  if (blocked(to.x, to.y)) return null;
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Map([[key(from.x, from.y), null]]);
  const q = [from];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (q.length) {
    const cur = q.shift();
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (blocked(nx, ny)) continue;
      const nk = key(nx, ny);
      if (prev.has(nk)) continue;
      prev.set(nk, [key(cur.x, cur.y), dx, dy]);
      if (nx === to.x && ny === to.y) {
        const path = [];
        let k = nk;
        while (prev.get(k)) {
          const [pk, ddx, ddy] = prev.get(k);
          path.unshift({ dx: ddx, dy: ddy });
          k = pk;
        }
        return path;
      }
      q.push({ x: nx, y: ny });
    }
  }
  return null;
}

export class Camera {
  constructor(canvas) {
    this.canvas = canvas;
    this.zoom = 1.15;
    this.minZoom = 0.5;
    this.maxZoom = 2.6;
    this.panX = 0;
    this.panY = 0;
    this.gridW = 16;
    this.gridH = 16;
    this.tiles = null;
    this.player = { gx: 8, gy: 8, fx: 8, fy: 8, path: [], stepT: 0, moving: false };
    this.hover = null;
    this.locked = null;
    this.onTileArrive = null;
    this.onPathFound = null;
    this.onNoPath = null;
  }

  viewSize() {
    const c = this.canvas;
    return { w: c.clientWidth || c.width || 960, h: c.clientHeight || c.height || 540 };
  }

  setScene(scene) {
    if (!scene) return;
    const changedRoom = scene.roomId !== this.roomId;
    this.roomId = scene.roomId;
    this.gridW = scene.gridW || 16;
    this.gridH = scene.gridH || 16;
    this.tiles = scene.tiles || null;
    const me = (scene.entities || []).find((e) => e.isPlayer);
    if (me) {
      this.player.gx = me.x; this.player.gy = me.y;
      if (changedRoom) { this.player.fx = me.x; this.player.fy = me.y; this.player.path = []; this.player.moving = false; this.player.stepT = 0; }
    }
    if (changedRoom) this.centerOn(this.player.gx, this.player.gy);
  }

  gridToScreen(gx, gy) {
    return {
      x: (gx - gy) * (TILE_W / 2) * this.zoom + this.panX,
      y: (gx + gy) * (TILE_H / 2) * this.zoom + this.panY,
    };
  }

  screenToGrid(px, py) {
    const a = (px - this.panX) / ((TILE_W / 2) * this.zoom);
    const b = (py - this.panY) / ((TILE_H / 2) * this.zoom);
    const gx = Math.round((a + b) / 2);
    const gy = Math.round((b - a) / 2);
    return { x: gx, y: gy };
  }

  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.gridW && y < this.gridH; }

  centerOn(gx, gy) {
    const { w, h } = this.viewSize();
    this.panX = w / 2 - (gx - gy) * (TILE_W / 2) * this.zoom;
    this.panY = h / 2 - (gx + gy) * (TILE_H / 2) * this.zoom;
  }

  panBy(dx, dy) { this.panX += dx; this.panY += dy; }

  zoomAt(px, py, delta) {
    const old = this.zoom;
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom * (delta > 0 ? 0.9 : 1.1)));
    const k = this.zoom / old;
    this.panX = px - (px - this.panX) * k;
    this.panY = py - (py - this.panY) * k;
  }

  // 點地尋路：滑鼠左鍵點格網 → BFS 路徑 → 玩家沿路移動（每到一格回呼）。
  clickTile(gx, gy) {
    if (!this.inBounds(gx, gy)) return { ok: false };
    const from = { x: this.player.gx, y: this.player.gy };
    const path = findPath(this.tiles, this.gridW, this.gridH, from, { x: gx, y: gy });
    if (!path) { this.onNoPath?.({ x: gx, y: gy }); return { ok: false, reason: 'blocked' }; }
    if (path.length) {
      this.player.path = path;
      this.player.moving = true;
      this.player.stepT = 0;
      this.onPathFound?.({ path, from, to: { x: gx, y: gy } });
    }
    return { ok: true, path };
  }

  update(dt) {
    const p = this.player;
    if (p.moving && p.path.length) {
      p.stepT += dt / 160; // 每格約 160ms
      while (p.stepT >= 1 && p.path.length) {
        p.stepT -= 1;
        const step = p.path.shift();
        p.gx += step.dx; p.gy += step.dy;
        this.onTileArrive?.(p.gx, p.gy);
      }
      if (!p.path.length) { p.moving = false; p.stepT = 0; }
    }
    const k = Math.min(1, dt / 60);
    p.fx += (p.gx - p.fx) * k;
    p.fy += (p.gy - p.fy) * k;
  }

  screenOfPlayer() { return this.gridToScreen(this.player.fx, this.player.fy); }
}

export default Camera;
export { TILE_W as ISO_TILE_W, TILE_H as ISO_TILE_H };
