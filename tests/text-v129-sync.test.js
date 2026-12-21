// tests/text-v129-sync.test.js — 同步文字版 v123–v129 功能回歸：
// 39 板塊／856 房、234 模擬修士、三界 11 門師門名額、重登位面保存、安全復活、仙界靈氣、跨位面旅行與 v129 導引。
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld, createPlayer, enterOriginPrompt } from './_helpers.mjs';
import { Player } from '../core/entity.js';
import { Session } from '../core/session.js';
import {
  RENJIE_WORLD_REGION, LINGJIE_WORLD_REGION, XIANJIE_WORLD_REGION,
  RENJIE_SECT_SLOTS, LINGJIE_SECT_SLOTS, XIANJIE_SECT_SLOTS, SANJIE_TOTAL_SECT_SLOTS, sectLimit,
} from '../core/realms.js';
import { SANJIE_SIM_SECTS, SANJIE_SIM_PLAYER_COUNT, SANJIE_SIM_COUNTS } from '../core/content/sanjie-sim.js';
import { RENJIE_ARTS, RENJIE_SECT_ARTS } from '../core/content/renjie-arts.js';
import { LINGJIE_ARTS } from '../core/content/lingjie-arts.js';
import { XIANJIE_ARTS } from '../core/content/xianjie-arts.js';
import { AURAS, auraForZone } from '../core/content/aura.js';

const strip = (s) => String(s || '').replace(/\{[A-Z0-9]+\}/g, '');
const connOf = (out) => ({ cols: 100, kind: 'test', send: (t) => out.push(String(t)), data: () => {}, echo: () => {}, prompt: () => {}, close: () => {} });
async function cmd(c, line) { c.out.length = 0; await c.s.input(line); return strip(c.out.join('')); }

test('v123–v127 三界擴容：39 板塊（11／12／16）856 房（200／287／369）、92 雙向傳送陣、三界靈氣與技能 get()', () => {
  const w = makeWorld({ seed: 51 });
  assert.equal(w.zones.size, 39);
  assert.equal(w.rooms.size, 856);
  assert.equal(w.lingjieRoomCount, 287);
  assert.equal(w.renjieRoomCount, 200);
  assert.equal(w.xianjieRoomCount, 369);
  const audit = w.d.worldmap.audit('all');
  assert.equal(audit.ok, true, JSON.stringify(audit.errors));
  assert.equal(audit.portals, 92);
  assert.equal(audit.maxCorridor <= 5, true);
  for (const [k, rooms, zones] of [['renjie', 200, 11], ['lingjie', 287, 12], ['xianjie', 369, 16]]) {
    assert.equal(audit.realms[k].rooms, rooms, `${k} 房數`);
    assert.equal(audit.realms[k].zones, zones, `${k} 板塊數`);
    assert.equal(audit.realms[k].reachable, rooms, `${k} 全部可達`);
  }
  assert.deepEqual(w.validate(), []);
  // 三界靈氣：人界 mortal_thin／靈界 spirit_rich／仙界 xian_qi（v125）
  assert.ok(AURAS.mortal_thin && AURAS.spirit_rich && AURAS.xian_qi);
  assert.equal(AURAS.xian_qi.xian, true);
  assert.equal(auraForZone('w-renjie-jingzhou'), 'mortal_thin');
  assert.equal(auraForZone('w-lingjie-mortal'), 'spirit_rich');
  assert.equal(auraForZone('w-xianjie-zhongtu'), 'xian_qi');
  assert.equal([...w.zones.values()].filter((z) => z.id.startsWith('w-xianjie-')).every((z) => z.aura === 'xian_qi'), true);
  // v124：技能表標準 get(id) 查詢（三界藝術已註冊）
  assert.equal(typeof w.d.skills.get, 'function');
  assert.ok(w.d.skills.get('force'));
  assert.ok(w.d.skills.get('qingyuan-jianjue'));
  assert.equal(Object.keys(RENJIE_ARTS).every((id) => !!w.d.skills.get(id)), true, '人界 27 門藝術全部註冊');
  assert.equal(Object.keys(XIANJIE_ARTS).every((id) => !!w.d.skills.get(id)), true, '仙界 42 門藝術全部註冊');
  assert.equal(Object.keys(LINGJIE_ARTS).every((id) => !!w.d.skills.get(id)), true, '靈界 88 門藝術全部註冊');
  // 人界 25 派功法表（v125）：獨立藝術不混靈界／仙界
  assert.ok(Object.keys(RENJIE_ARTS).length >= 20, `人界藝術 ${Object.keys(RENJIE_ARTS).length} 應 ≥ 20`);
  assert.ok(Object.keys(RENJIE_SECT_ARTS).length >= 25);
  assert.ok(Object.keys(LINGJIE_ARTS).length >= 68);
  assert.ok(Object.keys(XIANJIE_ARTS).length >= 42);
});

