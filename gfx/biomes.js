// gfx/biomes.js — 三界差異化程序化等角地磚與動態環境光（零外部 PNG，全部以 Canvas 2D 即時／離屏烘焙）。
export const TILE_W = 64;
export const TILE_H = 32;

// 每個地貌：地板（雙色棋盤／紋理）、牆面、重點色、環境粒子型別。
export const BIOME_DEFS = {
  ren_plain:   { name: '人界・青石平原', top: '#3d4a3f', top2: '#36423a', edge: '#2a332c', wall: '#4a3f33', accent: '#d9b86c', ambient: 'leaf', fog: 'rgba(40,60,50,0.10)' },
  ren_mountain:{ name: '人界・仙山林木', top: '#31463b', top2: '#2a3d34', edge: '#22302a', wall: '#4d4636', accent: '#7bd68a', ambient: 'leaf', fog: 'rgba(30,55,45,0.12)' },
  ren_sea:     { name: '人界・島嶼碧浪', top: '#c9bd98', top2: '#bfb28c', edge: '#8e8468', wall: '#5a5040', accent: '#5cc8b8', ambient: 'wave', fog: 'rgba(60,140,150,0.10)' },
  ren_ice:     { name: '人界・極北玄冰', top: '#b9d3dd', top2: '#a6c4d1', edge: '#7fa1b0', wall: '#55707d', accent: '#e8f6ff', ambient: 'snow', fog: 'rgba(160,200,220,0.12)' },
  ling_mortal: { name: '靈界・風元邊陲', top: '#3f5548', top2: '#374b40', edge: '#2a3a32', wall: '#4f4a3c', accent: '#7bd68a', ambient: 'spirit', fog: 'rgba(70,150,120,0.10)' },
  ling_jade:   { name: '靈界・白玉靈台', top: '#cfd8cf', top2: '#c2ccc4', edge: '#98a69c', wall: '#6f7d74', accent: '#5cc8b8', ambient: 'spirit', fog: 'rgba(120,200,190,0.10)' },
  ling_thunder:{ name: '靈界・雷鳴紫岩', top: '#3b3550', top2: '#332e46', edge: '#272238', wall: '#4d4364', accent: '#b79cff', ambient: 'thunder', fog: 'rgba(90,70,160,0.12)' },
  ling_blood:  { name: '靈界・血天赤原', top: '#5a2f2c', top2: '#4d2826', edge: '#3a1d1c', wall: '#563a34', accent: '#ff8a6a', ambient: 'ember', fog: 'rgba(150,50,40,0.12)' },
  ling_wild:   { name: '靈界・蠻荒古林', top: '#3d4a2c', top2: '#354126', edge: '#28311d', wall: '#4f4a30', accent: '#c9d97a', ambient: 'spirit', fog: 'rgba(100,120,50,0.10)' },
  ling_demon:  { name: '靈界・魔界墨紫煞岩', top: '#2c2338', top2: '#261d31', edge: '#1b1424', wall: '#3d2c4d', accent: '#e0625a', ambient: 'ember', fog: 'rgba(90,30,110,0.14)' },
  ling_spirit: { name: '靈界・百族靈泉晶磚', top: '#2f4a52', top2: '#294147', edge: '#1f3439', wall: '#3e5a61', accent: '#5cc8b8', ambient: 'spirit', fog: 'rgba(80,190,180,0.12)' },
  xian_cloud:  { name: '仙界・浮空雲海白玉階', top: '#d9d2c2', top2: '#cdc5b3', edge: '#a49a86', wall: '#b9a67a', accent: '#f0d79a', ambient: 'cloud', fog: 'rgba(230,215,170,0.12)' },
  xian_frost:  { name: '仙界・北寒歲月冰晶陣紋', top: '#c2dbe6', top2: '#b2cedb', edge: '#86a8b8', wall: '#7c9aaa', accent: '#e8f6ff', ambient: 'snow', fog: 'rgba(190,225,240,0.12)' },
  xian_flame:  { name: '仙界・五彩火池', top: '#5a3230', top2: '#4d2a28', edge: '#3a1f1d', wall: '#6a4136', accent: '#ffb05c', ambient: 'ember', fog: 'rgba(220,120,60,0.14)' },
  xian_temple: { name: '仙界・太歲古廟金輝', top: '#4a4030', top2: '#403728', edge: '#2f281d', wall: '#7a6540', accent: '#f0d79a', ambient: 'cloud', fog: 'rgba(200,170,90,0.12)' },
  xian_ash:    { name: '仙界・修羅灰界玄鐵', top: '#2f3238', top2: '#282b30', edge: '#1d1f24', wall: '#454a52', accent: '#a688e8', ambient: 'ember', fog: 'rgba(90,90,110,0.14)' },
};

