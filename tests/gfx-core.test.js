// tests/gfx-core.test.js — 2.5D 等角圖形外殼核心：A*／BFS 尋路、鏡頭投影縮放、三界程序化地貌與六組封包。
import test from 'node:test';
import assert from 'node:assert/strict';
import { findPath, Camera } from '../gfx/camera.js';
import { BIOME_DEFS, biomeDef, bakeBiome } from '../gfx/biomes.js';
import { buildPackets, biomeOf, planeOfRoom } from '../ext/packets.js';
import { makeWorld, createPlayer } from './_helpers.mjs';

test('三界星圖拓撲：43 板塊、1115 房、傳送陣雙向、走廊 ≤5、validate 零問題', () => {
  const w = makeWorld({ seed: 5 });
  const audit = w.d.worldmap.audit('all');
  assert.equal(audit.ok, true, JSON.stringify(audit.errors));
  assert.equal(audit.zones, 43);
  assert.equal(audit.rooms, 1115);
  assert.equal(audit.realms.renjie.zones, 13);
  assert.equal(audit.realms.renjie.rooms, 287);
  assert.equal(audit.realms.lingjie.zones, 14);
  assert.equal(audit.realms.lingjie.rooms, 369);
  assert.equal(audit.realms.xianjie.zones, 16);
  assert.equal(audit.realms.xianjie.rooms, 459);
  assert.ok(audit.portals >= 60, `傳送陣應雙向成對，實際 ${audit.portals}`);
  assert.ok(audit.maxCorridor <= 5, `最長單軸走廊 ${audit.maxCorridor} 應 ≤ 5`);
  const val = w.validate();
  assert.deepEqual(val, [], `world.validate 應零問題：${val.slice(0, 5).join(' / ')}`);
});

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

test('三界程序化地貌：人／靈／仙各有 ≥4 地貌，全部房間 biomeOf 命中且與位面一致（零外部 PNG）', () => {
  const ids = Object.keys(BIOME_DEFS);
  for (const prefix of ['ren_', 'ling_', 'xian_']) {
    assert.ok(ids.filter((id) => id.startsWith(prefix)).length >= 4, `${prefix} 地貌不足`);
  }
  for (const id of ids) {
    assert.ok(BIOME_DEFS[id].name && BIOME_DEFS[id].top && BIOME_DEFS[id].ambient, `${id} 地貌定義不完整`);
  }
  assert.equal(biomeDef('no-such-biome').name, BIOME_DEFS.ling_mortal.name, '未知地貌應有安全回退');
  assert.equal(bakeBiome('ren_plain'), null, 'Node 無 DOM 時離屏烘焙應安全回傳 null');

  const w = makeWorld({ seed: 6 });
  let bad = 0;
  for (const room of w.rooms.values()) {
    if (!/^w-(renjie|lingjie|xianjie)/.test(room.zone || '')) continue;
    const biome = biomeOf(w, room);
    if (!BIOME_DEFS[biome]) bad++;
    const plane = planeOfRoom(room);
    if (!room.zone.startsWith(`w-${plane}`)) bad++;
  }
  assert.equal(bad, 0, '所有三界房間必須對應合法地貌與位面');
});

test('六組三界圖形封包：gfx_scene／three_realms_map／realm_state／cave_abode／furnace_ui／wuchang_ui', async () => {
  const w = makeWorld({ seed: 7 });
  const { player } = await createPlayer(w, { id: 'gfxone', name: '韓跑跑', origin: '1' });
  const pk = buildPackets(w, player);
  for (const key of ['gfx_scene', 'three_realms_map', 'realm_state', 'cave_abode', 'furnace_ui', 'wuchang_ui']) {
    assert.ok(pk[key], `缺少封包 ${key}`);
  }
  const sc = pk.gfx_scene;
  assert.equal(sc.plane, 'renjie');
  assert.equal(sc.roomId, 'w-renjie-jingzhou/qixuan-outer-court');
  assert.ok(['ren_plain', 'ren_mountain', 'ren_sea', 'ren_ice'].includes(sc.biome));
  assert.equal(sc.gridW, 24);
  assert.equal(sc.gridH, 24);
  assert.equal(sc.tiles.length, 576);
  assert.ok(sc.entities.some((e) => e.isPlayer && e.name === '韓跑跑' && e.x === 12 && e.y === 12));
  assert.ok(sc.entities.some((e) => e.isNpc));
  for (const e of sc.entities) {
    for (const field of ['uid', 'name', 'realm', 'x', 'y', 'dir', 'paperdoll', 'swords', 'deploys', 'hpPct']) {
      assert.ok(field in e, `entity 缺少 ${field}`);
    }
    assert.ok(e.x >= 0 && e.x < sc.gridW && e.y >= 0 && e.y < sc.gridH);
    assert.ok(e.hpPct >= 0 && e.hpPct <= 100);
  }
  assert.ok(Array.isArray(sc.vfx));
  assert.ok(Array.isArray(sc.exits));

  const mp = pk.three_realms_map;
  assert.equal(mp.activePlane, 'renjie');
  assert.equal(mp.boards.renjie.length, 13);
  assert.equal(mp.boards.lingjie.length, 14);
  assert.equal(mp.boards.xianjie.length, 16);
  assert.ok(mp.planes.renjie && mp.planes.lingjie && mp.planes.xianjie);
  assert.equal(mp.totals.zones, 43);
  assert.equal(mp.totals.rooms, 1115);

  const rs = pk.realm_state;
  assert.equal(rs.realmIndex, 0);
  assert.equal(rs.realmName, '凡人');
  assert.equal(rs.level, 1);
  assert.equal(rs.stages.length, 14);
  assert.ok(Array.isArray(rs.forms));
  assert.equal(typeof rs.tribulationReady, 'boolean');
  assert.equal(typeof rs.yuanciUnlocked, 'boolean');

  assert.equal(pk.cave_abode.unlocked, false);
  assert.equal(pk.cave_abode.grid.length, 16);
  assert.ok(pk.cave_abode.grid.every((row) => row.length === 16));
  assert.ok(Array.isArray(pk.cave_abode.facilities));
  assert.ok(Array.isArray(pk.cave_abode.gardenPlots));

  assert.equal(pk.furnace_ui.activeFlame, 'mortal');
  assert.ok(pk.furnace_ui.flames.some((f) => f.id === 'mortal'));
  assert.ok('pityCount' in pk.furnace_ui && 'previewAffixes' in pk.furnace_ui && 'manaCost' in pk.furnace_ui);

  assert.ok(Array.isArray(pk.wuchang_ui.masks));
  assert.ok(Array.isArray(pk.wuchang_ui.quests) && pk.wuchang_ui.quests.length > 0);
  assert.ok(pk.wuchang_ui.auction && Array.isArray(pk.wuchang_ui.auction.items));
  assert.ok(Array.isArray(pk.wuchang_ui.barterOrders));

  // 仙界出身：解鎖無常盟面具、真仙境界與仙界地貌
  const { player: p4 } = await createPlayer(w, { id: 'gfxfou', name: '韓天尊', origin: '4' });
  const pk4 = buildPackets(w, p4);
  assert.equal(pk4.gfx_scene.plane, 'xianjie');
  assert.equal(pk4.realm_state.realmIndex, 9);
  assert.equal(pk4.realm_state.realmName, '真仙');
  assert.equal(pk4.wuchang_ui.hasMask, true);
  assert.ok(pk4.wuchang_ui.masks.length >= 1);
  assert.deepEqual(pk4.furnace_ui.flames.map((f) => f.id), ['mortal', 'ganlan', 'wuse', 'ziluo', 'taiyang']);
});