test('v126/v127 三界 64 門派 234 位模擬修士：25／22／17 派、88／84／62 位、eng 全域唯一且世界實載', () => {
  const w = makeWorld({ seed: 52 });
  assert.equal(SANJIE_SIM_SECTS.length, 64);
  assert.equal(SANJIE_SIM_PLAYER_COUNT, 234);
  assert.deepEqual(SANJIE_SIM_COUNTS, { renjie: { sects: 25, members: 88 }, lingjie: { sects: 22, members: 84 }, xianjie: { sects: 17, members: 62 } });
  const members = SANJIE_SIM_SECTS.flatMap((sec) => sec.members.map((m) => ({ sect: sec.id, realm: sec.realm, eng: m.eng, name: m.name, key: m.key })));
  assert.equal(members.length, 234);
  assert.equal(new Set(members.map((m) => m.eng)).size, 234, '234 位 eng 全球唯一');
  assert.equal(new Set(members.map((m) => m.name)).size, 234, '234 位姓名唯一');
  for (const sec of SANJIE_SIM_SECTS) assert.ok(sec.members.length >= 2 && sec.members.length <= 5, `${sec.id} 人數 2–5`);
  // 世界實載
  const sims = w.d.sim.all();
  assert.equal(sims.length, 234);
  assert.equal(w.d.sim.sanjieActive(), true);
  assert.ok(sims.every((s) => s && s.room && s.room() && w.rooms.has(s.room().id)));
  assert.ok(sims.every((s) => Object.values(s.skills || {}).some((v) => Number(v) > 0)));
  assert.ok(sims.some((s) => (s.room()?.zone || '').startsWith('w-renjie-')));
  assert.ok(sims.some((s) => (s.room()?.zone || '').startsWith('w-lingjie-')));
  assert.ok(sims.some((s) => (s.room()?.zone || '').startsWith('w-xianjie-')));
});

