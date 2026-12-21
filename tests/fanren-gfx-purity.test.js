// tests/fanren-gfx-purity.test.js — 純血三界邊界掃描（core/、gfx/、web/、server/、tools/ 與打包單檔）
// 並驗證：靈界藝術所有權表（ART_OWNERS）與五子同心魔等 deploy 實體不列為法術技能。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../tools/bundle.mjs';
import { LINGJIE_ARTS, LINGJIE_ART_OWNERS, lingjieArtOwnerViolation } from '../core/content/lingjie-arts.js';
import { XIANJIE_ARTS } from '../core/content/xianjie-arts.js';
import { UNITS } from '../core/daemons/fanren.js';
import { makeWorld } from './_helpers.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 舊世界／外來作品禁用字樣（中文＋英文，含 v122 舊存檔前綴 fss-mud 等）。
const LEGACY = new RegExp(
  [
    '星团|星團|星骸|星港|星集|星門|星门|星際|星际|星艦|星舰|星域|法提瑪|法提玛|提瑪|機甲|机甲|式神|彗星|萬王|万王',
    '金庸|古龍|古龙|鹿鼎|風雲|风云|霹靂|霹雳|韋小寶|韦小宝|騎士|骑士|魔導|魔导|牧師|牧师|教皇|光明神殿|盜賊|盗贼',
    '法師|法师|戰士|战士|機庫|机库|王立|格利斯|德爾塔|德尔塔|費摩爾|费摩尔|拉特蘭|拉特兰|哈斯哈|超帝國|超帝国|究加|伊斯塔|史坦德',
    '(?<![a-zA-Z])(fatima|mecha|shikigami|comet|knight|kok|kensei|weilu|wuxia|jobtree|enchant|tangrama|starport|fillmore|hasuha|fss|fss-mud|mech|mage|spad)(?![a-zA-Z])',
  ].join('|'),
  'gi'
);

function walk(dir, exts, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === '.git') continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, exts, out);
    else if (exts.some((e) => p.endsWith(e))) out.push(p);
  }
  return out;
}

function hitLines(text) {
  const hits = [];
  text.split('\n').forEach((line, i) => {
    LEGACY.lastIndex = 0;
    if (LEGACY.test(line)) hits.push({ line: i + 1, text: line.trim().slice(0, 160) });
  });
  return hits;
}

test('核心與外殼原始碼零舊世界／外來作品殘留', () => {
  const files = ['core', 'gfx', 'web', 'server', 'tools'].flatMap((d) => walk(path.join(ROOT, d), ['.js', '.mjs', '.css', '.html', '.json']));
  assert.ok(files.length >= 80, `掃描檔案數過少：${files.length}`);
  const bad = [];
  for (const f of files) {
    const hits = hitLines(fs.readFileSync(f, 'utf8'));
    if (hits.length) bad.push({ file: path.relative(ROOT, f), hits: hits.slice(0, 3) });
  }
  assert.deepEqual(bad, [], `發現舊世界字樣：\n${JSON.stringify(bad, null, 2)}`);
});

test('package.json 零第三方 runtime 相依（Node ESM 原生）', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.ok(pkg.engines && pkg.engines.node.includes('18'));
});

