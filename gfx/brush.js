import { mix } from './util.js';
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
  } else {
    const M = (hex, y0, y1) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, mix(hex, '#ffffff', 0.7)); g.addColorStop(0.35, hex); g.addColorStop(0.75, mix(hex, '#140c06', 0.6)); g.addColorStop(1, mix(hex, '#ffffff', 0.15)); return g; };
    const steel = (y0, y1) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.42, '#c9d8e8'); g.addColorStop(0.5, '#6f86a4'); g.addColorStop(0.56, '#eaf4ff'); g.addColorStop(1, '#8fa8c6'); return g; };
    // 刃上靈光：兵器外圍一層薄光
    const glow = (x0, x1, r, a = 0.5) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= a; const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, C.wash); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, 0, (x1 - x0) / 2, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
    const w = Math.sin(t * 0.003) * 2, gold = M(C.gold, -4, 4);
    const tassel = (x, k = 1) => { for (const [d, l] of [[-1.4, 11], [-0.5, 14], [0.4, 15], [1.3, 12]]) stroke(C.wash, 0.8, [[x, 0], [x - 3 * k, 3, x - 5 * k + w + d, 7, x - 6 * k + w * 1.4 + d * 2, l]]); shape(gold, [[x - 1, -1], [x + 1, -1], [x + 0.6, 2.4], [x - 1.6, 2.4]]); };
    if (kind === 'staff' || kind === 'spear') {
      const wood = M(C.wood || '#5a3a26', -2, 2), a = kind === 'staff' ? -36 : -40, b = kind === 'staff' ? 60 : 56;
      shape(wood, [[a, -1.5], [b, -1.5], [b, 1.5], [a, 1.5]]);
      for (const x of [-26, -10, 12, 30]) shape(gold, [[x, -1.9], [x + 1.4, -1.9], [x + 1.4, 1.9], [x, 1.9]]);
      if (kind === 'staff') { for (const [p, q, d] of [[-38, -28, -1], [50, 62, 1]]) { glow(p - 6, q + 6, 8, 0.4); shape(gold, [[p, -2.6], [q, -2.6], [q + d, 0], [q, 2.6], [p, 2.6], [p - d, 0]]); stroke(mix(C.gold, '#ffffff', 0.6), 0.4, [[p + 2, 0], [(p + q) / 2, -2.4, q - 2, 0]]); } } else { glow(50, 80, 9); shape(C.wash, [[54, -1.6], [48, -9, 43, 6], [48, 4, 48, 10], [54, 6, 57, 1.6]]); shape(gold, [[53, -2.6], [59, -3.4], [61, 0], [59, 3.4], [53, 2.6]]); shape(steel(-5, 5), [[59, -1.6], [64, -6.4, 78, 0], [64, 6.4, 59, 1.6]]); shape(gold, [[56, -2], [59, -7, 65, -7.4], [61, -4, 60, -1.4]]); shape(gold, [[56, 2], [59, 7, 65, 7.4], [61, 4, 60, 1.4]]); }
    } else if (kind === 'blade') {
      glow(6, 66, 11, 0.3); tassel(-14);
      shape(M('#2a2030', -2, 2), [[-12, -1.7], [2, -1.7], [2, 1.7], [-12, 1.7]]); for (const x of [-10, -7, -4, -1]) stroke(C.gold, 0.5, [[x, -1.6], [x + 1.4, 1.6]]);
      shape(steel(-9, 8), [[4, -2.6], [26, -4.4, 42, -5.4], [50, -7, 58, -13], [60, -4, 55, 2], [48, 7.6, 30, 6.4], [14, 5.4, 4, 3]]);
      shape(mix(C.wash, '#101826', 0.45), [[5, -2.4], [26, -4.2, 42, -5.2], [48, -6.4, 54, -10], [48, -3, 40, -2.2], [22, -1, 5, -0.6]]); stroke(mix(C.gold, '#ffffff', 0.3), 0.6, [[6, -0.4], [24, -0.8, 41, -2.2], [48, -3.4, 54, -8.6]]);
      shape(gold, [[1, -1], [0, -7, 5.4, -7.4], [4.4, -4, 6, -2.4], [7.4, 0, 6, 2.6], [4.4, 4, 5.4, 6.6], [0, 6.4, 1, 1]]);
    } else {
      glow(2, 74, 5, 0.34); tassel(-12);
      shape(M('#26202e', -1.5, 1.5), [[-10.4, -1.3], [0, -1.3], [0, 1.3], [-10.4, 1.3]]); for (const x of [-8.6, -6.4, -4.2, -2]) stroke(C.gold, 0.45, [[x, -1.2], [x + 1, 1.2]]); shape(gold, [[-12.4, -1.7], [-10.2, -1.5], [-10.2, 1.5], [-12.4, 1.7], [-13.4, 0, -12.4, -1.7]]);
      shape(steel(-1.9, 1.9), [[3.4, -1.9], [56, -1.25], [66, 0], [56, 1.25], [3.4, 1.9]]); stroke(mix(C.wash, '#ffffff', 0.4), 0.5, [[7, 0], [50, 0]]);
      shape(gold, [[-0.6, -1.2], [-1.6, -5, 3, -6.6], [2.4, -3.6, 6.4, -1.6], [8.4, 0, 6.4, 1.6], [2.4, 3.6, 3, 6.6], [-1.6, 5, -0.6, 1.2]]); ctx.fillStyle = C.wash; ctx.beginPath(); ctx.arc(1.8, 0, 1, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