test('v129 師門名額 4／4／3＝11、rulesSummary／transportInfo／findWorld、三界 UI 總覽', async () => {
  assert.equal(RENJIE_WORLD_REGION, '凡人修仙傳・人界篇');
  assert.equal(LINGJIE_WORLD_REGION, '凡人修仙傳・靈界篇');
  assert.equal(XIANJIE_WORLD_REGION, '凡人修仙傳・仙界篇');
  assert.deepEqual([RENJIE_SECT_SLOTS, LINGJIE_SECT_SLOTS, XIANJIE_SECT_SLOTS, SANJIE_TOTAL_SECT_SLOTS], [4, 4, 3, 11]);
  assert.equal(sectLimit(RENJIE_WORLD_REGION), 4);
  assert.equal(sectLimit('凡人修仙・人界篇'), 4);
  assert.equal(sectLimit(LINGJIE_WORLD_REGION), 4);
  assert.equal(sectLimit(XIANJIE_WORLD_REGION), 3);

  const w = makeWorld({ seed: 53 });
  const S = w.d.sect;
  const worlds = S.worlds();
  assert.deepEqual(worlds.map((x) => x.world), [RENJIE_WORLD_REGION, LINGJIE_WORLD_REGION, XIANJIE_WORLD_REGION]);
  assert.deepEqual(worlds.map((x) => x.limit), [4, 4, 3]);
  assert.deepEqual(worlds.map((x) => x.sects.length), [25, 22, 17]);
  assert.equal(S.totalSlots(), 11);
  const rules = strip(S.rulesSummary(null));
  assert.match(rules, /人界 4 門、靈界 4 門、仙界 3 門/);
  assert.match(rules, /合計最多 11 門/);
  for (const [id, expected, limit] of [
    ['w-renjie-jingzhou/qixuan-outer-court', RENJIE_WORLD_REGION, 4],
    ['w-lingjie-mortal/border-town', LINGJIE_WORLD_REGION, 4],
    ['w-xianjie-linghuan/luopo-valley', XIANJIE_WORLD_REGION, 3],
  ]) {
    const t = S.transportInfo(id);
    assert.equal(t.planetName, expected);
    assert.match(t.label, new RegExp(`${limit} 門`));
  }
  assert.equal(S.findWorld('w-renjie-jingzhou')?.world, RENJIE_WORLD_REGION);
  assert.equal(S.findWorld('w-lingjie-tianyuan')?.world, LINGJIE_WORLD_REGION);
  assert.equal(S.findWorld('w-xianjie-linghuan')?.world, XIANJIE_WORLD_REGION);
  assert.equal(S.findWorld('人界')?.world, RENJIE_WORLD_REGION);
  assert.equal(S.findWorld('凡人修仙・人界篇')?.world, RENJIE_WORLD_REGION);
  assert.equal(S.findWorld('不存在'), null);

  // 三界玩家 UI sects.here 與 explicit-2d 地圖總覽
  for (const [origin, id, name, big, prefix, blocks, rooms] of [
    ['1', 'uiarena', '韓跑跑', RENJIE_WORLD_REGION, 'w-renjie-', 11, 200],
    ['2', 'uilinbb', '厲飛雨', LINGJIE_WORLD_REGION, 'w-lingjie-', 12, 287],
    ['4', 'uixianc', '韓天尊', XIANJIE_WORLD_REGION, 'w-xianjie-', 16, 369],
  ]) {
    const { player } = await createPlayer(w, { id, name, origin });
    const sects = w.d.ui.sects(player);
    assert.equal(sects.here, big);
    assert.equal(sects.worlds.length, 3);
    assert.ok(player.room().zone.startsWith(prefix));
    const map = w.d.ui.map(player);
    assert.equal(map.layout, 'explicit-2d');
    assert.equal(map.overview.blocks.length, blocks);
    assert.equal(map.overview.rooms.length, rooms);
    assert.equal(map.rooms.length >= 1, true);
  }
  assert.equal(w.d.ui.renjieOverview().blocks.length, 11);
  assert.equal(w.d.ui.renjieOverview().rooms.length, 200);
  assert.equal(w.d.ui.lingjieOverview().blocks.length, 12);
  assert.equal(w.d.ui.lingjieOverview().rooms.length, 287);
  assert.equal(w.d.ui.xianjieOverview().blocks.length, 16);
  assert.equal(w.d.ui.xianjieOverview().rooms.length, 369);
});

