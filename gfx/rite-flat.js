// 儀式的 2D 版本：沿用場景山水與剪影筆法。介面與 gl/rites.js 相同：length、result、draw(t, dt)。
import { clamp, ease, lerp, rgba, rng } from './util.js';
import { ELEMENTS, GOLD } from './palette.js';
import { MARGIN, paintLandscape } from './landscape.js';
import { drawFigure, figureColors, POSES } from './figures.js';

const ss = (a, b, t) => ease(clamp((t - a) / (b - a), 0, 1));

function seatedInk(ctx, x, y, s, color, glow, lit) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#0c111b';
  ctx.beginPath(); ctx.moveTo(-46, 0); ctx.quadraticCurveTo(-50, -15, -24, -21); ctx.quadraticCurveTo(-20, -46, -13, -56); ctx.quadraticCurveTo(0, -62, 13, -56); ctx.quadraticCurveTo(20, -46, 24, -21); ctx.quadraticCurveTo(50, -15, 46, 0); ctx.quadraticCurveTo(0, 7, -46, 0); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -71, 9, 11, 0, 0, 7); ctx.ellipse(0, -86, 4.6, 4.4, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = rgba(GOLD, 0.85); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-9, -85); ctx.lineTo(9, -86); ctx.moveTo(-15, -30); ctx.lineTo(15, -30); ctx.stroke();
  if (lit > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(-60, -100 * lit, 120, 104); ctx.clip();
    ctx.strokeStyle = glow; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.globalAlpha = lit;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -60); for (const k of [-1, 1]) { ctx.moveTo(0, -52); ctx.quadraticCurveTo(k * 15, -50, k * 17, -36); ctx.quadraticCurveTo(k * 18, -24, k * 4, -21); ctx.moveTo(0, -34); ctx.quadraticCurveTo(k * 14, -20, k * 34, -9); } ctx.stroke();
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -34, 3.4, 0, 7); ctx.fill(); ctx.restore();
  }
  ctx.strokeStyle = color; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-24, -21); ctx.quadraticCurveTo(-20, -46, -13, -56); ctx.stroke();
  ctx.restore();
}