export function biomeDef(id) {
  return BIOME_DEFS[id] || BIOME_DEFS.ling_mortal;
}

function shade(hex, mul) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * mul)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * mul)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * mul)));
  return `rgb(${r},${g},${b})`;
}

function diamond(ctx, ox, oy, w, h, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(ox, oy - h / 2);
  ctx.lineTo(ox + w / 2, oy);
  ctx.lineTo(ox, oy + h / 2);
  ctx.lineTo(ox - w / 2, oy);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
}

// 離屏烘焙地磚變體（4 塊棋盤變體＋1 面牆）；瀏覽器外（Node 測試）回傳 null。
export function bakeBiome(id) {
  if (typeof document === 'undefined') return null;
  const def = biomeDef(id);
  const tiles = [];
  for (let v = 0; v < 4; v++) {
    const c = document.createElement('canvas');
    c.width = TILE_W; c.height = TILE_H;
    const g = c.getContext('2d');
    const base = v % 2 === 0 ? def.top : def.top2;
    diamond(g, TILE_W / 2, TILE_H / 2, TILE_W, TILE_H, base, def.edge);
    // 紋理：依序號撒 3 點重點色與斜向石紋
    g.globalAlpha = 0.20;
    diamond(g, TILE_W / 2, TILE_H / 2, TILE_W - 14, TILE_H - 7, null, shade(def.top, 1.25));
    g.globalAlpha = 1;
    const spots = [[-14 + v * 3, -3, 2.2], [6 + v * 2, 4, 1.6], [-2, 7 - v, 2.6], [15 - v * 2, -4, 1.4]];
    for (const [dx, dy, r] of spots) {
      g.fillStyle = v % 2 ? def.accent : shade(def.top, 0.72);
      g.globalAlpha = 0.35;
      g.beginPath(); g.arc(TILE_W / 2 + dx, TILE_H / 2 + dy, r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    tiles.push(c);
  }
  // 牆 / 阻擋塊
  const wall = document.createElement('canvas');
  wall.width = TILE_W; wall.height = TILE_H + 18;
  const wg = wall.getContext('2d');
  diamond(wg, TILE_W / 2, TILE_H / 2 + 18, TILE_W, TILE_H, shade(def.wall, 0.7), '#151a22');
  wg.fillStyle = shade(def.wall, 0.9); wg.fillRect(0, TILE_H / 2 + 18, TILE_W / 2, 0);
  wg.beginPath();
  wg.moveTo(0, TILE_H / 2 + 18); wg.lineTo(TILE_W / 2, TILE_H + 18); wg.lineTo(TILE_W / 2, TILE_H + 18); wg.lineTo(0, TILE_H / 2 + 18);
  wg.fillStyle = def.wall;
  wg.beginPath();
  wg.moveTo(2, TILE_H / 2 + 18); wg.lineTo(TILE_W / 2, TILE_H + 18); wg.lineTo(TILE_W / 2, TILE_H + 18 - 14); wg.lineTo(2, TILE_H / 2 + 18 - 14);
  wg.closePath(); wg.fill();
  wg.beginPath();
  wg.moveTo(TILE_W / 2, TILE_H + 18); wg.lineTo(TILE_W - 2, TILE_H / 2 + 18); wg.lineTo(TILE_W - 2, TILE_H / 2 + 18 - 14); wg.lineTo(TILE_W / 2, TILE_H + 18 - 14);
  wg.closePath(); wg.fillStyle = shade(def.wall, 0.8); wg.fill();
  diamond(wg, TILE_W / 2, TILE_H / 2 + 4, TILE_W, TILE_H, shade(def.wall, 1.05), def.edge);
  return { tiles, wall, def };
}

// ── 動態環境粒子（飄葉／飄雪／波光／火星／靈氣光粒／雷鳴／雲海）──
export function makeAmbient(id, w, h, rng = Math.random) {
  const def = biomeDef(id);
  const parts = [];
  const n = def.ambient === 'spirit' || def.ambient === 'snow' ? 46 : 30;
  for (let i = 0; i < n; i++) {
    parts.push({
      x: rng() * w, y: rng() * h, vx: 0, vy: 0, s: 1 + rng() * 2.6, a: 0.25 + rng() * 0.55, phase: rng() * Math.PI * 2,
      type: def.ambient, hue: rng(),
    });
  }
  return parts;
}

export function stepAmbient(parts, dt, w, h, id, rng = Math.random) {
  const def = biomeDef(id);
  const t = def.ambient;
  for (const p of parts) {
    const k = Math.min(0.06, dt * 0.06);
    if (t === 'leaf') { p.x += 18 * k * 10 * 0.06; p.y += 22 * k * 10 * 0.06 + Math.sin(p.phase) * 0.2; }
    else if (t === 'snow') { p.x += Math.sin(p.phase) * 0.25; p.y += 26 * k + 0.05; }
    else if (t === 'ember') { p.x += Math.sin(p.phase + p.y * 0.02) * 0.2; p.y -= 30 * k + 0.08; }
    else if (t === 'spirit') { p.x += Math.sin(p.phase + p.y * 0.015) * 0.15; p.y -= 14 * k + 0.03; }
    else if (t === 'cloud') { p.x += 10 * k + 0.04; p.y += Math.sin(p.phase) * 0.06; }
    else if (t === 'wave') { p.phase += dt * 0.002; }
    else if (t === 'thunder') { p.x += 4 * k; p.y += 10 * k; }
    p.phase += dt * 0.001 * (0.6 + p.hue);
    if (p.y > h + 8) { p.y = -8; p.x = rng() * w; }
    if (p.y < -10) { p.y = h + 6; p.x = rng() * w; }
    if (p.x > w + 8) { p.x = -8; }
  }
}

export function drawAmbient(ctx, parts, biomeId, tMs) {
  const def = biomeDef(biomeId);
  const t = def.ambient;
  for (const p of parts) {
    const pulse = 0.55 + 0.45 * Math.sin(p.phase * 2 + tMs * 0.002);
    ctx.globalAlpha = p.a * pulse;
    if (t === 'leaf') { ctx.fillStyle = p.hue > 0.5 ? '#c96b3c' : '#8fb05a'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.s * 1.6, p.s * 0.8, p.phase, 0, Math.PI * 2); ctx.fill(); }
    else if (t === 'snow') { ctx.fillStyle = '#eef7ff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.7, 0, Math.PI * 2); ctx.fill(); }
    else if (t === 'ember') { ctx.fillStyle = p.hue > 0.5 ? '#ffb05c' : '#e0625a'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.6, 0, Math.PI * 2); ctx.fill(); }
    else if (t === 'spirit') { ctx.fillStyle = p.hue > 0.6 ? '#8ff0e0' : '#d9f5a0'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 0.55, 0, Math.PI * 2); ctx.fill(); }
    else if (t === 'cloud') { ctx.fillStyle = '#f0e6cf'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.s * 5, p.s * 1.4, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (t === 'wave') { ctx.strokeStyle = '#dff6ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 14, p.y + 4 + Math.sin(p.phase) * 2); ctx.stroke(); }
    else if (t === 'thunder') { ctx.strokeStyle = '#c9b4ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 10, p.y + 16); ctx.lineTo(p.x + 4, p.y + 30); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
}

export default { BIOME_DEFS, biomeDef, bakeBiome, makeAmbient, stepAmbient, drawAmbient, TILE_W, TILE_H };
