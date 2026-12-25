// 人物剪影共用筆法：漸層身體、受光邊、兵器。figures.js 與 looks.js 都用這裡。
export function body(ctx, C, path, h = 100) {
  const g = ctx.createLinearGradient(-20, -h, 14, 0);
  g.addColorStop(0, C.light); g.addColorStop(0.42, C.fill); g.addColorStop(1, C.dark);
  ctx.beginPath(); path(ctx); ctx.fillStyle = g; ctx.fill();
}
export function rim(ctx, C, path, w = 1.3) {
  ctx.beginPath(); path(ctx); ctx.strokeStyle = C.rim; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke();
}

// 兵器尖端到手的距離（人形 100 單位），供揮擊殘影使用
export const REACH = Object.freeze({ sword: 64, blade: 60, staff: 62, spear: 74 });

// 手持兵器：(x, y) 為握點，ang 為朝向（0 朝前、負值朝上），t 供法器懸浮
export function weapon(ctx, C, kind, x, y, ang, t = 0, out = false) {
  if (!kind || kind === 'unarmed') return;
  const shape = (color, pts) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach((q, i) => (i ? (q.length === 4 ? ctx.quadraticCurveTo(...q) : ctx.lineTo(...q)) : ctx.moveTo(...q))); ctx.closePath(); ctx.fill(); };
  const stroke = (color, w, pts) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((q, i) => (i ? (q.length === 6 ? ctx.bezierCurveTo(...q) : ctx.lineTo(...q)) : ctx.moveTo(...q))); ctx.stroke(); };
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  // 法器：一枚懸在掌上的寶珠，外繞光環
  if (kind === 'spells') {
    const by = y - 13 + Math.sin(t * 0.004) * 1.6, bx = x + 4;
    const g = ctx.createRadialGradient(bx, by, 0, bx, by, 15);
    g.addColorStop(0, C.wash); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(bx - 15, by - 15, 30, 30);
    ctx.fillStyle = C.wash; ctx.beginPath(); ctx.arc(bx, by, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx - 1.3, by - 1.5, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(bx, by, 9, 3, Math.sin(t * 0.002) * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.translate(x, y); ctx.rotate(ang);
  if (kind === 'whip') {
    stroke(C.dark, 4.4, [[-7, 0], [9, 0]]); stroke(C.gold, 1.6, [[-7, 0], [-4, 0]]); stroke(C.gold, 1.6, [[7, 0], [9, 0]]);
    if (out) { ctx.restore(); return; } // 正甩出去：鞭身由招式軌跡畫
    // 鞭身垂落盤曲（不隨握柄轉，看得出是軟兵器）
    const cx = Math.cos(-ang), sx = Math.sin(-ang), w = Math.sin(t * 0.003) * 2;
    const q = (px, py) => [9 + px * cx - py * sx, px * sx + py * cx];
    const rope = [q(0, 0), [...q(12, 8), ...q(5 + w, 22), ...q(14 + w, 29)], [...q(24, 36), ...q(29, 24 + w), ...q(20, 22)], [...q(11, 20), ...q(14, 38), ...q(36 + w, 37)]];
    stroke(C.dark, 3.6, rope); stroke(C.steel, 2, rope);
  } else if (kind === 'staff') {
    stroke(C.dark, 5, [[-36, 0], [60, 0]]); stroke('#8d6a42', 3.4, [[-36, 0], [60, 0]]);
    for (const [a, b] of [[-37, -27], [51, 62]]) stroke(C.gold, 4.8, [[a, 0], [b, 0]]);
    for (const a of [-23, 47]) stroke(C.gold, 4.2, [[a, 0], [a + 1, 0]]);
  } else if (kind === 'spear') {
    stroke(C.dark, 4.2, [[-40, 0], [56, 0]]); stroke('#8d6a42', 2.8, [[-40, 0], [56, 0]]);
    shape(C.wash, [[54, -1.6], [50, -8, 45, 5], [49, 4, 50, 9], [55, 5, 57, 1.6]]);
    shape(C.gold, [[55, -2.6], [59, -2.6], [59, 2.6], [55, 2.6]]);
    shape(C.steel, [[59, -1.8], [64, -5, 76, 0], [64, 5, 59, 1.8]]);
    stroke(C.dark, 0.8, [[60, 0], [73, 0]]);
  } else if (kind === 'blade') {
    // 寬背大刀：環首、紅綢、厚背、弧刃
    ctx.strokeStyle = C.gold; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(-13, 0, 3.4, 0, Math.PI * 2); ctx.stroke();
    shape(C.wash, [[-15, 1], [-24, 4, -25, 14], [-19, 11, -13, 3]]);
    stroke(C.dark, 4, [[-9, 0], [1, 0]]);
    shape(C.gold, [[1, -6.5], [4, -6.5], [4, 5], [1, 5]]);
    shape(C.steel, [[4, -3.6], [30, -5.4, 45, -7.2], [51, -13], [61, -8, 60, -2], [52, 8.4, 30, 7.6], [14, 7, 4, 3.4]]);
    stroke(C.dark, 1.2, [[7, -1.2], [44, -3]]);
    for (const a of [30, 38]) { ctx.strokeStyle = C.gold; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(a, -6.8, 2.2, 0, Math.PI * 2); ctx.stroke(); }
  } else {
    // 長劍：細身雙刃、劍格、劍穗
    const w = Math.sin(t * 0.003) * 2;
    stroke(C.wash, 1.6, [[-11, 0], [-17, 5, -16 + w, 11, -21 + w, 17]]);
    stroke(C.dark, 3.2, [[-10, 0], [0, 0]]); stroke(C.gold, 3, [[-11, 0], [-10, 0]]);
    shape(C.gold, [[0, -5.4], [4, -2.6], [4, 2.6], [0, 5.4], [1.4, 0]]);
    shape(C.steel, [[4, -2.7], [56, -1.9], [65, 0], [56, 1.9], [4, 2.7]]);
    stroke(C.dark, 0.7, [[6, 0], [55, 0]]);
  }
  ctx.restore();
}
