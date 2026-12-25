// 戰鬥演出（無畫面）：血量以引擎為準、落後時跳到最新、序號與換場、結束。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, MAX_LAG } from '../gfx/battle.js';
import { createSparks } from '../gfx/particles.js';
import { ICONS } from '../gfx/icons.js';
import { rng, noise1 } from '../gfx/util.js';
import { POSES } from '../gfx/figures.js';
import { armOf, GUARD, MOVES, moveOf, poseAt, STRIKE } from '../gfx/moves.js';
import { CUT_NAMES } from '../gfx/effects.js';

const make = () => createBattle({ settings: { flash: true, shake: true }, sparks: createSparks() });
const foe = (hp = 100) => ({ ref: '@7', name: '狼', shape: 'beast', hp });
const hit = (left, x = {}) => ({ t: 'attack', from: 'me', to: '@7', cat: 'sword', result: 'hit', dmg: 5, left, ...x });
const X = (r) => (r === 'me' ? 100 : 500), Y = () => 150;
const run = (b, ms, dt = 16) => { for (let t = 0; t < ms; t += dt) b.step(dt, X, Y, 90); };

test('動畫播完後的血量等於最後一個事件', () => {
  const b = make();
  b.push({ fightId: 'f1', seq: 0, foes: [foe(80)], events: [{ t: 'start' }, hit(95), hit(80)] });
  run(b, 3000);
  assert.equal(b.unit('@7').shown, 80);
  assert.equal(b.queue.length, 0);
});

test('一次塞入大量事件：積壓不超過 2 秒，略過的事件仍反映在血量', () => {
  const b = make();
  b.push({ fightId: 'f1', seq: 0, foes: [foe(10)], events: Array.from({ length: 24 }, (_, i) => hit(100 - i * 3, { big: i % 3 === 0 })) });
  const left = b.queue.reduce((n, e) => n + (e.big ? 760 : 340), 0);
  assert.ok(left <= MAX_LAG, `積壓 ${left}ms`);
  run(b, 4000);
  assert.equal(b.unit('@7').shown, 31);
});

test('重複或較舊的序號忽略；換一場時清空；結束後退場', () => {
  const b = make();
  b.push({ fightId: 'f1', seq: 1, foes: [foe(50)], events: [hit(50)] });
  b.push({ fightId: 'f1', seq: 1, foes: [foe(1)], events: [hit(1)] });
  run(b, 1500);
  assert.equal(b.unit('@7').shown, 50);
  b.push({ fightId: 'f2', seq: 0, foes: [{ ...foe(100), ref: '@8' }], events: [{ t: 'start' }] });
  assert.deepEqual(b.foes.map((f) => f.ref), ['@8']);
  let ended = 0;
  b.onEnd = () => { ended++; };
  b.push({ fightId: 'f2', seq: 1, foes: [], events: [{ t: 'down', to: '@8', dead: true }, { t: 'end', result: 'done' }] });
  run(b, 2500);
  assert.equal(ended, 1);
  assert.equal(b.on, false);
});

test('切回前景：不補播，直接顯示最新狀態', () => {
  const b = make();
  b.push({ fightId: 'f1', seq: 0, foes: [foe(20)], events: [hit(60), hit(20)] });
  b.skip();
  assert.equal(b.unit('@7').shown, 20);
  assert.equal(b.queue.length, 0);
});

test('圖示 64 個、路徑合法；姿態參數一致；偽亂數可重現', () => {
  assert.equal(Object.keys(ICONS).length, 64);
  for (const [k, d] of Object.entries(ICONS)) assert.match(d, /^M[\d\s.,\-MLHVCSQTAZmlhvcsqtaz]+$/, k);
  assert.deepEqual(Object.keys(POSES.attack), Object.keys(POSES.idle));
  assert.deepEqual([rng(5)(), rng(5)()], [rng(5)(), rng(5)()]);
  const n = noise1(rng(1));
  for (let x = -3; x < 140; x += 0.7) assert.ok(n(x) >= 0 && n(x) <= 1);
});

