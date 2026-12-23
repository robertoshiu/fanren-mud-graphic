// 天氣與靈氣粒子、戰鬥火花。上限由畫質決定；狀態只在畫面端。
import { rng, rgba } from './util.js';

const R = rng(20261223);
const KINDS = {
  mote: { n: 26, make: (w, h) => ({ x: R() * w, y: h * R.range(0.2, 0.95), vx: R.range(-4, 7), vy: R.range(-7, -2), r: R.range(0.7, 1.9), p: R() * 6 }) },
  rain: { n: 90, make: (w, h) => ({ x: R() * w * 1.2, y: R() * h, vx: -70, vy: R.range(330, 470), r: R.range(6, 13), p: 0 }) },
  leaf: { n: 12, make: (w, h) => ({ x: R() * w, y: R() * h * 0.8, vx: R.range(18, 44), vy: R.range(5, 15), r: R.range(1.6, 3), p: R() * 6 }) },
  mist: { n: 6, make: (w, h) => ({ x: R() * w, y: h * R.range(0.5, 0.9), vx: R.range(5, 13), vy: 0, r: h * R.range(0.4, 0.8), p: R() * 6 }) },
};

export function createWeather() {
  let list = [];
  let key = '';
  const W = {
    count: () => list.length,
    // scale：0（關）、1（標準）、3（華麗）
    setup(w, h, sky, scene, scale) {
      const kinds = [];
      if (scale > 0) {
        const sheltered = scene?.indoor || scene?.biome === 'void'; // 室內與虛空沒有天氣，只有光塵
        if (!sheltered) {
          if (sky?.weather === 'rain' || sky?.weather === 'thunder') kinds.push('rain');
          if (sky?.weather === 'mist' || sky?.weather === 'clouds') kinds.push('mist');
          if (sky?.weather === 'breeze') kinds.push('leaf');
        }
        // 靈氣：夜晚、靈潮、靈界與仙界才有光塵；人界白天保持乾淨
        if (sky?.night || sky?.lingchao || scene?.qi !== 'thin' || scene?.biome === 'void') kinds.push('mote');
      }
      const k = [Math.round(w), Math.round(h), kinds, scale].join();
      if (k === key) return;
      key = k;
      list = kinds.flatMap((t) => Array.from({ length: Math.round(KINDS[t].n * scale * (t === 'mote' && sky?.lingchao ? 2 : 1)) }, () => ({ t, ...KINDS[t].make(w, h) })));
      if (list.length > (scale > 1 ? 600 : 120)) list.length = scale > 1 ? 600 : 120;
    },
    step(dt, w, h) {
      const s = dt / 1000;
      for (const p of list) {
        p.x += p.vx * s; p.y += p.vy * s; p.p += s;
        if (p.t === 'rain' ? p.y > h : p.t === 'mote' ? p.y < 0 : p.y > h) { Object.assign(p, KINDS[p.t].make(w, h)); p.y = p.t === 'mote' ? h : -p.r; }
        if (p.x < -60) p.x = w + 40; else if (p.x > w + p.r + 60) p.x = -p.r - 20;
      }
    },
    draw(ctx, P, scene) {
      const mote = scene?.qi === 'xian' ? '#ffdf94' : scene?.qi === 'rich' ? '#a5f0e0' : '#cfe0ff';
      for (const p of list) {
        if (p.t === 'rain') { ctx.globalAlpha = 0.34; ctx.strokeStyle = '#dbe6f2'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.r * 0.16, p.y - p.r); ctx.stroke(); }
        else if (p.t === 'mote') { ctx.globalAlpha = 0.3 + 0.45 * Math.abs(Math.sin(p.p * 0.9)); ctx.fillStyle = rgba(mote, 0.25); ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.6, 0, 7); ctx.fill(); ctx.fillStyle = mote; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.8, 0, 7); ctx.fill(); }
        else if (p.t === 'leaf') { ctx.globalAlpha = 0.7; ctx.fillStyle = P.ink; ctx.save(); ctx.translate(p.x, p.y + Math.sin(p.p * 2) * 5); ctx.rotate(p.p * 1.7); ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.7, p.r * 0.6, 0, 0, 7); ctx.fill(); ctx.restore(); }
        else { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, rgba(P.low, P.night ? 0.1 : 0.22)); g.addColorStop(1, rgba(P.low, 0)); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
      }
      ctx.globalAlpha = 1;
    },
  };
  return W;
}

// 一次性火花：命中、招架、擊倒
export function createSparks(limit = () => 120) {
  const list = [];
  return {
    get active() { return list.length > 0; },
    burst(x, y, color, n, { speed = 130, up = 0, dir = 0, shape = 'dot', life = 420 } = {}) {
      const room = Math.max(0, limit() - list.length);
      for (let i = 0; i < Math.min(n, room); i++) {
        const a = R() * Math.PI * 2;
        const v = speed * R.range(0.25, 1);
        list.push({ x, y, vx: Math.cos(a) * v + dir * speed * 0.7, vy: Math.sin(a) * v * 0.8 - up, t: 0, life: life * R.range(0.6, 1.2), r: R.range(1, 2.6), color, shape, a });
      }
    },
    step(dt) {
      const s = dt / 1000;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.t += dt; p.x += p.vx * s; p.y += p.vy * s;
        p.vx *= 0.94; p.vy = p.vy * 0.95 + (p.shape === 'ember' ? -90 : 150) * s;
        if (p.t > p.life) list.splice(i, 1);
      }
    },
    draw(ctx) {
      for (const p of list) {
        const k = 1 - p.t / p.life;
        ctx.globalAlpha = k; ctx.fillStyle = ctx.strokeStyle = p.color;
        if (p.shape === 'shard') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a + p.t * 0.004); ctx.beginPath(); ctx.moveTo(0, -p.r * 2.4); ctx.lineTo(p.r * 0.9, 0); ctx.lineTo(0, p.r * 2.4); ctx.lineTo(-p.r * 0.9, 0); ctx.fill(); ctx.restore(); }
        else if (p.shape === 'ink') { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.2 + (1 - k) * 2.4), 0, 7); ctx.fill(); }
        else { ctx.lineWidth = p.r * k; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    },
    clear() { list.length = 0; },
  };
}
