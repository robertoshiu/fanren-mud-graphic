// 試作頁的本機伺服器：node lab/serve.mjs [埠號]，開 http://127.0.0.1:8099/lab/phase0/（?gl=1 強制 WebGL 2）
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.ktx2': 'image/ktx2', '.json': 'application/json' };
const OPEN = ['lab', 'vendor', 'assets'].map((d) => path.join(ROOT, d) + path.sep);
export const serve = (port = 0) => new Promise((resolve) => {
  const s = http.createServer(async (q, r) => {
    let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (q.url.split('?')[0].endsWith('/')) f = path.join(f, 'index.html');
    if (!OPEN.some((d) => f.startsWith(d))) { r.statusCode = 403; return r.end(); }
    try { const b = await fs.readFile(f); r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); return r.end(b); } catch { r.statusCode = 404; return r.end(); }
  });
  s.listen(port, '127.0.0.1', () => resolve(s));
});
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const s = await serve(Number(process.argv[2]) || 8099); console.log(`http://127.0.0.1:${s.address().port}/lab/phase0/`); }
