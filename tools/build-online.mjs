// 打包線上版：單檔遊戲頁面＋原畫繪圖層＋素材。用法：node tools/build-online.mjs [輸出資料夾]
// 需要先在 online/ 執行 npm install。離線單檔仍由 tools/bundle.mjs 產生，兩者互不影響。
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build as page } from './bundle.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRC = path.join(ROOT, 'online'), OUT = path.resolve(process.argv[2] || path.join(ROOT, '.work/online'));
const { build } = await import(pathToFileURL(path.join(SRC, 'node_modules/esbuild/lib/main.js')).href);

const done = (await fs.readdir(path.join(SRC, 'assets/scenes'))).filter((f) => /^\w+\.webp$/.test(f)).map((f) => f.slice(0, -5)).sort();
await fs.writeFile(path.join(SRC, 'scenes.gen.js'), `// 由 tools/build-online.mjs 產生：已畫好的場景\nexport const PAINTED = ${JSON.stringify(done)};\n`);
await fs.rm(OUT, { recursive: true, force: true }); await fs.mkdir(OUT, { recursive: true });
await build({ entryPoints: [path.join(SRC, 'main.js')], outfile: path.join(OUT, 'online.js'), bundle: true, format: 'esm', minify: true, target: 'es2022', legalComments: 'eof', charset: 'utf8', logLevel: 'warning' });
await fs.copyFile(path.join(SRC, 'online.css'), path.join(OUT, 'online.css'));
await fs.cp(path.join(ROOT, 'vendor/effekseer'), path.join(OUT, 'effekseer'), { recursive: true }); await fs.rename(path.join(OUT, 'effekseer/LICENSE'), path.join(OUT, 'effekseer/LICENSE.txt'));
await fs.cp(path.join(SRC, 'assets'), path.join(OUT, 'assets'), { recursive: true, filter: (f) => !/\.(efk|efkproj)$/.test(f) });

let { page: html } = await page();
const put = (from, to) => { if (!html.includes(from)) throw new Error(`插入失敗：找不到 ${from}`); html = html.replace(from, () => to); };
// 開場主視覺直接寫在頁面裡，第一眼就是原畫；原畫層啟動前，程式人偶一律留白
put('</head>', '<link rel="preload" as="image" href="assets/title/renjie.webp">\n<link rel="stylesheet" href="online.css">\n<script>window.FANREN_PAINTED = /[?&]classic/.test(location.search) ? null : { title: true };</script>\n</head>');
put('<canvas class="stage-canvas" id="sky-canvas" aria-hidden="true"></canvas>', '<canvas class="stage-canvas" id="sky-canvas" aria-hidden="true"></canvas><div class="gfx-opening title-art" aria-hidden="true"><img src="assets/title/renjie.webp" alt=""></div>');
const end = html.lastIndexOf('</body>'); if (end < 0) throw new Error('找不到 </body>');
html = `${html.slice(0, end)}<script src="effekseer/effekseer.min.js"></script>\n<script type="module" src="online.js" onerror="window.FANREN_PAINTED=null;window.FANREN_GFX&&window.FANREN_GFX.reopen()"></script>\n${html.slice(end)}`;
await fs.writeFile(path.join(OUT, 'index.html'), html);

const rows = []; for (const f of await fs.readdir(OUT, { recursive: true, withFileTypes: true })) if (f.isFile()) rows.push([path.relative(OUT, path.join(f.parentPath, f.name)), (await fs.stat(path.join(f.parentPath, f.name))).size]);
const sum = (re) => (rows.filter(([n]) => re.test(n)).reduce((n, [, s]) => n + s, 0) / 1024).toFixed(0);
console.log(`${OUT}\n  頁面 ${sum(/index/)} KB、程式 ${sum(/\.js$|\.wasm$/)} KB、場景 ${sum(/scenes/)} KB、人物 ${sum(/cast/)} KB、特效 ${sum(/fx/)} KB，共 ${rows.length} 個檔案`);
