// 聲音檢查（需要 playwright）：node tools/sound-check.cjs
// 把每個音效與環境聲離線算出來，確認聽得到（均方根夠大）、不爆音（峰值 < 1）、會停（尾端安靜）。
const { withPage } = require('./_sheet.cjs');
const SCRIPT = `
import { VOICES, BEDS, startBed, mixOf } from './gfx/sound.js';
const render = async (f, len) => { const ac = new OfflineAudioContext(1, Math.round(44100 * len), 44100); const g = ac.createGain(); g.connect(ac.destination); f(ac, g); const d = (await ac.startRendering()).getChannelData(0); let peak = 0, sum = 0, tail = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (!(v < 1e9)) return { bad: 1 }; peak = Math.max(peak, v); sum += v * v; if (i > d.length * 0.97) tail = Math.max(tail, v); } return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4), tail: +tail.toFixed(4) }; };
window.go = async () => { const out = []; for (const k of Object.keys(VOICES)) for (const big of k === 'qin' ? [220] : [false, true]) out.push([k + (big === true ? ' 重' : ''), await render((ac, o) => VOICES[k](ac, o, 0.01, big), 4.5), 'voice']);
 for (const k of Object.keys(BEDS)) out.push(['環境 ' + k, await render((ac, o) => { startBed(ac, o, k).setValueAtTime(Math.max(...['mountain', 'water', 'cave', 'ice', 'volcano'].map((b) => mixOf({ biome: b }, { weather: 'rain' })[k] || 0)), 0); }, 3), 'bed']); return out; };`;
(async () => {
  let bad = 0;
  const errors = await withPage(SCRIPT, { width: 200, height: 200 }, async (p) => {
    for (const [n, r, kind] of await p.evaluate(() => window.go())) {
      const ok = !r.bad && r.peak < 1 && r.peak > 0.008 && (kind === 'bed' ? r.rms > 0.002 : r.tail < 0.02);
      if (!ok) bad++;
      console.log(ok ? 'PASS' : 'FAIL', n, JSON.stringify(r));
    }
  });
  for (const e of errors) { bad++; console.log('FAIL 程式錯誤', e); }
  console.log(bad ? `未通過：${bad} 項` : '全部通過');
  process.exitCode = bad ? 1 : 0;
})();
