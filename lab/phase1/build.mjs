// 把試作頁收成可獨立放上網的一個資料夾：node lab/phase1/build.mjs [輸出資料夾]
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.resolve(process.argv[2] || path.join(HERE, '../../.work/site'));
await fs.rm(OUT, { recursive: true, force: true });
const put = async (from, to) => { const f = path.join(OUT, to); await fs.mkdir(path.dirname(f), { recursive: true }); await fs.copyFile(path.join(HERE, from), f); };
const T = '../node_modules/three/', E = '../../vendor/effekseer/';
for (const f of ['webgpu', 'core', 'nodes', 'tsl']) await put(`${T}build/three.${f}.js`, `three/three.${f}.js`);
await put(`${T}LICENSE`, 'three/LICENSE.txt'); await put(`${T}examples/jsm/tsl/display/BloomNode.js`, 'three/addons/tsl/display/BloomNode.js');
for (const f of ['effekseer.min.js', 'effekseer.wasm']) await put(E + f, `effekseer/${f}`); await put(`${E}LICENSE`, 'effekseer/LICENSE.txt');
for (const f of ['scene.js', 'effects.js']) await put(f, f);
for (const f of await fs.readdir(path.join(HERE, 'assets'), { recursive: true })) if (/\.(webp|json|png)$/.test(f)) await put(`assets/${f}`, `assets/${f}`);
let h = await fs.readFile(path.join(HERE, 'index.html'), 'utf8');
h = h.replaceAll(`${T}build/`, './three/').replaceAll(`${T}examples/jsm/`, './three/addons/').replaceAll(E, 'effekseer/');
if (h.includes('../')) throw new Error('還有指向資料夾外的路徑');
await fs.writeFile(path.join(OUT, 'index.html'), h);
let n = 0; for (const f of await fs.readdir(OUT, { recursive: true, withFileTypes: true })) if (f.isFile()) n += (await fs.stat(path.join(f.parentPath, f.name))).size;
console.log(`${OUT}　${(n / 1048576).toFixed(1)} MB`);
