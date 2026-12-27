// 特效逐格總表：node lab/phase0/fx-sheet.cjs <輸出.png> [特效檔名] [格數…]
const { chromium } = require('playwright');
(async () => {
  const [out, name = 'slash', ...at] = process.argv.slice(2); const frames = at.length ? at.map(Number) : [2, 5, 8, 11, 14, 18, 24, 32];
  const { serve } = await import('../serve.mjs'); const s = await serve();
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1284, height: 420 } });
  p.on('pageerror', (e) => console.log('錯誤', e.message)); p.on('console', (m) => console.log(m.text()));
  await p.goto(`http://127.0.0.1:${s.address().port}/lab/phase0/fx.html`);
  const r = await p.evaluate(async ([n, f]) => window.sheet(n, f), [name, frames]);
  await p.screenshot({ path: out }); console.log('各格發亮比例 %', r.join(' ')); await b.close(); s.close();
  if (!r.some((v) => v > 1)) process.exitCode = 1;
})();
