// 線上版原畫層的純邏輯：目錄對得上世界、人物對應不亂代、素材齊全。畫面由 tests/browser/online.cjs 檢查。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARTS, CAST, castOf, dressOf, dyeOf, EFFECTS, NAMED, ROOM_IDS, sceneOf } from '../online/catalog.js';
import { createMotion, settle } from '../online/motion.js';
import { CODEX } from '../online/codex.gen.js';
import { iconOf, techOf } from '../online/items.js';
import { CUT_NAMES } from '../gfx/effects.js';
import { ISLES } from '../gfx/map-isles.js';
import { skin as vectorSkin } from '../gfx/map-skin.js';
import { ISLE, PAGE, TILE } from '../online/map.gen.js';
import { arrange, createPilot, GAP, HIGH, LOW } from '../online/flight/pilot.js';
import { FLY } from '../online/flight/fly.gen.js';
import { actionsOf, DECOR, DOOR, HALF, layout, LINKS, postings, ROOMS, sample, SIDES, standAt, TIERS } from '../online/cave/plan.js';
import { MOON, PROPS } from '../online/cave/props.gen.js';
import { CAVE_ROOM_KEYS, CAVE_TIERS } from '../core/daemons/cave-abode.js';
import { createPlayer, makeWorld } from './_helpers.mjs';
import { LIST } from '../online/relic/list.gen.js';
import { LOOK } from '../online/relic/plan.js';
import { RELIC } from '../online/relic/relic.gen.js';
import { RITE } from '../online/rite/rite.gen.js';
import { list as relicList } from '../tools/relic.mjs';
import { GALLERY } from '../ext/daemons/showcase.js';
import { createMapSkin, tileOf } from '../online/mapart.js';
import { FX } from '../online/fx.gen.js';
import { createSpells, MELEE, wants } from '../online/spells.js';
import { FACES } from '../online/faces.gen.js';
import { faceOf } from '../online/panels.js';
import { richData } from './browser/rich.mjs';
import { ICONS } from '../online/items.gen.js';
import { createWorld as createGfxWorld } from '../ext/index.js';
import { auraOf } from '../gfx/boss.js';
import { ARMORY, armOf } from '../online/armory.js';
import { ARMS } from '../online/arms.gen.js';
import { GRIP } from '../online/grip.gen.js';
import { outfit } from '../online/arms.js';
import { LOOKS, WEAR } from '../gfx/wear.js';
import { ATTIRE, TRIMS, WEAPONS } from '../online/attire.gen.js';
import { arms as weaponList, gears as gearList, list as attireList } from '../tools/attire.mjs';
import { GEARS, MATS, PARTS, kitOf } from '../online/gears.js';
import { GEAR } from '../online/gear.gen.js';
import { SPOTS } from '../online/gearmap.gen.js';
import { gearOf } from '../ext/daemons/attire.js';
import { attireOf } from '../gfx/attire.js';
import { PACK } from '../online/cast.pack.js';
import { PACK as BAGS } from '../online/pack.gen.js';
import { createWorld } from '../core/fanren-index.js';
import { shapeOf } from '../core/content/shapes.js';
import { lookOf } from '../core/content/looks.js';
import { BIOMES } from '../core/content/biome-types.js';
import { biomeOf } from '../core/daemons/view.js';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../online/assets');
const has = (f) => fs.existsSync(path.join(DIR, f));

