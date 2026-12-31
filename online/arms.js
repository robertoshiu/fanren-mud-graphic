// 主角拿兵器、戴配件：身體、鞋、腰飾、兵器、手指、冠一層層合成一張，之後就和其他原畫一樣打光、彎折、拉伸。
// 身體圖上沒有劍（art/tools/disarm.py），握點與方向在 grip.gen.js，兵器圖集在 arms.gen.js。
import { CAST } from './catalog.js';
import { PACK } from './cast.pack.js';
import { GRIP } from './grip.gen.js';
import { ARMS, ZOOM } from './arms.gen.js';
import { GEAR } from './gear.gen.js';
import { MATS, PARTS } from './gears.js';
import { SPOTS } from './gearmap.gen.js';

const SETS = new Map(); // 組合代號 → { body, dye, look, tint, kit }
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
// 配件在這個姿勢的位置，和兵器同一種寫法；浮在身邊的法寶、鞋在最前面，冠與面具在最後面
const span = (at, x, y, rx, ry, dx, dy) => ({ m: [rx[0], rx[1], dx, dy, x - rx[0] * at[0] - dx * at[1], y - rx[1] * at[0] - dy * at[1]] }); // rx 圖的右方向、(dx, dy) 圖的下方向，已含縮放
function worn(body, pose, kit) {
  const s = SPOTS[body]?.[pose], under = [], over = []; if (!s || !kit) return { under, over, glove: null }; const k = s.k / ZOOM, out = { under, over, glove: null };
  const add = (to, look, tint, layer, q, dome = false) => { const [, , w, h] = GEAR[look].box; to.push({ src: 'gear', box: GEAR[look].box, tint: tint || null, layer, w, h, dome, ...q }); };
  const up = (at, x, y, ux, uy, kx, ky = kx) => span(at, x, y, [-uy * kx, ux * kx], 0, -ux * ky, -uy * ky); // (ux, uy) 是圖的上方向
  for (const part of ['acc', 'feet', 'hands', 'head']) {
    const [look, tint] = kit[part] || []; if (!look) continue; const kind = look.slice(0, 2), A = GEAR[look];
    if (kind === 'gl' || kind === 'br') { out.glove = { ...out.glove, [kind]: MATS[look].map((v) => (Array.isArray(v) && tint ? v.map((c, i) => Math.min(255, c * tint[i])) : v)) }; continue; }
    if (!A) continue;
    if (kind === 'ho') { if (pose !== 'down') { const [x, y] = s.head; add(under, look, tint, 'back', up(A.at, x - 96 * s.k, Math.max(A.box[3] * k / 2 + 2, y + (pose === 'hurt' ? -60 : 34) * s.k), 0, -1, k), true); } }
    else if (kind === 'bo') for (const [hx0, hy0, tx0, ty0, ax, ay] of s.foot) { // 腳跟、腳尖、腳踝三點對三點；鞋底比腳大一圈
      const gx = (hx0 + tx0) / 2, gy = (hy0 + ty0) / 2, far = Math.hypot(ax - gx, ay - gy) || 1, sx = ((gx - ax) / far) * 7 * s.k, sy = ((gy - ay) / far) * 7 * s.k, hx = gx + (hx0 - gx) * 1.07 + sx, hy = gy + (hy0 - gy) * 1.07 + sy, tx = gx + (tx0 - gx) * 1.07 + sx, ty = gy + (ty0 - gy) * 1.07 + sy,  [x0, y0, x1, y1, x2, y2] = A.pts, d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0), a = ((tx - hx) * (y2 - y0) - (ax - hx) * (y1 - y0)) / d, c = ((ax - hx) * (x1 - x0) - (tx - hx) * (x2 - x0)) / d, b = ((ty - hy) * (y2 - y0) - (ay - hy) * (y1 - y0)) / d, e = ((ay - hy) * (x1 - x0) - (ty - hy) * (x2 - x0)) / d;
      add(under, look, tint, 'shoe', { m: [a, b, c, e, hx - a * x0 - c * y0, hy - b * x0 - e * y0] });
    } else if (kind === 'mi') { if (s.chest) { const [x, y, ux, uy, size, flat] = s.chest, z = size / A.box[2]; add(under, look, tint, 'cloth', up(A.at, x, y, ux, uy, z * flat, z), true); } }
    else if (kind === 'be') { const [x0, y0, x1, y1, thick] = s.belt, w = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / w, uy = (y1 - y0) / w, kx = (w * 1.04) / A.box[2], ky = (thick * 1.06) / A.box[3]; add(under, look, tint, 'cloth', span(A.at, (x0 + x1) / 2, (y0 + y1) / 2, [ux * kx, uy * kx], 0, -uy * ky, ux * ky)); }
    else if (kind === 'pe') { if (s.hang) { const [x, y, dx, dy] = s.hang; add(under, look, tint, 'hang', up(A.at, x, y, -dx, -dy, k)); } }
    else if (kind === 'cr') { const [x, y, ux, uy] = s.head; add(over, look, tint, 'crown', up(A.at, x, y, ux, uy, k), true); }
    else if (kind === 'ma') { const [x, y, ux, uy, size] = s.face, z = size / A.box[3]; add(over, look, tint, 'top', up(A.at, x, y, ux, uy, z), true); }
  }
  return out;
}
// 這個組合在這個姿勢要畫的每一層：鞋與腰間 → 兵器 → 冠
function layers(S, pose) {
  const { under, over, glove } = worn(S.body, pose, S.kit), arm = S.look ? place(S.body, pose, S.look).map((q) => ({ src: 'arms', box: ARMS[S.look].box, tint: S.tint, ...q })) : [];
  return { list: [...under, ...arm, ...over], glove: glove && { ...glove, u: GRIP[S.body][pose].u, fist: GRIP[S.body][pose].fist } };
}
// 放得下所有東西的畫布：往外加的邊
function frame(body, pose, list) {
  const [, , w, h] = PACK[body][pose]; let x0 = 0, y0 = 0, x1 = w, y1 = h, top = 0;
  for (const { m, w: iw, h: ih, layer } of list) for (const [u, v] of [[0, 0], [iw, 0], [0, ih], [iw, ih]]) { const x = m[0] * u + m[2] * v + m[4], y = m[1] * u + m[3] * v + m[5]; if (layer === 'shoe') continue; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); if (layer === 'crown') top = Math.min(top, y); }
  if (pose === 'idle') { y0 = top; y1 = h; } // 站姿的高度就是身高，頭像與立繪都靠它；只有冠可以高出頭頂
  x0 = Math.floor(x0); y0 = Math.floor(y0); return { ox: -x0, oy: -y0, W: Math.ceil(x1) - x0, H: Math.ceil(y1) - y0, w, h };
}
const code = (v) => (v ? v[0] + (v[1] ? `*${v[1].join('-')}` : '') : '');
// 登記一種組合，回傳代號；同樣的組合只登記一次。kit：{ head, feet, hands, acc }，見 gears.js
export function outfit({ id: body, dye = null }, arm, kit = null) {
  const [look, tint = null] = arm || []; if (!GRIP[body] || (look && !ARMS[look])) return body; if (!look && !dye && !kit) return body;
  const id = [body, look || 'bare', dye || '', tint || '', ...(kit ? [PARTS.map((p) => code(kit[p])).join('+')] : [])].join('~').replaceAll('.', '_'); if (SETS.has(id)) return id;
  const S = { body, dye, look: look || null, tint, kit }, B = CAST[body], poses = {}; let face = B.face;
  for (const p of Object.keys(B.poses)) { const F = frame(body, p, layers(S, p).list), c = B.poses[p], k = c.h / F.h, under = F.H - F.h - F.oy; poses[p] = { h: c.h * F.H / F.h, foot: (c.foot * F.w + F.ox) / F.W, shadow: c.shadow, lift: c.lift - under * k }; if (p === 'idle') face = [(B.face[0] * F.h + F.ox) / F.H, (B.face[1] * F.h + F.oy) / F.H, B.face[2] * F.h / F.H]; }
  CAST[id] = { ...B, face, poses }; SETS.set(id, S); return id;
}

