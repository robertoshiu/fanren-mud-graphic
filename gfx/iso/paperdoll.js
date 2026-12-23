// gfx/paperdoll.js — 修士紙娃娃（7 層）：地面靈陣陰影 → 道袍法甲 → 環繞飛劍輪 → 頭頂稱號／境界徽章／氣血條
// → 主戰靈獸 → deploy 傀儡實體（五子同心魔／大衍元嬰傀儡／蟹道人）→ 驚蟄十二變法相。
export const DEPLOY_STYLE = {
  '五子同心魔': { color: '#8a2c3a', count: 5, glyph: '魔' },
  '大衍元嬰傀儡': { color: '#4a6a9a', count: 1, glyph: '傀' },
  '蟹道人': { color: '#9a7a3a', count: 1, glyph: '蟹' },
  '銀罡傀儡': { color: '#8a94a8', count: 1, glyph: '罡' },
  '天煞魔屍': { color: '#5a3a6a', count: 1, glyph: '屍' },
  '大衍古傀': { color: '#4a6a9a', count: 1, glyph: '古' },
};

function deployStyle(name) {
  for (const [k, v] of Object.entries(DEPLOY_STYLE)) if (String(name).includes(k)) return v;
  return { color: '#6a7a8a', count: 1, glyph: '傀' };
}

export function drawEntity(ctx, ent, sx, sy, zoom, tMs, opts = {}) {
  const z = Math.max(0.6, zoom);
  const s = z;
  const t = tMs / 1000;
  const robe = ent.paperdoll?.robe || '#5a6f8a';
  const isMe = !!ent.isPlayer;
  const selected = !!opts.selected;
  ctx.save();
  ctx.translate(sx, sy);

  // 1) 地面靈陣陰影
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.ellipse(0, 2, 17 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = isMe ? '#5cc8b8' : (ent.hostile ? '#e0625a' : '#d9b86c');
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 2 + (ent.x + ent.y));
  ctx.beginPath(); ctx.ellipse(0, 2, 19 * s, 9 * s, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // 7) 驚蟄十二變法相（半透明真靈虛影包覆）
  if (ent.form) {
    ctx.save();
    ctx.globalAlpha = 0.28 + 0.1 * Math.sin(t * 3);
    ctx.fillStyle = '#f0d79a';
    ctx.beginPath(); ctx.ellipse(0, -20 * s, 26 * s, 46 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f0d79a'; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.ellipse(0, -20 * s, 28 * s, 48 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // 2) 道袍／法甲
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-10 * s, 0); ctx.lineTo(-7 * s, -24 * s); ctx.quadraticCurveTo(0, -31 * s, 7 * s, -24 * s); ctx.lineTo(10 * s, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.55)'; ctx.lineWidth = 1 * s;
  ctx.beginPath(); ctx.moveTo(0, -26 * s); ctx.lineTo(0, -2 * s); ctx.stroke();
  // 腰帶（境界色）
  ctx.fillStyle = ent.hostile ? '#e0625a' : (isMe ? '#5cc8b8' : '#d9b86c');
  ctx.fillRect(-9 * s, -11 * s, 18 * s, 2.6 * s);
  // 頭
  ctx.fillStyle = '#f0d9b8';
  ctx.beginPath(); ctx.arc(0, -32 * s, 6.2 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1410';
  ctx.beginPath(); ctx.arc(0, -35 * s, 6.0 * s, Math.PI, 0); ctx.fill();
  ctx.fillRect(-2.2 * s, -42 * s, 4.4 * s, 4 * s);

  // 3) 環繞飛劍輪（3–12 柄微縮飛劍緩慢公轉）
  const n = Math.max(0, Math.min(12, Number(ent.swords) || 0));
  if (n > 0) {
    for (let i = 0; i < n; i++) {
      const a = t * 0.9 + (i / n) * Math.PI * 2;
      const rx = 26 * s, ry = 9 * s;
      const fx = Math.cos(a) * rx, fy = -16 * s + Math.sin(a) * ry;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(a + Math.PI / 2);
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(a);
      ctx.strokeStyle = '#d9e8ff'; ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.moveTo(0, -7 * s); ctx.lineTo(0, 7 * s); ctx.stroke();
      ctx.fillStyle = '#d9b86c'; ctx.fillRect(-1.5 * s, 4 * s, 3 * s, 3 * s);
      ctx.restore();
    }
  }

  // 5) 主戰靈獸（身側）
  if (ent.pet) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = 'rgba(123,214,138,0.85)';
    ctx.beginPath(); ctx.ellipse(-24 * s, -9 * s + Math.sin(t * 2.4) * 2 * s, 9 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0c1018'; ctx.font = `${Math.round(9 * s)}px serif`; ctx.textAlign = 'center';
    ctx.fillText(String(ent.pet).slice(0, 2), -24 * s, -6 * s + Math.sin(t * 2.4) * 2 * s);
    ctx.restore();
  }

  // 6) deploy 部署實體
  if (Array.isArray(ent.deploys)) {
    ent.deploys.forEach((d, di) => {
      const st = deployStyle(d.name || d);
      const cnt = d.name && String(d.name).includes('五子') ? 5 : st.count;
      for (let k = 0; k < cnt; k++) {
        const a = t * 0.7 + (k / cnt) * Math.PI * 2 + di;
        const dx = Math.cos(a) * 30 * s + 20 * s * di;
        const dy = -6 * s + Math.sin(a) * 9 * s;
        ctx.save();
        ctx.globalAlpha = 0.82;
        ctx.fillStyle = st.color;
        ctx.beginPath(); ctx.ellipse(dx, dy, 6.5 * s, 11 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f4e9d0'; ctx.font = `${Math.round(8 * s)}px serif`; ctx.textAlign = 'center';
        ctx.fillText(st.glyph, dx, dy + 3 * s);
        ctx.restore();
      }
    });
  }

  // 4) 頭頂稱號／境界徽章／氣血條
  ctx.textAlign = 'center';
  const badgeY = -52 * s;
  ctx.font = `600 ${Math.round(11 * s)}px "Noto Serif TC", serif`;
  ctx.fillStyle = isMe ? '#8ff0e0' : (ent.hostile ? '#ff9c94' : (ent.rank === 'boss' ? '#f0d79a' : '#e9e0cb'));
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4;
  ctx.fillText(String(ent.name || '').slice(0, 10), 0, badgeY);
  ctx.shadowBlur = 0;
  ctx.font = `${Math.round(9 * s)}px serif`;
  ctx.fillStyle = ent.hostile ? '#e0625a' : '#d9b86c';
  ctx.fillText(`${ent.realm || ''}${ent.level ? ` L${ent.level}` : ''}`, 0, badgeY - 11 * s);
  if (ent.title) { ctx.fillStyle = '#a688e8'; ctx.fillText(`「${ent.title}」`, 0, badgeY - 21 * s); }
  // 氣血條
  const bw = 34 * s, bh = 4 * s, bx = -bw / 2, by = -46 * s;
  ctx.fillStyle = 'rgba(10,14,20,0.85)'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
  ctx.fillStyle = ent.hostile ? '#e0625a' : '#7bd68a';
  ctx.fillRect(bx, by, bw * Math.max(0, Math.min(100, ent.hpPct ?? 100)) / 100, bh);

  if (selected) {
    ctx.strokeStyle = '#f0d79a'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.ellipse(0, 2, 23 * s, 11 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export default { drawEntity, DEPLOY_STYLE };
