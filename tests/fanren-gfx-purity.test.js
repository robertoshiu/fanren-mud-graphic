// 圖形版自有程式碼不含舊世界字樣，且沒有第三方相依。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
  // core/ 由文字版同步，內容純度由文字版測試負責；打包時另以 pure-text 整理顯示用字
  const files = ['ext', 'gfx', 'web', 'server', 'tools'].flatMap((d) => walk(path.join(ROOT, d), ['.js', '.mjs', '.css', '.html', '.json']));
  assert.ok(files.length >= 25, `掃描檔案數過少：${files.length}`);
  const bad = [];
  const shared = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'core/SOURCE.json'), 'utf8')).files));
  for (const f of files) {
    if (shared.has(path.relative(ROOT, f).split(path.sep).join('/'))) continue; // 文字版同步來的檔案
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

