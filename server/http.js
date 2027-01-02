// HTTP 外殼：提供圖形版頁面，並在 /ws 升級成 WebSocket。訊息格式與文字版相同，另帶圖形資料。
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Session } from '../core/session.js';
import { build } from '../tools/bundle.mjs';
import { acceptKey, wrapSocket } from './ws.js';

const ASSETS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
const MIME = { '.json': 'application/json; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.avif': 'image/avif' };

export async function startHttp(world, { port, host }, log = console.log) {
  const { page } = await build({ local: false });
  const perIp = new Map();
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    if (req.method === 'GET' && url.pathname.startsWith('/assets/')) {
      let relPath;
      try { relPath = decodeURIComponent(url.pathname.slice('/assets/'.length)); } catch { res.writeHead(400); return res.end(); }
      const ext = path.extname(relPath).toLowerCase();
      const target = path.resolve(ASSETS_DIR, relPath);
      if (!relPath || !MIME[ext] || (!target.startsWith(ASSETS_DIR + path.sep))) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('找不到資產');
      }
      try {
        const buf = await fs.readFile(target);
        const cc = ext === '.json' ? 'no-cache' : 'public, max-age=86400';
        res.writeHead(200, { 'Content-Type': MIME[ext], 'Cache-Control': cc, 'X-Content-Type-Options': 'nosniff' });
        return res.end(buf);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('找不到資產');
      }
    }
    if (req.method !== 'GET' || !['/', '/index.html'].includes(url.pathname)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('找不到頁面');
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    return res.end(page);
  });

  server.on('upgrade', (req, socket) => {
    const url = new URL(req.url, 'http://x');
    const key = req.headers['sec-websocket-key'];
    if (url.pathname !== '/ws' || !key || String(req.headers.upgrade).toLowerCase() !== 'websocket') {
      socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
      return;
    }
    const ip = socket.remoteAddress || '?';
    const n = (perIp.get(ip) || 0) + 1;
    if (n > 10) { socket.end('HTTP/1.1 429 Too Many Requests\r\n\r\n'); return; }
    perIp.set(ip, n);
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acceptKey(key)}\r\n\r\n`);
    socket.setNoDelay(true);
    let session = null;
    const ws = wrapSocket(socket, {
      onMessage(text) {
        let line = text;
        try {
          const m = JSON.parse(text);
          if (m?.t === 'naws') {
            const c = Number(m.cols);
            if (c >= 20 && c <= 400) conn.cols = Math.floor(c);
            return;
          }
          if (typeof m?.text === 'string') line = m.text;
        } catch { /* 純文字 */ }
        session?.input(line);
      },
      onClose() {
        perIp.set(ip, Math.max(0, (perIp.get(ip) || 1) - 1));
        session?.disconnected();
      },
    });
    const conn = {
      cols: 80, panels: true, gfx: true,
      send: (text) => ws.send(JSON.stringify({ t: 'out', text })),
      data: (type, obj) => ws.send(JSON.stringify({ t: type, d: obj })),
      echo: (on) => ws.send(JSON.stringify({ t: 'echo', on })),
      close: () => ws.close(),
    };
    session = new Session(world, conn);
    session.start();
  });

  await new Promise((resolve) => { server.listen(port, host, resolve); });
  log(`網頁客戶端：http://${host === '0.0.0.0' ? 'localhost' : host}:${server.address().port}/`);
  return server;
}
