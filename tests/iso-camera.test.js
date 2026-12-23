// 等角鏡頭（gfx/iso/，保留給斜角地圖使用）：尋路、投影、縮放。
import test from 'node:test';
import assert from 'node:assert/strict';
import { findPath, Camera } from '../gfx/iso/camera.js';

test('camera.findPath：直線最短路、繞牆不穿牆、阻擋目標回傳 null', () => {
  const W = 8, H = 8;
  const open = new Array(W * H).fill(0);
  const straight = findPath(open, W, H, { x: 1, y: 1 }, { x: 5, y: 1 });
  assert.equal(straight.length, 4);
  assert.deepEqual(straight, Array.from({ length: 4 }, () => ({ dx: 1, dy: 0 })));
  assert.deepEqual(findPath(open, W, H, { x: 2, y: 2 }, { x: 2, y: 2 }), []);
  // 垂直牆 x=3 封住 y=0..5；目標 (5,1) 必須從 y>=6 繞過
  const walled = open.slice();
  for (let y = 0; y < 6; y++) walled[y * W + 3] = 1;
  const around = findPath(walled, W, H, { x: 1, y: 1 }, { x: 5, y: 1 });
  assert.ok(around && around.length > 4, '應存在繞牆路徑');
  let x = 1, y = 1;
  for (const step of around) {
    x += step.dx; y += step.dy;
    assert.notEqual(walled[y * W + x], 1, `路徑不得穿過阻擋格 (${x},${y})`);
  }
  assert.deepEqual({ x, y }, { x: 5, y: 1 });
  assert.equal(findPath(walled, W, H, { x: 1, y: 1 }, { x: 3, y: 1 }), null, '阻擋目標不得有路徑');
});

test('Camera：等角螢幕↔格網換算、縮放夾限、點地尋路與沿路移動回呼', () => {
  const canvas = { clientWidth: 960, clientHeight: 540 };
  const cam = new Camera(canvas);
  const tiles = new Array(16 * 16).fill(0);
  const scene = { roomId: 'r-test', gridW: 16, gridH: 16, tiles, entities: [{ isPlayer: true, x: 8, y: 8 }] };
  cam.setScene(scene);
  for (const [gx, gy] of [[2, 3], [8, 8], [13, 10], [0, 0], [15, 15]]) {
    const s = cam.gridToScreen(gx, gy);
    const g = cam.screenToGrid(s.x, s.y);
    assert.deepEqual(g, { x: gx, y: gy }, `格網 (${gx},${gy}) 投影後應可逆推`);
  }
  assert.ok(Math.abs(cam.gridToScreen(8, 8).x - cam.panX) < 1e-6, 'centerOn 後玩家應位於畫面中央 x');
  for (let i = 0; i < 60; i++) cam.zoomAt(100, 100, 1);
  assert.equal(cam.zoom, cam.minZoom, '縮小應夾在 minZoom');
  for (let i = 0; i < 120; i++) cam.zoomAt(100, 100, -1);
  assert.equal(cam.zoom, cam.maxZoom, '放大應夾在 maxZoom');
  const beforePan = cam.panX;
  cam.panBy(25, -10);
  assert.equal(cam.panX, beforePan + 25);

  // 點地 A* 尋路 → update 沿路抵達
  const cam2 = new Camera(canvas);
  cam2.setScene(scene);
  const arrived = [];
  cam2.onTileArrive = (gx, gy) => arrived.push([gx, gy]);
  const res = cam2.clickTile(10, 8);
  assert.equal(res.ok, true);
  assert.equal(res.path.length, 2);
  cam2.update(1000);
  assert.equal(cam2.player.gx, 10);
  assert.equal(cam2.player.gy, 8);
  assert.equal(cam2.player.moving, false);
  assert.deepEqual(arrived[arrived.length - 1], [10, 8]);

  // 阻擋格點擊 → no path 回呼
  const blocked = tiles.slice();
  blocked[5 * 16 + 5] = 1;
  const cam3 = new Camera(canvas);
  cam3.setScene({ ...scene, tiles: blocked });
  let noPath = false;
  cam3.onNoPath = () => { noPath = true; };
  const fail = cam3.clickTile(5, 5);
  assert.equal(fail.ok, false);
  assert.equal(noPath, true);
});
