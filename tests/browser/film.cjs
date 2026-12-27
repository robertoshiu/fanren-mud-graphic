// 戰鬥動作底片：把一場交手逐格印成一張圖，檢查動作是否連貫。node tests/browser/film.cjs <輸出.jpg> [duel|kill|guard|walk] [起始毫秒] [間隔毫秒] [格數]
const { chromium } = require('playwright'); const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const SITE = path.join(__dirname, '../../.work/online'), TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const atk = (from, to, o = {}) => ({ t: 'attack', from, to, cat: 'sword', skill: '試招', result: 'hit', dmg: 12, big: false, left: 60, ...o });
const PLAY = {
  duel: [atk('me', '@9'), atk('@9', 'me', { cat: 'unarmed', left: 80 }), atk('me', '@9', { big: true, skill: '破嶽斬', left: 20 })],
  kill: [atk('me', '@9', { left: 0 }), { t: 'down', to: '@9', dead: true }],
  guard: [atk('@9', 'me', { result: 'parry', dmg: 0 }), atk('@9', 'me', { result: 'dodge', dmg: 0 }), atk('@9', 'me', { left: 40 })],
};
(async () => {
  const [out, play = 'duel', start = '0', step = '45', n = '24', foe = '{"name":"青竹野犬","shape":"beast"}'] = process.argv.slice(2);
  const s = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(SITE, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPE[path.extname(f)] || 'application/octet-stream'); return r.end(fs.readFileSync(f)); });
  await new Promise((r) => { s.listen(0, '127.0.0.1', r); }); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 640 } }); p.setDefaultTimeout(60000); p.on('pageerror', (e) => console.log('錯誤', e.message));
  // 自己掌控時間：每次只前進一格，慢電腦也能看清動作
  await p.addInitScript(() => { const q = []; let id = 0, T = null; const raf = window.requestAnimationFrame.bind(window), now = performance.now.bind(performance), cancel = window.cancelAnimationFrame.bind(window); window.requestAnimationFrame = (f) => { if (T == null) return raf(f); q.push([++id + 1e6, f]); return id + 1e6; }; window.cancelAnimationFrame = (i) => { const k = q.findIndex((x) => x[0] === i); if (k >= 0) q.splice(k, 1); else cancel(i); }; performance.now = () => (T == null ? now() : T); window.FILM = { take: () => { T = now(); }, tick: (ms) => { T += ms; for (const [, f] of q.splice(0)) f(T); } }; });
  await p.goto(`http://127.0.0.1:${s.address().port}/?gl=1`); await p.waitForTimeout(400); await p.fill('#login-id', 'film'); await p.fill('#create-name', '韓立'); await p.evaluate(() => document.querySelector('#btn-ascend').click());
  await p.waitForFunction(() => window.FANREN_ART?.layer.on && window.FANREN_ART.painter.stat.fx);
  await p.evaluate(() => window.FANREN_CLIENT.send('east')); await p.waitForFunction(() => /試煉崖/.test(document.querySelector('.gfx-title').textContent)); await p.waitForTimeout(2500);
  const url = await p.evaluate(async ([ev, t0, dt, count, who]) => {
    const S = window.FANREN_GFX.stage, F = window.FILM; S.setSky({ shichen: 6, night: false, weather: 'clear' }); F.take();
    const pic = document.querySelector('.paint-canvas'), over = document.querySelector('.gfx-canvas'), W = 420, cols = 4; let strip = null, x = null, H = 0;
    if (!ev) { window.FANREN_CLIENT.send('west'); for (let i = 0; i < 80 && /試煉崖/.test(document.querySelector('.gfx-title').textContent); i++) await new Promise((q) => { setTimeout(q, 25); }); } // 走路過場
    else S.combat({ v: 1, fightId: `f${Math.random()}`, seq: 1, foes: [{ ref: '@9', hostile: true, hp: 80, level: 5, ...who }], events: [{ t: 'start' }, ...ev] });
    for (let t = 0; t < t0; t += 15) { F.tick(15); await new Promise((r) => { setTimeout(r, 0); }); }
    for (let i = 0; i < count; i++) {
      for (let t = 0; t < dt; t += 15) F.tick(15);
      const r = S.root.getBoundingClientRect(), c = pic.getBoundingClientRect(), k = pic.width / c.width, h = r.height; if (!strip) { H = Math.round(W * h / r.width); strip = document.createElement('canvas'); strip.width = W * cols; strip.height = H * Math.ceil(count / cols); x = strip.getContext('2d'); }
      const dx = (i % cols) * W, dy = Math.floor(i / cols) * H; x.drawImage(pic, 0, (r.top - c.top) * k, pic.width, h * k, dx, dy, W, H); x.drawImage(over, dx, dy, W, H); x.fillStyle = '#c22'; x.font = '15px sans-serif'; x.fillText(`${t0 + (i + 1) * dt}ms`, dx + 6, dy + H - 8); await new Promise((q) => { setTimeout(q, 0); });
    }
    return strip.toDataURL('image/jpeg', 0.86);
  }, [PLAY[play] || null, +start, +step, +n, JSON.parse(foe)]);
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); s.close();
})().catch((e) => { console.log(e.message.slice(0, 400)); process.exit(1); });
