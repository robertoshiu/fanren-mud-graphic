// 階段零檢查：WebGPU 與 WebGL 2 都要能在同一畫面播放特效。node lab/phase0/check.cjs [截圖資料夾]
const { chromium } = require('playwright');
const path = require('node:path');
const OUT = process.argv[2];
const GPU = ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
(async () => {
  const { serve } = await import('../serve.mjs'); const s = await serve(); const base = `http://127.0.0.1:${s.address().port}/lab/phase0/`;
  let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) bad++; };
  const pixels = async (p) => { const b = await p.screenshot(); return p.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = 200; c.height = 125; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 200, 125); return [...x.getImageData(0, 0, 200, 105).data]; }, `data:image/png;base64,${b.toString('base64')}`); };
  const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return n / (a.length / 4); };
  const shots = {};
  await Promise.all([['WebGPU', ''], ['WebGL 2', '?gl=1']].map(async ([want, q]) => {
    const b = await chromium.launch({ args: GPU }); const p = await b.newPage({ viewport: { width: 960, height: 600 } }); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    try {
      await p.goto(base + q); await p.waitForFunction(() => window.LAB?.stat.frames > 3, null, { timeout: 45000 });
      const st = () => p.evaluate(() => window.LAB.stat);
      ok(`${want}：使用正確的繪圖後端`, (await st()).backend === want, (await st()).backend);
      ok(`${want}：特效執行期載入`, (await st()).fx, (await st()).fxErr);
      const idle = shots[want] = await pixels(p); ok(`${want}：畫面不是空白`, new Set(idle).size > 40);
      ok(`${want}：沒有特效時不更新貼圖`, (await st()).fxUploads === 0);
      if (OUT) await p.screenshot({ path: path.join(OUT, `${want.replace(' ', '')}-0.png`) });
      await p.evaluate(() => window.LAB.freeze(11)); await p.waitForTimeout(1500);
      const hit = await pixels(p); let arc = 0; for (let i = 0; i < hit.length; i += 4) if (hit[i + 1] > hit[i] + 12 && hit[i + 1] > idle[i + 1] + 45) arc++; // 青色劍弧，不是整片變亮
      ok(`${want}：看得到劍弧`, arc > 120, `${arc} 點`);
      if (OUT) await p.screenshot({ path: path.join(OUT, `${want.replace(' ', '')}-1.png`) });
      await p.evaluate(() => { window.LAB.setHour(1); window.LAB.freeze(11); }); await p.waitForTimeout(1800);
      ok(`${want}：換時辰會重新打光`, diff(idle, await pixels(p)) > 15);
      if (OUT) await p.screenshot({ path: path.join(OUT, `${want.replace(' ', '')}-2.png`) });
      console.log('    每格 CPU', (await p.evaluate(() => window.LAB.stat.ms / window.LAB.stat.frames)).toFixed(1), 'ms');
      ok(`${want}：沒有錯誤`, errs.length === 0, errs.slice(0, 3).join('｜').slice(0, 600));
    } catch (e) { ok(`${want}：執行`, false, `${e.message.slice(0, 200)}｜${errs.slice(0, 4).join('｜').slice(0, 900)}`); }
    await b.close();
  }));
  if (shots.WebGPU && shots['WebGL 2']) ok('兩種後端畫面一致', diff(shots.WebGPU, shots['WebGL 2']) < 8, diff(shots.WebGPU, shots['WebGL 2']).toFixed(2));
  s.close(); process.exitCode = bad ? 1 : 0;
})();
