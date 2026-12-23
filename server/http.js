// HTTP 外殼：提供 gfx/ 圖形客戶端、web/ 與 core/ 模組（開發用 ESM 直載），並在 /ws 升級為 WebSocket。
// WS 協定：客戶端送 { type:'input', line }；伺服器送 { type:'text', text }／{ type:'vitals', data }／{ packets:{ gfx_scene, three_realms_map, ... } }。
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Session } from '../core/session.js';
import { acceptKey, wrapSocket } from './ws.js';
import { buildPackets } from '../ext/packets.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png' };

async function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '/index.html') rel = '/gfx/index.html';
  const allowed = ['/gfx/', '/web/', '/core/', '/dist/'];
  if (!allowed.some((p) => rel.startsWith(p))) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('找不到頁面'); }
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try {
    const body = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('找不到頁面');
  }
}

export function startHttp(world, { port, host }, log = console.log) {
  const perIp = new Map();
  const server = http.createServer(async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    const url = new URL(req.url, 'http://x');
    await serveStatic(req, res, url.pathname);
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
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' + `Sec-WebSocket-Accept: ${acceptKey(key)}\r\n\r\n`);
    socket.setNoDelay(true);
    let session = null;
    const pushPackets = () => {
      const p = session?.player;
      if (!p) return;
      try { ws.send(JSON.stringify({ packets: buildPackets(world, p) })); } catch { /* 連線已斷 */ }
    };
    const ws = wrapSocket(socket, {
      onMessage(text) {
        let line = text;
        try {
          const m = JSON.parse(text);
          if (m && m.type === 'naws') { const c = Number(m.cols); if (c >= 20 && c <= 400) conn.cols = Math.floor(c); return; }
          if (m && typeof m.line === 'string') line = m.line;
          else if (m && m.t === 'naws') return;
          else if (m && typeof m.text === 'string') line = m.text;
        } catch { /* 純文字 */ }
        const r = session?.input(line);
        Promise.resolve(r).then(() => { pushPackets(); }).catch(() => {});
      },
      onClose() {
        perIp.set(ip, Math.max(0, (perIp.get(ip) || 1) - 1));
        try { session?.disconnected(); } catch { /* noop */ }
      },
    });
    const conn = {
      cols: 100, kind: 'ws',
      send: (text) => ws.send(JSON.stringify({ type: 'text', text })),
      data: (type, obj) => {
        if (type === 'vitals') { ws.send(JSON.stringify({ type: 'vitals', data: obj })); return; }
        if (['gfx_scene', 'three_realms_map', 'realm_state', 'cave_abode', 'furnace_ui', 'wuchang_ui', 'mode', 'room'].includes(type)) {
          ws.send(JSON.stringify({ packets: { [type]: obj } }));
          return;
        }
        ws.send(JSON.stringify({ type: 'text', text: '' }));
      },
      echo: () => {}, close: () => ws.close(),
    };
    session = new Session(world, conn);
    session.start();
  });

  server.listen(port, host, () => log(`網頁客戶端：http://${host === '0.0.0.0' ? 'localhost' : host}:${port}/ （gfx/index.html；單機版亦可直開 dist/fanren-three-realms-graphic.html）`));
  return server;
}
