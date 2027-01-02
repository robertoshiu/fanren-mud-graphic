// tests/cave-furnace.test.js — 定點野外大洞府（引擎 core/daemons/cave-abode.js）在圖形版的整合，與天火煉寶爐（異火詞綴／保底／不碎寶）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { FURNACE_FLAMES, FURNACE_PITY, FURNACE_MIN_LEVEL } from '../ext/daemons/furnace.js';
import { makeWorld, createPlayer } from './_helpers.mjs';

test('定點野外大洞府（引擎）：L230 門檻、仙界三階 10 房、面板快照、舊 16×16 格網存檔退費', async () => {
  const w = makeWorld({ seed: 41 });
  const cave = w.d.cave;
  const { player: mortal } = await createPlayer(w, { id: 'cavelow', name: '韓跑跑', origin: '1' });
  assert.match(cave.establish(mortal).msg, /L230/);
  assert.equal(w.d.ui.build(mortal, 'cave').established, false);

  const { player: p } = await createPlayer(w, { id: 'caveone', name: '韓天尊', origin: '4' });
  p.gold = 1e6;
  const wild = [...w.rooms.values()].find((r) => r.zone.startsWith('w-xianjie-') && cave.canEstablishHere(p, r).ok);
  w.d.move.teleport(p, wild);
  assert.equal(w.d.ui.build(p, 'cave').canOpenHere, true);
  const res = cave.establish(p, '天尊洞府');
  assert.equal(res.ok, true, res.msg);
  const snap = w.d.ui.build(p, 'cave');
  for (const key of ['established', 'tierName', 'roomCount', 'detectLevel', 'wardPower', 'arrayPower', 'guards', 'vault', 'rooms', 'benchPartners', 'guardChoices']) {
    assert.ok(key in snap, `cave 面板缺少 ${key}`);
  }
  assert.equal(snap.roomCount, 10);
  assert.equal(snap.rooms.length, 10);
  assert.equal(snap.guards.length, 1, '預設一尊護府靈傀');
  assert.equal(wild.exits[res.dir], undefined, '秘徑不進世界地圖出口');
  assert.deepEqual(w.validate(), []);

  // 舊圖形版 16×16 格網洞府存檔：退回一半設施造價與儲備，改為未開闢的新式洞府。
  const { player: old } = await createPlayer(w, { id: 'caveold', name: '舊洞主', origin: '4' });
  old.gold = 0;
  old.cave = { unlocked: true, plane: 'xianjie', tier: 3, reserve: 100, grid: [['array', 'garden'], ['alchemy']] };
  cave.ensureData(old);
  assert.equal(old.gold, 100 + 250 + 150 + 400);
  assert.equal(old.cave.list.length, 0);
});

