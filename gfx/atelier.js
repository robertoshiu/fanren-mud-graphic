// 畫室：在背景執行緒裡作畫，畫好一張影格就把位圖交還主畫面。主畫面因此只負責貼圖，再細的人物也不會卡。
// 執行緒用的程式就是頁面裡這段圖形層本身（index.js 把自己的原始碼交過來），不另外載入檔案。
import { render, useAtelier } from './finish.js';
import { painter } from './figures.js';

export function serve() {
  self.onmessage = ({ data: d }) => {
    try {
      const paint = painter(d.job), c = render(d.L, d.box, d.k, d.side, d.hq, (x) => paint(x, d.at)), b = c.transferToImageBitmap();
      self.postMessage({ key: d.key, b }, [b]);
    } catch (e) { self.postMessage({ key: d.key, err: String(e?.message || e) }); }
  };
}
export function openAtelier(source) {
  if (!source || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return;
  try {
    const url = URL.createObjectURL(new Blob([`self.window=self;self.FANREN_ATELIER=1;\n${source}`], { type: 'text/javascript' }));
    useAtelier(new Worker(url));
  } catch (e) { console.warn('[gfx] 背景作畫無法啟用，改在主畫面作畫', e?.message || e); }
}
