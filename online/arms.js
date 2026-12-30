// 主角拿兵器：身體、兵器、手指三層合成一張，之後就和其他原畫一樣打光、彎折、拉伸。
// 身體圖上沒有劍（art/tools/disarm.py），握點與方向在 grip.gen.js，兵器圖集在 arms.gen.js。
import { CAST } from './catalog.js';
import { PACK } from './cast.pack.js';
import { GRIP } from './grip.gen.js';
import { ARMS, ZOOM } from './arms.gen.js';

const SETS = new Map(); // 組合代號 → { body, dye, look, tint }
export const armed = (id) => SETS.get(id) || null;
// 兵器在這個姿勢的位置：仿射矩陣 [a, b, c, d, e, f]（圖集像素 → 姿勢圖像素）與圖層
function place(body, pose, look) {
  const g = GRIP[body]?.[pose], A = ARMS[look]; if (!g || !A) return []; const k = g.u / ZOOM, [, , w, h] = A.box, [ax, ay] = A.at, [dx, dy] = g.to;
  const put = (x, y, ux, uy, flip, layer) => { const f = flip ? -1 : 1; return { m: [ux * k, uy * k, -uy * k * f, ux * k * f, x - (ux * ax - uy * ay * f) * k, y - (uy * ax + ux * ay * f) * k], w, h, layer }; };
  if (A.way === 'fist') return g.fist.map(([x, y, ux, uy]) => put(x, y, ux, uy, ux < -0.2, 'top'));
  if (A.way === 'hover') return pose === 'down' ? [] : [put(g.at[0] + dx * 70 * g.u, g.at[1] + (Math.min(0.1, dy) * 70 - 18) * g.u, 1, 0, false, g.in === 'back' ? 'back' : 'top')];
  const layer = { front: 'front', back: 'back', float: 'top', lay: 'top' }[g.in]; if (A.way === 'up' && pose !== 'down') return [put(g.at[0], g.at[1], 1, 0, false, pose === 'guard' ? 'back' : layer)]; // 格擋時手在臉前，旗子放到身後才不會遮臉
  if (A.way === 'up') return [put(g.at[0], g.at[1], -dy, dx, false, layer)]; // 倒地時旗桿順著地面
  return [put(g.at[0], g.at[1], dx, dy, dx < 0, layer)];
}
// 放得下兵器的畫布：往外加的邊
function frame(body, pose, list) {
  const [, , w, h] = PACK[body][pose]; let x0 = 0, y0 = 0, x1 = w, y1 = h;
  for (const { m, w: iw, h: ih } of list) for (const [u, v] of [[0, 0], [iw, 0], [0, ih], [iw, ih]]) { const x = m[0] * u + m[2] * v + m[4], y = m[1] * u + m[3] * v + m[5]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (pose === 'idle') { y0 = 0; y1 = h; } // 站姿的高度就是身高，頭像與立繪都靠它
  x0 = Math.floor(x0); y0 = Math.floor(y0); return { ox: -x0, oy: -y0, W: Math.ceil(x1) - x0, H: Math.ceil(y1) - y0, w, h };
}
// 登記一種組合，回傳代號；同樣的組合只登記一次
export function outfit({ id: body, dye = null }, arm) {
  const [look, tint = null] = arm || []; if (!GRIP[body] || (look && !ARMS[look])) return body; if (!look && !dye) return body;
  const id = [body, look || 'bare', dye || '', tint || ''].join('~').replaceAll('.', '_'); if (SETS.has(id)) return id;
  const B = CAST[body], poses = {}; let face = B.face;
  for (const p of Object.keys(B.poses)) { const F = frame(body, p, look ? place(body, p, look) : []), c = B.poses[p], k = c.h / F.h, under = F.H - F.h - F.oy; poses[p] = { h: c.h * F.H / F.h, foot: (c.foot * F.w + F.ox) / F.W, shadow: c.shadow, lift: c.lift - under * k }; if (p === 'idle') face = [(B.face[0] * F.h + F.ox) / F.H, B.face[1], B.face[2]]; }
  CAST[id] = { ...B, face, poses }; SETS.set(id, { body, dye, look: look || null, tint }); return id;
}

// 合成一個姿勢，回傳顏色與法線的像素。必須自給自足（不引用外面的東西）：背景執行緒是把這個函式的原始碼搬過去執行
function merge(paper, { sheet, sprites, F, list, box, dye, tint }) {
  const { W, H, ox, oy, w, h, x: sx, ny: sy } = F, a = paper(W, H), b = paper(W, H); a.drawImage(sheet, sx, 0, w, h, ox, oy, w, h); b.drawImage(sheet, sx, sy, w, h, ox, oy, w, h); const C = a.getImageData(0, 0, W, H).data, N = b.getImageData(0, 0, W, H).data;
  // 衣服染色，和 dye.js 同一套算式：一般避開膚色；大幅改色（青袍）只染靛藍布料
  if (dye) {
    const LIN = Array.from({ length: 256 }, (_, v) => (v / 255) ** 2.2), step = (p, q, v) => { const s = Math.min(1, Math.max(0, (v - p) / (q - p))); return s * s * (3 - 2 * s); }, strong = Math.max(...dye) > 1.4;
    for (let i = 0; i < C.length; i += 4) if (C[i + 3]) { const r = LIN[C[i]], u = LIN[C[i + 2]], k = strong ? step(1.12, 1.35, (u + 0.004) / (r + 0.004)) : 1 - step(0.06, 0.20, r - u) * step(0.35, 0.60, r); if (k) for (let j = 0; j < 3; j++) C[i + j] = Math.min(255, C[i + j] * (1 + (dye[j] - 1) * k) ** (1 / 2.2)); }
  }
  if (sprites) for (const { m, layer } of list) {
    const [bx, by, bw, bh] = box, xs = [], ys = []; for (const [u, v] of [[0, 0], [bw, 0], [0, bh], [bw, bh]]) { xs.push(m[0] * u + m[2] * v + m[4] + ox); ys.push(m[1] * u + m[3] * v + m[5] + oy); }
    const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1), x1 = Math.min(W, Math.ceil(Math.max(...xs)) + 1), y1 = Math.min(H, Math.ceil(Math.max(...ys)) + 1), cw = x1 - x0, ch = y1 - y0; if (cw < 1 || ch < 1) continue; // 只算兵器蓋到的範圍
    const c = paper(cw, ch); c.imageSmoothingQuality = 'high'; c.setTransform(m[0], m[1], m[2], m[3], m[4] + ox - x0, m[5] + oy - y0); c.drawImage(sprites, bx, by, bw, bh, 0, 0, bw, bh); const I = c.getImageData(0, 0, cw, ch).data, T = tint ? tint.map((v) => v ** (1 / 2.2)) : [1, 1, 1]; // 染色的倍率和人物相同，算在線性光
    const len = Math.hypot(m[2], m[3]) || 1, half = (bh * len) / 2, mx = m[0] * bw / 2 + m[2] * bh / 2 + m[4] + ox - x0, my = m[1] * bw / 2 + m[3] * bh / 2 + m[5] + oy - y0, nx = m[2] / len, ny = m[3] / len;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const s = (y * cw + x) * 4, wa = I[s + 3] / 255; if (!wa) continue; const i = ((y + y0) * W + x + x0) * 4; if (layer === 'front' && N[i + 3] === 254) continue; // 手指蓋在握把上
      const ba = C[i + 3] / 255, over = layer === 'back' ? wa * (1 - ba) : wa, keep = layer === 'back' ? ba : ba * (1 - wa), out = over + keep; if (!over) continue;
      const q = Math.max(-1, Math.min(1, ((x - mx) * nx + (y - my) * ny) / half)) * 0.55, V = [128 + nx * q * 127, 128 - ny * q * 127, 236]; // 兵器當成略圓的條狀物打光
      for (let j = 0; j < 3; j++) { C[i + j] = (Math.min(255, I[s + j] * T[j]) * over + C[i + j] * keep) / out; N[i + j] = (V[j] * over + N[i + j] * keep) / out; } C[i + 3] = out * 255;
    }
  }
  // 透明處補上鄰近的顏色，縮小顯示時邊緣才不會發黑
  const D = [-4, 4, -4 * W, 4 * W, -8, 8, -8 * W, 8 * W]; for (let i = 0; i < C.length; i += 4) { if (C[i + 3]) { N[i + 3] = 255; continue; } for (const d of D) if (C[i + d + 3]) { C[i] = C[i + d]; C[i + 1] = C[i + d + 1]; C[i + 2] = C[i + d + 2]; break; } N[i] = N[i + 1] = 128; N[i + 2] = N[i + 3] = 255; }
  return [C, N];
}
const RAW = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
const bitmap = (d, w, h) => createImageBitmap(new ImageData(d, w, h), RAW), here = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
const file = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); return r.blob(); }, decode = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i; };
// 背景執行緒：解碼與組裝都在那裡做，畫面不頓。開不起來或中途出錯就改在這裡算
let crew = null, turn = 0, sent = '', sprites1 = null; const jobs = new Map();
function worker() {
  if (crew !== null) return crew; crew = false;
  try {
    if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return crew;
    const code = `const merge=${merge.toString()};const RAW=${JSON.stringify(RAW)};let sprites=null,sheet=null,key='';const open=(b)=>createImageBitmap(b,{colorSpaceConversion:'none'}),paper=(w,h)=>new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});let line=Promise.resolve();onmessage=({data:q})=>{line=line.then(async()=>{try{if(q.sprites)sprites=await open(q.sprites);if(q.sheet&&key!==q.key){sheet?.close();sheet=await open(q.sheet);key=q.key;}const [c,n]=merge(paper,{...q.job,sheet,sprites}),{W,H}=q.job.F,r=await Promise.all([c,n].map((d)=>createImageBitmap(new ImageData(d,W,H),RAW)));postMessage({id:q.id,r},r);}catch(e){postMessage({id:q.id,e:String(e)});}});};`;
    crew = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); sent = ''; crew.armed = false;
    crew.onmessage = ({ data }) => { const j = jobs.get(data.id); jobs.delete(data.id); if (j) data.e ? j[1](new Error(data.e)) : j[0](data.r); }; crew.onerror = () => { crew = false; for (const j of jobs.values()) j[1](new Error('背景執行緒停了')); jobs.clear(); };
  } catch { crew = false; } return crew;
}
export const stat = { worker: 0, local: 0 };
let line = Promise.resolve(); // 一次組一套，免得兩張大圖輪流解碼
// 組出幾個姿勢的顏色與法線。url 是整張人物圖
export const compose = (id, poses, url, base) => { const run = line.then(() => build(id, poses, url, base)); line = run.catch(() => {}); return run; };
async function build(id, poses, url, base) {
  const S = SETS.get(id), all = poses.map((pose) => { const list = S.look ? place(S.body, pose, S.look) : [], [x, ny] = PACK[S.body][pose]; return { F: { ...frame(S.body, pose, list), x, ny }, list, box: S.look ? ARMS[S.look].box : null, dye: S.dye, tint: S.tint }; }), W = worker();
  if (W) try {
    const [body, arms] = await Promise.all([sent === url ? null : file(url), S.look && !W.armed ? file(`${base}arms.webp`) : null]); if (crew !== W) throw new Error('背景執行緒開不起來'); sent = url; if (arms) W.armed = true; // 被瀏覽器擋下時是事後才報錯，可能就在等圖檔的這段時間
    return await Promise.all(all.map((job, i) => new Promise((ok, no) => { const n = ++turn, late = setTimeout(() => { jobs.delete(n); no(new Error('背景執行緒沒有回應')); }, 20000); jobs.set(n, [(r) => { clearTimeout(late); ok(r); }, (e) => { clearTimeout(late); no(e); }]); W.postMessage({ id: n, key: url, sheet: i ? null : body, sprites: i ? null : arms, job }); stat.worker++; })));
  } catch (e) { console.warn('[online] 兵器改在主執行緒組裝', e?.message || e); crew = false; }
  const sheet = await decode(url), sprites = S.look ? await (sprites1 ??= decode(`${base}arms.webp`)).catch((e) => { sprites1 = null; console.warn('[online] 兵器圖集沒有載入，先空手', e?.message || e); return null; }) : null, out = [];
  for (const job of all) { await new Promise((r) => { setTimeout(r, 0); }); const [C, N] = merge(here, { ...job, sheet, sprites }), { W: w, H: h } = job.F; stat.local++; out.push(await Promise.all([bitmap(C, w, h), bitmap(N, w, h)])); } return out;
}
