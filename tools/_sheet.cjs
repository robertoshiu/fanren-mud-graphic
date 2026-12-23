// 截圖工具共用：以正式的 gfx/ 模組開一個空白頁。
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

exports.withPage = async (script, viewport, fn) => {
  const page = `<!DOCTYPE html><meta charset="utf-8"><body style="margin:0;background:#223;color:#fff;font:13px sans-serif"><script type="module">${script}\nwindow.ready = true;</script>`;
  const server = http.createServer((q, r) => {
    if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end(page); }
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(path.join(ROOT, 'gfx')) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', 'text/javascript');
    return r.end(fs.readFileSync(f));
  });
  await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
  const b = await chromium.launch();
  const errors = [];
  try {
    const p = await b.newPage({ viewport });
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/`);
    await p.waitForFunction(() => window.ready, null, { timeout: 8000 }).catch(() => { throw new Error(`頁面載入失敗：${errors.join('；')}`); });
    await fn(p, errors);
  } finally { await b.close(); server.close(); }
  return errors;
};
