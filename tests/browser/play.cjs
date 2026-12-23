// 瀏覽器實測：真的打開單檔版、建立角色、走一步、戰鬥。需要 playwright：node tests/browser/play.cjs
const { chromium } = require('playwright');
const U = new URL('../../dist/fanren-three-realms-graphic.html', `file://${__filename}`).href;
const ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) errors.push(`外部請求 ${r.url()}`); });
  await p.goto(U); await p.waitForTimeout(1500);
  const run = async (t) => { await p.fill('#cmd-input', t); await p.press('#cmd-input', 'Enter'); await p.waitForTimeout(350); };
  const log = () => p.evaluate(() => document.querySelector('#log-body').innerText);
  ok('有歡迎文字', (await log()).length > 100);
  for (const t of ['hanli', 'y', '韓立測試', '1', '20 20 20 20', 'y', '1']) await run(t);
  await p.waitForTimeout(600);
  ok('建立角色', /七玄門外院/.test(await log()));
  ok('血條有數值', /200\/200/.test(await p.evaluate(() => document.body.innerText)));
  const shot = () => p.evaluate(() => { const c = document.querySelector('canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 4004) s.add(`${d[i]},${d[i + 1]},${d[i + 2]}`); return s.size; });
  ok('畫布不是空白', (await shot()) > 12, await shot());
  await run('east'); ok('可以移動', /落日峰/.test(await log()));
  await p.waitForTimeout(5000);
  ok('時間有流動（戰鬥進行）', /落日峰青毛狼/.test(await log()) && /\(-?\d+\)/.test(await log()));
  await run('save'); await p.reload(); await p.waitForTimeout(1500); await run('hanli');
  ok('重新載入後續玩', /落日峰|韓立測試|歡迎回到/.test(await log()));
  ok('沒有錯誤或外部請求', errors.length === 0, errors.slice(0, 2).join('｜'));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
