// gfx/vfx.js — 修仙粒子特效系統（零貼圖）：大庚劍陣、辟邪神雷、異火（乾藍冰焰／紫羅極火／五色寒焰）、
// 時間晶絲、驚蟄十二變法相、破境天劫、大境界威壓、命中火花。全部以 Canvas 2D 程序化繪製。
export const VFX_KINDS = ['dageng', 'bixie', 'ganlan', 'ziluo', 'wuse', 'time', 'form', 'tribulation', 'suppress', 'hit', 'break'];

export class VfxSystem {
  constructor() {
    this.effects = [];
    this.rng = Math.random;
  }

  spawn(kind, opts = {}) {
    const k = String(kind || '').toLowerCase();
    if (!VFX_KINDS.includes(k)) return null;
    const dur = { dageng: 2200, bixie: 1600, ganlan: 1800, ziluo: 1900, wuse: 1900, time: 2400, form: 2000, tribulation: 3200, suppress: 1200, hit: 500, break: 2600 }[k] || 1200;
    const ef = { kind: k, t: 0, dur, x: opts.x ?? 0.5, y: opts.y ?? 0.5, mag: opts.mag || 'mid', seed: Math.floor(Math.random() * 1e6), msg: opts.msg || '' };
    if (k === 'dageng' || k === 'bixie' || k === 'time' || k === 'form' || k === 'tribulation' || k === 'suppress' || k === 'break') {
      const n = k === 'dageng' ? 26 : k === 'tribulation' ? 10 : 14;
      ef.parts = [];
      for (let i = 0; i < n; i++) ef.parts.push({ u: this.rng(), v: this.rng(), sp: 0.5 + this.rng(), ph: this.rng() * Math.PI * 2 });
    }
    this.effects.push(ef);
    if (this.effects.length > 24) this.effects.shift();
    return ef;
  }

  update(dt) {
    for (const e of this.effects) e.t += dt;
    this.effects = this.effects.filter((e) => e.t < e.dur);
  }