test('要角與特效登錄完整：12 位要角、九靈根火花各不同、飛劍不影響血量', async () => {
  const { LOOK, LOOK_WASH, LOOK_HEIGHT } = await import('../gfx/looks.js');
  const { LOOKS } = await import('../core/content/looks.js');
  const { SPARKS, sparkOf } = await import('../gfx/effects.js');
  const { ELEMENTS } = await import('../gfx/palette.js');
  for (const table of [LOOK, LOOK_WASH, LOOK_HEIGHT]) assert.deepEqual(Object.keys(table).sort(), [...LOOKS].sort(), '引擎與畫面的要角清單必須一致');
  const shapes = Object.keys(ELEMENTS).map(sparkOf);
  assert.equal(new Set(shapes).size, 9);
  for (const s of shapes) assert.equal(typeof SPARKS[s].draw, 'function', s);
  const b = make();
  b.push({ fightId: 'f1', seq: 0, foes: [foe(40)], events: [hit(40, { big: true, el: 'thunder', skill: '大庚劍陣', swords: 12 })] });
  run(b, 3000);
  assert.equal(b.unit('@7').shown, 40);
  assert.equal(b.cuts.length, 0);
});

test('招式：每類武功的兵器、架式與動作各不相同；招名決定打法', () => {
  const at = (cat, skill, x = {}) => moveOf({ cat, skill, big: true, ...x });
  const kinds = { sword: '純陽斬', blade: '斷岳', whip: '雷龍', staff: '橫掃千軍', unarmed: '破空拳', spells: '火球' };
  const got = Object.entries(kinds).map(([c, n]) => at(c, n));
  assert.equal(new Set(got.map((m) => m.move)).size, 6, '六類動作互不相同');
  assert.equal(new Set(got.map((m) => m.cut)).size, 6, '六類軌跡互不相同');
  assert.equal(new Set(Object.values(GUARD).map((g) => JSON.stringify(g))).size, 7, '架式互不相同');
  for (const [cat, skill, move, cut] of [['unarmed', '玄冰掌', 'palm', 'palm'], ['unarmed', '噬魂血爪', 'claw', 'claws'], ['unarmed', '旋風腿', 'kick', 'heel'], ['unarmed', '輪迴一指', 'finger', 'beam'],
    ['spells', '五雷符', 'cast', 'paper'], ['spells', '鎮魔印', 'call', 'seal'], ['spells', '攝魂鈴', 'cast', 'chime'], ['spells', '九天雷法', 'call', 'sky'], ['staff', '破陣槍', 'pierce', 'lance'], ['whip', '仙藤纏靈', 'coil', 'bind']]) {
    assert.deepEqual([at(cat, skill).move, at(cat, skill).cut], [move, cut], skill);
  }
  assert.equal(at('sword', '大庚劍陣', { swords: 12 }).move, 'command');
  assert.equal(armOf('staff', '破陣槍'), 'spear');
  assert.equal(armOf('force'), 'unarmed', '未知類別當拳腳');
});

test('招式：普攻輪替、妖獸各有打法；影格齊全、出手時剛好打得到', () => {
  for (const shape of ['human', 'beast', 'bird', 'serpent', 'insect', 'golem', 'spirit']) for (const cat of ['sword', 'blade', 'whip', 'staff', 'unarmed', 'spells', 'force']) {
    const seen = new Set();
    for (let n = 0; n < 8; n++) for (const el of [null, 'fire', 'thunder', 'ice']) {
      const m = moveOf({ cat, el, skill: '無名' }, shape, n);
      assert.ok(MOVES[m.move], m.move);
      assert.ok(CUT_NAMES.includes(m.cut), `${shape} ${cat} ${m.cut}`);
      seen.add(m.move + m.cut);
    }
    if (shape === 'human') assert.ok(seen.size >= 2, `${cat} 普攻只有一種`);
  }
  const rest = GUARD.sword;
  for (const [k, m] of Object.entries(MOVES)) {
    for (let t = 0; t <= 1; t += 0.02) for (const v of Object.values(poseAt(k, t, rest))) assert.ok(Number.isFinite(v), k);
    assert.ok(m.frames.some(([t]) => t === STRIKE), `${k} 沒有出手影格`);
    if (m.reach) assert.ok(poseAt(k, STRIKE, rest).go >= 0.95, `${k} 出手時沒到位`);
    assert.ok(Math.abs(poseAt(k, 1, rest).arm - rest.arm) < 1e-6, `${k} 收勢沒回到架式`);
  }
});

test('主角打誰，右上血條就換成誰；手上也換成這一招的兵器', () => {
  const b = make();
  b.push({ fightId: 'f1', seq: 0, foes: [foe(90), { ...foe(90), ref: '@8' }], events: [{ t: 'attack', from: '@8', to: 'me', cat: 'unarmed', result: 'hit', dmg: 1, left: 99 }, hit(80)] });
  run(b, 1200);
  assert.equal(b.focus, '@7');
  assert.equal(b.unit('me').arm, 'sword', '手上換成這一招的兵器');
});
