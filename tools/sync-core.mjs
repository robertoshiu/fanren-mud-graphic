// 引擎同步：core/ 以文字版 fanren-mud 為唯一來源，本 repo 不手動修改。
//   node tools/sync-core.mjs <fanren-mud 路徑>          從該路徑的 HEAD 複製，寫入 core/SOURCE.json
//   node tools/sync-core.mjs --check                    檢查 core/ 與記錄的雜湊一致（離線可用）
//   node tools/sync-core.mjs --check <fanren-mud 路徑>  另外比對來源 repo 的實際檔案
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'core', 'SOURCE.json');
// 從這些檔案出發，複製所有用到的 core 模組；EXTRA 是 core 以外的共用檔。
const ENTRIES = ['core/fanren-index.js', 'core/storage-memory.js', 'core/save-schema.js'];
const EXTRA = [
  'web/edition.js', 'web/local-fanren.js', 'web/save-store-fanren.js', 'web/tab-lock-fanren.js', 'web/save-transfer-fanren.js',
  'web/client.js', 'web/client.css', 'web/cave-panel.js', 'web/title-rite.js', 'web/fanren.html', 'web/fanren-login.js', 'web/fanren-login.css', 'web/icon.svg', 'tools/pure-text.mjs',
];

const read = (root, f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const sha = (text) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);

function closure(root) {
  const seen = new Set();
  const visit = (f) => {
    if (seen.has(f)) return;
    seen.add(f);
    for (const m of read(root, f).matchAll(/^(?:import|export)\s[^;]*?from\s+'(\.[^']+)'/gm)) {
      visit(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
    }
  };
  ENTRIES.forEach(visit);
  const bad = [...seen].filter((f) => !f.startsWith('core/'));
  if (bad.length) throw new Error(`引擎引用了 core 以外的檔案：${bad.join('、')}`);
  return [...seen, ...EXTRA].sort();
}

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

export function checkCore(source = null) {
  const m = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const problems = [];
  for (const [f, h] of Object.entries(m.files)) {
    if (!fs.existsSync(path.join(ROOT, f))) problems.push(`缺少 ${f}`);
    else if (sha(read(ROOT, f)) !== h) problems.push(`${f} 被修改過；引擎請改文字版再同步`);
    if (source && (!fs.existsSync(path.join(source, f)) || sha(read(source, f)) !== h)) problems.push(`${f} 與來源 ${m.commit.slice(0, 7)} 不同`);
  }
  for (const abs of walk(path.join(ROOT, 'core'))) {
    const f = path.relative(ROOT, abs).split(path.sep).join('/');
    if (f !== 'core/SOURCE.json' && !m.files[f]) problems.push(`${f} 不是來自文字版；擴充請放 ext/`);
  }
  return { ...m, problems };
}

function sync(source) {
  const git = (...a) => execFileSync('git', ['-C', source, ...a], { encoding: 'utf8' }).trim();
  const files = closure(source);
  const dirty = git('status', '--porcelain', '--', 'core', ...EXTRA);
  if (dirty) throw new Error(`來源有未提交的修改，請先提交：\n${dirty}`);
  const subject = git('log', '-1', '--format=%s');
  fs.rmSync(path.join(ROOT, 'core'), { recursive: true, force: true });
  const hashes = {};
  for (const f of files) {
    const text = read(source, f);
    fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, f), text);
    hashes[f] = sha(text);
  }
  const manifest = { repo: 'robertoshiu/fanren-mud', commit: git('rev-parse', 'HEAD'), subject, files: hashes };
  fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 1)}\n`);
  console.log(`已同步 ${files.length} 個檔案，來源 ${manifest.commit.slice(0, 7)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args[0] === '--check') {
    const r = checkCore(args[1] || null);
    if (r.problems.length) { console.error(`引擎同步檢查未通過：\n  ${r.problems.join('\n  ')}`); process.exit(1); }
    console.log(`引擎與 ${r.repo}@${r.commit.slice(0, 7)} 一致（${Object.keys(r.files).length} 個檔案）`);
  } else if (args[0]) sync(path.resolve(args[0]));
  else { console.error('用法：node tools/sync-core.mjs <fanren-mud 路徑>｜--check [路徑]'); process.exit(1); }
}