test('v124 重登位面保存與 fallback、無 ghost 區安全復活、v125 xian_qi 驚蟄、v129 bai 依位面文案', async () => {
  const w = makeWorld({ seed: 54 });
  const { s: sP, out: outP, player: pRen } = await createPlayer(w, { id: 'relogren', name: '韓跑跑', origin: '1' });
  assert.equal(pRen.room().id, 'w-renjie-jingzhou/qixuan-outer-court');
  // 人界角色重登：仍在人界，不出現掉回靈界。
  const w2 = makeWorld({ seed: 54 });
  const reload = async (rec) => {
    const p = Player.fromJSON(w2, rec);
    const out = [];
    const s = new Session(w2, connOf(out));
    await w2.d.login.enter(p, s, false);
    return { p, text: strip(out.join('')) };
  };
  const r1 = await reload(JSON.parse(JSON.stringify(pRen.toJSON())));
  assert.equal(r1.p.room().id, 'w-renjie-jingzhou/qixuan-outer-court');
  assert.match(r1.text, /回到人界/);
  assert.doesNotMatch(r1.text, /回到靈界|飛昇台/);
  // 存檔位置失效（無 recall／location）→ 依出身回落人界起點。
  const badRen = JSON.parse(JSON.stringify(pRen.toJSON()));
  delete badRen.recall; delete badRen.location;
  const r2 = await reload(badRen);
  assert.equal(r2.p.room().zone, 'w-renjie-jingzhou');
  // 仙界角色重登仍在仙界，fallback 不受影響。
  const { player: pXian } = await createPlayer(w, { id: 'relogxian', name: '韓天尊', origin: '4' });
  assert.equal(pXian.room().id, 'w-xianjie-linghuan/luopo-valley');
  const r3 = await reload(JSON.parse(JSON.stringify(pXian.toJSON())));
  assert.equal(r3.p.room().id, 'w-xianjie-linghuan/luopo-valley');
  assert.match(r3.text, /回到仙界/);

  // 死亡安全復活：無 ghost 區，不送 ghost/entry、不出現「虛數迴廊」；原地同區安全點。
  assert.equal(w.room('ghost/entry'), null);
  const cliff = w.room('w-renjie-jingzhou/luori-cliff');
  assert.ok(cliff);
  w.d.move.teleport(pRen, cliff);
  outP.length = 0;
  w.d.death.playerDie(pRen, null);
  const deathText = strip(outP.join(''));
  assert.doesNotMatch(deathText, /虛數迴廊|資料之海/);
  assert.equal(pRen.ghost, true);
  assert.equal(pRen.room().zone, 'w-renjie-jingzhou');
  assert.equal(pRen.room().has('safe'), true);
  w.d.death.revive(pRen);
  assert.equal(pRen.ghost, false);
  assert.equal(pRen.room().zone, 'w-renjie-jingzhou');

  // v125 仙界靈氣 xian_qi：可啟動驚蟄十二變；人界 mortal_thin 不可。
  assert.equal(w.d.fanren.canJingzheTransform(pRen), false);
  assert.equal(w.d.fanren.canJingzheTransform(pXian), true);

  // v129 bai 依位面文案：人界拜師顯示人界 4 門／三界 11 門，不出現靈界七派。
  const { s: sRen, out: outRen, player: pr } = await createPlayer(w, { id: 'bairenx', name: '人界拜師', origin: '1' });
  const cRen = { s: sRen, out: outRen };
  outRen.length = 0;
  await sRen.input('bai 王絕楚');
  const baiText = strip(outRen.join(''));
  assert.match(baiText, /七玄門/);
  assert.match(baiText, /人界同一世界可拜 4 門師門/);
  assert.match(baiText, /人界 4 門／靈界 4 門／仙界 3 門/);
  assert.match(baiText, /最多同時保有 11 門師門/);
  assert.doesNotMatch(baiText, /靈界七派|天淵外門|最多同時保有 1 門/);
  assert.equal(pr.sectList().length, 1);
  assert.equal(pr.sectList()[0].region, RENJIE_WORLD_REGION);
});

