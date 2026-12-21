// tests/cave-furnace.test.js — 修仙洞府（16×16 格網／聚靈大陣／靈藥園／護洞／凍結不毀損）與天火煉寶爐（異火詞綴／保底／不碎寶）。
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAVE_FACILITIES, CAVE_TIER_MAX, HERB_STAGES } from '../core/daemons/cave-abode.js';
import { FURNACE_FLAMES, FURNACE_PITY, FURNACE_MIN_LEVEL } from '../core/daemons/furnace.js';
import { makeWorld, createPlayer } from './_helpers.mjs';

test('洞府：L230 門檻、16×16 格網、開闢／建造／靈藥園種植收成', async () => {
  const w = makeWorld({ seed: 41 });
  const cave = w.d.caveAbode;
  for (const type of ['path', 'array', 'garden', 'alchemy', 'puppet', 'ward']) {
    assert.ok(CAVE_FACILITIES[type]?.name, `缺少設施定義 ${type}`);
  }
  assert.equal(CAVE_TIER_MAX, 3);
  assert.equal(HERB_STAGES.length, 3);

  // 凡人 L1 不可開闢
  const { player: mortal } = await createPlayer(w, { id: 'mortall', name: '張鐵', origin: '1' });
  assert.equal(cave.canOpen(mortal), false);
  assert.match(cave.open(mortal), /L230/);
  assert.equal(cave.ensure(mortal).unlocked, false);

  // 仙界真仙（L2027）可開闢高階（第 3 階）洞府
  const { player: p } = await createPlayer(w, { id: 'caveone', name: '韓天尊', origin: '4' });
  p.gold = 100000; p.neili = 20000;
  assert.equal(cave.canOpen(p), true);
  assert.match(cave.open(p), /洞府開闢/);
  const c = cave.ensure(p);
  assert.equal(c.unlocked, true);
  assert.equal(c.plane, 'xianjie');
  assert.equal(c.tier, 3);
  assert.equal(c.reserve, 200);
  assert.equal(c.grid.length, 16);
  assert.ok(c.grid.every((row) => row.length === 16));

  // 建造：靈藥園、丹房、傀儡室；重複格子不得覆蓋
  assert.match(cave.build(p, 'garden', 2, 1), /建成靈藥園/);
  assert.match(cave.build(p, 'alchemy', 3, 1), /建成丹房/);
  assert.match(cave.build(p, 'puppet', 4, 1), /建成傀儡室/);
  assert.equal(c.grid[1][2], 'garden');
  assert.equal(c.grid[1][3], 'alchemy');
  assert.equal(c.grid[1][4], 'puppet');
  assert.match(cave.build(p, 'garden', 2, 1), /已建有/);
  assert.match(cave.build(p, 'nonesuch', 5, 1), /沒有/);

  // 靈石不足 → 建造失敗且格網不變（不毀損既有建築）
  const snapshotBefore = JSON.stringify(c.grid);
  p.gold = 0;
  assert.match(cave.build(p, 'ward', 5, 1), /需 .* 靈石/);
  assert.equal(JSON.stringify(c.grid), snapshotBefore);
  assert.equal(c.grid[1][5], null);

  // 靈藥園：種植 → 一分鐘後百年靈草 → 收成入囊
  p.gold = 100000;
  assert.match(cave.plant(p, 2, 1), /種下三界靈草/);
  assert.equal(cave.harvest(p), '靈藥園裡的靈草尚未成熟（百年需 1 分鐘、千年 4 分鐘、萬年 12 分鐘）。\n');
  w.advance(15); // 60 pulses = 1 分鐘
  const harvested = cave.harvest(p);
  assert.match(harvested, /靈藥園收成/);
  assert.match(harvested, /百年靈草/);
  const snap = cave.snapshot(p);
  for (const key of ['unlocked', 'plane', 'tier', 'frozen', 'spiritStoneRate', 'grid', 'facilities', 'gardenPlots']) {
    assert.ok(key in snap, `cave snapshot 缺少 ${key}`);
  }
  assert.ok(snap.facilities.length >= 3);
  assert.equal(snap.grid.length, 16);

  // 儲備不足（無聚靈大陣）→ 陣法休眠凍結，建築完好；補充靈石後立即恢復
  c.reserve = 0; c.frozen = false;
  w.advance(20); // 20 分鐘
  const settled = cave.settle(p, true);
  assert.ok(settled && settled.frozen === true, '儲備耗尽應進入凍結');
  assert.equal(c.frozen, true);
  assert.equal(c.grid[1][2], 'garden');
  assert.equal(c.grid[1][3], 'alchemy');
  assert.equal(c.grid[1][4], 'puppet');
  assert.equal(cave.spiritRate(p), 0);
  assert.match(cave.harvest(p), /凍結/);
  assert.equal(cave.snapshot(p).frozen, true);
  assert.equal(cave.remove(p, 2, 1).includes('已拆除'), true, '凍結時仍可管理建築，非滅頂');
  assert.match(cave.build(p, 'garden', 2, 1), /建成靈藥園/);

  // 補充儲備 → 解除凍結
  const chargeMsg = cave.charge(p, 500);
  assert.match(chargeMsg, /已存入 500 靈石/);
  assert.match(chargeMsg, /解除|重新運轉/);
  assert.equal(c.reserve, 500);
  assert.equal(c.frozen, false);
  assert.match(cave.charge(p, 1), /已存入 1 靈石/);
  assert.equal(c.reserve, 501);

  // 建聚靈大陣後靈石隨時間淨增長
  assert.match(cave.build(p, 'array', 1, 1), /建成聚靈大陣/);
  assert.ok(cave.spiritRate(p) > 0);
  const reserveBefore = c.reserve;
  w.advance(20);
  cave.settle(p, true);
  assert.ok(c.reserve > reserveBefore, `聚靈大陣應使儲備增長（${reserveBefore} → ${c.reserve}）`);
  assert.equal(c.frozen, false);

  // 最高階洞府不可再升級
  assert.match(cave.upgrade(p), /最高/);
});