export function flatRite(ctx, w, h, dpr, d, prefs) {
  const R = rng(613), ok = d.result !== 'fail', asc = d.kind === 'ascend', el = ELEMENTS[d.el] || '#8fd9ff';
  const xian = d.plane !== 'lingjie', tone = asc ? (xian ? GOLD : '#7fe0cc') : ok ? GOLD : el;
  const land = (scene, sky) => paintLandscape({ w, h, dpr: 1, scene: { seed: 61, qi: 'thin', ...scene }, sky: { weather: 'clear', ...sky } });
  const dark = land({ biome: 'mountain' }, { shichen: 0, night: true, weather: 'thunder' });
  const bright = land({ biome: asc ? 'sect' : 'mountain', qi: asc && !xian ? 'rich' : 'xian' }, { shichen: 5, night: false });
  const fig = Math.min(h * 0.3, w * 0.34), gy = h * 0.84, cx = w / 2;
  const bits = Array.from({ length: 70 }, () => ({ a: R() * 6.28, v: 0.3 + R(), s: 1 + R() * 2.4 }));
  const bolts = [0.9, 1.5, 2.1].map((at, n) => ({ at, pts: Array.from({ length: 15 }, (_, i) => [cx + (i < 14 ? (R() - 0.5) * w * 0.1 * (1.25 - i / 14) : 0) + (n - 1) * 5, (i / 14) * (gy - fig * 0.95)]), forks: Array.from({ length: 3 }, () => [2 + Math.floor(R() * 9), (R() - 0.5) * w * 0.3, h * (0.08 + R() * 0.12)]) }));
  const RES = 2.5;
  const paint = (L, a) => { ctx.globalAlpha = a; for (const l of L.layers) ctx.drawImage(l, -MARGIN, 0, L.W, h); ctx.globalAlpha = 1; };
  return {
    length: 4.8, result: RES,
    draw(t) {
      const after = Math.max(0, t - RES), win = ok ? ss(0, 0.9, after) : 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(dark, 1);
      if (win > 0) paint(bright, win);
      let hit = 0;
      if (!asc) for (const b of bolts) if (t > b.at) hit = Math.max(hit, Math.exp(-(t - b.at) * 7));
      if (hit > 0.03 && prefs.flash) { ctx.fillStyle = `rgba(214,226,255,${(hit * 0.16).toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
      const lift = asc ? ease(clamp(t / RES, 0, 1)) * h * 0.34 * (1 - win) : 0;
      if (asc || win > 0) {
        const g = ctx.createLinearGradient(cx - w * 0.09, 0, cx + w * 0.09, 0), a = asc ? 0.5 * (1 - win * 0.5) : win * 0.32;
        g.addColorStop(0, rgba(tone, 0)); g.addColorStop(0.5, rgba(tone, a)); g.addColorStop(1, rgba(tone, 0));
        ctx.fillStyle = g; ctx.fillRect(cx - w * 0.09, 0, w * 0.18, gy);
      }
      ctx.lineCap = ctx.lineJoin = 'round';
      const rings = asc ? [0, 1, 2].map((i) => (t * 0.6 + i / 3) % 1) : win > 0 ? [0, 0.22, 0.44].map((o) => clamp((after - o) / 1.6, 0, 1)) : [];
      for (const k of rings) if (k > 0 && k < 1) { ctx.strokeStyle = rgba(tone, asc ? Math.sin(k * 3.14) * 0.7 : (1 - k) * 0.9); ctx.lineWidth = 1.6; ctx.beginPath(); const rx = asc ? fig * (0.4 + k * 0.4) : fig * 0.4 + k * w * 0.42; ctx.ellipse(cx, (asc ? gy - lift + fig * 0.1 - k * fig * 1.3 : gy - fig * 0.2), rx, rx * 0.2, 0, 0, 7); ctx.stroke(); }
      if (asc) drawFigure(ctx, { shape: 'human', female: d.female, weapon: null }, { x: cx, y: gy - lift, size: fig, pose: { ...POSES.idle, arm: 0.3, wing: 1 }, colors: figureColors(win > 0.5 ? bright.P : dark.P, tone), t: t * 1000, shadow: win > 0.9 });
      else seatedInk(ctx, cx, gy, fig / 92, rgba(win > 0.3 ? GOLD : '#9fb6d6', 0.9), win > 0.3 ? GOLD : el, ss(0.2, 2.2, t) * (ok ? 1 : 1 - ss(0, 0.5, after)));
      if (!asc) for (const b of bolts) {
        const k = t - b.at;
        if (k <= 0 || k > 0.4) continue;
        for (const [lw, c, a] of [[9, el, 0.22], [2.6, '#f2f6ff', 0.95]]) {
          ctx.globalAlpha = Math.exp(-k * 8) * a; ctx.strokeStyle = c; ctx.lineWidth = lw;
          ctx.beginPath(); b.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          for (const [i, dx, dy] of b.forks) { const [x, y] = b.pts[i]; ctx.moveTo(x, y); ctx.lineTo(x + dx * 0.45, y + dy * 0.6); ctx.lineTo(x + dx, y + dy); }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (after > 0 && !asc) for (const p of bits) {
        const k = after / 1.9; if (k >= 1) break;
        const r = (1 - Math.exp(-after * 2)) * p.v * w * 0.24, x = cx + Math.cos(p.a) * r, y = gy - fig * 0.5 + Math.sin(p.a) * r * 0.6 + (ok ? -after * 46 : after * after * 70);
        ctx.globalAlpha = 1 - k; ctx.fillStyle = ok ? GOLD : '#a9bdd2';
        if (ok) { ctx.beginPath(); ctx.arc(x, y, p.s, 0, 7); ctx.fill(); } else { ctx.save(); ctx.translate(x, y); ctx.rotate(p.a + after * 3); ctx.fillRect(-p.s, -p.s * 1.8, p.s * 2, p.s * 3.6); ctx.restore(); }
      }
      ctx.globalAlpha = 1;
      if (!ok && after > 0) { ctx.fillStyle = `rgba(6,9,16,${(ss(0, 1, after) * 0.35).toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
      if (lerp(1, 0, t / 0.5) > 0) { ctx.fillStyle = `rgba(6,9,16,${(1 - t / 0.5).toFixed(3)})`; ctx.fillRect(0, 0, w, h); }
    },
  };
}