test('v124–v129 跨位面旅行門檻、guide.next／guide renjie／xianjie／sects 依位面分流', async () => {
  const w = makeWorld({ seed: 55 });
  // L1 人界不可偷渡靈界，留在人界；L987 化神可飛昇靈界。
  const { s: sLow, out: outLow, player: pLow } = await createPlayer(w, { id: 'travello', name: '人界初修', origin: '1' });
  const cLow = { s: sLow, out: outLow };
  let o = await cmd(cLow, 'travel plane lingjie');
  assert.match(o, /尚未飛昇靈界/);
  assert.equal(pLow.room().zone.startsWith('w-renjie-'), true);
  o = await cmd(cLow, 'travel plane renjie');
  assert.match(o, /空間節點暴風眼/);
  assert.equal(pLow.room().zone, 'w-renjie-kunwu');
  assert.equal(pLow.fanren.lingjie.active, true);
  const { s: sHigh, out: outHigh, player: pHigh } = await createPlayer(w, { id: 'travelhi', name: '人界化神', origin: '1' });
  w.d.leveling.setLevel?.(pHigh, 987);
  pHigh.level = 987;
  o = await cmd({ s: sHigh, out: outHigh }, 'travel plane lingjie');
  assert.match(o, /靈界飛昇台/);
  assert.equal(pHigh.room().id, 'w-lingjie-tianyuan/feisheng-platform');

  // guide.next 依位面：人界→人界六章；仙界→仙界前期引導；靈界→靈界主線。
  const { player: pR } = await createPlayer(w, { id: 'guideren', name: '人界導引', origin: '1' });
  const { player: pX } = await createPlayer(w, { id: 'guidexia', name: '仙界導引', origin: '4' });
  const { player: pL } = await createPlayer(w, { id: 'guideli', name: '靈界導引', origin: '2' });
  const tipsRen = w.d.guide.next(pR), tipsX = w.d.guide.next(pX), tipsL = w.d.guide.next(pL);
  assert.equal(tipsRen.length, 3);
  assert.match(strip(tipsRen[0]), /人界主線/);
  assert.doesNotMatch(strip(tipsRen.join('\n')), /靈界主線|邊陲凡途/);
  assert.match(strip(w.d.guide.features(pR)), /人界修練系統總覽/);
  assert.equal(tipsX.length, 3);
  assert.match(strip(tipsX[0]), /仙界前期引導/);
  assert.doesNotMatch(strip(tipsX.join('\n')), /靈界主線|人界主線/);
  assert.match(strip(w.d.guide.features(pX)), /仙界修練系統總覽/);
  assert.match(strip(tipsL[0]), /靈界主線/);
  assert.match(strip(w.d.guide.features(pL)), /靈界修練系統總覽/);

  // guide renjie／xianjie／sects（含 sects all 64 派）依位面輸出。
  const { s: sR, out: outR } = await createPlayer(w, { id: 'grguide', name: '人界主題', origin: '1' });
  const { s: sX, out: outX } = await createPlayer(w, { id: 'gxguide', name: '仙界主題', origin: '4' });
  const cR = { s: sR, out: outR }, cX = { s: sX, out: outX };
  const renText = await cmd(cR, 'guide renjie');
  assert.match(renText, /凡人修仙傳・人界篇/);
  assert.match(renText, /人界 11 區 25 派/);
  assert.match(renText, /11 大板塊 200 房/);
  assert.match(renText, /六章主線/);
  const xianText = await cmd(cX, 'guide xianjie');
  assert.match(xianText, /凡人修仙傳・仙界篇/);
  assert.match(xianText, /仙界 16 區 17 勢力/);
  assert.match(xianText, /16 大仙界板塊 369 房/);
  assert.match(xianText, /無常盟/);
  assert.match(xianText, /前期六章/);
  assert.match(xianText, /三大劇情高潮/);
  const sectsRen = await cmd(cR, 'guide sects');
  assert.match(sectsRen, /人界篇 11 區 25 派師門一覽/);
  assert.match(sectsRen, /黃楓谷（rj-huangfeng）/);
  assert.doesNotMatch(sectsRen, /天淵外門|冷焰宗/);
  const sectsXian = await cmd(cX, 'guide sects');
  assert.match(sectsXian, /仙界篇 16 區 17 勢力師門一覽/);
  assert.match(sectsXian, /冷焰宗（xian-lengyan）/);
  assert.doesNotMatch(sectsXian, /天淵外門|黃楓谷/);
  const sectsAll = await cmd(cR, 'guide sects all');
  assert.match(sectsAll, /三界 64 派師門總覽/);
  assert.match(sectsAll, /黃楓谷（rj-huangfeng）/);
  assert.match(sectsAll, /天淵外門（lj-tianyuan-outer）/);
  assert.match(sectsAll, /冷焰宗（xian-lengyan）/);
});