test('天火煉寶爐：異火品階（凡火→噬靈天火）、詞綴池依爐火、10 次保底、失敗絕不碎寶、上限與洗煉', async () => {
  const w = makeWorld({ seed: 43 });
  const f = w.d.furnace;
  assert.deepEqual(FURNACE_FLAMES.map((x) => x.id), ['mortal', 'ganlan', 'wuse', 'ziluo', 'taiyang', 'taiyin', 'shiling']);
  assert.deepEqual(FURNACE_FLAMES.map((x) => x.tier), [1, 2, 3, 3, 4, 3, 5]);
  assert.equal(FURNACE_MIN_LEVEL, 459);
  assert.equal(FURNACE_PITY, 10);

  // L1 不可開爐
  const { player: mortal } = await createPlayer(w, { id: 'furnlow', name: '張鐵', origin: '1' });
  assert.match(f.open(mortal), /L459/);
  assert.equal(f.snapshot(mortal).opened, false);

  // L459 整合 core/daemons/flame.js 異火旗標與五色冰焰顯示名稱
  const { player: mid } = await createPlayer(w, { id: 'furnmid', name: '結丹修', origin: '1' });
  mid.level = 459;
  mid.flames = { stage: 4, has: { qianlan: false, puluo: false, taiyin: false, taiyang: true, shiling: false }, taiyinBoosted: false, infuse: null };
  mid.wuziColdNourished = true;
  assert.ok(f.flamesFor(mid).some((x) => x.id === 'taiyang'), 'p.flames.has.taiyang 應解鎖太陽精火');
  assert.equal(f.snapshot(mid).flames.find((x) => x.id === 'wuse')?.name, '五色冰焰', '五色寒焰滋養後應顯示五色冰焰');

  const { player: p } = await createPlayer(w, { id: 'furnone', name: '韓天尊', origin: '4' });
  p.gold = 200000; p.neili = 50000;
  assert.match(f.open(p), /天火煉寶爐/);
  assert.equal(f.snapshot(p).opened, true);
  assert.equal(f.snapshot(p).activeFlame, 'mortal');

  // 選定法寶胚體（仙界開局背包中的兵器／防具／法寶）
  const target = p.inv.find((o) => o.weapon || o.armor || o.type === 'treasure');
  assert.ok(target, '仙界開局應持有可投入爐心的法寶胚體');
  const targetUid = target.uid || target.id;
  assert.match(f.setTarget(p, target.name), /爐心/);
  assert.equal(f.snapshot(p).targetUid, targetUid);
  assert.match(f.setTarget(p, '不存在的法寶'), /找不到/);

  // 異火品階決定詞綴池：乾藍冰焰（tier2）無「劍陣威力」；太陽精火（tier4）有；未煉化異火不可用
  const { player: low } = await createPlayer(w, { id: 'furnlowb', name: '張鐵', origin: '1' });
  assert.match(f.setFlame(low, 'taiyang'), /尚未煉化|駕馭不了|尚未開爐/);

  assert.match(f.setFlame(p, 'ganlan'), /乾藍冰焰/);
  const sGanlan = f.snapshot(p);
  assert.equal(sGanlan.activeFlame, 'ganlan');
  assert.ok(sGanlan.previewAffixes.some((a) => a.name === '破魔'));
  assert.ok(!sGanlan.previewAffixes.some((a) => a.name === '劍陣威力'), 'tier2 爐火不應出現 tier3 詞綴');
  assert.match(f.setFlame(p, 'taiyang'), /太陽精火/);
  const sTaiyang = f.snapshot(p);
  assert.equal(sTaiyang.activeFlame, 'taiyang');
  assert.ok(sTaiyang.previewAffixes.some((a) => a.name === '劍陣威力'));
  assert.ok(sTaiyang.manaCost > 0 && sTaiyang.goldCost > 0);
  assert.match(f.setFlame(p, 'ziluo'), /紫羅極火/);
  assert.match(f.setFlame(p, 'wuse'), /五色寒焰/);
  assert.match(f.setFlame(p, 'taiyang'), /太陽精火/);

  // 靈材加成：加入靈材應實際提高 snapshot.chance 與預覽詞綴數值
  const baseChance = f.snapshot(p).chance;
  const baseDmgPreview = f.snapshot(p).previewAffixes.find((a) => a.key === 'dmgPct').text;
  const mat = w.clone('common/lingxi-crystal');
  mat.moveTo(p);
  assert.match(f.addMaterial(p, mat.name), /成功率 \+6%/);
  assert.ok(f.snapshot(p).chance > baseChance, '投入靈材應提高成功率');
  assert.notEqual(f.snapshot(p).previewAffixes.find((a) => a.key === 'dmgPct').text, baseDmgPreview, '投入靈材應提高詞綴數值');
  assert.equal(f.snapshot(p).matBonusPct, 15);

  const origChance = w.rng.chance;
  w.rng.chance = () => false; // 強制失敗，驗證保底與不碎寶
  try {
    const invCount = p.inv.length;
    for (let i = 1; i <= FURNACE_PITY - 1; i++) {
      p.neili = 50000; p.gold = 200000;
      const out = f.fire(p);
      assert.match(out, /詞綴未成/, `第 ${i} 次應失敗`);
      assert.match(out, /安然無損/);
      assert.equal(f.ensure(p).pity, i);
      assert.ok(p.inv.includes(target), '煉寶失敗不得移除或毀損法寶胚體');
      assert.equal(target.uid || target.id, targetUid, '法寶 uid 不得變更');
      assert.equal((target.furnaceAffixes || []).length, 0, '失敗不得賦予詞綴');
      assert.equal(p.inv.length, invCount);
    }
    assert.equal(f.willGuarantee(p), true, '連續失敗 9 次後第 10 次應為保底必成');
    assert.equal(f.successChance(p), 1, '保底時成功率應為 100%');
    p.neili = 50000; p.gold = 200000;
    const win = f.fire(p);
    assert.match(win, /煉寶大成/);
    assert.equal(f.ensure(p).pity, 0, '成功後保底計數歸零');
    assert.ok(p.inv.includes(target));
    assert.equal(target.furnaceAffixes.length, 1);
    const aff = target.furnaceAffixes[0];
    assert.ok(aff.key in target.mods && target.mods[aff.key] > 0, '詞綴應寫入裝備 mods');
    assert.ok(/破魔|神識增幅|法體共鳴|雷抗|劍陣威力|靈動|噬靈/.test(aff.name));

    // 法力／靈石不足：不消耗、不改變詞綴
    const affCount = target.furnaceAffixes.length;
    p.neili = 0; p.gold = 200000;
    assert.match(f.fire(p), /法力不足/);
    p.neili = 50000; p.gold = 0;
    assert.match(f.fire(p), /靈石不足/);
    assert.equal(target.furnaceAffixes.length, affCount);
    assert.equal(f.ensure(p).pity, 0);
  } finally {
    w.rng.chance = origChance;
  }

  // 滿 4 條詞綴上限阻擋，且不扣除資源；resetAffixes 洗去重煉不損毀裝備
  w.rng.chance = () => true;
  try {
    for (let i = 0; i < 3; i++) {
      p.neili = 50000; p.gold = 200000;
      assert.match(f.fire(p), /煉寶大成/);
    }
    assert.equal(target.furnaceAffixes.length, 4);
    const goldBefore = p.gold, neiliBefore = p.neili;
    assert.match(f.fire(p), /已滿 4 條/);
    assert.equal(p.gold, goldBefore);
    assert.equal(p.neili, neiliBefore);

    const modsBefore = { ...target.mods };
    assert.match(f.resetAffixes(p), /洗去/);
    assert.equal(target.furnaceAffixes.length, 0);
    assert.ok(p.inv.includes(target), '洗煉後裝備仍應保留');
    assert.notDeepEqual(target.mods, modsBefore);
  } finally {
    w.rng.chance = origChance;
  }

  // 靈材加成實測寫入詞綴數值（失敗前清 materials 修正）
  w.rng.chance = () => true;
  try {
    const m2 = w.clone('common/lingxi-crystal'); m2.moveTo(p);
    f.addMaterial(p, m2.name);
    const pickOrig = w.rng.pick;
    w.rng.pick = (pool) => pool.find((x) => x.key === 'dmgPct') || pool[0];
    try {
      p.neili = 50000; p.gold = 200000;
      f.fire(p);
      assert.ok(target.furnaceAffixes[0].value > Math.round(4 * (1 + (4 - 1) * 0.4)), '靈材應實際放大淬出詞綴數值');
    } finally {
      w.rng.pick = pickOrig;
    }
  } finally {
    w.rng.chance = origChance;
  }

  // 取出胚體：物品仍在背包且保留詞綴；爐心淨空；快照含新欄位
  const snapBeforeTake = f.snapshot(p);
  for (const key of ['targetUid', 'targetAffixes', 'maxAffixes', 'matBonusPct', 'gearChoices', 'matChoices', 'flames', 'activeFlame', 'materials', 'manaCost', 'previewAffixes', 'pityCount']) {
    assert.ok(key in snapBeforeTake, `furnace snapshot 缺少 ${key}`);
  }
  assert.ok(snapBeforeTake.gearChoices.length >= 1);
  assert.equal(snapBeforeTake.targetAffixes.length, 1);
  assert.match(f.take(p), /取出/);
  assert.equal(f.snapshot(p).targetUid, null);
  assert.ok(p.inv.includes(target));
});
