// 人物剪影共用筆法：漸層身體、受光邊、兵器。figures.js 與 looks.js 都用這裡。
export function body(ctx, C, path, h = 100) {
  const g = ctx.createLinearGradient(-20, -h, 14, 0);
  g.addColorStop(0, C.light); g.addColorStop(0.42, C.fill); g.addColorStop(1, C.dark);
  ctx.beginPath(); path(ctx); ctx.fillStyle = g; ctx.fill();
}
export function rim(ctx, C, path, w = 1.3) {
  ctx.beginPath(); path(ctx); ctx.strokeStyle = C.rim; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke();
}

export function weapon(ctx, C, kind, x, y, ang) {
  if (!kind || kind === 'unarmed') return;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.lineCap = 'round';
  if (kind === 'whip') {
    ctx.strokeStyle = C.steel; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(18, -16, 30, 14, 52, -4); ctx.stroke();
  } else if (kind === 'staff') {
    ctx.strokeStyle = C.steel; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(50, 0); ctx.stroke();
  } else {
    const blade = kind === 'blade';
    ctx.fillStyle = C.gold; ctx.fillRect(-8, -1.3, 9, 2.6); ctx.fillRect(0, -3.6, 1.8, 7.2);
    ctx.fillStyle = C.steel;
    ctx.beginPath(); ctx.moveTo(2, -1.7);
    if (blade) { ctx.quadraticCurveTo(28, -6.5, 46, -9); ctx.quadraticCurveTo(38, 3, 2, 2.2); } else { ctx.lineTo(48, -1); ctx.lineTo(53, 0); ctx.lineTo(48, 1); ctx.lineTo(2, 1.7); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
