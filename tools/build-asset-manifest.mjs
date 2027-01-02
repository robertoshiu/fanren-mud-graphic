#!/usr/bin/env node
// 從 tar 或目錄解包並以 Pillow 壓縮 WebP 至 ASSET_BUDGET，重建 assets/manifest.json；
// --check 驗證 manifest.json 結構、正規表達式、檔案存在與預算上限。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ASSET_BUDGET } from './bundle.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = path.join(ROOT, 'assets');
const MANIFEST_PATH = path.join(ASSETS_DIR, 'manifest.json');

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const fromIdx = args.indexOf('--from');
const fromPath = fromIdx >= 0 ? args[fromIdx + 1] : null;

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function optimizeAndImport(srcPath) {
  let workDir = path.resolve(srcPath);
  let tmpDir = null;
  const stat = fs.statSync(workDir);
  if (stat.isFile()) {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fanren-assets-'));
    execFileSync('tar', ['-xf', workDir, '-C', tmpDir], { stdio: 'inherit' });
    workDir = tmpDir;
  }
  try {
    fs.mkdirSync(path.join(ASSETS_DIR, 'portraits'), { recursive: true });
    fs.mkdirSync(path.join(ASSETS_DIR, 'scenes'), { recursive: true });
    const py = `
import os, sys, json
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1])
dst = Path(sys.argv[2])
p_budget = int(sys.argv[3])
s_budget = int(sys.argv[4])

def compress(in_file, out_file, size, max_bytes):
    img = Image.open(in_file).convert("RGB")
    tw, th = size
    iw, ih = img.size
    sc = max(tw / iw, th / ih)
    nw, nh = max(tw, round(iw * sc)), max(th, round(ih * sc))
    img = img.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - tw) // 2
    top = max(0, min(nh - th, round((nh - th) * (0.18 if th > tw else 0.5))))
    img = img.crop((left, top, left + tw, top + th))
    out_file.parent.mkdir(parents=True, exist_ok=True)
    for q in [82, 76, 70, 64, 58, 52, 46, 40]:
        img.save(out_file, "WEBP", quality=q, method=6)
        if out_file.stat().st_size <= max_bytes:
            return out_file.stat().st_size, q
    return out_file.stat().st_size, 40

report = {"portraits": {}, "scenes": {}}
for kind, size, max_b in [("portraits", (512, 768), p_budget), ("scenes", (1280, 480), s_budget)]:
    kdir = src / kind
    if not kdir.is_dir():
        continue
    for f in sorted(kdir.iterdir()):
        if f.suffix.lower() not in {".webp", ".png", ".jpg", ".jpeg"}:
            continue
        out = dst / kind / f"{f.stem}.webp"
        sz, q = compress(f, out, size, max_b)
        report[kind][f.stem] = {"file": f"{kind}/{f.stem}.webp", "w": size[0], "h": size[1], "bytes": sz, "q": q}
print(json.dumps(report))
`;
    const out = execFileSync('python3', ['-c', py, workDir, ASSETS_DIR, String(ASSET_BUDGET.portraitBytes), String(ASSET_BUDGET.sceneBytes)], { encoding: 'utf8' });
    const report = JSON.parse(out.trim());
    const manifest = fs.existsSync(MANIFEST_PATH) ? readJson(MANIFEST_PATH) : { version: 1, style: 'xianxia-ink-wash', portraitAliases: {}, sceneRules: [], portraits: {}, scenes: {} };
    manifest.portraits ||= {};
    manifest.scenes ||= {};
    for (const [k, v] of Object.entries(report.portraits)) {
      manifest.portraits[k] = { ...(manifest.portraits[k] || {}), file: v.file, w: v.w, h: v.h, bytes: v.bytes, focusY: manifest.portraits[k]?.focusY ?? 0.24 };
    }
    for (const [k, v] of Object.entries(report.scenes)) {
      manifest.scenes[k] = { ...(manifest.scenes[k] || {}), file: v.file, w: v.w, h: v.h, bytes: v.bytes };
    }
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    console.log(`已匯入並壓縮：立繪 ${Object.keys(report.portraits).length} 張、場景 ${Object.keys(report.scenes).length} 張`);
  } finally {
    if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function checkManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) throw new Error(`找不到 ${MANIFEST_PATH}`);
  const m = readJson(MANIFEST_PATH);
  if (typeof m !== 'object' || !m.portraits || !m.scenes || !Array.isArray(m.sceneRules)) {
    throw new Error('manifest.json 結構無效');
  }
  const errors = [];
  for (const r of m.sceneRules) {
    if (!['room', 'area', 'biome', 'feature'].includes(r.match) || !r.key || !r.pattern) {
      errors.push(`sceneRule 缺欄位: ${JSON.stringify(r)}`);
      continue;
    }
    try { new RegExp(r.pattern); } catch (e) { errors.push(`非法正規式 ${r.pattern}: ${e.message}`); }
  }
  let totalBytes = 0;
  for (const [k, v] of Object.entries(m.portraits)) {
    const fp = path.join(ASSETS_DIR, v.file || '');
    if (!v.file || !fs.existsSync(fp)) { errors.push(`立繪遺失: ${k} -> ${v.file}`); continue; }
    const sz = fs.statSync(fp).size;
    totalBytes += sz;
    if (sz > ASSET_BUDGET.portraitBytes) errors.push(`立繪超額: ${k} (${sz} > ${ASSET_BUDGET.portraitBytes})`);
  }
  for (const [k, v] of Object.entries(m.scenes)) {
    const fp = path.join(ASSETS_DIR, v.file || '');
    if (!v.file || !fs.existsSync(fp)) { errors.push(`場景遺失: ${k} -> ${v.file}`); continue; }
    const sz = fs.statSync(fp).size;
    totalBytes += sz;
    if (sz > ASSET_BUDGET.sceneBytes) errors.push(`場景超額: ${k} (${sz} > ${ASSET_BUDGET.sceneBytes})`);
  }
  if (totalBytes > ASSET_BUDGET.totalBytes) {
    errors.push(`總資產超額: ${totalBytes} > ${ASSET_BUDGET.totalBytes}`);
  }
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log(`assets/manifest.json 檢核通過：立繪 ${Object.keys(m.portraits).length} 張、場景 ${Object.keys(m.scenes).length} 張、規則 ${m.sceneRules.length} 條、總計 ${(totalBytes / 1024).toFixed(1)} KB / ${(ASSET_BUDGET.totalBytes / 1024 / 1024).toFixed(0)} MB`);
}

if (fromPath) optimizeAndImport(fromPath);
if (checkOnly || !fromPath) checkManifest();
