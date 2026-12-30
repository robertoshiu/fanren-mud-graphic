// 瀏覽器實測（垂直切片）。需要 playwright：node tests/browser/play.cjs [desk|phone|text|title|stagecraft|error|perf|rite|server …]
const { chromium, devices } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const FILE = `file://${ROOT}/dist/fanren-three-realms-graphic.html`;
const ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) process.exitCode = 1; };
const phone = (d) => { const { deviceScaleFactor, ...x } = devices[d]; return x; };
const HURT = /\(-?\d+\)|造成 \d+ 點傷害/; // 主角的傷害數字，或曲魂等同伴的協戰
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
  // 開場畫、首領登場、聲音
  async stagecraft(b) {
    const p = await open(b, DESK, { create: false });
    const look = () => p.evaluate(() => { const c = document.querySelector('.gfx-opening'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = new Set(); let sum = 0; for (let i = 0; i < d.length; i += 4004) { s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); sum += d[i] * 3 + d[i + 2]; } return { n: s.size, sum }; });
    const a = await look();
    ok('開場畫有內容，原本的星空已停下', a.n > 100 && await p.evaluate(() => window.FANREN_GFX.opening.on), a.n);
    ok('第一眼就看得到主要入口', await p.evaluate(() => ['hero-start', 'btn-guest'].every((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })));
    await p.click('#hero-start'); await p.waitForTimeout(900);
    ok('按「踏上仙途」會捲到選界', await p.evaluate(() => { const r = document.getElementById('realm-cards').getBoundingClientRect(); return r.top < innerHeight * 0.4; }));
    await p.click('.realm-pick[data-pick="xianjie"]'); await p.waitForTimeout(1300);
    ok('換一界，開場畫跟著換', Math.abs((await look()).sum - a.sum) > a.sum * 0.02);
    await p.click('.realm-pick[data-pick="renjie"]');
    await p.fill('#login-id', 'hanli'); await p.fill('#create-name', '韓立測試'); await p.click('#btn-ascend');
    await p.waitForFunction(() => document.querySelector('#who-name').textContent.includes('韓立')); await p.waitForTimeout(1200);
    ok('人物在背景執行緒作畫，影格會存起來', await p.evaluate(() => { const s = window.FANREN_GFX.sprites(); return s.atelier && s.count > 5; }));
    await p.click('.who-btn'); await p.waitForTimeout(900);
    ok('點頭像看立繪', await p.evaluate(() => { const c = document.querySelector('.gfx-card[open] .card-canvas'); if (!c) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 2004) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); return s.size > 200; }));
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    ok('按 Esc 關閉立繪', !(await p.isVisible('.gfx-card')));
    ok('入界後開場畫停止', !(await p.evaluate(() => window.FANREN_GFX.opening.on)));
    const boss = (id, name) => p.evaluate(([i, n]) => window.FANREN_GFX.stage.combat({ v: 1, fightId: i, seq: 1, foes: [{ ref: '@9', name: n, title: '冥河神乳守衛', shape: 'human', rank: 'boss', level: 1480, hostile: true, hp: 80 }], events: [{ t: 'start' }, { t: 'attack', from: 'me', to: '@9', cat: 'sword', skill: '試招', result: 'hit', dmg: 9, left: 80 }] }), [id, name]);
    const st = () => p.evaluate(() => { const s = window.FANREN_GFX.stage; return { intro: s.root.classList.contains('intro'), hold: s.battle.hold > 0, hp: s.battle.unit('@9').hp }; });
    await boss('t1', '冥河古屍'); await p.waitForTimeout(500);
    let s = await st();
    ok('首領登場：演出時按住動畫', s.intro && s.hold, JSON.stringify(s));
    await p.waitForTimeout(3000); s = await st();
    ok('登場演完自動接回戰鬥，血量正確', !s.intro && !s.hold && s.hp === 80, JSON.stringify(s));
    await boss('t2', '冥河古屍'); await p.waitForTimeout(200);
    ok('同一名首領不重複演', !(await st()).intro);
    await p.evaluate(() => { window.FANREN_GFX.settings.lite = true; }); // 省電檔也要演
    await boss('t3', '九元道祖'); await p.waitForTimeout(300); ok('省電檔也會登場', (await st()).intro); await p.keyboard.press('a'); await p.waitForTimeout(100); s = await st();
    ok('任意鍵可跳過登場', !s.intro && !s.hold, JSON.stringify(s));
    ok('聲音預設關閉，也不建立音訊', await p.evaluate(() => window.FANREN_GFX.sound.state === 'off'));
    await p.click('#gfx-sound'); await p.waitForTimeout(500);
    ok('打開聲音後開始播放', await p.evaluate(() => window.FANREN_GFX.sound.state === 'running') && /開/.test(await p.textContent('#gfx-sound')));
    await p.click('#gfx-sound'); await p.waitForTimeout(700);
    ok('關閉後音訊停下', await p.evaluate(() => window.FANREN_GFX.sound.state === 'suspended'));
    ok('沒有錯誤或外部請求', p.errors.length === 0, p.errors.slice(0, 2).join('｜'));
  },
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
    ok('背包每一列都有圖示、側欄有頭像', await p.evaluate(() => { const r = [...document.querySelectorAll('#tp-inv button.row')]; const f = document.querySelector('.who-face'); return r.length > 0 && r.every((x) => x.querySelectorAll('.item-ico').length === 1) && f.width > 40; }));
    await p.waitForTimeout(500);
    await run(p, 'west', 0);
    ok('走動時鏡頭往該方向平移，不被天象更新打斷', await p.waitForFunction(() => { const V = window.FANREN_GFX.stage.view; return V.slide?.[0] === -1 && V.fade > 0.15; }, null, { timeout: 3000 }).then(() => true, () => false));
    await p.waitForTimeout(900); await run(p, 'east', 900);
    ok('平移結束後恢復正常畫面', await p.evaluate(() => { const V = window.FANREN_GFX.stage.view; return !V.slide && !V.old && !document.querySelector('.gfx-stage.walking'); }));
    await fight(p);
    await p.waitForSelector('.gfx-stage.fighting');
    const before = await colors(p);
    ok('戰鬥舞台：雙方血條', (await p.locator('.gfx-bar').count()) >= 2 && before > 40);
    ok('戰鬥時舞台加高，頂端只有雙方兩條血條', (await heights(p)).stage >= 260 && (await p.locator('.gfx-bar').count()) === 2, `${(await heights(p)).stage}px、${await p.locator('.gfx-bar').count()} 條`);
    await p.waitForTimeout(6000);
    const st = await p.evaluate(() => { const s = window.FANREN_GFX.stage; const f = s.battle.foes[0]; return { shown: s.battle.unit(f.ref).shown, lag: s.battle.queue.length, on: s.battle.on }; });
    ok('戰鬥演出沒有積壓', st.lag <= 6, JSON.stringify(st));
    ok('主角手上拿著這一招的兵器', await p.evaluate(() => !!window.FANREN_GFX.stage.battle.unit('me').arm));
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
    await p.click('.gfx-fold'); let seen = 0; for (let i = 0; i < 10 && seen <= 40; i++) { await p.waitForTimeout(300); seen = await colors(p); }
    ok('可展開，畫面恢復', seen > 40, seen);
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
    for (let i = 0; i < 24 && !HURT.test(await out(p)); i++) await p.waitForTimeout(500);
    const t = await out(p);
    ok('純文字：戰鬥逐行顯示，沒有合併', HURT.test(t) && (await p.locator('.fight-sum').count()) === 0);
    ok('純文字：原本的敵人血條照常', bar);
    ok('純文字：不跑動畫', (await p.evaluate(() => window.FANREN_GFX.stage.view.stats.frames)) === 0);
    const r = await open(b, { ...DESK, reducedMotion: 'reduce' });
    await r.waitForTimeout(1200);
    const f0 = await r.evaluate(() => window.FANREN_GFX.stage.view.stats.frames);
    await r.waitForTimeout(1200);
    const f1 = await r.evaluate(() => window.FANREN_GFX.stage.view.stats.frames);
    ok('減少動態：靜止時不重畫', f1 - f0 <= 2, f1 - f0);
  },
  // 稱號敕封、稱號匣與洞府分頁（文字版共用元件在圖形版的整合）
  async title(b) {
    const p = await open(b, DESK);
    const D = { title: '七玄墨脈劍客', theme: 'sword', lore: '墨痕一筆寒江斷，少年仗劍出七玄。', source: '測試', worn: true };
    const play = () => p.evaluate((d) => { const m = window.FANREN_TITLE.play(d); return m && { still: m.still }; }, D);
    await p.focus('#cmd');
    ok('敕封動畫播放', !!(await play()) && (await p.locator('.title-rite').count()) === 1);
    await p.waitForTimeout(500); await p.keyboard.type('hp'); await p.waitForTimeout(700);
    ok('按鍵跳過，並照常輸入', (await p.locator('.title-rite').count()) === 0 && (await p.inputValue('#cmd')) === 'hp');
    await p.fill('#cmd', '');
    await p.click('#who-name'); await p.waitForTimeout(400);
    ok('點名字開稱號匣', /稱號匣/.test(await p.textContent('.title-dialog')));
    await p.click('.title-dialog .primary');
    await p.evaluate(() => window.FANREN_GFX.settings.set('rite', 'off'));

    ok('畫面設定關閉動畫後只顯示一行', (await play()) === null && /得封/.test(await p.textContent('.toast')));
    await p.click('#tab-more'); await p.click('#tab-cave'); await p.waitForTimeout(300);
    ok('洞府分頁說明還差的條件', (await p.locator('#tab-cave').count()) === 1 && /還差 \d+ 級/.test(await p.textContent('#tp-cave')));
    await p.click('#tp-cave button:has-text("三界情報")'); await p.waitForTimeout(400);
    ok('三界情報列出洞府', (await p.locator('.cave-spot').count()) > 5);
    ok('沒有錯誤', p.errors.length === 0, p.errors[0]);
  },
  // 曲魂、傀儡、道侶由自己出招；人比站位多時輪番上場
  async ally(b) {
    for (const [name, ctx, max] of [['桌機', DESK, 4], ['手機', phone('iPhone 13'), 1]]) {
      const p = await open(b, ctx);
      const r = await p.evaluate(async () => {
        const { stage } = window.FANREN_GFX;
        const seen = [];
        window.FANREN_CLIENT.onData((t, d) => { if (t === 'combat') seen.push(...d.events); });
        window.FANREN_CLIENT.send('east', true);
        await new Promise((q) => setTimeout(q, 500));
        window.FANREN_CLIENT.send('kill 青竹野犬', true);
        // 野犬可能在曲魂出手前就倒下；沒等到就再打一場
        for (let i = 1; i <= 160 && !seen.some((e) => e.ally); i++) { await new Promise((q) => setTimeout(q, 100)); if (i % 40 === 0) window.FANREN_CLIENT.send('kill 青竹野犬', true); }
        const real = seen.find((e) => e.ally);
        const who = stage.view.actors.find((a) => a.ref === real?.from)?.name;
        // 六位同伴同時協戰
        const refs = ['@11', '@12', '@13', '@14', '@15', '@16'];
        stage.setActors({ seed: stage.view.scene.seed, actors: refs.map((ref, i) => ({ ref, name: ref, shape: i % 2 ? 'human' : 'golem', kind: i % 2 ? 'partner' : 'puppet', hostile: false, cmd: '' })) });
        stage.combat({ v: 1, fightId: 'ally', seq: 0, foes: [{ ref: '@1', name: '木樁', shape: 'beast', hostile: true, hp: 80 }], events: refs.map((from) => ({ t: 'attack', from, to: '@1', cat: 'sword', el: 'fire', skill: '試招', result: 'hit', dmg: 5, ally: true, left: 80 })) });
        stage.combat = () => {}; // 之後 3 秒只看這一場布置的協戰，不混入仍在進行的真實戰鬥
        const acted = new Set(); let most = 0;
        const until = performance.now() + 3200;
        while (performance.now() < until) {
          await new Promise(requestAnimationFrame);
          const line = stage.view.line();
          most = Math.max(most, line.length);
          for (const x of line) { const u = stage.battle.unit(x); if (u.pose === 'attack' && u.poseT < u.poseLen) acted.add(x); }
          if (stage.battle.banner) acted.add('banner');
        }
        return { real: !!real, who, acted: [...acted], most };
      });
      ok(`${name}：實戰中曲魂自己出招`, r.real && /曲魂/.test(r.who || ''), r.who);
      ok(`${name}：六位同伴都有上場出招，同時最多 ${max} 位，不跳全螢幕招名`, r.acted.length === 6 && !r.acted.includes('banner') && r.most === max, JSON.stringify(r));
      ok(`${name}：沒有錯誤`, p.errors.length === 0, p.errors[0]);
    }
  },
  // 地圖操作、背包與買賣
  async bag(b) {
    const p = await open(b, DESK);
    await p.click('#tab-map'); await p.waitForTimeout(300);
    const box = await p.locator('#map-svg').boundingBox();
    const view = async () => (await p.getAttribute('#map-svg', 'viewBox')).split(' ').map(Number);
    const a = await view();
    await p.mouse.move(box.x + 200, box.y + 150);
    await p.mouse.wheel(50, 40); await p.waitForTimeout(80);
    const c = await view();
    ok('觸控板兩指滑動：移動地圖、不縮放', c[0] > a[0] && c[1] > a[1] && c[2] === a[2]);
    await p.keyboard.down('Control'); await p.mouse.wheel(0, -40); await p.keyboard.up('Control'); await p.waitForTimeout(80);
    const d = await view();
    const under = (v) => [v[0] + (200 / box.width) * v[2], v[1] + (150 / box.height) * v[3]];
    ok('捏合：放大，而且游標下的地點不動', d[2] < c[2] && under(d).every((n, i) => Math.abs(n - under(c)[i]) < 1.5));
    await p.mouse.wheel(99999, 99999); await p.waitForTimeout(80);
    ok('移到底也不會把地圖整個移出畫面', await p.evaluate(() => { const v = document.querySelector('#map-svg').getBoundingClientRect(); return [...document.querySelectorAll('.m-room')].some((g) => { const r = g.getBoundingClientRect(); return r.right > v.left && r.left < v.right && r.bottom > v.top && r.top < v.bottom; }); }));
    await p.click('#map-big'); await p.waitForTimeout(250);
    ok('放大地圖鋪滿視窗', (await p.locator('#map-svg').boundingBox()).width > 1200);
    await p.keyboard.press('Escape');
    const send = (t, ms) => p.evaluate((x) => window.FANREN_CLIENT.send(x, true), t).then(() => p.waitForTimeout(ms));
    const gold = () => p.evaluate(() => Number(document.querySelector('.money b').textContent.replace(/,/g, '')));
    await send('travel 嘉元城南街', 2500);
    await p.click('#tab-inv'); await p.waitForTimeout(200);
    const g0 = await gold();
    await p.click('[data-fk="inv:sell"]'); await p.waitForTimeout(300);
    await p.click('[data-fk="q:all"]'); await p.click('[data-fk="sell:go"]'); await p.waitForSelector('.toast');
    await p.click('#tab-inv'); await p.waitForTimeout(200);
    const g1 = await gold();
    ok('勾選後一次賣出', g1 > g0, `${g0} → ${g1}`);
    await p.click('.toast button'); await p.waitForTimeout(300);
    ok('賣出可復原', (await gold()) === g0);
    const rows = () => p.locator('#tp-inv .list li').count();
    const n = await rows();
    await p.click('[data-fk="inv:dropall"]'); await p.click('.bag-dialog button[value=cancel]'); await p.waitForTimeout(150);
    ok('全部丟棄要先確認，取消就不動', (await rows()) === n);
    await p.click('[data-fk="inv:dropall"]'); await p.click('.bag-dialog .danger'); await p.waitForSelector('.toast'); await p.waitForTimeout(200);
    ok('丟棄後裝備中的還在', (await rows()) < n && (await rows()) > 0);
    await p.click('.toast button'); await p.waitForTimeout(300);
    ok('丟棄可復原', (await rows()) === n);
    ok('沒有錯誤', p.errors.length === 0, p.errors[0]);
  },
  async error(b) {
    const p = await open(b, DESK);
    await p.evaluate(() => { window.FANREN_GFX.stage.setRoom = () => {}; CanvasRenderingContext2D.prototype.drawImage = () => { throw new Error('gfx 測試錯誤'); }; window.FANREN_GFX.stage.view.dirty = true; });
    await run(p, 'east', 1500);
    await run(p, 'kill 青竹野犬', 3000);
    ok('圖形出錯：自動移除場景並說明', !(await p.isVisible('.gfx-stage')) && /改用純文字/.test(await out(p)));
    // 頭幾招可能全被格擋，等到出現傷害數字為止
    for (let i = 0; i < 24 && !HURT.test(await out(p)); i++) await p.waitForTimeout(500);
    ok('圖形出錯：戰鬥敘述照常逐行顯示', HURT.test(await out(p)) && (await p.locator('.fight-sum').count()) === 0);
    await run(p, 'save'); ok('圖形出錯：仍可存檔', /存檔完畢/.test(await out(p)));
  },
  async perf(b) {
    for (const [name, ctx, slow, q, fps] of [['桌機標準', DESK, 1, 'standard', 58], ['桌機華麗', DESK, 1, 'rich', 58], ['手機標準（CPU 降速 6 倍）', { ...devices['Pixel 5'] }, 6, 'standard', 30]]) {
      const p = await open(b, ctx, { settings: { quality: q } });
      // 播放中切換畫質：不得留下兩個同時在跑的繪圖迴圈
      await p.evaluate(() => { const { stage } = window.FANREN_GFX; const old = stage.view.onFrame; stage.view.onFrame = (...a) => { stage.view.onFrame = old; stage.applyOpen(); return old?.(...a); }; });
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
      ok(`效能 ${name}：每次畫面更新最多畫一次`, r.drawn <= r.fps + 2, `${r.drawn}／${r.fps}`);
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
  // 階段七：儀式、法寶閣、三界星圖
  async rite(b) {
    const p = await open(b, { viewport: { width: 900, height: 600 } }, { settings: { quality: 'rich' } });
    const D = { win: { kind: 'breakthrough', result: 'success', from: '練氣', to: '築基', el: 'thunder' }, fail: { kind: 'breakthrough', result: 'fail', from: '練氣', to: '築基' }, asc: { kind: 'ascend', plane: 'xianjie', result: 'success', to: '真仙' } };
    const play = (d, o = {}) => p.evaluate(([d, o]) => { const m = window.FANREN_GFX.ceremony.play(d, o); return m && { mode: m.mode, short: m.short }; }, [d, o]);
    const on = () => p.locator('.gfx-rite:not(.out)').count();
    const saved = () => p.evaluate(() => { window.FANREN_CLIENT.send('save'); return new Promise((r) => { setTimeout(() => { const d = JSON.parse(localStorage.getItem('fanren-gfx:p:hanli')); r(JSON.stringify([d.level, d.realm, d.exp, d.gold, d.location])); }, 250); }); });
    const before = await saved();
    ok('華麗畫質使用 3D', (await play(D.win, { force3d: true, full: true })).mode === '3d');
    await p.waitForFunction(() => (window.FANREN_GFX.ceremony.current?.frames || 0) >= 3);
    const shot = await p.locator('.gfx-rite').screenshot();
    ok('3D 畫面不是空白', shot.length > 40000, `${(shot.length / 1024).toFixed(0)} KB`);
    ok('播放中焦點仍在輸入框，按鍵照常輸入並結束動畫', await (async () => { await p.focus('#cmd'); await p.keyboard.type('hp'); await p.waitForTimeout(400); return (await p.inputValue('#cmd')) === 'hp' && (await on()) === 0; })());
    await p.fill('#cmd', '');
    // 開頭、中段、結束各跳過一次，三種跳過方式
    for (const [i, d] of [D.win, D.fail, D.asc].entries()) for (const at of [0, 0.5, 0.92]) {
      await play(d, { full: true, force3d: at === 0.5 });
      await p.evaluate((k) => { const m = window.FANREN_GFX.ceremony.current; m.t = k * 4.5; }, at);
      await p.waitForTimeout(60);
      if (i === 0) await p.keyboard.press('Escape'); else if (i === 1) await p.mouse.click(300, 300); else await p.evaluate(() => window.FANREN_GFX.ceremony.skip());
      await p.waitForTimeout(40);
      if (await on()) ok(`跳過失敗 ${d.kind} ${at}`, false);
    }
    await p.waitForTimeout(400);
    ok('開頭、中段、結束跳過後，角色狀態不變、沒有殘留', (await saved()) === before && (await p.locator('.gfx-rite').count()) === 0);
    const full = await p.evaluate(async (d) => { const t = performance.now(); const m = window.FANREN_GFX.ceremony.play(d, { full: true }); await m.finished; return performance.now() - t; }, D.win);
    const brief = await p.evaluate(async (d) => { const t = performance.now(); const m = window.FANREN_GFX.ceremony.play(d); await m.finished; return [m.short, performance.now() - t]; }, D.win);
    ok('完整版會自行結束；看過之後預設 2 秒短版', full > 4000 && full < 9500 && brief[0] && brief[1] < 2700, `${Math.round(full)}ms、${Math.round(brief[1])}ms`);
    // 連續 20 次（含 3D）
    const cdp = await p.context().newCDPSession(p);
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576; };
    const cycle = (n) => p.evaluate(async ([d, n]) => { const modes = []; for (let i = 0; i < n; i++) { const m = window.FANREN_GFX.ceremony.play(i % 2 ? d.asc : d.win, { force3d: true, full: true }); modes.push(m.mode); await new Promise((r) => { setTimeout(r, 120); }); m.end(true); await new Promise((r) => { setTimeout(r, 30); }); } return modes.filter((x) => x === '3d').length; }, [D, n]);
    await cycle(4);
    const h0 = await heap();
    const n3 = await cycle(20);
    const h1 = await heap();
    ok('連續播放 20 次都能建立 3D，記憶體不持續增加', n3 === 20 && h1 - h0 < 8, `${n3} 次，${h0.toFixed(0)} → ${h1.toFixed(0)} MB`);
    // 播放中環境遺失
    await play(D.win, { force3d: true, full: true });
    await p.waitForFunction(() => window.FANREN_GFX.ceremony.current.frames >= 2);
    await p.evaluate(() => document.querySelector('.rite-canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await p.waitForTimeout(500);
    ok('播放中 3D 環境遺失：接續播放 2D', await p.evaluate(() => window.FANREN_GFX.ceremony.current?.mode === '2d'));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    // 法寶閣
    await p.click('#tab-more'); await p.click('#tab-gallery'); await p.waitForTimeout(400);
    ok('法寶閣：24 件，開局已有掌天瓶', (await p.locator('.relic').count()) === 24 && (await p.locator('.relic:not(.locked)').count()) === 1);
    await p.click('.relic:not(.locked)');
    await p.waitForTimeout(900);
    const v1 = await p.locator('.view-canvas').screenshot();
    await p.focus('.view-canvas');
    for (let i = 0; i < 6; i++) await p.keyboard.press('ArrowUp');
    await p.waitForTimeout(400);
    const v2 = await p.locator('.view-canvas').screenshot();
    ok('法寶檢視：不是空白，方向鍵可轉動', v1.length > 9000 && !v1.equals(v2));
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    ok('關閉後釋放 3D', (await p.locator('.gfx-view').count()) === 0 && await p.evaluate(() => window.FANREN_GFX.showcase.view.gl === null));
    // 星圖
    await p.click('#tab-atlas'); await p.click('text=展開三界星圖'); await p.waitForTimeout(900);
    const counts = [];
    for (let i = 0; i < 3; i++) { await p.locator('.atlas-planes button').nth(i).click(); await p.waitForTimeout(700); counts.push(await p.locator('.atlas-node').count()); }
    ok('星圖：三界板塊齊全', counts.join() === '13,14,16', counts.join('／'));
    await p.locator('.atlas-planes button').nth(0).click(); await p.waitForTimeout(1500);
    const lay = await p.evaluate(() => { const s = document.querySelector('.view-stage').getBoundingClientRect(); const r = [...document.querySelectorAll('.atlas-node')].filter((e) => e.style.visibility !== 'hidden').map((e) => e.getBoundingClientRect()); let hit = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (r[i].left < r[j].right - 1 && r[j].left < r[i].right - 1 && r[i].top < r[j].bottom - 1 && r[j].top < r[i].bottom - 1) hit++; return { n: r.length, hit, out: r.filter((x) => x.left < s.left - 1 || x.right > s.right + 1 || x.top < s.top || x.bottom > s.bottom).length }; });
    ok('星圖：標籤不重疊、不出界', lay.n === 13 && lay.hit === 0 && lay.out === 0, JSON.stringify(lay));
    await p.locator('.atlas-node', { hasText: '墜魔谷' }).click();
    ok('星圖：點板塊顯示資訊與前往', /墜魔谷/.test(await p.textContent('.atlas-card')) && await p.isVisible('.atlas-card >> text=前往'));
    await p.click('.atlas-card >> text=查看該區地圖'); await p.waitForTimeout(600);
    ok('星圖：可跳到該區地圖', (await p.getAttribute('#tab-map', 'aria-selected')) === 'true');
    ok('階段七：沒有錯誤', p.errors.length === 0, p.errors.slice(0, 2).join('｜'));

    // 整條流程：真實存檔輸入 breakthrough → 文字結果 → 儀式 → 場景換成仙界
    const save = require('node:child_process').execFileSync(process.execPath, [path.join(ROOT, 'tests/fixtures-ascend.mjs')], { encoding: 'utf8', maxBuffer: 1e8 });
    const u = await (await b.newContext({ viewport: { width: 900, height: 600 } })).newPage();
    u.setDefaultTimeout(9000);
    await u.addInitScript((s) => { if (!localStorage.getItem('fanren-gfx:p:ascendme')) { localStorage.setItem('fanren-gfx:p:ascendme', s); localStorage.setItem('fanren-gfx:last', 'ascendme'); } localStorage.setItem('fanren-gfx:gfx', '{"quality":"standard"}'); }, save);
    await u.goto(FILE); await u.waitForTimeout(700);
    await u.fill('#login-id', 'ascendme'); await u.click('#btn-login');
    await u.waitForFunction(() => /飛昇仙界接引台/.test(document.querySelector('.gfx-title')?.textContent || ''));
    await run(u, 'breakthrough', 0);
    await u.waitForSelector('.gfx-rite');
    ok('飛昇：儀式播放時，文字結果已寫入、場景已換到仙界', /突破到了「真仙」/.test(await out(u)) && /落魄山谷/.test(await u.textContent('.gfx-title')));
    await u.waitForFunction(() => document.querySelector('.rite-cap')?.classList.contains('on'));
    ok('飛昇：標題為仙界', /飛昇・仙界/.test(await u.textContent('.rite-cap')));
    await u.waitForSelector('.gfx-rite', { state: 'detached' });
    await run(u, 'save');
    ok('飛昇：存檔已在仙界', /w-xianjie-/.test(await u.evaluate(() => JSON.parse(localStorage.getItem('fanren-gfx:p:ascendme')).location)));

    // 沒有 WebGL、關閉、減少動態
    const c = await b.newContext({ viewport: { width: 900, height: 600 } });
    await c.addInitScript(() => { localStorage.setItem('fanren-gfx:gfx', '{"quality":"rich"}'); const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function get(t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    const q = await c.newPage();
    await q.goto(FILE); await q.waitForTimeout(600);
    await q.fill('#login-id', 'nogl'); await q.fill('#create-name', '無三維'); await q.click('#btn-ascend'); await q.waitForTimeout(1500);
    ok('沒有 WebGL：儀式改播 2D', (await q.evaluate((d) => window.FANREN_GFX.ceremony.play(d, { full: true }).mode, D.win)) === '2d');
    await q.waitForTimeout(500);
    ok('2D 版不是空白', await q.evaluate(() => { const k = document.querySelector('.rite-canvas'); const d = k.getContext('2d').getImageData(0, 0, k.width, k.height).data; const s = new Set(); for (let i = 0; i < d.length; i += 4004) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); return s.size > 40; }));
    await q.keyboard.press('Escape'); await q.waitForTimeout(400);
    await q.click('#tab-more'); await q.click('#tab-atlas'); await q.click('text=展開三界星圖'); await q.waitForTimeout(400);
    ok('沒有 WebGL：星圖改用清單，仍可操作', (await q.locator('.atlas-labels.list .atlas-node').count()) === 13);
    await q.keyboard.press('Escape');
    await q.evaluate(() => window.FANREN_GFX.settings.set('rite', 'off'));
    ok('關閉動畫後不播放', (await q.evaluate((d) => window.FANREN_GFX.ceremony.play(d), D.win)) === null);
    const r = await open(b, { viewport: { width: 900, height: 600 }, reducedMotion: 'reduce' });
    ok('系統要求減少動態時不自動播放', (await r.evaluate((d) => window.FANREN_GFX.ceremony.play(d), D.win)) === null);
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
