// 線上版實測：開局 → 走到試煉崖 → 打一場，全程用真的遊戲。需先 node tools/build-online.mjs。
// 用法：node tests/browser/online.cjs [desk|phone|hud|tour|fallback|items|panels|spells|map|scenes|codex|flight|flightfall|abode|abodefall|webgpu …]　SHOT=前綴 可存截圖
const { chromium, devices } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const SITE = process.env.SITE || path.join(__dirname, '../../.work/online'), TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const GPU = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) bad++; };
// 軟體繪圖很慢：截圖前先讓原畫層停住，拍完再繼續
const hold = (p, v) => p.evaluate((x) => { const G = window.FANREN_GFX, V = G.stage.view; if (window.FANREN_ART) window.FANREN_ART.painter.paused = x; if (x) { cancelAnimationFrame(V.raf); V.raf = 1; } else { V.raf = 0; G.settings.set('volume', G.settings.get('volume') === 0.6 ? 0.61 : 0.6); } }, v);
const shot = async (p, n) => { if (!process.env.SHOT) return; await hold(p, true); await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.SHOT}-${n}.png`, timeout: 15000 }).catch((e) => console.log('截圖略過', n, e.message.split('\n')[0])); await hold(p, false); };
let base, block = null;
async function open(b, ctx, q = '?gl=1') {
  const c = await b.newContext(ctx), p = await c.newPage(); p.setDefaultTimeout(20000); p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.|ERR_/.test(m.text())) p.errs.push(m.text().slice(0, 200)); });
  if (block) await p.route(block, (r) => r.abort());
  await p.goto(base + q); await p.waitForTimeout(500);
  await p.fill('#login-id', 'hanli'); await p.fill('#create-name', '韓立測試'); await p.click('#btn-ascend');
  await p.waitForFunction(() => document.querySelector('#who-name').textContent.includes('韓立')); return p;
}
const run = async (p, t, ms = 300) => { await p.fill('#cmd', t); await p.press('#cmd', 'Enter'); await p.waitForTimeout(ms); };
const on = (p) => p.waitForFunction(() => window.FANREN_ART?.layer.on && window.FANREN_ART.painter.stat.frames > 3, null, { timeout: 40000 }).then(() => true, () => false);
const heights = (p) => p.evaluate(() => ({ out: document.querySelector('#out').clientHeight / innerHeight, stage: document.querySelector('.gfx-stage').clientHeight, over: document.documentElement.scrollWidth > innerWidth }));

const T = {
  async desk(b) {
    const p = await open(b, { viewport: { width: 1280, height: 800 } });
    ok('開局房間換成原畫', await on(p)); await p.waitForTimeout(900);
    const h = await heights(p); ok('文字區不低於 40%、沒有水平溢出', h.out >= 0.40 && !h.over, `${Math.round(h.out * 100)}%`);
    ok('名牌都在、可點', await p.locator('.gfx-actor').count() >= 1 && await p.evaluate(() => [...document.querySelectorAll('.gfx-actor')].every((e) => e.offsetWidth >= 44)));
    await shot(p, 'yard');
    await p.click('.gfx-exit:has-text("東")'); await p.waitForFunction(() => /試煉崖/.test(document.querySelector('.gfx-title').textContent)); await p.waitForTimeout(1800);
    ok('走到試煉崖仍是原畫', await on(p)); await shot(p, 'cliff');
    await run(p, 'kill 青竹野犬', 0); await p.waitForFunction(() => window.FANREN_GFX.stage.battle.on); ok('戰鬥照常開始', true);
    // 在頁面裡逐格記錄，慢電腦也不會漏看
    const seen = await p.evaluate(() => new Promise((done) => { const g = window.FANREN_GFX.stage, all = new Set(), t0 = performance.now(), look = () => { const u = g.battle.unit('me'); if (u.poseT < u.poseLen) all.add(u.pose); const fx = window.FANREN_ART.painter.magic.stat.peak > 0; if (fx) all.add('特效'); if ((all.has('attack') && fx) || performance.now() - t0 > 28000) done([...all]); else setTimeout(look, 16); }; look(); }));
    await shot(p, 'fight');
    ok('主角有出招動作、特效有播放', seen.includes('attack') && seen.includes('特效'), seen.join('、'));
    const f = await heights(p); ok('戰鬥時文字區不低於 28%', f.out >= 0.28, `${Math.round(f.out * 100)}%`);
    await p.click('.gfx-fold').catch(() => {}); await p.waitForTimeout(300); ok('可以收合場景', (await heights(p)).stage === 0);
    await p.click('.who-btn'); await p.waitForTimeout(300); ok('點頭像看原畫立繪', await p.isVisible('.paint-card canvas')); await shot(p, 'card'); await p.keyboard.press('Escape');
    ok('沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜'));
  },
  async phone(b) {
    const { deviceScaleFactor, ...d } = devices['iPhone 13']; const p = await open(b, d); ok('手機：原畫顯示', await on(p)); await p.waitForTimeout(800);
    const h = await heights(p); ok('手機：文字區不低於 40%、沒有水平溢出', h.out >= 0.40 && !h.over, `${Math.round(h.out * 100)}%`); await shot(p, 'phone');
    ok('手機：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜'));
  },
  // 沿真實出口走遍開局區各種地貌：每間都要是原畫，而且沒有一個人退回程式人偶
  async tour(b) {
    const { createWorld } = await import('../../core/fanren-index.js'), w = await createWorld({}), zone = 'w-renjie-jingzhou/', start = `${zone}qixuan-outer-court`;
    const p = await open(b, { viewport: { width: 900, height: 600 } }); await on(p); const seen = new Map(); let at = start;
    const look = () => p.evaluate(() => { const S = window.FANREN_GFX.stage, V = S.view, L = window.FANREN_ART.layer; return { id: V.room.id, biome: V.scene.biome, art: L.on, puppet: V.actors.filter((a) => !L.figure(a, a.ref)).map((a) => a.name), n: V.actors.length }; });
    const path = (from) => { const q = [[from, []]], been = new Set([from]); while (q.length) { const [id, way] = q.shift(), key = w.rooms.get(id); if (way.length && !visited.has(id)) return [id, way]; for (const [d, to] of Object.entries(key.exits)) if (typeof to === 'string' && to.startsWith(zone) && w.rooms.get(to) && !been.has(to) && !shut.has(`${id}>${d}`)) { been.add(to); q.push([to, [...way, d]]); } } return null; };
    const visited = new Set([start]), shut = new Set(); let bad_ = [], people = 0; const t0 = Date.now();
    while (Date.now() - t0 < 50000) {
      const next = path(at); if (!next) break; let moved = true;
      for (const d of next[1]) { await p.evaluate((x) => window.FANREN_CLIENT.send(x), d); await p.waitForTimeout(120); const now = (await look()).id; if (now === at) { shut.add(`${at}>${d}`); moved = false; break; } at = now; }
      if (!moved) continue; visited.add(at); await on(p); const s = await look(); people += s.n; seen.set(s.biome, (seen.get(s.biome) || 0) + 1); if (!s.art || s.puppet.length) bad_.push(`${s.id}${s.art ? '' : '(無原畫)'}${s.puppet}`);
      if (process.env.SHOT && seen.get(s.biome) === 1) { await p.waitForTimeout(900); await shot(p, `tour-${s.biome}`); }
    }
    ok(`走過 ${visited.size} 間房、${people} 個人物，全部是原畫`, visited.size > 8 && bad_.length === 0, bad_.slice(0, 5).join('、') || [...seen].map((x) => x.join('×')).join(' '));
    ok('走遍開局區：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜'));
  },
  // 從登入到首領登場、立繪、突破儀式，不得畫出任何一個程式人偶
  async hud(b) {
    const c = await b.newContext({ viewport: { width: 1100, height: 720 } }), p = await c.newPage(); p.setDefaultTimeout(30000); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
    await p.route(/assets\/cast/, async (r) => { await new Promise((f) => { setTimeout(f, 900); }); r.continue().catch(() => {}); }); // 模擬慢網路，抓載入中的空檔
    await p.goto(`${base}?gl=1`); await p.waitForTimeout(1500); ok('登入頁是原畫主視覺', await p.evaluate(() => { const i = document.querySelector('.title-art img'); return !!i && i.naturalWidth > 1000 && document.querySelectorAll('canvas.gfx-opening').length === 0; }));
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-login.png` }).catch(() => {});
    await p.fill('#login-id', 'hanli'); await p.fill('#create-name', '韓立測試'); await p.evaluate(() => document.querySelector('#btn-ascend').click()); await on(p);
    const pic = () => p.evaluate(() => [...document.querySelectorAll('.who-face, .gfx-bar .face')].map((e) => !!e.dataset.art));
    await p.waitForFunction(() => document.querySelector('.who-face')?.dataset.art); ok('側欄頭像是原畫', true);
    await p.evaluate(() => { const S = window.FANREN_GFX.stage; S.combat({ v: 1, fightId: 'boss1', seq: 1, foes: [{ ref: '@9', name: '奪舍墨居仁', title: '七玄門神手谷', look: 'mojuren', shape: 'human', rank: 'boss', hostile: true, hp: 80, level: 38 }], events: [{ t: 'start' }, { t: 'attack', from: 'me', to: '@9', cat: 'sword', skill: '試招', result: 'hit', dmg: 9, left: 70 }] }); });
    await p.waitForTimeout(1700); if (process.env.SHOT) { await hold(p, true); await p.waitForTimeout(300); await p.screenshot({ path: `${process.env.SHOT}-boss.png` }).catch(() => {}); await hold(p, false); }
    await p.waitForFunction(() => { const f = [...document.querySelectorAll('.gfx-bar .face')]; return f.length >= 2 && f.every((e) => e.dataset.art); }).then(() => ok('雙方血條頭像都是原畫', true), async () => ok('雙方血條頭像都是原畫', false, JSON.stringify(await pic())));
    await p.click('.who-btn'); await p.waitForTimeout(1200); ok('立繪可開啟', await p.isVisible('.paint-card canvas')); if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}-card.png` }).catch(() => {}); await p.keyboard.press('Escape');
    await p.evaluate(() => window.FANREN_GFX.ceremony.play?.({ kind: 'breakthrough', result: 'ok', from: '凡人', to: '練氣一層', ascend: true })).catch(() => {}); await p.waitForTimeout(1200);
    const ink = await p.evaluate(() => window.FANREN_PAINTED?.ink || 0); ok('全程沒有畫出程式人偶', ink === 0, `次數 ${ink}`); ok('登入與介面：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜'));
  },
  // 素材抓不到時，遊戲照常，用原本畫面
  async fallback(b) {
    block = /assets\/scenes/; const p = await open(b, { viewport: { width: 1000, height: 700 } }); block = null; await p.waitForTimeout(2500);
    ok('素材載入失敗：沿用原本畫面', await p.evaluate(() => !document.body.classList.contains('gfx-painted') && window.FANREN_GFX.stage.view.stats.frames > 0 && !window.FANREN_GFX.failed));
    await run(p, 'east'); ok('素材載入失敗：遊戲照常', /試煉崖/.test(await p.textContent('.gfx-title')));
  },
  // 物品原畫：背包每一列都換上、點開有大圖、檔案抓不到時沿用原本圖示
  async items(b) {
    const p = await open(b, { viewport: { width: 1100, height: 760 } }); await p.waitForFunction(() => window.FANREN_ITEMS, null, { timeout: 20000 }); const cs = await p.evaluate(() => [...document.querySelectorAll('#tp-inv .item-ico')].map((c) => c.dataset.icon || '')); ok('物品：背包全部是原畫', cs.length >= 4 && cs.every(Boolean), cs.join('、'));
    await p.locator('#tp-inv .row.has-ico').first().click(); await p.waitForTimeout(200); ok('物品：點開有大圖，選單在畫面內', await p.evaluate(() => { const q = document.querySelector('#pop'), r = q.getBoundingClientRect(); return !!q.querySelector('.pop-ico') && r.bottom <= innerHeight && r.top >= 0; })); await shot(p, 'items'); ok('物品：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜'));
    block = /items\.webp/; const q = await open(b, { viewport: { width: 1100, height: 760 } }); block = null; await q.waitForTimeout(600); ok('物品：圖檔載入失敗時沿用原本圖示', await q.evaluate(() => { const c = document.querySelector('#tp-inv .item-ico'); return !!c && !c.dataset.icon && c.width > 0; }));
  },
  // 其他分頁：注入一名什麼都有的角色，每頁都補上圖，內容與按鈕不變
  async panels(b) {
    const { richData } = await import('./rich.mjs'), { data } = await richData(), c = await b.newContext({ viewport: { width: 1200, height: 900 } }), p = await c.newPage(); p.setDefaultTimeout(20000); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => /分頁圖示/.test(m.text()) && p.errs.push(m.text()));
    await p.addInitScript(() => { let v; Object.defineProperty(window, 'FANREN_LOCAL', { configurable: true, get: () => v, set(x) { const f = x.connect; v = { ...x, connect: (cb) => { window.__push = cb; return f(cb); } }; } }); });
    await p.goto(`${base}?gl=1&classic`); await p.waitForTimeout(500); await p.fill('#login-id', 'hanli'); await p.fill('#create-name', '韓立測試'); await p.click('#btn-ascend'); await p.waitForFunction(() => window.FANREN_ITEMS?.panels && window.__push);
    const n = {}, text = []; for (const [k, d] of Object.entries(data)) { const r = await p.evaluate(([id, v]) => { window.FANREN_CLIENT.openTab(id); const box = document.getElementById(`tp-${id}`); return new Promise((ok) => { setTimeout(() => { window.__push({ t: id, d: v }); /* 等引擎自己的資料先到，再換成測試資料 */ const before = [box.textContent, box.querySelectorAll('button').length].join('|'); setTimeout(() => ok([box.querySelectorAll('.pico').length, before === [box.textContent, box.querySelectorAll('button').length].join('|'), box.scrollWidth <= box.clientWidth + 1]), 60); }, 200); }); }, [k, d]); n[k] = r[0]; if (!r[1] || !r[2]) text.push(k); }
    const least = { skills: 22, fabao: 20, furnace: 8, gallery: 12, partner: 50, puppet: 9, pocket: 7, sects: 90, cultivate: 3, wuchang: 5 }; ok('分頁：每頁都有圖', Object.entries(least).every(([k, m]) => n[k] >= m), JSON.stringify(n)); ok('分頁：文字與按鈕沒有變、沒有水平溢出', !text.length, text.join('、')); ok('分頁：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜'));
  },
  // 法術與飛劍：把每種靈根的招式照引擎的格式送進戰鬥，逐格確認都由原畫接手、打完會散去；圖抓不到就用原本的演出
  async spells(b) {
    const p = await open(b, { viewport: { width: 1000, height: 640 } }); await on(p); await p.waitForFunction(() => window.FANREN_ART.painter.magic.ready); ok('法術原畫已載入', true);
    const play = () => p.evaluate(() => new Promise((done) => {
      const G = window.FANREN_GFX.stage, A = window.FANREN_ART, B = G.battle, M = A.painter.magic, els = ['metal', 'wood', 'water', 'fire', 'earth', 'wind', 'thunder', 'ice', 'dark', null], skill = ['焚天火球', '玄天符籙', '鎮山印', '攝魂鐘', '九霄神雷', '玄光指', '千羽飛刃', '長春藤縛', '清風扇', '百草訣'], foe = { ref: '@9', name: '試招木人', shape: 'human', hostile: true, hp: 100, level: 9 };
      const missed = [], seen = new Set(), old = A.layer.cut; A.layer.cut = (c, ...r) => { const v = old(c, ...r); seen.add(`${c.cut}/${c.e.el}`); if (!v) missed.push(c.cut); return v; }; M.stat.peak = 0;
      const ev = els.flatMap((el, i) => [0, 1].map((big) => ({ t: 'attack', from: i % 3 === 2 && !big ? '@9' : 'me', to: i % 3 === 2 && !big ? 'me' : '@9', cat: 'spells', el, big: !!big, skill: skill[(i + big * 3) % 10], result: ['hit', 'hit', 'parry', 'dodge'][(i + big) % 4], dmg: 321, left: 80 }))); const arms = [['unarmed', '伏虎拳'], ['unarmed', '裂天爪'], ['unarmed', '連環踢'], ['staff', '崩山棍'], ['staff', '橫掃千軍'], ['staff', '破軍槍'], ['sword', '破嶽斬'], ['sword', '流星刺'], ['sword', '旋風劍舞'], ['blade', '開山刀'], ['blade', '橫斬'], ['whip', '長鞭']];
      arms.forEach(([cat, name], i) => ev.push({ t: 'attack', from: i % 3 === 2 ? '@9' : 'me', to: i % 3 === 2 ? 'me' : '@9', cat, el: i % 4 === 3 ? 'fire' : null, big: i % 2 === 0, skill: name, result: ['hit', 'hit', 'parry', 'hit'][i % 4], dmg: 88, left: 70 })); ev.push({ t: 'attack', from: 'me', to: '@9', cat: 'sword', el: null, big: true, swords: 12, skill: '青竹劍陣', result: 'hit', dmg: 999, left: 60 });
      let n = 0; const t0 = performance.now(), f0 = A.painter.stat.frames, m0 = A.painter.stat.ms, next = () => { if (n < ev.length && B.queue.length < 1) { G.combat({ v: 1, fightId: 'lab', seq: n + 1, foes: [foe], events: [ev[n++]] }); } if (n < ev.length || B.queue.length || B.cuts.length || A.spells.busy) { if (performance.now() - t0 < 45000) return requestAnimationFrame(next); } A.layer.cut = old; setTimeout(() => done({ sent: n, all: ev.length, missed: [...new Set(missed)], kinds: seen.size, hands: [...seen].filter((s) => /crescent|needle|cross|cleft|wide|lash|ram|quake|lance|fist|heel|claws/.test(s)).length, old: A.painter.stat.uploads || 0, peak: M.stat.peak, busy: A.spells.busy, left: M.stat.drawn, sec: Math.round((performance.now() - t0) / 1000), ms: +((A.painter.stat.ms - m0) / (A.painter.stat.frames - f0)).toFixed(1) }), 900); }; next();
    })); const r = await play(); await shot(p, 'spells');
    ok('九靈根、飛劍、兵器與拳腳全部由原畫演出', r.sent === r.all && !r.missed.length && r.kinds >= 22 && r.hands >= 8 && r.old === 0 && r.peak > 8, JSON.stringify(r)); ok('打完全部散去、沒有殘留', !r.busy && r.left === 0); ok('法術：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜')); await p.context().close();
    block = /assets\/spells/; const q = await open(b, { viewport: { width: 1000, height: 640 } }); await on(q); await q.waitForTimeout(600);
    const f = await q.evaluate(() => { const A = window.FANREN_ART; return { ready: A.painter.magic.ready, cut: A.layer.cut({ cut: 'orb', e: { from: 'me', to: '@9' }, t: 1, len: 2 }, 1, () => 0, () => 0, 100) }; }); block = null; ok('法術圖抓不到時沿用原本演出', !f.ready && !f.cut && await on(q) && q.errs.filter((e) => !/spells/.test(e)).length === 0, q.errs.join('｜'));
  },
  // 地圖：地磚、浮空島與三界底圖都是原畫；點擊、縮放、平面切換照舊；圖抓不到時維持向量外觀
  async map(b) {
    const p = await open(b, { viewport: { width: 1180, height: 800 } }, '?gl=1&classic'); await p.waitForFunction(() => window.FANREN_MAP); await p.evaluate(() => window.FANREN_CLIENT.openTab('map')); await p.click('#map-big'); await p.waitForTimeout(500);
    const look = () => p.evaluate(() => { const q = (s) => [...document.querySelectorAll(`#map-svg ${s}`)], box = (e) => e.getBoundingClientRect(), hit = (a, c) => a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1, tx = q('.m-labels text').map(box), bd = q('.m-room:not(.faint) .iso-badges circle').map(box); return { rooms: q('.m-room').length, art: q('.iso-tile.art').length, me: q('.me-pin').length, isles: q('.iso-island.art').length, hits: q('.ov-hit').length, world: document.querySelector('#map-wrap').dataset.world, bg: getComputedStyle(document.querySelector('#map-wrap')).backgroundImage.includes('/map/sky-'), clash: bd.filter((x) => tx.some((t) => hit(x, t))).length, marks: bd.length }; });
    const z = await look(); ok('地圖：每塊地磚都是原畫，主角頭像標出位置', z.rooms > 25 && z.art === z.rooms && z.me === 1, JSON.stringify(z)); ok('地圖：設施圖示不蓋住地名', z.marks > 5 && z.clash === 0, `${z.clash}/${z.marks}`); await shot(p, 'map-zone');
    const seen = []; for (const id of ['w-renjie-neixinghai', 'w-lingjie-mojie', 'w-xianjie-tianting']) { await p.evaluate((x) => window.FANREN_CLIENT.send(`ui map ${x}`), id); await p.waitForFunction((w) => document.querySelector('#map-wrap').dataset.world === w, id.split('-')[1]); await p.waitForTimeout(150); const v = await look(); seen.push([id, v.art === v.rooms && v.bg && v.clash === 0, `${v.art}/${v.rooms} ${v.clash}`]); await shot(p, `map-${id}`); }
    ok('地圖：三界各有底圖，地磚全是原畫、圖示不擋字', seen.every((x) => x[1]), seen.map((x) => x.join(' ')).join('；'));
    await p.click('#map-overview'); await p.waitForTimeout(400); const o = await look(); ok('總覽：每個板塊都是原畫浮空島', o.isles >= 13 && o.hits === o.isles + 1, JSON.stringify(o)); await shot(p, 'map-over'); await p.click('#map-overview');
    await p.click('#map-center'); await p.waitForTimeout(300); const g = await p.evaluate(() => { const r = document.querySelector('#map-svg .m-room:not(.cur):not(.faint) .hit').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.mouse.click(...g); await p.waitForTimeout(500); ok('地圖：點一下看得到地點', await p.evaluate(() => { const e = document.querySelector('#pop'); return !!e && !e.hidden && e.textContent.length > 4; }));
    await p.keyboard.press('Escape'); await p.click('#map-iso'); await p.waitForTimeout(300); ok('地圖：可切回平面圖', (await look()).art === 0); await p.click('#map-iso'); await p.waitForTimeout(300); ok('地圖：再切回原畫', (await look()).art > 25); ok('地圖：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜')); await p.context().close();
    block = /assets\/map\//; const f = await open(b, { viewport: { width: 1000, height: 700 } }, '?gl=1&classic'); await f.waitForTimeout(900); await f.evaluate(() => window.FANREN_CLIENT.openTab('map')); await f.waitForTimeout(400); const v = await f.evaluate(() => [document.querySelectorAll('.iso-tile').length, document.querySelectorAll('.iso-tile.art').length]); block = null; ok('地圖原畫抓不到時沿用向量外觀', v[0] > 25 && v[1] === 0, v.join('/'));
  },
  // 60 張場景逐一切換：都載得起來、沒有錯誤、換景時顯示卡上只留最近幾張
  async scenes(b) {
    const p = await open(b, { viewport: { width: 720, height: 480 } }); await on(p); const { sceneOf, ARTS, RAISE } = await import('../../online/catalog.js'), { createWorld } = await import('../../core/fanren-index.js'), { biomeOf } = await import('../../core/daemons/view.js'); const w = await createWorld({}), pick = {};
    for (const r of w.rooms.values()) { const biome = biomeOf(r.id)?.[0] || 'mountain', seed = w.d.login.roomNum(r.id) || 7, { art } = sceneOf(r, { biome, seed }); pick[art] ??= { id: r.id, name: r.name, biome, seed }; }
    const [bad, off] = await p.evaluate(async ([rooms, raise]) => {
      const S = window.FANREN_GFX.stage, V = S.view, A = window.FANREN_ART, fail = [], low = []; V.actors = [];
      for (const [art, r] of rooms) { V.room = { id: r.id, name: r.name, exits: [] }; V.scene = { ...V.scene, biome: r.biome, seed: r.seed, tone: null, indoor: false, near: [] }; const t0 = performance.now(); do { S.syncArt(); await new Promise((q) => { setTimeout(q, 40); }); } while (!A.painter.sceneReady(art) && performance.now() - t0 < 9000); if (!A.painter.sceneReady(art) || !A.layer.on) fail.push(art);
        if (raise[art]) { const t1 = performance.now(); while (A.painter.backdrop.id?.replace('~', '') !== art && performance.now() - t1 < 12000) await new Promise((q) => { setTimeout(q, 60); }); await new Promise((q) => { setTimeout(q, 250); }); if (Math.abs(A.painter.backdrop.raise - raise[art]) > 1e-6) low.push(art); } }
      return [fail, low];
    }, [Object.entries(pick), RAISE]); ok('場景：需要上移的有上移', !off.length, off.join('、')); ok(`場景：${ARTS.length} 張全部載得起來`, Object.keys(pick).length === ARTS.length && !bad.length, bad.join('、')); ok('場景：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜'));
  },
  // 首領圖鑑：登入頁與遊戲中都能開；五種動作、標記、關閉後遊戲畫面要還原
  async codex(b) {
    const c = await b.newContext({ viewport: { width: 1100, height: 720 } }), p = await c.newPage(); p.setDefaultTimeout(20000); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); await p.goto(`${base}?gl=1`);
    const ready = () => p.waitForFunction(() => document.querySelector('.cx-wait')?.hidden === true, null, { timeout: 30000 }).then(() => true, () => false), pose = () => p.evaluate(() => { const s = window.FANREN_ART.codex.state; return { id: s.id, foe: s.foe.pose, me: s.me.pose, fall: s.foe.falling, push: s.me.flash > 0 }; });
    await p.click('#codex-login'); ok('圖鑑：登入頁可開啟', await ready()); await shot(p, 'codex-login');
    await p.click('#cx-freeze'); await p.click('#cx-act-strike'); await p.waitForFunction(() => window.FANREN_ART.codex.state.me.pose === 'hurt', null, { timeout: 9000, polling: 100 }).catch(() => {}); let s = await pose(); ok('圖鑑：出招定格，主角受創', s.foe === 'attack' && s.me === 'hurt', JSON.stringify(s));
    const until = (f, ms = 9000) => p.waitForFunction(f, null, { timeout: ms, polling: 100 }).then(() => true, () => false); await p.click('#cx-act-hurt'); ok('圖鑑：首領受創', await until(() => window.FANREN_ART.codex.state.foe.pose === 'hurt')); await p.click('#cx-act-down'); ok('圖鑑：首領倒下', await until(() => window.FANREN_ART.codex.state.foe.falling > 0.3)); s = await pose();
    await p.click('#cx-realm-xianjie'); await p.click('#cx-next'); ok('圖鑑：分界與換人', await p.evaluate(() => { const n = document.querySelectorAll('.cx-item').length; return n > 5 && n < 40; }) && (await pose()).id !== s.id);
    await p.click('#cx-mark'); await p.fill('#cx-note', '帽子換掉'); const name = await p.getAttribute('.cx-name', 'aria-label'); ok('圖鑑：標記與清單', await p.isVisible('#cx-copy') && await p.locator('.cx-item.marked').count() === 1);
    await p.click('#cx-copy'); await p.waitForTimeout(200); ok('圖鑑：清單帶出名號與說明', await p.evaluate(async (n) => { const x = document.querySelector('#cx-sheet'), t = x.hidden ? await navigator.clipboard.readText().catch(() => null) : x.value; return t === null ? /已複製/.test(document.querySelector('.cx-said').textContent) : t.includes(n) && t.includes('帽子換掉'); }, name));
    await p.reload(); await p.click('#codex-login'); ok('圖鑑：重新整理後標記還在', await p.isVisible('#cx-copy')); await p.keyboard.press('Escape');
    await p.fill('#login-id', 'hanli'); await p.fill('#create-name', '韓立測試'); await p.click('#btn-ascend'); await on(p); await p.click('#codex-game'); await ready(); await p.click('#cx-close'); await p.waitForTimeout(500);
    const back = await p.evaluate(async () => { const { painter: a, layer } = window.FANREN_ART, n = a.stat.frames, t0 = performance.now(); while (a.stat.frames < n + 3 && performance.now() - t0 < 9000) await new Promise((r) => { setTimeout(r, 50); }); const k = document.querySelector('.console > .paint-canvas'); return { on: layer.on, home: !!k && !k.hidden, frames: a.stat.frames - n, ms: Math.round(performance.now() - t0), raf: window.FANREN_GFX.stage.view.raf }; }); ok('圖鑑：關閉後遊戲畫面還原', back.on && back.home && back.frames >= 3, JSON.stringify(back)); await shot(p, 'codex-back');
    ok('圖鑑：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜'));
  },
  // 御劍雲海：從地圖進出、換界、自動飛行、前往送出原本的指令；減少動態與載入失敗都有退路
  async flight(b) {
    const p = await open(b, { viewport: { width: 760, height: 480 } }); await on(p); const st = () => p.evaluate(() => window.FANREN_ART.flight.state), until = (f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms, polling: 100 }).then(() => true, () => false);
    await p.evaluate(() => { const C = window.FANREN_CLIENT, s = C.send; window.__sent = []; C.send = (t) => { window.__sent.push(t); return s(t); }; C.openTab('map'); }); await p.click('#map-fly'); const up = await until(() => { const s = window.FANREN_ART.flight.state; return s.frames > 2 && s.loaded === s.isles && document.querySelector('.fl-wait').hidden; }); let s = await st(); ok('御劍：從地圖進入，島全部載入', up && s.isles === 13 && s.near === 'w-renjie-jingzhou', JSON.stringify(s).slice(0, 160)); ok('御劍：三角形與繪製次數在預算內', s.tris > 1000 && s.tris <= 250000 && s.calls > 5 && s.calls <= 150, `${s.tris}／${s.calls}`); await shot(p, 'flight');
    await p.keyboard.down('ArrowRight'); const turned = await until((y) => Math.abs(window.FANREN_ART.flight.state.yaw - y) > 0.1 && window.FANREN_ART.flight.state.speed > 1, s.yaw, 15000); await p.keyboard.up('ArrowRight'); ok('御劍：方向鍵可以駕馭', turned); await p.click('#fl-listbtn'); await p.click('#fl-to-w-renjie-yueguo'); ok('御劍：選島後自動飛到並出現「前往」', await until(() => window.FANREN_ART.flight.state.near === 'w-renjie-yueguo' && !!document.querySelector('#fl-go'), null, 45000)); await shot(p, 'flight-there');
    const go = await p.textContent('#fl-go'); await p.click('#fl-go'); const sent = await p.evaluate(() => window.__sent.at(-1)); ok('御劍：前往送出原本的移動指令並收劍', /^travel /.test(sent) && go.includes(sent.slice(7)) && !(await p.isVisible('#flight')), sent);
    ok('御劍：畫布歸還，場景繼續', await p.evaluate(async () => { const { painter: a } = window.FANREN_ART, n = a.stat.frames, t0 = performance.now(); while (a.stat.frames < n + 3 && performance.now() - t0 < 12000) await new Promise((r) => { setTimeout(r, 50); }); const c = document.querySelector('.console .paint-canvas'); return a.stat.frames >= n + 3 && !!c && !document.querySelector('#flight .paint-canvas'); }));
    // 減少動態：直接到位；換界後關閉，地圖回到所在的界
    await p.emulateMedia({ reducedMotion: 'reduce' }); const calm = await p.evaluate(() => !!window.FANREN_GFX.settings.still); await p.evaluate(() => window.FANREN_ART.flight.open()); await until(() => window.FANREN_ART.flight.state.frames > 1); await p.evaluate(() => window.FANREN_ART.flight.fly('w-renjie-dajin')); ok('御劍：減少動態時直接到位', calm && (await st()).mode === 'hover' && await until(() => window.FANREN_ART.flight.state.near === 'w-renjie-dajin', null, 8000), `${calm}`);
    await p.evaluate(() => window.FANREN_CLIENT.send('travel 黃楓谷山門')); await p.click('#fl-lingjie'); await p.evaluate(() => window.FANREN_CLIENT.send('ui map')); ok('御劍：趕路途中也可換到靈界', await until(() => { const q = window.FANREN_ART.flight.state; return q.realm === 'lingjie' && q.isles === 14 && q.frames > 1; })); await shot(p, 'flight-ling'); await p.keyboard.press('Escape'); ok('御劍：Esc 收劍，地圖回到人界', await until(() => !document.querySelector('#flight').open && window.__sent.at(-1) === 'ui map', null, 6000)); ok('御劍：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜')); await p.context().close();
  },
  async flightfall(b) {
    block = /assets\/fly\//; const f = await open(b, { viewport: { width: 700, height: 460 } }); await on(f); await f.evaluate(() => window.FANREN_ART.flight.open()); const said = await f.waitForFunction(() => /平面地圖/.test(document.querySelector('.fl-wait').textContent), null, { timeout: 15000 }).then(() => true, () => false); block = null; await f.click('#fl-flat'); await f.waitForTimeout(400); ok('御劍：素材抓不到時說明並可改用平面地圖', said && await f.evaluate(() => !document.querySelector('#flight').open && document.querySelectorAll('.m-room').length > 10)); await run(f, 'look'); ok('御劍：失敗後遊戲照常', await f.evaluate(() => !!document.querySelector('.console .paint-canvas')));
    await f.evaluate(() => window.FANREN_CLIENT.openTab('map')); await f.context().close(); const c = await open(b, { viewport: { width: 700, height: 460 } }, '?classic'); await c.waitForTimeout(600); ok('御劍：舊畫面模式沒有多餘按鈕', await c.locator('#map-fly').count() === 0);
  },
  // 洞府：頁面上的按鈕接到 Node 裡真的引擎（靈界二階洞府，還能擴建），看畫面有沒有跟著變
  async abode(b) {
    const H = await import('../_helpers.mjs'), w = H.makeWorld({ seed: 45 }), { player, s, out } = await H.createPlayer(w, { id: 'abode', name: '厲飛雨', origin: '2' }); player.gold = 5e6; w.d.move.teleport(player, [...w.rooms.values()].find((r) => r.zone.startsWith('w-lingjie-') && w.d.cave.canEstablishHere(player, r).ok)); w.d.cave.establish(player, '試劍洞'); let rich = false;
    const c = await b.newContext({ viewport: { width: 820, height: 520 } }), p = await c.newPage(), sent = []; p.setDefaultTimeout(20000); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.|ERR_/.test(m.text())) p.errs.push(m.text().slice(0, 200)); });
    await p.exposeFunction('__engine', async (cmd) => { sent.push(cmd); out.length = 0; if (cmd) await s.input(cmd); return { text: out.join(''), d: { ...w.d.ui.build(player, 'cave'), ...(rich ? { level: 2100, gold: 9e6 } : {}) } }; });
    await p.addInitScript(() => { let v; Object.defineProperty(window, 'FANREN_LOCAL', { configurable: true, get: () => v, set(x) { const f = x.connect; v = { ...x, connect: (cb) => { window.__push = cb; return f(cb); } }; } }); });
    await p.goto(`${base}?gl=1`); await p.waitForTimeout(500); ok('洞府：登入頁可先逛樣品', await p.isVisible('#abode-login')); await p.fill('#login-id', 'hanli'); await p.fill('#create-name', '韓立測試'); await p.click('#btn-ascend'); await on(p); const st = () => p.evaluate(() => window.FANREN_ART.abode.state), until = (f, a, ms = 25000) => p.waitForFunction(f, a, { timeout: ms, polling: 100 }).then(() => true, () => false);
    await p.evaluate(() => { const C = window.FANREN_CLIENT, feed = async (cmd) => { const r = await window.__engine(cmd); if (r.text.trim()) window.__push({ t: 'out', text: r.text }); window.__push({ t: 'cave', d: r.d }); }; C.send = feed; C.requestData = () => feed(''); C.openTab('cave'); return feed(''); }); await p.waitForTimeout(400); ok('洞府：分頁有「走進洞府」', await p.isVisible('#cave-3d') && /走進洞府/.test(await p.textContent('#cave-3d'))); await p.click('#cave-3d');
    const ready = await until(() => { const q = window.FANREN_ART.abode.state; return q.frames > 2 && q.rooms && q.loaded === q.rooms && document.querySelector('#abode .fl-wait').hidden; }); let q = await st(); ok('洞府：二階七間加三間待擴建，護衛在崗', ready && q.tier === 2 && q.rooms === 10 && q.people.length === 1 && q.people[0][1] === 'gate' && !q.missing, JSON.stringify(q).slice(0, 200)); ok('洞府：三角形與繪製次數在預算內', q.tris > 5000 && q.tris <= 200000 && q.calls <= 150, `${q.tris}／${q.calls}`); await shot(p, 'abode');
    await p.click('#ab-listbtn'); await p.click('#ab-to-hall'); ok('洞府：選房間出現說明，不在洞內不能打坐', /聚靈閉關室/.test(await p.textContent('.ab-card h3')) && await p.isDisabled('.ab-card button:has-text("打坐")')); await p.click('.ab-card button:has-text("玉簡直達")'); ok('洞府：玉簡直達後主角站進房裡', await until(() => window.FANREN_ART.abode.state.people.some((x) => x[0] === '你' && x[1] === 'hall' && x[2])) && sent.includes('cave return hall') && await p.isEnabled('.ab-card button:has-text("打坐")'));
    ok('洞府：遊戲的回覆看得到', await until(() => !document.querySelector('.ab-toast').hidden && document.querySelector('.ab-toast').textContent.length > 4, null, 4000), await p.textContent('.ab-toast')); await shot(p, 'abode-hall'); await p.evaluate(() => window.FANREN_ART.abode.focus('array_core')); const lv = player.cave.list[0].wardLevel; await p.click('.ab-card button:has-text("護洞禁制")'); await until((n) => document.querySelector('.ab-def')?.textContent.includes(`第 ${n} 重`), lv + 1, 6000); ok('洞府：強化禁制真的加一重', player.cave.list[0].wardLevel === lv + 1 && (await p.textContent('.ab-def')).includes(`第 ${lv + 1} 重`));
    await p.evaluate(() => window.FANREN_ART.abode.focus('time_tower')); const up = '.ab-card button:has-text("擴建為")'; ok('洞府：修為不夠不能擴建，寫明原因', await p.isDisabled(up) && /需 L2027/.test(await p.textContent('.ab-card')));
    rich = true; await p.evaluate(async () => { const r = await window.__engine(''); window.__push({ t: 'cave', d: r.d }); }); await p.click(up); const asked = !sent.includes('cave upgrade') && /確定花/.test(await p.textContent('.ab-card')); ok('洞府：擴建要按兩次確認', asked);
    const pt = await p.evaluate(() => { const A = window.FANREN_ART.abode; A.focus(null); A.debug.world.snap(); return new Promise((done) => { setTimeout(() => { const o = A.debug.world, r = o.rooms.find((x) => x.key === 'vault'), v = o.where(r.cx + 5, 0, r.cz + 5.5), b = document.querySelector('#abode .fl-view').getBoundingClientRect(); done([v[0] + b.x, v[1] + b.y]); }, 2500); }); }); await p.mouse.click(...pt); ok('洞府：直接點地面也能選房間', await until(() => window.FANREN_ART.abode.state.pick === 'vault', null, 4000)); const az = await p.evaluate(() => window.FANREN_ART.abode.debug.world.view.goal.az); await p.evaluate(() => { window.FANREN_ART.abode.focus(null); window.FANREN_ART.abode.debug.world.snap(); }); await p.waitForTimeout(900); const tag = await p.evaluate(() => { const b = [...document.querySelectorAll('#abode .fl-tag')].find((x) => x.style.visibility === 'visible' && x.textContent.includes('聚靈')).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await p.mouse.move(...tag); await p.mouse.down(); await p.mouse.move(tag[0] - 100, tag[1] + 30, { steps: 4 }); await p.mouse.up(); ok('洞府：從名牌上開始拖曳也可以繞著看', Math.abs(await p.evaluate(() => window.FANREN_ART.abode.debug.world.view.goal.az) - az) > 0.3);
    await p.keyboard.press('Escape'); ok('洞府：Esc 離開，畫布歸還', await p.evaluate(async () => { const { painter: a } = window.FANREN_ART, n = a.stat.frames, t0 = performance.now(); while (a.stat.frames < n + 3 && performance.now() - t0 < 12000) await new Promise((r) => { setTimeout(r, 50); }); return a.stat.frames >= n + 3 && !!document.querySelector('.console .paint-canvas') && !document.querySelector('#abode').open; })); ok('洞府：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜'));
  },
  async abodefall(b) {
    const c = await b.newContext({ viewport: { width: 760, height: 480 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(20000); await p.goto(`${base}?gl=1`); await p.waitForFunction(() => window.FANREN_ART?.abode, null, { timeout: 30000 }); await p.click('#abode-login'); const ready = (n) => p.waitForFunction((k) => { const q = window.FANREN_ART.abode.state; return q.tier === k && q.frames > 1 && document.querySelector('#abode .fl-wait').hidden; }, n, { timeout: 25000 }).then(() => true, () => false); const one = await ready(1), n1 = (await p.evaluate(() => window.FANREN_ART.abode.state)).rooms; await p.click('#ab-t3'); const three = await ready(3), n3 = (await p.evaluate(() => window.FANREN_ART.abode.state)).rooms; ok('洞府樣品：不登入可逛一階與三階，減少動態也能用', one && three && n1 === 4 && n3 === 10, `${n1}／${n3}`);
    await p.evaluate(() => window.FANREN_ART.abode.focus('hall')); ok('洞府樣品：操作停用並說明門檻', await p.isDisabled('.ab-card button:has-text("打坐")') && /L230/.test(await p.textContent('.ab-card'))); await p.click('#ab-close'); await c.close();
    const d = await b.newContext({ viewport: { width: 760, height: 480 } }), f = await d.newPage(); f.setDefaultTimeout(20000); await f.route(/assets\/cave\//, (r) => r.abort()); await f.goto(`${base}?gl=1`); await f.waitForFunction(() => window.FANREN_ART?.abode, null, { timeout: 30000 }); await f.click('#abode-login'); const said = await f.waitForFunction(() => /載入失敗/.test(document.querySelector('#abode .fl-wait').textContent), null, { timeout: 15000 }).then(() => true, () => false); await f.click('#ab-close'); ok('洞府：素材抓不到時說明，且能離開', said && await f.evaluate(() => !document.querySelector('#abode').open));
  },
  async webgpu(b) { const p = await open(b, { viewport: { width: 900, height: 600 } }, ''); ok('WebGPU：原畫顯示', await on(p), await p.evaluate(() => window.FANREN_ART?.painter.stat.backend));
    await p.waitForFunction(() => window.FANREN_ART.painter.magic.ready); await p.evaluate(() => window.FANREN_GFX.stage.combat({ v: 1, fightId: 'lab', seq: 1, foes: [{ ref: '@9', name: '試招木人', shape: 'human', hostile: true, hp: 100, level: 9 }], events: ['fire', 'thunder'].map((el) => ({ t: 'attack', from: 'me', to: '@9', cat: 'spells', el, big: true, skill: '九霄神雷', result: 'hit', dmg: 9, left: 80 })) })); ok('WebGPU：法術畫得出來', await p.waitForFunction(() => window.FANREN_ART.painter.magic.stat.peak > 4).then(() => true, () => false)); await p.waitForTimeout(1500);
    ok('WebGPU：沒有錯誤', p.errs.length === 0, p.errs.slice(0, 2).join('｜')); },
};
(async () => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(SITE, u === '/' ? 'index.html' : u); if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPE[path.extname(f)] || 'application/octet-stream'); return r.end(fs.readFileSync(f)); });
  await new Promise((r) => { s.listen(0, '127.0.0.1', r); }); base = `http://127.0.0.1:${s.address().port}/`;
  const pick = process.argv.slice(2); for (const k of pick.length ? pick : Object.keys(T)) { const b = await chromium.launch({ args: GPU }); try { await T[k](b); } catch (e) { ok(`${k}：執行`, false, e.message.slice(0, 1500)); } await b.close(); }
  s.close(); process.exitCode = bad ? 1 : 0;
})();
