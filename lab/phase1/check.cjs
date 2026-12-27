// 階段一檢查：三種畫風 × 三個時辰都要正確顯示。node lab/phase1/check.cjs [截圖資料夾]
const { chromium, devices } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
// 可只跑一部分：第二個參數 desk｜phone｜webgpu
const OUT = process.argv[2], ONLY = process.argv[3], SITE = path.join(__dirname, '../../.work/site');
const GPU = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.wasm': 'application/wasm', '.webp': 'image/webp', '.json': 'application/json' };
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(SITE, q.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPE[path.extname(f)] || 'application/octet-stream'); return r.end(fs.readFileSync(f)); });
  await new Promise((r) => { s.listen(0, '127.0.0.1', r); }); const base = `http://127.0.0.1:${s.address().port}/`;
  let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) bad++; };
  const small = async (p) => p.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = 160; c.height = 100; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 160, 100); return [...x.getImageData(0, 0, 160, 66).data]; }, `data:image/png;base64,${(await p.screenshot()).toString('base64')}`);
  const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return n / (a.length / 4); };
  const open = async (b, ctx, q) => { const c = await b.newContext(ctx), p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.|ERR_/.test(m.text())) p.errs.push(m.text()); }); p.on('requestfailed', (r) => { if (r.url().startsWith(base)) p.errs.push(`載入失敗 ${r.url()}`); }); await p.goto(base + q); await p.waitForFunction(() => window.LAB?.stat.frames > 2, null, { timeout: 50000 }); await p.waitForTimeout(700); return p; };
  const b = await chromium.launch({ args: GPU }), run = async (n, f) => (ONLY && ONLY !== { 桌機: 'desk', 手機: 'phone' }[n] && !(ONLY === 'webgpu' && n === 'WebGPU ') ? null : f())?.catch?.((e) => ok(`${n}執行`, false, e.message.slice(0, 200)));
  const DESK = { viewport: { width: 640, height: 400 } }, seen = {}; const t0 = Date.now(); // 小畫面即可判斷；軟體繪圖很慢
  await run('桌機', async () => {
    const p = await open(b, DESK, '?gl=1'); await p.mouse.move(320, 150);
    for (const k of ['A', 'B', 'C']) {
      await p.click(`#st-${k}`); await p.waitForFunction((x) => window.LAB.style === x, k);
      for (const h of [0, 1, 2]) { await p.click(`#hr-${h}`); await p.waitForTimeout(450); seen[k + h] = await small(p); if (OUT) await p.screenshot({ path: path.join(OUT, `p1-${k}${h}.png`) }); }
      await p.click('#hr-0'); await p.waitForFunction(() => window.LAB.fx, null, { timeout: 15000 });
      await p.evaluate(() => window.LAB.freeze(9)); await p.waitForTimeout(500); ok(`畫風 ${k} 看得到劍弧`, diff(await small(p), seen[`${k}0`]) > 9); if (OUT) await p.screenshot({ path: path.join(OUT, `p1-${k}-slash.png`) });
      await p.evaluate(() => window.LAB.resume()); await p.waitForTimeout(2500);
    }
    for (const [x, y] of [['A', 'B'], ['B', 'C'], ['A', 'C']]) for (const h of [0, 1, 2]) ok(`畫風 ${x}、${y} 在時辰 ${h} 明顯不同`, diff(seen[x + h], seen[y + h]) > 25, diff(seen[x + h], seen[y + h]).toFixed(0));
    for (const k of ['A', 'B', 'C']) ok(`畫風 ${k} 日夜不同`, diff(seen[`${k}1`], seen[`${k}2`]) > 60, diff(seen[`${k}1`], seen[`${k}2`]).toFixed(0));
    ok('可以出劍', await p.isEnabled('#slash')); ok('桌機沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜')); await p.close();
  });
  await run('手機', async () => {
    const { deviceScaleFactor, ...phone } = devices['iPhone 13']; const p = await open(b, phone, '?gl=1'); ok('手機：沒有水平溢出', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    ok('手機：面板不蓋住畫面', await p.evaluate(() => document.getElementById('stage').getBoundingClientRect().bottom <= document.getElementById('panel').getBoundingClientRect().top + 1));
    ok('手機：按鈕不小於 44px 且文字不截斷', await p.evaluate(() => [...document.querySelectorAll('button')].every((e) => e.offsetHeight >= 44 && e.scrollWidth <= e.clientWidth + 1)));
    if (OUT) await p.screenshot({ path: path.join(OUT, 'p1-phone.png') }); ok('手機沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜')); await p.close();
  });
  await run('WebGPU ', async () => { const p = await open(b, DESK, ''); ok('WebGPU 可用', await p.evaluate(() => window.LAB.stat.backend) === 'WebGPU'); ok('WebGPU 沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜')); });
  console.log(`共 ${((Date.now() - t0) / 1000).toFixed(0)} 秒`);
  await b.close(); s.close(); process.exitCode = bad ? 1 : 0;
})();