// 合成一個姿勢，回傳顏色與法線的像素。必須自給自足（不引用外面的東西）：背景執行緒是把這個函式的原始碼搬過去執行
function merge(paper, { sheet, atlas, F, list, dye, glove }) {
  const { W, H, ox, oy, w, h, x: sx, ny: sy } = F, a = paper(W, H), b = paper(W, H); a.drawImage(sheet, sx, 0, w, h, ox, oy, w, h); b.drawImage(sheet, sx, sy, w, h, ox, oy, w, h); const C = a.getImageData(0, 0, W, H).data, N = b.getImageData(0, 0, W, H).data;
  // 法線的透明度是部位記號：254 握兵器的手指、252 手、250 鞋襪
  const L = new Uint8Array(W * H); for (let i = 0; i < L.length; i++) L[i] = N[i * 4 + 3];
  // 衣服染色，和 dye.js 同一套算式：一般避開膚色；大幅改色（青袍）只染靛藍布料
  if (dye) {
    const LIN = Array.from({ length: 256 }, (_, v) => (v / 255) ** 2.2), step = (p, q, v) => { const s = Math.min(1, Math.max(0, (v - p) / (q - p))); return s * s * (3 - 2 * s); }, strong = Math.max(...dye) > 1.4;
    for (let i = 0; i < C.length; i += 4) if (C[i + 3]) { const r = LIN[C[i]], u = LIN[C[i + 2]], k = strong ? step(1.12, 1.35, (u + 0.004) / (r + 0.004)) : 1 - step(0.06, 0.20, r - u) * step(0.35, 0.60, r); if (k) for (let j = 0; j < 3; j++) C[i + j] = Math.min(255, C[i + j] * (1 + (dye[j] - 1) * k) ** (1 / 2.2)); }
  }
  // 換鞋：原本的鞋襪先拿掉，衣襬不動
  const body = new Uint8Array(W * H); for (let i = 0; i < L.length; i++) body[i] = C[i * 4 + 3]; let sole = null;
  if (atlas.gear && list.some((q) => q.layer === 'shoe')) {
    sole = new Uint8Array(W * H); const R = 11, S = new Uint8Array(W * H); // 新鞋只能出現在原本的鞋附近，靴筒才不會從褲腳外露出來
    for (let y = 0; y < H; y++) for (let x = 0, a = -99, b = -99; x < W; x++) { if (L[y * W + x] === 250) { C[(y * W + x) * 4 + 3] = 0; a = x; } if (x - a <= R) S[y * W + x] = 1; const z = W - 1 - x; if (L[y * W + z] === 250) b = x; if (x - b <= R) S[y * W + z] = 1; }
    for (let x = 0; x < W; x++) for (let y = 0, a = -99, b = -99; y < H; y++) { if (S[y * W + x]) a = y; if (y - a <= R) sole[y * W + x] = 1; const z = H - 1 - y; if (S[z * W + x]) b = y; if (y - b <= 2) sole[z * W + x] = 1; }
  }
  // 手套與護腕：沿用原畫手上的明暗與墨線，換成別的材質
  if (glove) for (let i = 0; i < L.length; i++) {
    if (L[i] !== 254 && L[i] !== 252) continue; const x = i % W - ox, y = Math.floor(i / W) - oy, u = glove.u; let near = 1e9, s = 0, c = 0; for (const [fx, fy, ux, uy] of glove.fist) { const d = Math.hypot(x - fx, y - fy); if (d < near) { near = d; s = ((x - fx) * ux + (y - fy) * uy) / u; c = ((x - fx) * -uy + (y - fy) * ux) / u; } }
    const cuff = s < -10, M = glove.br && cuff ? glove.br : glove.gl; if (!M) continue; const j = i * 4, lum = (C[j] * 0.3 + C[j + 1] * 0.59 + C[j + 2] * 0.11) / 214, [lo, mid, hi, rim, grain] = M; if (lum < 0.30) continue; // 墨線不動
    let t = Math.min(1, Math.max(0, (lum - 0.30) / 0.76)), edge = (s < -27 && s > -35) || (glove.br && cuff && s > -14); if (grain === 'plate') t *= Math.abs(((s + 200) % 11) - 5.5) > 4.7 ? 0.62 : 1; else if (grain === 'weave') t *= Math.abs(((s + c + 200) % 7) - 3.5) > 2.9 ? 0.84 : 1; else if (((Math.floor(s / 5) * 7 + Math.floor(c / 5) * 13) % 11 + 11) % 11 === 0 && Math.hypot(((s % 5) + 5) % 5 - 2.5, ((c % 5) + 5) % 5 - 2.5) < 1.1) { t = 1; }
    const keep = Math.min(1, (lum - 0.30) / 0.12); for (let q = 0; q < 3; q++) { const v = edge ? rim[q] * (0.45 + 0.75 * t) : t < 0.55 ? lo[q] + (mid[q] - lo[q]) * (t / 0.55) : mid[q] + (hi[q] - mid[q]) * ((t - 0.55) / 0.45); C[j + q] = C[j + q] * (1 - keep) + Math.min(255, v) * keep; }
  }
  for (const { src, box, m, layer, tint, dome } of list) {
    const sprites = atlas[src]; if (!sprites) continue; const [bx, by, bw, bh] = box, xs = [], ys = []; for (const [u, v] of [[0, 0], [bw, 0], [0, bh], [bw, bh]]) { xs.push(m[0] * u + m[2] * v + m[4] + ox); ys.push(m[1] * u + m[3] * v + m[5] + oy); }
    const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1), x1 = Math.min(W, Math.ceil(Math.max(...xs)) + 1), y1 = Math.min(H, Math.ceil(Math.max(...ys)) + 1), cw = x1 - x0, ch = y1 - y0; if (cw < 1 || ch < 1) continue; // 只算這一件蓋到的範圍
    const c = paper(cw, ch); c.imageSmoothingQuality = 'high'; c.setTransform(m[0], m[1], m[2], m[3], m[4] + ox - x0, m[5] + oy - y0); c.drawImage(sprites, bx, by, bw, bh, 0, 0, bw, bh); const I = c.getImageData(0, 0, cw, ch).data, T = tint ? tint.map((v) => v ** (1 / 2.2)) : [1, 1, 1]; // 染色的倍率和人物相同，算在線性光
    const len = Math.hypot(m[2], m[3]) || 1, wide = Math.hypot(m[0], m[1]) || 1, half = (bh * len) / 2, broad = (bw * wide) / 2, mx = m[0] * bw / 2 + m[2] * bh / 2 + m[4] + ox - x0, my = m[1] * bw / 2 + m[3] * bh / 2 + m[5] + oy - y0, nx = m[2] / len, ny = m[3] / len, lx = m[0] / wide, ly = m[1] / wide;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const s = (y * cw + x) * 4; let wa = I[s + 3] / 255; if (!wa) continue; const p = (y + y0) * W + x + x0, i = p * 4, tag = L[p];
      if (layer === 'front' && tag === 254) continue; // 手指蓋在握把上
      if ((layer === 'cloth' || layer === 'hang') && (tag === 254 || tag === 252)) continue; // 手在身前
      if (layer === 'cloth') wa *= body[p] / 255; // 不超出身體
      if (layer === 'shoe' && tag !== 250) wa *= sole[p] ? 1 - body[p] / 255 : 0; // 靴筒藏在衣襬裡
      if (!wa) continue;
      const ba = C[i + 3] / 255, over = layer === 'back' ? wa * (1 - ba) : wa, keep = layer === 'back' ? ba : ba * (1 - wa), out = over + keep; if (!over) continue;
      const q = Math.max(-1, Math.min(1, ((x - mx) * nx + (y - my) * ny) / half)) * 0.55, r = dome ? Math.max(-1, Math.min(1, ((x - mx) * lx + (y - my) * ly) / broad)) * 0.5 : 0, V = [128 + (nx * q + lx * r) * 127, 128 - (ny * q + ly * r) * 127, 236]; // 長條物略圓、冠與鏡略鼓，才有立體的光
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
let crew = null, turn = 0, sent = ''; const jobs = new Map(), local = {};
function worker() {
  if (crew !== null) return crew; crew = false;
  try {
    if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return crew;
    const code = `const merge=${merge.toString()};const RAW=${JSON.stringify(RAW)};const atlas={};let sheet=null,key='';const open=(b)=>createImageBitmap(b,{colorSpaceConversion:'none'}),paper=(w,h)=>new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});let line=Promise.resolve();onmessage=({data:q})=>{line=line.then(async()=>{try{for(const k in q.more||{})atlas[k]=q.more[k]&&await open(q.more[k]);if(q.sheet&&key!==q.key){sheet?.close();sheet=await open(q.sheet);key=q.key;}const [c,n]=merge(paper,{...q.job,sheet,atlas}),{W,H}=q.job.F,r=await Promise.all([c,n].map((d)=>createImageBitmap(new ImageData(d,W,H),RAW)));postMessage({id:q.id,r},r);}catch(e){postMessage({id:q.id,e:String(e)});}});};`;
    crew = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); sent = ''; crew.has = {};
    crew.onmessage = ({ data }) => { const j = jobs.get(data.id); jobs.delete(data.id); if (j) data.e ? j[1](new Error(data.e)) : j[0](data.r); }; crew.onerror = () => { crew = false; for (const j of jobs.values()) j[1](new Error('背景執行緒停了')); jobs.clear(); };
  } catch { crew = false; } return crew;
}
export const stat = { worker: 0, local: 0 };
let line = Promise.resolve(); // 一次組一套，免得兩張大圖輪流解碼
// 組出幾個姿勢的顏色與法線。url 是整張人物圖
export const compose = (id, poses, url, base) => { const run = line.then(() => build(id, poses, url, base)); line = run.catch(() => {}); return run; };
async function build(id, poses, url, base) {
  const S = SETS.get(id), all = poses.map((pose) => { const { list, glove } = layers(S, pose), [x, ny] = PACK[S.body][pose]; return { F: { ...frame(S.body, pose, list), x, ny }, list, dye: S.dye, glove }; }), need = [...new Set(all.flatMap((j) => j.list.map((q) => q.src)))], W = worker();
  const spare = (name) => (e) => { console.warn(`[online] ${name === 'arms' ? '兵器' : '配件'}圖集沒有載入，先不畫`, e?.message || e); return null; };
  if (W) try {
    const wait = need.filter((n) => !W.has[n]), [body, ...more] = await Promise.all([sent === url ? null : file(url), ...wait.map((n) => file(`${base}${n}.webp`).catch(spare(n)))]); if (crew !== W) throw new Error('背景執行緒開不起來'); // 被瀏覽器擋下時是事後才報錯，可能就在等圖檔的這段時間
    sent = url; wait.forEach((n, i) => { if (more[i]) W.has[n] = true; });
    return await Promise.all(all.map((job, i) => new Promise((ok, no) => { const n = ++turn, late = setTimeout(() => { jobs.delete(n); no(new Error('背景執行緒沒有回應')); }, 20000); jobs.set(n, [(r) => { clearTimeout(late); ok(r); }, (e) => { clearTimeout(late); no(e); }]); W.postMessage({ id: n, key: url, sheet: i ? null : body, more: i ? null : Object.fromEntries(wait.map((k, q) => [k, more[q]])), job }); stat.worker++; })));
  } catch (e) { console.warn('[online] 改在主執行緒組裝', e?.message || e); crew = false; }
  const sheet = await decode(url), atlas = {}, out = []; for (const n of need) atlas[n] = await (local[n] ??= decode(`${base}${n}.webp`)).catch((e) => { delete local[n]; return spare(n)(e); });
  for (const job of all) { await new Promise((r) => { setTimeout(r, 0); }); const [C, N] = merge(here, { ...job, sheet, atlas }), { W: w, H: h } = job.F; stat.local++; out.push(await Promise.all([bitmap(C, w, h), bitmap(N, w, h)])); } return out;
}