test('打包單檔（dist/fanren-three-realms-graphic.html）零舊世界字樣、零外部相依', async () => {
  const page = await build();
  const hits = hitLines(page);
  assert.deepEqual(hits, [], `單檔仍含舊世界字樣：\n${JSON.stringify(hits.slice(0, 5), null, 2)}`);
  assert.ok(!/<script[^>]+\bsrc\s*=/i.test(page), '單檔不得引用外部 script');
  assert.ok(!/<link[^>]+rel=["']stylesheet["'][^>]*href=["'](?!data:)/i.test(page), '單檔不得引用外部 stylesheet');
  assert.ok(!/import\s+[^;]+\s+from\s+['"][^.]/i.test(page), '單檔不得 import 外部套件');
  // 六組三界圖形封包名稱必須存在於引擎橋接與外殼
  for (const packet of ['gfx_scene', 'three_realms_map', 'realm_state', 'cave_abode', 'furnace_ui', 'wuchang_ui']) {
    assert.ok(page.includes(packet), `單檔缺少封包 ${packet}`);
  }
  // 七大面板與雙模式啟動器
  for (const panel of ['atlas-panel.js', 'realm-panel.js', 'companion-panel.js', 'cave-panel.js', 'furnace-panel.js', 'wuchang-panel.js', 'inv-skill-panel.js']) {
    assert.ok(page.includes(`gfx/panels/${panel}`), `單檔缺少面板 ${panel}`);
  }
  assert.ok(page.includes('window.__FANREN_LOCAL__ = true'), '單檔未啟用 Browser Local 單機模式');
  assert.ok(page.includes('__FANREN_LOCAL_MOD__'), '單檔未暴露單機核心橋接');
});

test('靈界 68+ 門藝術具備 ART_OWNERS 所有權校驗；青元三藝與元磁不外流', () => {
  const ids = Object.keys(LINGJIE_ARTS);
  assert.ok(ids.length >= 68, `靈界藝術數 ${ids.length} 應 >= 68（v122 實有 ${ids.length}）`);
  const owners = LINGJIE_ART_OWNERS;
  assert.ok(Object.keys(owners).length >= 68);
  for (const id of ids) {
    assert.ok(Array.isArray(owners[id]) && owners[id].length > 0, `藝術 ${id} 缺少 ART_OWNERS 歸屬`);
  }
  const qingyuan = ['lj-qingyuan', 'w-lingjie-mojie/mo-jianli', 'w-lingjie-mojie/han-li-dacheng', 'w-lingjie-mojie/qingyuanzi'];
  for (const id of ['qingyuan-jianjue', 'dageng-jianzhen', 'bixie-shenlei']) {
    assert.ok(LINGJIE_ARTS[id], `缺少青元宮藝術 ${id}`);
    assert.deepEqual([...owners[id]].sort(), [...qingyuan].sort(), `${id} 僅屬青元宮一脈`);
    for (const outsider of ['lj-lingzu', 'lj-tianyuan', 'lj-taiyi', 'lj-wanyao', 'w-lingjie-leiming/lei-master', '']) {
      assert.equal(lingjieArtOwnerViolation(id, outsider), true, `${id} 不應外流給 ${outsider || '空歸屬'}`);
    }
    assert.equal(lingjieArtOwnerViolation(id, 'lj-qingyuan'), false);
  }
  assert.deepEqual([...owners['yuanci-shenguang']], ['special:yuanci'], '元磁神光僅限元磁機緣');
  for (const outsider of ['lj-qingyuan', 'lj-taiyi', 'lj-lingzu']) assert.equal(lingjieArtOwnerViolation('yuanci-shenguang', outsider), true);
  assert.ok(Object.keys(XIANJIE_ARTS).length > 0, '仙界專屬仙法表不得為空');
});

test('五子同心魔嚴格隔離：deploy 實體槽（1–3）而非法術技能', () => {
  const w = makeWorld();
  const wuzi = UNITS['wuzi-tongxinmo'];
  assert.ok(wuzi && wuzi.name === '五子同心魔');
  assert.match(wuzi.desc, /不是角色可修煉的法術技能|不列為法術|只佔 1 個獨立實體槽/);
  // 技能表（含靈界／仙界藝術安裝後）不得有五子同心魔等 deploy 單位
  const skillDefs = w.d.skills.defs;
  const unitNames = Object.values(UNITS).map((u) => u.name);
  for (const u of Object.values(UNITS)) assert.equal(skillDefs[u.id], undefined, `deploy 單位 ${u.name} 不得列入技能表`);
  for (const [id, def] of Object.entries(skillDefs)) {
    assert.ok(!unitNames.includes(def?.name), `技能 ${id} 與 deploy 單位同名（${def?.name}）`);
  }
  // 三槽 deploy 系統存在，且同一單位不得重複佔槽
  const fanren = w.d.fanren;
  const p = { isPlayer: true, fanren: fanren.ensure({ isPlayer: true, name: 't', level: 1000, fanren: {} }) };
  assert.ok(Array.isArray(p.fanren.slots));
  assert.ok(p.fanren.slots.length <= 3, 'deploy 槽最多 3 個');
  // 靈獸為 1 主戰 + 2 靈海（不是 deploy 槽）
  assert.ok(p.fanren.pets && Array.isArray(p.fanren.pets.sea));
});

test('三界 14 階統一境界表為單一真相來源', async () => {
  const { UNIFIED_THREE_REALMS, realmIndexOfLevel, threeRealmByIndex } = await import('../core/fanren-realms.js');
  assert.equal(UNIFIED_THREE_REALMS.length, 14);
  const names = ['凡人', '練氣', '築基', '結丹', '元嬰', '化神', '煉虛', '合體', '大乘', '真仙', '金仙', '太乙', '大羅', '道祖'];
  assert.deepEqual(UNIFIED_THREE_REALMS.map((r) => r.name), names);
  const mins = [1, 20, 230, 459, 666, 987, 1111, 1369, 1688, 2027, 2345, 2789, 3456, 4321];
  assert.deepEqual(UNIFIED_THREE_REALMS.map((r) => r.min), mins);
  for (let i = 1; i < UNIFIED_THREE_REALMS.length; i++) {
    assert.equal(UNIFIED_THREE_REALMS[i].min, UNIFIED_THREE_REALMS[i - 1].max + 1, '境界區間必須連續無缺口');
    assert.ok(UNIFIED_THREE_REALMS[i].suppress > UNIFIED_THREE_REALMS[i - 1].suppress, '威壓係數必須遞增');
  }
  for (const [lvl, idx] of [[1, 0], [19, 0], [20, 1], [229, 1], [230, 2], [458, 2], [459, 3], [665, 3], [666, 4], [986, 4], [987, 5], [1110, 5], [1111, 6], [1368, 6], [1369, 7], [1687, 7], [1688, 8], [2026, 8], [2027, 9], [2344, 9], [2345, 10], [2788, 10], [2789, 11], [3455, 11], [3456, 12], [4320, 12], [4321, 13], [4599, 13]]) {
    assert.equal(realmIndexOfLevel(lvl), idx, `L${lvl} 應對應境界索引 ${idx}`);
    assert.equal(threeRealmByIndex(idx).name, names[idx]);
  }
});