test('專屬原畫的房間都存在於世界', async () => {
  const w = await createWorld({});
  for (const id of ROOM_IDS) assert.ok(w.rooms.get(id), id);
});
test('十二種地貌都有場景可用，同一間房每次相同', () => {
  for (const biome of BIOMES) for (const seed of [100, 101]) { const s = sceneOf({ id: 'x', name: '某處' }, { biome, seed }); assert.ok(ARTS.includes(s?.art), biome); assert.deepEqual(s, sceneOf({ id: 'x', name: '某處' }, { biome, seed })); }
});
test('世界裡每一位人物與生物都有原畫，不再出現程式人偶', async () => {
  const w = await createWorld({}), miss = new Set();
  for (const p of w.protos.values()) if (!p.type) { const id = castOf({ name: p.name, shape: shapeOf(p), look: lookOf(p), female: p.gender === 'female' }, '@1'); if (!id || !CAST[id].poses.idle) miss.add(p.name); }
  assert.equal(miss.size, 0, [...miss].slice(0, 8).join('、'));
});
test('每張場景、每個姿勢、每種特效的檔案都在', () => {
  for (const art of ARTS) for (const e of ['.webp', '.normal.webp', '.depth.webp']) assert.ok(has(`scenes/${art}${e}`), art + e);
  for (const [id, c] of Object.entries(CAST)) { assert.ok(has(`cast/${id}.idle.webp`) && has(`cast/${id}.moves.webp`), id); assert.deepEqual(Object.keys(PACK[id]).sort(), Object.keys(c.poses).sort(), `${id} 的合併檔與量測資料不一致`); }
  for (const e of EFFECTS) assert.ok(JSON.parse(fs.readFileSync(path.join(DIR, `fx/${e}.json`), 'utf8')).efk, e);
});
test('人物對應：主角分男女，身分對得上', () => {
  const human = (name, o = {}) => castOf({ name, shape: 'human', ...o }, '@1');
  assert.equal(castOf({}, 'me'), 'hero'); assert.equal(castOf({ female: true }, 'me'), 'hera');
  assert.equal(castOf({ look: 'quhun', shape: 'golem' }, '@1'), 'quhun'); assert.equal(human('王絕楚'), 'wang');
  assert.equal(castOf({ name: '落日峰青毛狼', shape: 'beast' }, '@1'), 'wolf'); assert.equal(castOf({ name: '青竹野犬', shape: 'beast' }, '@1'), 'dog');
  assert.equal(human('越國驛卒'), 'guard'); assert.equal(human('萬寶樓掌櫃'), 'merchant'); assert.equal(human('秦葉嶺劫修'), 'robber'); assert.equal(castOf({ name: '竹林青竹蛇', shape: 'serpent' }, '@1'), 'snake');
  const lord = (name, shape = 'human') => castOf({ name, shape, rank: 'boss' }, '@1');
  assert.equal(lord('雷鵬', 'bird'), 'leipeng'); assert.equal(lord('六極始祖法相'), 'liuji'); assert.equal(lord('虛天殿古魔初魂', 'spirit'), 'gumo'); assert.equal(lord('太歲鎮庫古傀'), 'dingling'); assert.equal(lord('馮清水'), 'shuizun');
  assert.equal(castOf({ name: '六極聖祖', shape: 'human', female: true, rank: null, lord: 'boss' }, '@1'), 'liuji', '登場與立繪也要認得首領');
  assert.equal(human('木族弟子'), 'youth', '路人不借用首領造型');
  assert.deepEqual(dyeOf('馬榮'), dyeOf('馬榮')); assert.notDeepEqual(dyeOf('馬榮'), dyeOf('雲青峰'));
});
test('動作：受擊、倒地用各自的姿勢，不是把站姿轉倒', () => {
  const m = createMotion({ has: () => true }), base = { id: 'hero', ref: 'me', x: 0, y: 0, size: 200, dir: 1, order: 0, fighting: true };
  const play = (u, ms) => { let f; for (let t = 0; t < ms; t += 16) { m.tick(16); f = m.pose({ ...base, u: typeof u === 'function' ? u(t) : u }, 16); } return f.at(-1); };
  assert.equal(play({ pose: 'hurt', poseT: 40, poseLen: 260 }, 48).pose, 'hurt');
  assert.equal(play({ pose: 'parry', poseT: 40, poseLen: 320 }, 48).pose, 'guard');
  const swing = (move) => { const seen = []; for (let t = 0; t < 480; t += 16) { m.tick(16); const p = m.pose({ ...base, u: { pose: 'attack', move, poseT: t, poseLen: 480 } }, 16).at(-1).pose; if (seen.at(-1) !== p) seen.push(p); } return seen.join('>'); };
  assert.match(swing('thrust'), /ready>strike>guard/); assert.match(swing('chop'), /ready>chop/); assert.match(swing('cast'), /cast/); assert.notEqual(swing('thrust'), swing('chop'));
  const fall = play((t) => ({ falling: Math.min(1, t / 1900) }), 1200); assert.equal(fall.pose, 'down'); assert.ok(fall.rot === undefined);
  assert.ok(play((t) => ({ falling: Math.min(1, t / 1900 + 0.5) }), 900).gone > 0.5);
});
test('每間房都有原畫場景，而且夠分散', async () => {
  const w = await createWorld({}), used = {}; let n = 0;
  for (const r of w.rooms.values()) { const biome = biomeOf(r.id)?.[0] || 'mountain', s = sceneOf(r, { biome, seed: w.d.login.roomNum(r.id) || 7, indoor: false }); assert.ok(ARTS.includes(s?.art), r.id); used[s.art] = (used[s.art] || 0) + 1; n++; }
  assert.equal(ARTS.length, 60); assert.deepEqual(ARTS.filter((a) => !used[a]), [], '有場景沒人用');
  const [top, k] = Object.entries(used).sort((a, b) => b[1] - a[1])[0]; assert.ok(k / n < 0.05, `${top} 用在 ${k} 間`);
  const at = (name, biome) => sceneOf({ id: 'w-x-y/z', name }, { biome, seed: 4 }).art;
  assert.equal(at('外城傳送廣場', 'altar'), 'warp'); assert.equal(at('萬法藏經樓', 'sect'), 'library'); assert.equal(at('冥河黑霧灣', 'water'), 'styx'); assert.equal(at('天淵城門', 'town'), 'citygate'); assert.equal(at('修羅蛛聖巢', 'cave'), 'nest');
});
test('鏡頭震動在低幀率也會平息，不會越震越大', () => {
  for (const ms of [8, 16, 33, 60, 100, 200, 400]) { let x = 0, v = 1, top = 0; for (let t = 0; t < 2000; t += ms) { [x, v] = settle(x, v, ms); top = Math.max(top, Math.abs(x)); } assert.ok(top <= 0.06 && Math.abs(x) < 0.001, `每格 ${ms} 毫秒：最大 ${top}，最後 ${x}`); }
});
test('首領與道侶不再共用同一張臉', async () => {
  const w = await createWorld({}), seen = new Set(), by = {}; for (const p of w.protos.values()) if (!p.type && p.name && (p.flags || []).includes('boss') && !seen.has(p.name)) { seen.add(p.name); (by[castOf({ name: p.name, shape: shapeOf(p), look: lookOf(p), female: p.gender === 'female', rank: 'boss' }, '@1')] ??= []).push(p.name); }
  assert.ok(seen.size > 270 && Object.keys(by).length >= 75, `${seen.size} 位首領只有 ${Object.keys(by).length} 套`); for (const plain of ['youth', 'maid', 'demon', 'golem', 'guard', 'robber']) assert.ok(!by[plain], `${plain} 還有首領：${by[plain]}`); for (const [id, l] of Object.entries(by)) assert.ok(l.length <= 14, `${id} 共用 ${l.length} 位`);
  const names = Object.values(NAMED).join('|').split('|'); assert.equal(new Set(names).size, names.length, '同一個名字指派了兩套'); for (const id of Object.keys(NAMED)) assert.ok(CAST[id]?.poses.idle && CAST[id].poses.strike, `${id} 沒有原畫`); const real = new Set([...w.protos.values()].map((p) => p.name));
  const { data: d } = await richData(), pool = d.partner.pool, faces = new Set(pool.map((x) => faceOf(x.name).id)); assert.ok(pool.length >= 40 && faces.size >= 15, `${pool.length} 位道侶只有 ${faces.size} 張臉`); const most = {}; for (const x of pool) most[faceOf(x.name).id] = (most[faceOf(x.name).id] || 0) + 1; assert.ok(Math.max(...Object.values(most)) <= 6, '太多道侶共用同一張臉'); const known = new Set([...real, ...pool.map((x) => x.name)]); assert.deepEqual(names.filter((n) => !known.has(n)), [], '指名的人不在遊戲裡');
});
test('首領圖鑑：資料、造型與場景都對得上遊戲', async () => {
  const w = await createWorld({}), all = [...w.protos.values()].filter((p) => !p.type); assert.equal(new Set(CODEX.map((x) => x.id)).size, CODEX.length); assert.ok(CODEX.length >= 35 && has('codex.webp'));
  for (const x of CODEX) {
    const p = all.find((n) => n.name === x.name && n.level === x.level) || all.find((n) => n.name.startsWith(`${x.name}（`) && n.level === x.level); assert.ok(p, `${x.name} 不在遊戲裡，請重跑 tools/codex.mjs`);
    assert.equal(castOf({ name: p.name, shape: shapeOf(p), look: lookOf(p), female: x.female, rank: x.rank }, '@1'), x.id, x.name); assert.equal(auraOf(p), x.aura, `${x.name} 氣焰`); assert.ok(ARTS.includes(x.scene.art) && x.place, x.name); assert.match(x.story || '。', /[。！？」]$/, `${x.name} 的描述沒有講完`);
  }
});
test('每件物品都有原畫圖示，而且看得出差別', () => {
  const w = createGfxWorld({ logger() {} }), items = [...w.protos.values()].filter((p) => p.type), looks = {}; assert.ok(has('items.webp') && items.length > 1000);
  for (const p of items) { const r = iconOf(p.name, { type: p.type, slot: p.armor?.slot || '' }); assert.ok(ICONS.includes(r.icon), `${p.name} → ${r.icon}`); if (r.badge) assert.ok(ICONS.includes(r.badge), r.badge); assert.ok(!r.vague, `${p.name} 看不出是什麼`); (looks[[r.icon, r.tint, r.badge]] ??= new Set()).add(p.name); }
  assert.ok(Object.keys(looks).length > 300, `只有 ${Object.keys(looks).length} 種外觀`);
  const at = (n, type, slot) => iconOf(n, { type, slot }).icon;
  assert.equal(at('桃木劍', 'weapon'), 'sword_wood'); assert.equal(at('掌天瓶（仙界完整態）', 'armor', 'accessory'), 'bottle_jade'); assert.equal(at('六翼霜蚣卵', 'misc'), 'egg'); assert.equal(at('青竹蜂雲劍', 'weapon'), 'swordset'); assert.equal(at('粗布麻衣', 'armor', 'body'), 'robe_hemp');
  const realms = ['練氣', '築基', '結丹', '元嬰', '化神', '煉虛', '合體', '大乘']; for (const [s, t, q] of [['靈紋法劍', 'weapon', ''], ['玄鐵魔刀', 'weapon', ''], ['靈紋法袍', 'armor', 'body'], ['踏雲法靴', 'armor', 'feet']]) assert.equal(new Set(realms.map((r) => { const k = iconOf(r + s, { type: t, slot: q }); return k.icon + k.tint; })).size, 8, `${s} 各境界要分得出來`);
  assert.deepEqual(iconOf('精鋼劍', { type: 'weapon' }), iconOf('精鋼劍'), '商店沒有標分類，也要認得出來');
});
test('分頁圖示：每門武功、每個絕招都有圖；師父、道侶、化身都有頭像', async () => {
  const w = createGfxWorld({ logger() {} }), S = w.d.skills, skills = Object.values(S.defs || S.all?.() || w.skills || {}).filter((s) => s?.name); assert.ok(skills.length > 500, `只讀到 ${skills.length} 門`);
  for (const s of skills) { const r = techOf(s.name, s.type === 'special' ? 'art' : 'basic'); assert.ok(ICONS.includes(r.icon) && (!r.badge || ICONS.includes(r.badge)), s.name); }
  const moves = [...new Set(skills.flatMap((s) => Object.values(s.performs || {}).map((p) => p.name)).filter(Boolean))], plain = moves.filter((n) => techOf(n, 'move').icon === 'slip_jade'); for (const n of moves) assert.ok(ICONS.includes(techOf(n, 'move').icon), n); assert.ok(moves.length > 700 && plain.length / moves.length < 0.03, `${plain.length}/${moves.length} 看不出來`);
  const { data: d } = await richData(), who = [...d.partner.pool, ...d.sects.sects.flatMap((s) => [...(s.rank1 || []), ...(s.rank2 || [])]), ...d.puppet.choices].map((x) => x.name); assert.ok(who.length > 250 && has('faces.webp')); for (const n of who) assert.ok(faceOf(n), n);
  assert.deepEqual([...FACES].sort(), Object.keys(CAST).sort(), '頭像圖集要跟著人物更新：python art/tools/faces.py、node tools/faces.mjs'); assert.equal(faceOf('南宮婉').id, 'nangongwan'); assert.equal(faceOf('大衍古傀').id, 'golem');
});
test('法術原畫：每種招式、每個靈根都畫得出來，數值正常，命中後會散去', () => {
  const els = [null, 'metal', 'wood', 'water', 'fire', 'earth', 'wind', 'thunder', 'ice', 'dark'], cuts = CUT_NAMES.filter((cut) => wants({ cut, e: {} })); assert.ok(cuts.length >= 11, cuts.join());
  let most = 0; const used = new Set();
  for (const cut of cuts) for (const el of els) for (const big of [false, true]) for (const result of ['hit', 'parry', 'dodge']) for (const dir of [1, -1]) {
    const S = createSpells(), e = { el, big, result, swords: cut === 'rain' ? 12 : 0 }, c = { e, cut, t: 0, len: big ? 490 : 300, color: '#88aaff', seed: 1.7 }, P = { from: [dir > 0 ? 200 : 700, 300], to: [dir > 0 ? 700 : 200, 300], size: 200, dir, dx: 0 }, key = `${cut} ${el} ${big} ${result} ${dir}`; let any = 0, landed = false;
    for (let t = -0.26; t <= 1; t += 0.03) {
      c.t = t * c.len; if (!landed && t >= 0.45) { landed = true; S.land(c, P); }
      const list = [...S.live(c, P), ...S.linger(c.len * 0.03)]; any += list.length; most = Math.max(most, list.length);
      for (const s of list) { used.add(s.art); assert.ok(FX[s.art], `${key} 沒有圖樣 ${s.art}`); for (const k of ['x', 'y', 'h', 'a', 'dis', 'rot', 'glow']) assert.ok(Number.isFinite(s[k]), `${key} ${s.art}.${k}`); assert.ok(s.a >= 0 && s.a <= 1.001 && s.dis >= 0 && s.dis <= 1.2, `${key} ${s.art} a=${s.a} dis=${s.dis}`); assert.ok(s.x > -500 && s.x < 1400 && s.y > -700 && s.y < 700, `${key} ${s.art} 飛出畫面 ${s.x},${s.y}`); }
    }
    assert.ok(any > 5, `${key} 幾乎沒畫東西`); S.linger(2000); assert.equal(S.busy, false, `${key} 沒有散去`);
  }
  // 近戰：每種兵器、拳腳與獸類的招式都接得住；命中、架擋、倒地揚塵都有圖
  const hands = CUT_NAMES.filter((cut) => !wants({ cut, e: {} })); assert.deepEqual([...hands].sort(), [...MELEE].sort(), '還有招式沒有原畫');
  for (const cut of hands) for (const arm of ['sword', 'blade', 'staff', null]) for (const el of [null, 'fire']) for (const big of [false, true]) for (const result of ['hit', 'parry', 'dodge']) for (const move of ['slash', 'rise']) for (const dir of [1, -1]) {
    const S = createSpells(), c = { e: { el, big, result }, cut, arm, move, t: 0, len: big ? 490 : 300, color: '#88aaff', seed: 2.9 }, P = { from: [dir > 0 ? 300 : 700, 300], to: [dir > 0 ? 700 : 300, 300], size: 200, dir, dx: dir * 200 }, key = `${cut} ${arm} ${el} ${big} ${result}`; let shown = 0, landed = false;
    for (let t = -0.26; t <= 1; t += 0.03) { c.t = t * c.len; if (!landed && t >= 0.45) { landed = true; S.land(c, P); } const swing = S.live(c, P), list = [...swing, ...S.linger(c.len * 0.03)]; shown += swing.length; most = Math.max(most, list.length); for (const s of list) { used.add(s.art); assert.ok(FX[s.art], `${key} 沒有圖樣 ${s.art}`); for (const k of ['x', 'y', 'h', 'a', 'dis', 'rot', 'glow']) assert.ok(Number.isFinite(s[k]), `${key} ${s.art}.${k}`); assert.ok(s.a >= 0 && s.a <= 1.001 && (!s.wipe || s.wipe.slice(0, 2).every((v) => v >= 0 && v <= 1)), key); } }
    assert.ok(shown > 5, `${key} 看不到筆觸`); S.linger(2000); assert.equal(S.busy, false, key);
  }
  assert.ok(most <= 72, `同時 ${most} 張，超過上限`); assert.deepEqual(Object.keys(FX).filter((n) => !used.has(n)), [], '圖集裡有沒用到的圖樣');
  assert.ok(has('spells.webp') && fs.statSync(path.join(DIR, 'spells.webp')).size < 2100 * 1024, '法術圖集太大');
});
test('地圖原畫：每間房都有地磚、43 個板塊都有島，向量外觀的接口齊全', async () => {
  const w = createGfxWorld({ logger() {} }), rooms = [...w.rooms.values()].filter((r) => /^w-(renjie|lingjie|xianjie)/.test(r.id)), used = {}; assert.ok(rooms.length > 1300);
  for (const r of rooms) { const t = tileOf({ id: r.id, name: r.name, biome: biomeOf(r.id)?.[0], hasShop: false }); assert.ok(TILE[t], `${r.name} → ${t}`); used[t] = (used[t] || 0) + 1; }
  assert.ok(Object.keys(used).length >= 48, `只用到 ${Object.keys(used).length} 種`); assert.ok(Math.max(...Object.values(used)) / rooms.length < 0.12, '某一種地磚用得太多');
  for (const [name, want] of [['溪國竹林', 'bamboo'], ['溪國古渡', 'dock'], ['越國傳送驛站', 'portal'], ['嘉元城南街', 'street'], ['越國藥田', 'herbs'], ['黃楓谷藥園', 'herbs'], ['越國祖塔', 'pagoda'], ['玄骨囚牢秘室', 'prison'], ['落日峰試煉崖', 'arena'], ['積鱗空境・空境斷橋', 'bridge']]) assert.equal(tileOf({ id: 'w-renjie-x/a', name, biome: 'mountain' }), want, name);
  assert.equal(tileOf({ id: 'w-renjie-x/a', name: '太南小會坊市', biome: 'town', hasShop: true }), 'street'); assert.equal(tileOf({ id: 'w-lingjie-x/a', name: '魔皇大殿', biome: 'demon' }), 'spire');
  assert.deepEqual(Object.keys(ISLE).sort(), Object.keys(ISLES).sort()); for (const p of Object.keys(PAGE)) assert.ok(has(`map/${p}.webp`), p); for (const s of ['renjie', 'lingjie', 'xianjie']) assert.ok(has(`map/sky-${s}.webp`)); assert.ok(fs.readdirSync(path.join(DIR, 'map')).every((f) => fs.statSync(path.join(DIR, 'map', f)).size < 1600 * 1024));
  // 以最小的節點工廠實際畫一次：狀態、標記位置、當前位置
  const sv = (tag, at2, ...c) => ({ tag, at: { ...at2 }, c: c.flat(9).filter(Boolean), style: {}, setAttribute(k, v) { this.at[k] = v; } }), all = (n) => [n, ...(n.c || []).flatMap(all)], skin = createMapSkin({ base: '', vector: { ...vectorSkin }, me: () => 'hanli', wrap: { dataset: {} } });
  const lift = skin.badges(sv, 10, 20, [['師', '師父']]), g = skin.tile(sv, { id: 'w-renjie-x/a', name: '七玄門外院', biome: 'sect' }, 10, 20, { cur: true, n: 1 }), nodes = all(g); assert.ok(nodes.some((n) => n.at?.class === 'box') && nodes.some((n) => n.at?.class === 'me-pin') && /translate/.test(lift.at.transform)); assert.ok(!all(g).some((n) => Object.values(n.at || {}).some((v) => /NaN|undefined/.test(String(v)))));
  const isle = all(skin.island(sv, { x: 0, y: 0, w: 200, h: 80 }, { id: 'w-renjie-dajin' }, { cur: true, sel: false, top: 43 })); assert.ok(isle.filter((n) => n.tag === 'image').length === 2 && !isle.some((n) => Object.values(n.at || {}).some((v) => /NaN|undefined/.test(String(v)))));
});
test('御劍雲海：三界每座島都有立體素材、不重疊、任兩島都飛得到，入口真的存在', () => {
  const w = createGfxWorld({ logger() {} }), rooms = [...w.rooms.values()], all = [];
  for (const realm of ['renjie', 'lingjie', 'xianjie']) {
    const { blocks, links } = w.d.ui[`${realm}Overview`](), L = arrange(blocks); assert.deepEqual(arrange(blocks), L, '佈局每次要相同'); all.push(...blocks.map((b) => b.id.slice(2)));
    for (const a of L) for (const b of L) if (a.id < b.id) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > GAP * 0.97 && Math.hypot(a.x - b.x, a.z - b.z) > (a.w + b.w) * 0.55, `${a.id}、${b.id} 太近`);
    for (const l of links) assert.ok(L.some((i) => i.id === l.a) && L.some((i) => i.id === l.b), `${l.a}→${l.b}`);
    for (const b of blocks) assert.ok(rooms.some((r) => r.name === b.entry && r.id.startsWith(`${b.id}/`)), `${b.id} 的入口「${b.entry}」不在島上`);
    const P = createPilot(L), S = P.state; for (const from of L) for (const to of L) { if (from === to) continue; P.start(from.id); assert.equal(S.near, from.id); P.go(to.id); let t = 0; while (S.mode === 'auto' && t < 20000) { P.step(40); t += 40; } assert.ok(S.mode === 'hover' && S.near === to.id, `${from.id} 飛不到 ${to.id}`); }
    // 亂飛也不會飛丟、鑽雲、穿島
    P.start(L[0].id); let far = 0; for (let n = 0; n < 6000; n++) { P.step(40, { steer: [Math.sin(n * 0.013) * (n % 700 < 300 ? 1 : 0), Math.sin(n * 0.021)], gas: n % 900 < 500 ? 1 : 0 }); far = Math.max(far, Math.hypot(S.x, S.z)); assert.ok(S.y > LOW - 6 && S.y < HIGH + 12 && [S.x, S.y, S.z, S.yaw, S.pitch, S.bank].every(Number.isFinite), `第 ${n} 步 ${S.y}`); for (const i of L) assert.ok(Math.hypot(S.x - i.x, S.z - i.z) > i.w * 0.42 || Math.abs(S.y - i.y) > i.w * 0.3, `穿過 ${i.id}`); } assert.ok(far < P.edge + 170, `飛出去 ${far}`);
    assert.ok(P.jump(L[1].id) && S.near === L[1].id && S.mode === 'hover'); assert.equal(P.go('沒有這座島'), false); assert.ok(has(`fly/sky-${realm}.webp`));
  }
  assert.equal(all.length, 43); for (const id of all) assert.ok(FLY[id]?.length === 3 && has(`fly/${id}.webp`), `${id} 沒有立體素材`);
  for (const f of ['rider', 'cloud', 'deco', 'sea']) assert.ok(has(`fly/${f}.webp`), f); assert.deepEqual(Object.keys(FLY.rider).sort(), ['hera_go', 'hera_turn', 'hero_go', 'hero_turn']);
  assert.ok(fs.readdirSync(path.join(DIR, 'fly')).reduce((n, f) => n + fs.statSync(path.join(DIR, 'fly', f)).size, 0) < 6 * 1048576, '雲海素材太大');
});
test('洞府格局：房間、名稱、連通與引擎一致；門洞成對，陳設都有圖且不擋人', () => {
  const defs = [1, 2, 3].flatMap((t) => (CAVE_TIERS[t].rooms || CAVE_TIERS[t].extraRooms).map((r) => ({ ...r, tier: t }))); assert.deepEqual(Object.keys(ROOMS).sort(), [...CAVE_ROOM_KEYS].sort());
  for (const r of defs) { assert.deepEqual([ROOMS[r.key].name, ROOMS[r.key].desc, ROOMS[r.key].tier], [r.name, r.desc, r.tier], r.key); for (const o of Object.values(r.exits)) assert.ok(LINKS.some((l) => l.includes(r.key) && l.includes(o)), `${r.key}→${o}`); } for (const t of [1, 2, 3]) assert.equal(TIERS[t], CAVE_TIERS[t].name);
  assert.equal(LINKS.length, defs.reduce((n, r) => n + Object.keys(r.exits).length, 0) - (defs.filter((r) => r.tier === 1).length - 1)); // 一階的出口兩邊都列，其餘只列一邊
  for (const t of [1, 2, 3]) {
    const d = sample(t), next = Object.entries(ROOMS).filter(([, r]) => r.tier === t + 1).map(([key, r]) => ({ key, ...r })), L = layout(d.rooms, next); assert.equal(d.rooms.length, CAVE_TIERS[t].roomCount); assert.equal(L.links.filter((l) => !l.ghost).length, d.rooms.length - 1, '每間房都走得到');
    for (const r of L.rooms) { for (const [s, [dx, dz]] of Object.entries(SIDES)) { if (r.walls[s] !== 'door') continue; const o = L.rooms.find((x) => x.x === r.x + dx && x.y === r.y + dz), back = Object.keys(SIDES).find((k) => SIDES[k][0] === -dx && SIDES[k][1] === -dz); assert.ok(o && o.walls[back] === 'door', `${r.key} 的 ${s} 門通往實牆`); } if (r.ghost) assert.ok(Object.values(r.walls).every((w) => w !== 'door')); }
  }
  for (const [k, D] of Object.entries(DECOR)) { assert.ok(ROOMS[k] && D.props.some((p) => p[4]) === (k !== 'gate'), k); for (const [art, x, z, h] of D.props) { assert.ok(PROPS[art], `缺陳設 ${art}`); assert.ok(Math.abs(x) < HALF && Math.abs(z) < HALF && h < 8, `${k} ${art}`); } for (let i = 0; i < 5; i++) { const [x, z] = standAt(i); assert.ok(D.props.every((p) => Math.hypot(p[1] - x, p[2] - z) > 1.2), `${k} 第 ${i} 人站到陳設裡`); } }
  for (let i = 0; i < 14; i++) { const [x, z] = standAt(i); assert.ok(Math.abs(x) < HALF && Math.abs(z) < HALF); for (let j = 0; j < i; j++) assert.ok(Math.hypot(standAt(j)[0] - x, standAt(j)[1] - z) > 0.8); }
  for (const a of ['moongate', 'doors', 'flag_jade', 'flag_gold', 'chest_open', 'stalagmite', 'violet', 'orchid', 'peach']) assert.ok(PROPS[a], a); assert.ok(MOON[2] > 0.2 && MOON[2] < 0.45 && DOOR.y - DOOR.r > 0.2);
  for (const k of Object.keys(ROOMS)) assert.ok(has(`cave/room-${k}.webp`), k); for (const f of ['props', 'props-z', 'rock', 'ground', 'path', 'sky-renjie', 'sky-lingjie', 'sky-xianjie']) assert.ok(has(`cave/${f}.webp`), f);
  assert.ok(fs.readdirSync(path.join(DIR, 'cave')).reduce((n, f) => n + fs.statSync(path.join(DIR, 'cave', f)).size, 0) < 9 * 1048576, '洞府素材太大');
});
test('洞府按鈕：每一顆都交給真的引擎執行，能按的都有效、不能按的都說明原因', async () => {
  const w = makeWorld({ seed: 45 }), { player: p, s, out } = await createPlayer(w, { id: 'cavebtn', name: '韓厲', origin: '4' }), snap = () => w.d.ui.build(p, 'cave'), press = async (a) => { out.length = 0; await s.input(a.cmd); const t = out.join(''); assert.ok(t.trim() && !/未知的 cave|沒有這個指令|不認得|用法：/.test(t), `${a.cmd}：${t.slice(0, 80)}`); return t; };
  p.gold = 5e6; w.d.move.teleport(p, [...w.rooms.values()].find((r) => r.zone.startsWith('w-xianjie-') && w.d.cave.canEstablishHere(p, r).ok)); assert.equal(w.d.cave.establish(p, '試劍洞').ok, true);
  const find = (key, re) => { const a = actionsOf(snap(), key).find((x) => re.test(x.label)); assert.ok(a, `${key} 沒有「${re}」`); return a; };
  assert.equal(find('hall', /打坐/).why, '先歸洞'); await press(find('hall', /玉簡直達/)); assert.equal(snap().hereKey, 'hall'); assert.equal(find('hall', /打坐/).why, ''); assert.ok(!actionsOf(snap(), 'hall').some((a) => /走過去|直達/.test(a.label)));
  for (const k of CAVE_ROOM_KEYS) if (snap().hereKey !== k) { await press(find(k, /走過去/)); assert.equal(snap().hereKey, k); }
  const ward = snap().wardLevel, arr = snap().arrayLevel; await press(find('array_core', /護洞禁制/)); await press(find('array_core', /護府大陣/)); assert.deepEqual([snap().wardLevel, snap().arrayLevel], [ward + 1, arr + 1]);
  assert.equal(find('vault', /領取/).why, '石庫是空的'); p.cave.list[0].storehouse.gold = 777; const gold = p.gold; await press(find('vault', /領取/)); assert.equal(p.gold, gold + 777); p.gold = 0; assert.match(find('array_core', /護洞禁制/).why, /還差/);
  for (const a of postings(snap(), 'yard')) assert.match(a.cmd, /^cave guard (partner|puppet|avatar) .+ yard$/); await press(find('gate', /出洞/)); assert.equal(snap().inCave, false);
  // 還能擴建的：下一階的房間只有「擴建」，修為不夠時說清楚
  const q = await createPlayer(w, { id: 'cavetwo', name: '厲飛雨', origin: '2' }); q.player.gold = 5e6; w.d.move.teleport(q.player, [...w.rooms.values()].find((r) => r.zone.startsWith('w-lingjie-') && w.d.cave.canEstablishHere(q.player, r).ok)); assert.equal(w.d.cave.establish(q.player, '').ok, true); const e = w.d.ui.build(q.player, 'cave'), up = actionsOf(e, 'time_tower'); assert.equal(e.tier, 2); assert.ok(up.length === 1 && up[0].cmd === 'cave upgrade' && up[0].confirm && /需 L2027/.test(up[0].why));
});
test('法寶立體模型：二十四件齊全、面數在預算內、頂點與貼圖座標合理，說明與引擎一致', () => {
  assert.equal(GALLERY.length, 24); assert.deepEqual(LIST, relicList(), '法寶清單過期，請重跑 node tools/relic.mjs'); const ids = GALLERY.map((g) => g.id).sort(); assert.deepEqual(Object.keys(LOOK).sort(), ids); assert.deepEqual(Object.keys(RELIC).sort(), ids); let total = 0;
  for (const id of ids) for (const f of [id, ...(LOOK[id].fx === 'swords' ? [`${id}-lo`] : [])]) {
    const p = path.join(DIR, 'relic', `${f}.json`), j = JSON.parse(fs.readFileSync(p, 'utf8')), buf = (s) => { const b = Buffer.from(s, 'base64'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, P = new Int16Array(buf(j.p)), uv = new Uint16Array(buf(j.uv)), nr = new Int8Array(buf(j.nr)), sd = new Uint8Array(buf(j.sd)), I = new Uint16Array(buf(j.i)); total += fs.statSync(p).size;
    assert.ok(P.length === j.n * 3 && uv.length === j.n * 3 && nr.length === j.n * 4 && sd.length === j.n && I.length % 3 === 0, `${f} 長度不符`); assert.ok(I.length / 3 > 600 && I.length / 3 <= 15000, `${f} ${I.length / 3} 面`); assert.ok(I.every((v) => v < j.n), `${f} 索引超出`); let lo = 1e9, hi = -1e9, thick = 0, bad = 0; for (let i = 0; i < j.n; i++) { lo = Math.min(lo, P[i * 3 + 1]); hi = Math.max(hi, P[i * 3 + 1]); thick = Math.max(thick, Math.abs(P[i * 3 + 2])); if (Math.abs(Math.hypot(nr[i * 4], nr[i * 4 + 1], nr[i * 4 + 2]) / 127 - 1) > 0.05) bad++; } assert.ok(thick / j.k > 0.01 && thick / j.k < 1.05 && Math.max(hi, -lo) / j.k < 1.1, `${f} 尺寸 ${thick / j.k}`); assert.ok(bad < j.n * 0.01, `${f} 法線 ${bad}`);
  }
  for (const id of ids) assert.ok(has(`relic/${id}.webp`), id); assert.ok(has('relic/hall.webp')); assert.ok(total / 1048576 < 7.5, `模型共 ${(total / 1048576).toFixed(1)} MB`);
});
test('儀式素材：男女坐姿與飛昇、孤峰、天門、法輪、天幕都在', () => {
  for (const f of ['altar', 'gate', 'hera_rise', 'hera_sit', 'hero_rise', 'hero_sit']) assert.ok(RITE[f], f); for (const f of [...Object.keys(RITE), 'wheel', 'lotus', 'sky-storm', 'sky-dawn']) assert.ok(has(`rite/${f}.webp`), f); for (const f of ['xianjie-zhongtu', 'xianjie-beihan', 'xianjie-manhuang', 'lingjie-tianyuan', 'lingjie-lingzu', 'lingjie-feiling']) assert.ok(has(`fly/${f}.webp`), f);
  assert.ok(fs.readdirSync(path.join(DIR, 'rite')).reduce((n, f) => n + fs.statSync(path.join(DIR, 'rite', f)).size, 0) < 5 * 1048576, '儀式素材太大');
});
test('主角換裝：每件身體護具都有對應，七套造型男女各九個動作與打坐、飛昇齊全', () => {
  const w = createGfxWorld({ logger() {} }), body = [...w.protos].filter(([, p]) => p.armor?.slot === 'body').map(([id]) => id); assert.deepEqual(ATTIRE, attireList(), '衣裝清單過期，請重跑 node tools/attire.mjs');
  for (const id of Object.keys(WEAR)) assert.ok(body.includes(id), `${id} 不是引擎裡的身體護具`); assert.deepEqual(ATTIRE.flatMap((a) => a.items.map((i) => i.id)).sort(), body.sort(), '有護具沒有歸到任何一套');
  assert.deepEqual(ATTIRE[0].items.map((i) => i.name).sort(), ['粗布麻衣', '道袍', '麻布道袍'].sort(), '只有布衣類維持原樣'); const base = Object.keys(CAST.hero.poses).sort(), seen = new Set();
  for (const id of body) for (const female of [false, true]) { const d = dressOf({ female, wear: id }), [look, dye] = WEAR[id] || []; assert.equal(d.id, `${female ? 'hera' : 'hero'}${look && look !== 'qing' ? `_${look}` : ''}`, id); assert.deepEqual(d.dye, dye || null); if (dye) assert.ok(dye.every((v) => v >= 0.7 && v <= 2.1), id); seen.add(`${d.id}|${d.dye}`); }
  assert.equal(seen.size, (body.length - 3 + 1) * 2, '每件護具穿起來都不同樣子（布衣類共用一種）'); assert.deepEqual(dressOf({}), { id: 'hero', dye: null }); assert.deepEqual(dressOf({ wear: '沒有這件' }), { id: 'hero', dye: null });
  for (const k of Object.keys(LOOKS)) if (k !== 'qing') for (const who of ['hero', 'hera']) {
    const id = `${who}_${k}`, c = CAST[id], b = CAST[who]; assert.deepEqual(Object.keys(c.poses).sort(), base, id); assert.ok(Math.abs(c.tall / b.tall - 1) < 0.08, `${id} 身高與布衣差太多`); for (const p of base) assert.ok(Math.abs(c.poses[p].h / b.poses[p].h - 1) < 0.22, `${id} ${p} 的比例與布衣差太多：${c.poses[p].h}／${b.poses[p].h}`);
    assert.ok(RITE[`${id}_sit`] && RITE[`${id}_rise`] && has(`rite/${id}_sit.webp`) && has(`rite/${id}_rise.webp`), `${id} 缺打坐或飛昇`);
  }
  // 離線版：衣色跟著換，同一套相同、不同套不同
  const tone = (wear) => attireOf({ kind: 'player', name: '甲', tier: 1, wear }).main, some = ['qing', 'can', 'xuan', 'bing', 'jin', 'xian', 'ming', 'ziwei'].map((k) => tone(Object.keys(WEAR).find((id) => WEAR[id][0] === k))); assert.equal(new Set([tone(null), ...some]).size, 9);
});
test('主角換裝：穿上、換下當場通知畫面，場景資料也帶著', async () => {
  const w = makeWorld({ seed: 5 }), { s, player: p } = await createPlayer(w, { id: 'dressa', name: '厲飛雨' }), got = []; s.conn.panels = true; s.conn.data = (t, d) => { if (t === 'attire') got.push({ wear: d.wear, name: d.name }); };
  assert.equal(w.d.view.scene(p).me.wear, p.equip.body?.protoId || null); const it = w.clone('renjie/sj-rj-t1-body'); it.moveTo(p); await s.input('remove all'); got.length = 0;
  await s.input(`wear ${it.name}`); assert.deepEqual(got.at(-1), { wear: 'renjie/sj-rj-t1-body', name: '青布道袍' }); assert.equal(w.d.view.scene(p).me.wear, 'renjie/sj-rj-t1-body'); const n = got.length; await s.input('look'); assert.equal(got.length, n, '沒換就不重送'); await s.input(`remove ${it.name}`); assert.deepEqual(got.at(-1), { wear: null, name: null });
});
test('主角兵器：170 件都有造型、每個姿勢都有握點、組合後的畫布放得下', () => {
  const w = createGfxWorld({ logger() {} }), all = [...w.protos].filter(([, p]) => p.weapon?.skill), hold = { sword: /^(sw_|x_zhanling|x_wanjian)/, blade: /^(bl_|st_halberd|x_banner)/, staff: /^(st_|x_(pingtian|baling|hammer|spear))/, whip: /^wh_/, spells: /^(wa_|x_(fan|drum|gourd|wheel2?|orb|banner))/, unarmed: /^(ga_|x_ring)/ };
  assert.equal(all.length, 170); for (const id of Object.keys(ARMORY)) assert.ok(all.some(([k]) => k === id), `${id} 不是引擎裡的兵器`); assert.deepEqual(WEAPONS, weaponList(), '兵器清單過期，請重跑 node tools/attire.mjs');
  const seen = new Map(), used = new Set(); for (const [id, p] of all) { const a = ARMORY[id]; assert.ok(a, `${p.name}（${id}）沒有對應造型`); assert.match(a[0], hold[p.weapon.skill], `${p.name} 的造型與類別不符`); assert.ok(ARMS[a[0]], a[0]); used.add(a[0]); const k = a.join('|'), was = seen.get(k); assert.ok(!was || was === p.name, `${p.name} 和 ${was} 長得一模一樣`); seen.set(k, p.name); if (a[1]) assert.ok(a[1].every((v) => v >= 0.5 && v <= 1.6), id); }
  assert.deepEqual(Object.keys(ARMS).filter((k) => !used.has(k)), [], '有畫了沒用到的兵器'); assert.equal(armOf(null), null); assert.deepEqual(armOf({ id: '新兵器', cat: 'staff' }), ['st_iron']); assert.equal(armOf({ id: '怪東西', cat: '沒這類' }), null);
  const bodies = Object.keys(CAST).filter((id) => /^her[oa](_[a-z]+)?$/.test(id)); assert.equal(bodies.length, 16); assert.deepEqual(Object.keys(GRIP).sort(), bodies.sort());
  for (const b of bodies) for (const p of Object.keys(CAST[b].poses)) { const g = GRIP[b][p], [, , W, H] = PACK[b][p]; assert.ok(g.at[0] > -10 && g.at[0] < W + 10 && g.at[1] > -10 && g.at[1] < H + 10, `${b} ${p} 握點在圖外`); assert.ok(Math.abs(Math.hypot(...g.to) - 1) < 0.01 && g.fist.length >= 1 && g.u > 0.8 && g.u < 2.2, `${b} ${p}`); }
  for (const b of ['hero', 'hera_ziwei']) for (const look of Object.keys(ARMS)) { const id = outfit({ id: b }, [look]), c = CAST[id], o = CAST[b]; assert.equal(outfit({ id: b }, [look]), id); assert.equal(c.poses.idle.h, o.poses.idle.h, `${id} 站姿高度不能變`); assert.ok(c.face[0] >= o.face[0] - 1e-6 && Math.abs(c.face[1] - o.face[1]) < 1e-9); for (const p of Object.keys(o.poses)) assert.ok(c.poses[p].h >= o.poses[p].h - 1e-6 && c.poses[p].h < o.poses[p].h * 2.6 && c.poses[p].foot > 0 && c.poses[p].foot < 1, `${id} ${p} ${c.poses[p].h}`); }
  assert.equal(outfit({ id: 'hero' }, null), 'hero'); assert.notEqual(outfit({ id: 'hero', dye: [0.7, 1.9, 1.5] }, null), 'hero'); assert.ok(has('arms.webp'));
});
test('人物與場景素材不超過規格上限', () => {
  const kb = (d) => fs.readdirSync(path.join(DIR, d)).reduce((n, f) => n + fs.statSync(path.join(DIR, d, f)).size, 0) / 1024;
  assert.ok(kb('scenes') / ARTS.length < 1229, '場景每張 1.2 MB');
  for (const id of Object.keys(CAST)) assert.ok(fs.readdirSync(path.join(DIR, 'cast')).filter((f) => f.startsWith(`${id}.`)).reduce((n, f) => n + fs.statSync(path.join(DIR, 'cast', f)).size, 0) < 2 * 1048576, id);
});

test('主角配件：頭冠、鞋、手套、飾品 107 件都有外觀，圖集與標記齊全', () => {
  assert.deepEqual(TRIMS, gearList(), '配件清單過期，請重跑 node tools/attire.mjs'); assert.deepEqual(TRIMS.map((x) => [x.part, x.items.length]), [['head', 20], ['feet', 20], ['hands', 19], ['acc', 48]]);
  const all = TRIMS.flatMap((x) => x.items.map(([id]) => id)), KINDS = { head: ['cr'], feet: ['bo'], hands: ['gl'], acc: ['br', 'mi', 'be', 'pe', 'ma', 'ho'] }; assert.deepEqual([...all].sort(), Object.keys(GEARS).sort());
  for (const { part, items } of TRIMS) for (const [id, name] of items) { const [look, tint] = GEARS[id]; assert.ok(KINDS[part].includes(look.slice(0, 2)), `${name} 的造型放錯部位`); assert.ok(GEAR[look] || MATS[look], `${name} 沒有圖`); assert.ok(!tint || (tint.length === 3 && tint.every((v) => v > 0.4 && v < 1.6)), name); }
  for (const part of ['head', 'feet', 'hands']) { const l = TRIMS.find((x) => x.part === part).items.map(([id]) => JSON.stringify(GEARS[id])); assert.equal(new Set(l).size, l.length, `${part} 有兩件長得一樣`); }
  for (const who of ['hero', 'hera']) for (const k of ['', '_can', '_xuan', '_bing', '_jin', '_xian', '_ming', '_ziwei']) for (const p of ['idle', 'ready', 'strike', 'cast', 'chop', 'guard', 'hurt', 'walk', 'down']) { const s = SPOTS[who + k][p]; assert.ok(s.head.length === 4 && s.face.length === 5 && s.belt.length === 5 && s.foot.length >= 1 && s.foot.every((f) => f.length === 6 && f.every(Number.isFinite)) && s.k > 0.2, `${who + k} ${p}`); }
  for (const b of ['hero', 'hera_xuan']) for (const look of Object.keys(GEAR)) { const part = Object.keys(KINDS).find((k) => KINDS[k].includes(look.slice(0, 2))), id = outfit({ id: b }, null, { [part]: [look] }), c = CAST[id], o = CAST[b], rise = (x) => (1 - x.face[1]) * x.poses.idle.h; assert.ok(id.includes(`~${''}`) && Math.abs(rise(c) - rise(o)) < 1e-6, `${id} 臉的高度變了`); assert.ok(c.poses.idle.h < o.poses.idle.h * 1.12, id); for (const p of Object.keys(o.poses)) assert.ok(c.poses[p].h < o.poses[p].h * 1.9 && c.poses[p].foot > 0 && c.poses[p].foot < 1, `${id} ${p}`); }
  assert.ok(has('gear.webp')); assert.equal(kitOf(null), null); assert.equal(kitOf({ head: null, feet: null }), null); assert.deepEqual(kitOf({ head: 'xian/sj-x1-head' }), { head: ['cr_star'] }); assert.equal(kitOf({ feet: '沒有這件' }).feet[0], 'bo_cloth'); assert.deepEqual(PARTS, ['head', 'feet', 'hands', 'acc']);
});

test('主角配件：穿脫當場通知，資料只有代號', async () => {
  const w = makeWorld({ seed: 5 }), { player: p } = await createPlayer(w, { id: 'dressg', name: '厲飛雨' }); p.level = 5000; const put = (id) => { const it = w.clone(id); it.moveTo ? it.moveTo(p) : p.receive(it); p.equip[it.armor.slot] = it; };
  p.equip.head = p.equip.feet = p.equip.hands = p.equip.accessory = null; assert.equal(gearOf(p), null); put('xian/sj-x1-head'); put('renjie/sj-rj-t2-feet'); put('renjie/huangluo-san');
  assert.deepEqual(gearOf(p), { head: 'xian/sj-x1-head', feet: 'renjie/sj-rj-t2-feet', hands: null, acc: 'renjie/huangluo-san' }); assert.ok(JSON.stringify(gearOf(p)).length < 200);
});

test('併包：併進包裡的素材，程式不可以直接用原路徑讀', () => {
  const ROOT = path.join(DIR, '..'), walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name === 'node_modules' || e.name === 'assets' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : /\.js$/.test(e.name) && !/\.gen\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
  const dirs = new Set(Object.keys(BAGS).map((k) => k.split('/')[0])); assert.ok(dirs.has('rite') && dirs.has('scenes') && dirs.has('fly') && dirs.has('relic'));
  for (const f of walk(ROOT)) { if (!dirs.has('cave') && path.relative(ROOT, f).startsWith('cave')) continue; /* 洞府素材目前沒有併包 */ const s = fs.readFileSync(f, 'utf8'); for (const m of s.matchAll(/loadAsync\(\s*`[^`]*\.webp`/g)) assert.fail(`${path.relative(ROOT, f)} 直接讀檔，要改走 pack.js 的 picture：${m[0]}`); }
});
