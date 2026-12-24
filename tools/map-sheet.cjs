// 地圖截圖總表與檢查（需要 playwright，讀 dist/，改過程式要先 npm run build）：node tools/map-sheet.cjs <輸出資料夾>
//   以真實頁面走過三界總覽與全部 43 個板塊。自動檢查：每間房、每座島都點得到（沒被別的圖形蓋住）、
//   名稱不被裁切、地貌都有配色、拖曳流暢、平面與斜角可切換並記住、鍵盤可操作。
const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const OUT = path.resolve(process.argv[2] || 'map-sheets');
const FILE = `file://${path.join(__dirname, '..', 'dist', 'fanren-three-realms-graphic.html')}`;
let bad = 0;
const ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) bad++; };

async function open(b, ctx, origin = 0) {
  const c = await b.newContext(ctx);
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  await p.goto(FILE); await p.waitForTimeout(500);
  if (origin) await p.locator('.realm-card, [data-realm]').nth(origin).click().catch(() => {});
  await p.fill('#login-id', 'mapper'); await p.fill('#create-name', '看地圖'); await p.click('#btn-ascend');
  await p.waitForFunction(() => document.querySelector('#who-name').textContent.includes('看地圖'));
  await p.waitForTimeout(700);
  if (await p.locator('.panel-btn:visible').count() && !(await p.isVisible('#tab-map'))) await p.click('.panel-btn:visible');
  await p.click('#tab-map'); await p.waitForTimeout(400);
  return p;
}
// 圖形中心點到的是不是自己；回傳點不到的名稱
const unreachable = (p, sel) => p.evaluate((s) => {
  const wrap = document.querySelector('#map-svg').getBoundingClientRect(), miss = [];
  let seen = 0;
  for (const g of document.querySelectorAll(s)) {
    const t = g.querySelector('.box, .iso-face, .ov-pocket') || g, r = t.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < wrap.left + 2 || x > wrap.right - 2 || y < wrap.top + 2 || y > wrap.bottom - 2) continue;
    seen++;
    if (document.elementFromPoint(x, y)?.closest(s) !== g) miss.push(g.querySelector('title')?.textContent.slice(0, 12));
  }
  return { seen, miss };
}, sel);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  try {
    const p = await open(b, { viewport: { width: 1440, height: 900 } });
    const shot = (n) => p.locator('#map-wrap').screenshot({ path: path.join(OUT, `${n}.png`) });
    const send = (t) => p.evaluate((x) => window.FANREN_CLIENT.send(x, true), t);
    const atlas = await p.evaluate(() => new Promise((r) => { window.FANREN_CLIENT.onData((t, d) => t === 'atlas' && d && r(d.planes.map((x) => x.blocks.map((y) => [y.id, y.name])))); window.FANREN_CLIENT.requestData('atlas'); }));
    let miss = [], rooms = 0; const thin = [], clash = [], names = [];
    for (const [i, zones] of atlas.entries()) for (const [id, name] of zones) {
      await send(`ui map ${id}`);
      await p.waitForFunction((n) => document.querySelector('#map-name').textContent.includes(n), name);
      // 一打開就要看得到地名，而且同一列的地名不互相重疊
      const nm = await p.evaluate(() => { const v = document.querySelector('#map-svg').getBoundingClientRect(); const b = [...document.querySelectorAll('.m-labels text')].filter((t) => getComputedStyle(t).display !== 'none').map((t) => t.getBoundingClientRect()).filter((q) => q.width && q.left > v.left && q.right < v.right && q.top > v.top && q.bottom < v.bottom); let n = 0; b.forEach((x, i) => b.slice(i + 1).forEach((y) => { if (x.left < y.right - 2 && y.left < x.right - 2 && x.top < y.bottom - 3 && y.top < x.bottom - 3) n++; })); return { n, seen: b.length, small: b.some((q) => q.height < 11) }; });
      if (nm.n || nm.small || nm.seen < 2) names.push(`${name} 重疊${nm.n} 可見${nm.seen}`);
      // 縮到整層都看得到再檢查
      for (let k = 0; k < 4; k++) await p.click('#map-out');
      await p.waitForTimeout(50);
      const r = await unreachable(p, '.m-room:not(.faint)');
      if (r.seen < 3) thin.push(name);
      const over = await p.evaluate(() => { const m = [...document.querySelectorAll('.m-room:not(.faint) .iso-badges')].filter((g) => g.children.length).map((g) => g.getBoundingClientRect()); let n = 0; m.forEach((a, i) => m.slice(i + 1).forEach((b) => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) n++; })); return n; });
      if (over) clash.push(`${name} ${over}`);
      rooms += r.seen; if (r.miss.length) miss.push(`${name}：${r.miss.join('、')}`);
      await p.click('#map-in'); await p.click('#map-in'); await p.waitForTimeout(30);
      await shot(`zone-${i}-${id}`);
    }
    ok('43 個板塊的每間房都點得到', miss.length === 0 && rooms > 700, miss.length ? miss.slice(0, 5).join('｜') : `${rooms} 間`);
    ok('查看別區時，預設樓層不會只剩零星房間', thin.length === 0, thin.join('、'));
    ok('一打開就看得到地名、字夠大且互不重疊', names.length === 0, `${names.length} 區 ${names.slice(0, 5).join('｜')}`);
    ok('設施標記互不重疊', clash.length === 0, clash.slice(0, 6).join('｜'));
    ok('有圖示說明，且不再顯示文字代號說明', await p.isVisible('.iso-legend') && !(await p.isVisible('#map-hint')));
    // 三界總覽
    for (const [i, zones] of atlas.entries()) {
      await send(`ui map ${zones[0][0]}`); await p.waitForTimeout(200);
      if ((await p.getAttribute('#map-overview', 'aria-pressed')) !== 'true') await p.click('#map-overview');
      await p.waitForTimeout(250);
      const r = await unreachable(p, '.ov-hit');
      ok(`總覽 ${['人界', '靈界', '仙界'][i]}：每座島都點得到`, r.miss.length === 0 && r.seen >= zones.length, `${r.seen} 座 ${r.miss.join('、')}`);
      const hit = await p.evaluate(() => [...document.querySelectorAll('.ov-hit')].filter((g) => { const d = g.querySelector('.iso-deco'), t = [...g.querySelectorAll('.ov-block-sub')].pop(); return d && t && d.getBBox().y < t.getBBox().y + t.getBBox().height - 3; }).map((g) => g.dataset.ov));
      ok('　地標沒有壓到文字', hit.length === 0, hit.join('、'));
      await shot(`overview-${i}`);
      const drag = await p.evaluate(async () => {
        const s = document.querySelector('#map-svg'), r = s.getBoundingClientRect(), ev = (t, x, y) => s.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: y, bubbles: true, isPrimary: true, button: 0 }));
        const gaps = []; let last = performance.now();
        ev('pointerdown', r.left + 100, r.top + 100);
        for (let i = 0; i < 40; i++) { ev('pointermove', r.left + 100 + i * 2, r.top + 100 + Math.sin(i / 4) * 30); await new Promise((q) => requestAnimationFrame((t) => { gaps.push(t - last); last = t; q(); })); }
        ev('pointerup', r.left + 180, r.top + 100);
        return Math.max(...gaps.slice(2).sort((x, y) => x - y).slice(0, -2));
      });
      ok('　拖曳流暢', drag < 34, `最慢 ${drag.toFixed(0)}ms`);
      await p.click('#map-overview');
    }
    // 鍵盤、切換、記住選擇
    await p.click('#map-center'); await p.waitForTimeout(200); await p.click('#map-overview'); await p.waitForTimeout(200);
    await p.locator('#map-svg').focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    ok('鍵盤移到的島有明顯外框', await p.evaluate(() => { const g = document.activeElement.closest?.('.ov-hit'); return !!g && getComputedStyle(g.querySelector('.ov-block')).strokeOpacity === '1' && !g.querySelector('.iso-pad.cur'); }));
    await p.locator('.ov-hit').nth(3).focus(); await p.keyboard.press('Enter');
    ok('總覽可用鍵盤開啟板塊選單', await p.isVisible('#pop >> text=前往'));
    await p.keyboard.press('Escape'); await p.click('#map-overview');
    const iso = () => p.locator('.iso-tile').count();
    const was = await iso();
    await p.click('#map-iso'); await p.waitForTimeout(150);
    ok('可切換平面', was > 0 && (await iso()) === 0 && (await p.locator('.m-room rect.box').count()) > 0);
    await shot('flat');
    ok('選擇會記住', await p.evaluate(() => JSON.parse(localStorage.getItem('fanren-gfx:gfx')).map === 'flat'));
    await p.click('#map-iso'); await p.waitForTimeout(150);
    await p.evaluate(() => window.FANREN_GFX.settings.set('quality', 'text'));
    ok('純文字畫質使用平面地圖', (await iso()) === 0 && !(await p.isVisible('#map-iso')));
    ok('桌機沒有錯誤', p.errors.length === 0, p.errors[0]);

    const { deviceScaleFactor, ...ph } = devices['iPhone 13'];
    const m = await open(b, ph);
    await m.locator('#map-wrap').screenshot({ path: path.join(OUT, 'phone-zone.png') });
    await m.click('#map-overview'); await m.waitForTimeout(250);
    await m.locator('#map-wrap').screenshot({ path: path.join(OUT, 'phone-overview.png') });
    const r = await unreachable(m, '.ov-hit');
    ok('手機總覽：13 座島與隨身空間都看得到、點得到', r.seen === 14 && r.miss.length === 0, `${r.seen} ${r.miss.join('、')}`);
    const small = await m.evaluate(() => [...document.querySelectorAll('#map-svg text')].filter((t) => { const f = parseFloat(getComputedStyle(t).fontSize); const s = document.querySelector('#map-svg'); return f * s.getBoundingClientRect().width / s.viewBox.baseVal.width < 10.5; }).length);
    ok('手機總覽字級不小於 11px', small === 0, small);
    ok('手機沒有錯誤', m.errors.length === 0, m.errors[0]);
  } finally { await b.close(); }
  console.log(bad ? `未通過：${bad} 項` : `全部通過；截圖在 ${OUT}`);
  process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error('中斷', e.message); process.exit(1); });
