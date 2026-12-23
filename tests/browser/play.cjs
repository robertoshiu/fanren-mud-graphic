// 瀏覽器實測（垂直切片）。需要 playwright：node tests/browser/play.cjs [desk|phone|text|error|perf|server …]
const { chromium, devices } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const FILE = `file://${ROOT}/dist/fanren-three-realms-graphic.html`;
const ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) process.exitCode = 1; };
const phone = (d) => { const { deviceScaleFactor, ...x } = devices[d]; return x; };
const DESK = { viewport: { width: 1440, height: 900 } };
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function open(b, ctx, { url = FILE, settings = null, create = true } = {}) {
  const c = await b.newContext(ctx);
  if (settings) await c.addInitScript((s) => localStorage.setItem('fanren-gfx:gfx', JSON.stringify(s)), settings);
  const p = await c.newPage();
  p.setDefaultTimeout(9000);
  p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message));
  p.on('request', (r) => { if (!/^(file|data|blob|ws):|^http:\/\/127/.test(r.url())) p.errors.push(`外部請求 ${r.url()}`); });
  await p.goto(url);
  await p.waitForTimeout(600);
  if (create) {
    await p.fill('#login-id', 'hanli'); await p.fill('#create-name', '韓立測試'); await p.click('#btn-ascend');
    await p.waitForFunction(() => document.querySelector('#who-name').textContent.includes('韓立'));
    await p.waitForTimeout(900);
  }
  return p;
}
const run = async (p, t, ms = 350) => { await p.fill('#cmd', t); await p.press('#cmd', 'Enter'); await p.waitForTimeout(ms); };
// 新手區的怪不會主動攻擊：自己開戰，並確認真的打起來
async function fight(p) {
  await run(p, 'kill 青竹野犬', 0);
  await p.waitForFunction(() => window.FANREN_GFX.stage.battle.on);
}
const out = (p) => p.evaluate(() => document.querySelector('#out').innerText);
// 畫布實際像素的顏色數，判斷不是空白
const colors = (p) => p.evaluate(() => { const c = document.querySelector('.gfx-canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 1604) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); return s.size; });
const heights = (p) => p.evaluate(() => ({ stage: document.querySelector('.gfx-stage').clientHeight, out: document.querySelector('#out').clientHeight / innerHeight, over: document.documentElement.scrollWidth > innerWidth }));

const T = {
  async desk(b) {
    const p = await open(b, DESK);
    ok('桌機：場景 200px 且不是空白', (await heights(p)).stage >= 199 && (await colors(p)) > 60, await colors(p));
    ok('桌機：無水平溢出', !(await heights(p)).over);
    ok('人物可點，跳出同一個動作選單', await (async () => { await p.click('.gfx-actor >> nth=0'); return p.isVisible('#pop button'); })());
    await p.keyboard.press('Escape');
    const small = await p.evaluate(() => [...document.querySelectorAll('.gfx-actor')].filter((x) => x.offsetWidth < 44 || x.offsetHeight < 44).length);
    ok('人物觸控範圍不小於 44px', small === 0, small);
    await p.click('.gfx-exit:has-text("東")'); await p.waitForTimeout(700);
    ok('點出口可以移動', /落日峰試煉崖/.test(await p.textContent('.gfx-title')));
    await fight(p);
    await p.waitForSelector('.gfx-stage.fighting');
    const before = await colors(p);
    ok('戰鬥舞台：雙方血條', (await p.locator('.gfx-bar').count()) >= 2 && before > 40);
    await p.waitForTimeout(6000);
    const st = await p.evaluate(() => { const s = window.FANREN_GFX.stage; const f = s.battle.foes[0]; return { shown: s.battle.unit(f.ref).shown, lag: s.battle.queue.length, on: s.battle.on }; });
    ok('戰鬥演出沒有積壓', st.lag <= 6, JSON.stringify(st));
    ok('戰鬥文字收成每回合一行', (await p.locator('.fight-sum').count()) >= 1);
    await p.click('.fight-sum >> nth=0');
    ok('點開可看完整敘述', (await p.locator('.fight-more:visible > span').count()) >= 1);
    await run(p, 'flee', 1500);
    for (let i = 0; i < 6 && await p.evaluate(() => window.FANREN_GFX.stage.battle.on); i++) await run(p, 'flee', 1500);
    ok('戰鬥結束後舞台退場', !(await p.evaluate(() => window.FANREN_GFX.stage.battle.on)));
    const stick = await p.evaluate(() => { const o = document.querySelector('#out'); return o.scrollHeight - o.scrollTop - o.clientHeight < 80; });
    ok('文字停在最新一行', stick);
    await p.click('.gfx-fold'); await p.waitForTimeout(300);
    ok('可收合，文字區變大', (await heights(p)).stage === 0 && (await heights(p)).out > 0.75);
    await p.click('.gfx-fold'); await p.waitForTimeout(400);
    ok('可展開，畫面恢復', (await colors(p)) > 40);
    await p.click('#tab-more'); await p.click('#tab-cave'); await p.waitForTimeout(400);
    ok('洞府分頁有內容', /洞府/.test(await p.textContent('#tp-cave')));
    await run(p, 'save'); ok('存檔成功', /存檔完畢/.test(await out(p)));
    ok('沒有錯誤或外部請求', p.errors.length === 0, p.errors.slice(0, 2).join('｜'));
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-desk.png` });
  },
  async phone(b) {
    for (const [name, min] of [['iPhone 13', 0.5], ['iPhone SE', 0.5]]) {
      const p = await open(b, phone(name));
      const h = await heights(p);
      ok(`${name}：文字區不低於 ${min * 100}%`, h.out >= min, `${Math.round(h.out * 100)}%，場景 ${h.stage}px`);
      ok(`${name}：無水平溢出、場景不是空白`, !h.over && (await colors(p)) > 40);
      const overlapping = () => p.evaluate(() => { const r = [...document.querySelectorAll('.gfx-actor .nm, .gfx-title, .gfx-exit, .gfx-fold')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect()); let n = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (r[i].left < r[j].right - 2 && r[j].left < r[i].right - 2 && r[i].top < r[j].bottom - 2 && r[j].top < r[i].bottom - 2) n++; return n; });
      const crowded = [];
      for (const step of ['', 'north', 'east', 'east', 'west', 'south', 'east', 'west', 'north', 'west', 'south']) {
        if (step) await run(p, step, 700);
        const n = await overlapping();
        if (n) crowded.push(`${await p.textContent('.gfx-title')}×${n}`);
        if (!step) await run(p, 'east', 900);
      }
      ok(`${name}：沿路 8 間房的名牌、標題、按鈕都不重疊`, crowded.length === 0, crowded.join('、'));
      ok(`${name}：走回落日峰`, /落日峰/.test(await p.textContent('.gfx-title')));
      if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-${name.replace(/\W/g, '')}.png` });
      await fight(p);
      await p.waitForTimeout(800);
      ok(`${name}：戰鬥中文字區不低於 45%`, (await heights(p)).out >= 0.45, Math.round((await heights(p)).out * 100));
      ok(`${name}：沒有錯誤`, p.errors.length === 0, p.errors[0]);
    }
    const p = await open(b, { ...phone('iPhone 13'), viewport: { width: 750, height: 342 } });
    ok('手機橫放：場景讓出空間', (await heights(p)).stage === 0);
  },
  async text(b) {
    const p = await open(b, DESK, { settings: { quality: 'text' } });
    ok('純文字：場景完全不出現', !(await p.isVisible('.gfx-stage')) && (await heights(p)).out > 0.75);
    await run(p, 'east', 500);
    await run(p, 'kill 青竹野犬', 0);
    const bar = await p.waitForSelector('#foe', { state: 'visible' }).then(() => true, () => false);
    await p.waitForTimeout(4000);
    const t = await out(p);
    ok('純文字：戰鬥逐行顯示，沒有合併', /\(-?\d+\)/.test(t) && (await p.locator('.fight-sum').count()) === 0);
    ok('純文字：原本的敵人血條照常', bar);
    ok('純文字：不跑動畫', (await p.evaluate(() => window.FANREN_GFX.stage.view.stats.frames)) === 0);
    const r = await open(b, { ...DESK, reducedMotion: 'reduce' });
    await r.waitForTimeout(1200);
    const f0 = await r.evaluate(() => window.FANREN_GFX.stage.view.stats.frames);
    await r.waitForTimeout(1200);
    const f1 = await r.evaluate(() => window.FANREN_GFX.stage.view.stats.frames);
    ok('減少動態：靜止時不重畫', f1 - f0 <= 2, f1 - f0);
  },
  async error(b) {
    const p = await open(b, DESK);
    await p.evaluate(() => { window.FANREN_GFX.stage.setRoom = () => {}; CanvasRenderingContext2D.prototype.drawImage = () => { throw new Error('gfx 測試錯誤'); }; window.FANREN_GFX.stage.view.dirty = true; });
    await run(p, 'east', 1500);
    await run(p, 'kill 青竹野犬', 3000);
    ok('圖形出錯：自動移除場景並說明', !(await p.isVisible('.gfx-stage')) && /改用純文字/.test(await out(p)));
    ok('圖形出錯：戰鬥敘述照常逐行顯示', /\(-?\d+\)/.test(await out(p)));
    await run(p, 'save'); ok('圖形出錯：仍可存檔', /存檔完畢/.test(await out(p)));
  },
  async perf(b) {
    for (const [name, ctx, slow, q, fps] of [['桌機標準', DESK, 1, 'standard', 58], ['桌機華麗', DESK, 1, 'rich', 58], ['手機標準（CPU 降速 6 倍）', { ...devices['Pixel 5'] }, 6, 'standard', 30]]) {
      const p = await open(b, ctx, { settings: { quality: q } });
      const cdp = await p.context().newCDPSession(p);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
      await run(p, 'east', 600);
      // 固定負載：每半秒一則事件，含大招與兩名敵人（真實戰鬥長短不一，量測不穩）
      await p.evaluate(() => {
        const stage = window.FANREN_GFX.stage;
        const cats = ['sword', 'blade', 'whip', 'staff', 'unarmed', 'spells'], els = ['metal', 'wood', 'water', 'fire', 'earth', 'wind', 'thunder', 'ice', 'dark'];
        let n = 0;
        setInterval(() => {
          const hp = 100 - (n % 20) * 4, big = n % 4 === 0;
          stage.combat({ v: 1, fightId: 'perf', seq: n, foes: [{ ref: '@1', name: '甲', shape: 'human', look: 'yuancha', hostile: true, hp }, { ref: '@2', name: '乙', shape: 'human', look: 'baohua', hostile: true, hp: 100 }],
            events: [{ t: 'attack', from: 'me', to: '@1', cat: big ? 'sword' : cats[n % 6], el: els[n % 9], skill: '試招', result: 'hit', dmg: 9, big, left: hp, ...(big ? { swords: 12 } : {}) }, { t: 'attack', from: '@2', to: 'me', cat: 'unarmed', result: 'hit', dmg: 1, left: 90 }] });
          n++;
        }, 500);
      });
      const r = await p.evaluate(async () => {
        const V = window.FANREN_GFX.stage.view;
        const own = [], gaps = [];
        const old = V.onFrame;
        V.onFrame = (dt, ms) => { own.push(ms); old?.(dt, ms); };
        let last = performance.now();
        const end = last + 6000;
        await new Promise((res) => { const f = (t) => { gaps.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
        own.sort((x, y) => x - y);
        return { p95: +own[Math.floor(own.length * 0.95)].toFixed(1), fps: Math.round(1000 / (gaps.reduce((x, y) => x + y, 0) / gaps.length)), drawn: Math.round(own.length / 6), on: window.FANREN_GFX.stage.battle.on };
      });
      ok(`效能 ${name}：量測期間在戰鬥中`, r.on);
      ok(`效能 ${name}：≥${fps} 格`, r.fps >= fps, JSON.stringify(r));
      ok(`效能 ${name}：每格繪圖 p95 在預算內`, r.p95 <= (q === 'rich' ? 10 : 6) * (slow > 1 ? 2.5 : 1), r.p95);
    }
    const p = await open(b, DESK, { settings: { quality: 'rich' } });
    const cdp = await p.context().newCDPSession(p);
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576; };
    for (let i = 0; i < 4; i++) await run(p, i % 2 ? 'east' : 'west', 250);
    const h0 = await heap();
    for (let i = 0; i < 30; i++) await run(p, i % 2 ? 'east' : 'west', 120);
    const h1 = await heap();
    ok('連續換場 30 次，記憶體不持續增加', h1 - h0 < 12, `${h0.toFixed(0)} → ${h1.toFixed(0)} MB`);
  },
  async server(b) {
    const port = 18000 + Math.floor(Math.random() * 900);
    const dir = require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(), 'gfx-'));
    const s = spawn(process.execPath, ['server/main.js'], { cwd: ROOT, env: { ...process.env, FANREN_HTTP_PORT: port, FANREN_TELNET_PORT: port + 1000, FANREN_DATA: dir }, stdio: ['ignore', 'pipe', 'inherit'] });
    await new Promise((r) => { s.stdout.on('data', (d) => /網頁客戶端/.test(d) && r()); });
    try {
      const p = await open(b, DESK, { url: `http://127.0.0.1:${port}/`, create: false });
      for (const l of ['hanli', 'y', 'pass123', 'pass123', '韓立測試', '1', '20 20 20 20', 'y', '1']) await run(p, l, 250);
      await sleep(800);
      ok('連線版：建角後有場景與狀態', /七玄門外院/.test(await p.textContent('.gfx-title')) && (await colors(p)) > 40);
      await run(p, 'east', 500);
      await fight(p);
      ok('連線版：戰鬥舞台', await p.isVisible('.gfx-stage.fighting'));
      ok('連線版：沒有錯誤', p.errors.length === 0, p.errors[0]);
    } finally { s.kill(); }
  },
};

(async () => {
  const b = await chromium.launch();
  const pick = process.argv.slice(2);
  try { for (const k of pick.length ? pick : Object.keys(T)) await T[k](b); } finally { await b.close(); }
})().catch((e) => { console.error('中斷', e.message); process.exit(1); });