  draw(ctx, cam, scene) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    for (const e of this.effects) {
      const prog = Math.min(1, e.t / e.dur);
      const fade = 1 - prog;
      const cx = W * e.x, cy = H * e.y;
      ctx.save();
      if (e.kind === 'dageng') this._swordRain(ctx, e, cx, cy, prog, fade, '#f2d27a', '#d9b86c');
      else if (e.kind === 'bixie') this._lightning(ctx, e, cx, cy, prog, fade, '#ffe58a', '#fff6c8');
      else if (e.kind === 'ganlan') this._flames(ctx, e, cx, cy, prog, fade, ['#5cc8ff', '#8fe6ff', '#d6f6ff']);
      else if (e.kind === 'ziluo') this._flames(ctx, e, cx, cy, prog, fade, ['#b05cff', '#e0625a', '#ffb05c']);
      else if (e.kind === 'wuse') this._flames(ctx, e, cx, cy, prog, fade, ['#ff6b6b', '#f2c14e', '#7bd68a', '#5cc8e8', '#b79cff']);
      else if (e.kind === 'time') this._timeRing(ctx, e, cx, cy, prog, fade);
      else if (e.kind === 'form') this._formAura(ctx, e, cx, cy, prog, fade);
      else if (e.kind === 'tribulation') this._tribulation(ctx, e, cx, cy, prog, fade, W, H);
      else if (e.kind === 'suppress') this._shockwave(ctx, e, cx, cy, prog, fade);
      else if (e.kind === 'break') this._breakPillar(ctx, e, cx, cy, prog, fade);
      else if (e.kind === 'hit') this._hitSpark(ctx, e, cx, cy, prog, fade);
      ctx.restore();
    }
  }

  _rand(seed, i) { const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); }

  _swordRain(ctx, e, cx, cy, prog, fade, c1, c2) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    ctx.globalAlpha = fade * 0.85;
    // 細密金絲網
    ctx.strokeStyle = c2; ctx.lineWidth = 0.6; ctx.globalAlpha = fade * 0.25;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 240 + i * 60, cy - 120);
      ctx.lineTo(cx - 260 + ((i * 37) % 420), cy + 130);
      ctx.stroke();
    }
    // 高空金色劍雨
    ctx.globalAlpha = fade * 0.9;
    for (let i = 0; i < 26; i++) {
      const r1 = this._rand(e.seed, i), r2 = this._rand(e.seed, i + 50);
      const x = cx + (r1 - 0.5) * 520;
      const y0 = (prog * 1.6 - 0.2) * H * (0.6 + r2 * 0.6);
      const len = 26 + r2 * 30;
      const g = ctx.createLinearGradient(x, y0, x + 10, y0 + len);
      g.addColorStop(0, 'rgba(255,246,200,0)'); g.addColorStop(0.6, c1); g.addColorStop(1, c2);
      ctx.strokeStyle = g; ctx.lineWidth = 2 + r2 * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + 8, y0 + len); ctx.stroke();
    }
  }

  _bolt(ctx, x0, y0, x1, y1, seed, color, width) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.shadowColor = color; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    const seg = 8;
    for (let i = 1; i <= seg; i++) {
      const t = i / seg;
      const jx = (this._rand(seed, i) - 0.5) * 46 * (1 - t * 0.4);
      ctx.lineTo(x0 + (x1 - x0) * t + jx, y0 + (y1 - y0) * t);
    }
    ctx.stroke(); ctx.shadowBlur = 0;
  }

  _lightning(ctx, e, cx, cy, prog, fade, c1, c2) {
    if (prog > 0.75) return;
    const H = ctx.canvas.height;
    ctx.globalAlpha = fade;
    this._bolt(ctx, cx + 30, 0, cx, cy + 10, e.seed + e.t * 0.02, c1, 4);
    this._bolt(ctx, cx - 40, 0, cx - 10, cy, e.seed + 7 + e.t * 0.01, c2, 2.5);
    // 魔氣潰散
    ctx.globalAlpha = fade * 0.4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + prog * 3;
      const r = 30 + prog * 90;
      ctx.fillStyle = '#3a2f52'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.5, 10 * fade + 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  _flames(ctx, e, cx, cy, prog, fade, colors) {
    for (let i = 0; i < 30; i++) {
      const r1 = this._rand(e.seed, i), r2 = this._rand(e.seed, i + 30);
      const x = cx + (r1 - 0.5) * 150;
      const rise = (prog * 1.4 - r2 * 0.4) * 130;
      const y = cy + 40 - rise;
      const rad = (6 + r2 * 12) * (1 - prog * 0.6);
      const col = colors[Math.floor(r2 * colors.length) % colors.length];
      ctx.globalAlpha = fade * (0.35 + r2 * 0.45);
      const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, rad));
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, Math.max(1, rad), 0, Math.PI * 2); ctx.fill();
    }
  }

  _timeRing(ctx, e, cx, cy, prog, fade) {
    ctx.globalAlpha = fade * 0.9;
    ctx.strokeStyle = '#f0d79a'; ctx.lineWidth = 2.4; ctx.shadowColor = '#f0d79a'; ctx.shadowBlur = 10;
    const r = 24 + prog * 120;
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - prog * 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.25);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.5);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }

  _formAura(ctx, e, cx, cy, prog, fade) {
    ctx.globalAlpha = fade * 0.85;
    const col = e.mag === 'high' ? '#f0d79a' : '#bfe6ff';
    ctx.strokeStyle = col; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = 26 + i * 14 + Math.sin(prog * 6 + i) * 4;
      ctx.globalAlpha = fade * (0.6 - i * 0.15);
      ctx.beginPath(); ctx.ellipse(cx, cy + 6, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    }
    const g = ctx.createLinearGradient(cx, cy - 90, cx, cy + 14);
    g.addColorStop(0, 'rgba(240,215,154,0)'); g.addColorStop(1, 'rgba(240,215,154,0.35)');
    ctx.fillStyle = g; ctx.globalAlpha = fade * 0.5;
    ctx.fillRect(cx - 18, cy - 90 * prog, 36, 90 * prog + 14);
  }

  _tribulation(ctx, e, cx, cy, prog, fade, W, H) {
    // 頂部聚雲
    ctx.globalAlpha = Math.min(0.7, fade * 1.4);
    for (let i = 0; i < 14; i++) {
      const r1 = this._rand(e.seed, i), r2 = this._rand(e.seed, i + 14);
      const x = W * r1, y = 20 + r2 * 70;
      const rad = 46 + r2 * 60;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(40,46,66,0.9)'); g.addColorStop(1, 'rgba(40,46,66,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
    // 降雷
    if (Math.floor(e.t / 170) % 2 === 0) {
      this._bolt(ctx, cx + (this._rand(e.seed, Math.floor(e.t / 170)) - 0.5) * 220, 60, cx, cy, e.seed + Math.floor(e.t / 170), '#f0f0ff', 3.5);
    }
    ctx.globalAlpha = fade * 0.8;
    const g2 = ctx.createLinearGradient(cx, cy - 200, cx, cy + 30);
    g2.addColorStop(0, 'rgba(240,215,154,0)'); g2.addColorStop(1, 'rgba(240,215,154,0.55)');
    ctx.fillStyle = g2; ctx.fillRect(cx - 16, cy - 200 * prog, 32, 200 * prog + 30);
  }

  _breakPillar(ctx, e, cx, cy, prog, fade) {
    ctx.globalAlpha = fade;
    const g = ctx.createLinearGradient(cx, cy - 260, cx, cy + 20);
    g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(0.5, 'rgba(255,240,190,0.75)'); g.addColorStop(1, 'rgba(217,184,108,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - 22, cy - 260 * prog, 44, 280 * prog);
    this._shockwave(ctx, e, cx, cy, prog, fade);
  }

  _shockwave(ctx, e, cx, cy, prog, fade) {
    ctx.globalAlpha = fade * 0.75;
    ctx.strokeStyle = '#d9b86c'; ctx.lineWidth = 3;
    const r = 20 + prog * 200;
    ctx.beginPath(); ctx.ellipse(cx, cy + 10, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = fade * 0.3; ctx.fillStyle = '#d9b86c';
    ctx.beginPath(); ctx.ellipse(cx, cy + 10, r * 0.9, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  }

  _hitSpark(ctx, e, cx, cy, prog, fade) {
    ctx.globalAlpha = fade;
    ctx.strokeStyle = '#ffe6b0'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + e.seed;
      const r0 = 6 + prog * 22, r1 = r0 + 12 * fade;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.6);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.6);
      ctx.stroke();
    }
  }
}

export default VfxSystem;