test('天火煉寶爐：異火品階（凡火→太陽精火）、詞綴池依爐火、10 次保底、失敗絕不碎寶', async () => {
  const w = makeWorld({ seed: 43 });
  const f = w.d.furnace;
  assert.deepEqual(FURNACE_FLAMES.map((x) => x.id), ['mortal', 'ganlan', 'wuse', 'ziluo', 'taiyang']);
  assert.deepEqual(FURNACE_FLAMES.map((x) => x.tier), [1, 2, 3, 3, 4]);
  assert.equal(FURNACE_MIN_LEVEL, 459);
  assert.equal(FURNACE_PITY, 10);

  // L1 不可開爐
  const { player: mortal } = await createPlayer(w, { id: 'furnlow', name: '張鐵', origin: '1' });
  assert.match(f.open(mortal), /L459/);
  assert.equal(f.snapshot(mortal).opened, false);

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

  // 異火品階決定詞綴池：乾藍冰焰（tier2）無「劍陣威力」；太陽精火（tier4）有；未煉化異火不可用（凡火玩家不可用太陽精火）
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
  // 太陽精火爐火下進行保底驗證（不需材料，失敗只扣靈石與法力）
  assert.match(f.setFlame(p, 'taiyang'), /太陽精火/);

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

  // 取出胚體：物品仍在背包且保留詞綴；爐心淨空
  assert.match(f.take(p), /取出/);
  assert.equal(f.snapshot(p).targetUid, null);
  assert.ok(p.inv.includes(target));
  assert.equal(target.furnaceAffixes.length, 1);
  for (const key of ['targetUid', 'flames', 'activeFlame', 'materials', 'manaCost', 'previewAffixes', 'pityCount']) {
    assert.ok(key in f.snapshot(p), `furnace snapshot 缺少 ${key}`);
  }
});
