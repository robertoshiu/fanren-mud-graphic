// 戰鬥演出：把 combat 事件排成時間軸。只負責表現，血量一律以引擎送來的值為準。
//  - 不延後引擎、不擋輸入；落後超過 2 秒直接跳到最新狀態。
import { clamp, ease, lerp, rgba } from './util.js';
import { ELEMENTS, GOLD } from './palette.js';
import { POSES, poseMix, HEIGHT, RANK_SCALE } from './figures.js';

export const MAX_LAG = 2000;
const HIT_MS = 340;
const BIG_MS = 760;
const SHAPES = { fire: 'ember', ice: 'shard', metal: 'shard', earth: 'ink', dark: 'ink' };

export function createBattle({ settings, sparks }) {
  const S = {
    on: false, fightId: null, seq: -1, foes: [], units: new Map(),
    queue: [], lag: 0, now: 0, floats: [], cuts: [], banner: null, shakeT: 0, ending: 0, onEnd: null, onUpdate: null,
  };
  const unit = (ref) => {
    let u = S.units.get(ref);
    if (!u) S.units.set(ref, (u = { ref, hp: 100, shown: 100, pose: 'idle', poseT: 1e9, poseLen: 1, off: 0, offFrom: 0, flash: 0, down: 0, enter: 0, phase: S.units.size * 1.7 }));
    return u;
  };
  const duration = (e) => (e.t === 'attack' ? (e.big ? BIG_MS : HIT_MS) : e.t === 'down' ? 420 : e.t === 'guard' ? 120 : e.t === 'ability' ? 520 : 0);

  // 直接套用事件的結果，不播動畫（追趕進度時用）
  function settle(e) {
    if (e.left != null) unit(e.t === 'ability' ? e.from : e.to).hp = e.left;
    if (e.t === 'down' && e.dead) unit(e.to).down = 1;
  }

  function play(e, x) {
    const to = unit(e.to || 'me');
    if (e.t === 'attack') {
      const from = unit(e.from);
      const color = ELEMENTS[e.el] || (e.from === 'me' ? '#eef4f7' : '#ffd9c2');
      const len = duration(e);
      Object.assign(from, { pose: 'attack', poseT: 0, poseLen: len * 0.8, lunge: (x(e.to) - x(e.from)) * (e.big ? 0.34 : 0.22) });
      S.cuts.push({ e, t: -len * 0.26, len: len * 0.5, color, seed: Math.random() * 6 }); // 純裝飾，不影響遊戲
      if (e.big && e.skill) S.banner = { text: e.skill, t: 0, len: 900, color: ELEMENTS[e.el] || GOLD };
    } else if (e.t === 'guard') {
      S.floats.push({ ref: e.to, text: `護 ${e.dmg}`, t: 0, color: '#c9b8f0', size: 14, dy: -0.25 });
      const g = S.guards?.(e.from);
      if (g) Object.assign(unit(g), { pose: 'attack', poseT: 0, poseLen: 420, lunge: (x(e.to) - x(g)) * 1.25 });
    } else if (e.t === 'awe') {
      S.floats.push({ ref: e.to, text: e.skill || '失神', t: 0, color: '#ffe08a', size: 15, dy: -0.2 });
    } else if (e.t === 'ability') {
      settle(e);
      S.banner = { text: e.skill, t: 0, len: 760, color: '#ff9a7a' };
    } else if (e.t === 'down') {
      Object.assign(to, { pose: 'hurt', poseT: 0, poseLen: 500, falling: 0.001, dead: e.dead });
    }
  }

  // 刀光抵達時的結果
  function land(c, x, y, size) {
    const { e } = c;
    const to = unit(e.to);
    const [tx, ty] = [x(e.to), y(e.to)];
    const dir = Math.sign(tx - x(e.from)) || 1;
    if (e.result === 'hit') {
      to.hp = e.left;
      Object.assign(to, { pose: 'hurt', poseT: 0, poseLen: 260, flash: settings.flash ? 1 : 0, knock: dir * (e.big ? 16 : 8) });
      S.floats.push({ ref: e.to, text: `${e.n > 1 ? `×${e.n} ` : ''}${e.dmg}`, t: 0, color: e.to === 'me' ? '#ff8a78' : e.big || e.crit ? GOLD : '#f4f1e6', size: e.big || e.crit ? 23 : 16, dy: 0 });
      sparks.burst(tx, ty - size * 0.55, c.color, e.big ? 34 : 12, { dir, shape: SHAPES[e.el] || 'dot', speed: e.big ? 220 : 130 });
      if (e.to !== 'me' || e.big) sparks.burst(tx, ty - size * 0.5, '#0b0f18', e.big ? 14 : 5, { dir, shape: 'ink', speed: 90 });
      if (e.big && settings.shake) S.shakeT = 260;
    } else {
      const parry = e.result === 'parry';
      S.floats.push({ ref: e.to, text: parry ? '架' : '閃', t: 0, color: parry ? '#ffe6a6' : '#bfe6f5', size: 16, dy: 0 });
      if (parry) sparks.burst(tx - dir * size * 0.2, ty - size * 0.6, '#ffe6a6', 14, { speed: 170 });
      else Object.assign(to, { dodge: 1 });
    }
  }

  return Object.assign(S, {
    // 收到一則 combat
    push(d) {
      if (d.fightId !== S.fightId) { S.fightId = d.fightId; S.units.clear(); S.queue.length = 0; S.floats.length = 0; S.cuts.length = 0; S.seq = -1; S.foes = []; S.lag = 0; }
      if (d.seq <= S.seq) return;
      S.seq = d.seq;
      const known = new Map(S.foes.map((f) => [f.ref, f]));
      for (const f of d.foes) known.set(f.ref, { ...known.get(f.ref), ...f });
      S.foes = [...known.values()].slice(-5);
      S.on = true;
      S.ending = 0;
      S.queue.push(...d.events.filter((e) => e.t !== 'start'));
      // 落後太多：舊事件只取結果
      let total = S.queue.reduce((n, e) => n + duration(e), 0);
      while (total > MAX_LAG && S.queue.length > 1) { const e = S.queue.shift(); total -= duration(e); if (e.t === 'end') finish(e); else settle(e); }
      for (const f of d.foes) if (!S.queue.some((e) => e.to === f.ref)) unit(f.ref).hp = f.hp;
      S.onUpdate?.();
    },
    unit,
    get busy() { return S.queue.length > 0 || S.cuts.length > 0 || S.floats.length > 0 || S.banner || S.ending > 0 || [...S.units.values()].some((u) => u.poseT < u.poseLen || (u.falling && u.falling < 1)); },
    step(dt, x, y, size) {
      if (!S.on) return;
      const speed = 1 + clamp(S.queue.length / 4, 0, 1.6); // 積壓越多播越快
      const s = dt * speed;
      S.lag -= s;
      while (S.queue.length && S.lag <= 0) {
        const e = S.queue.shift();
        if (e.t === 'end') { finish(e); continue; }
        play(e, x);
        S.lag = Math.max(0, S.lag) + duration(e);
      }
      for (const u of S.units.values()) {
        u.poseT += s;
        u.enter = Math.min(1, u.enter + dt / 420);
        u.shown = lerp(u.shown, u.hp, 1 - Math.exp(-dt / 140));
        if (Math.abs(u.shown - u.hp) < 0.3) u.shown = u.hp;
        u.flash = Math.max(0, (u.flash || 0) - dt / 160);
        u.knock = (u.knock || 0) * Math.exp(-dt / 120);
        u.dodge = Math.max(0, (u.dodge || 0) - dt / 320);
        if (u.falling && u.falling < 1) u.falling = Math.min(1, u.falling + dt / 620);
      }
      for (let i = S.cuts.length - 1; i >= 0; i--) {
        const c = S.cuts[i];
        const before = c.t;
        c.t += s;
        if (before < c.len * 0.45 && c.t >= c.len * 0.45) land(c, x, y, size);
        if (c.t > c.len) S.cuts.splice(i, 1);
      }
      for (let i = S.floats.length - 1; i >= 0; i--) if ((S.floats[i].t += dt) > 900) S.floats.splice(i, 1);
      if (S.banner && (S.banner.t += dt) > S.banner.len) S.banner = null;
      S.shakeT = Math.max(0, S.shakeT - dt);
      if (S.ending > 0 && (S.ending -= dt) <= 0) { S.on = false; S.fightId = null; S.onEnd?.(); }
    },
    // 目前姿態與位移
    stance(ref, t) {
      const u = unit(ref);
      const k = clamp(u.poseT / u.poseLen, 0, 1);
      const w = k < 0.3 ? ease(k / 0.3) : k < 0.6 ? 1 : 1 - ease((k - 0.6) / 0.4);
      const pose = poseMix(POSES.idle, POSES[u.pose] || POSES.idle, w);
      const lunge = u.pose === 'attack' ? (u.lunge || 0) * w : 0;
      return { pose, dx: lunge + (u.knock || 0), dodge: u.dodge || 0, flash: u.flash || 0, fall: u.falling || 0, gone: u.dead && u.falling >= 1, enter: ease(u.enter) };
    },
    draw(ctx, x, y, size, w, h) {
      for (const c of S.cuts) if (c.t > 0) drawCut(ctx, c, x, y, size);
      for (const f of S.floats) {
        const k = f.t / 900;
        // 從胸口往上飄，不進入上方血條區
        const px = x(f.ref) + size * 0.42, top = Math.max(h * 0.37, y(f.ref) - size * (0.62 + (f.dy || 0)) - ease(k) * 22);
        ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        ctx.font = `700 ${Math.round(f.size * (k < 0.12 ? 1.35 - k * 2.9 : 1))}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;
        ctx.textAlign = 'center'; ctx.lineJoin = 'round';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,11,20,.85)'; ctx.strokeText(f.text, px, top);
        ctx.fillStyle = f.color; ctx.fillText(f.text, px, top);
      }
      ctx.globalAlpha = 1;
      if (S.banner) {
        const k = S.banner.t / S.banner.len;
        const a = k < 0.15 ? k / 0.15 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
        const fs = Math.min(40, h * 0.21);
        ctx.globalAlpha = a;
        ctx.font = `700 ${fs}px "Noto Serif TC","Songti TC","PMingLiU",serif`;
        ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(6,9,16,.9)';
        const bx = w / 2 + (k - 0.5) * 26, by = h * 0.34;
        ctx.strokeText(S.banner.text, bx, by); ctx.fillStyle = S.banner.color; ctx.fillText(S.banner.text, bx, by);
        ctx.globalAlpha = 1;
      }
    },
    // 大招時壓暗背景的程度（畫在人物之前，人物與數字維持明亮）
    dim() {
      if (!S.banner) return 0;
      const k = S.banner.t / S.banner.len;
      return 0.5 * (k < 0.15 ? k / 0.15 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
    },
    shake() { return S.shakeT > 0 ? [Math.sin(S.shakeT * 0.09) * 6 * (S.shakeT / 260), Math.cos(S.shakeT * 0.13) * 3 * (S.shakeT / 260)] : [0, 0]; },
    // 分頁回到前景：不補播，只顯示最新狀態
    skip() { for (const e of S.queue.splice(0)) if (e.t === 'end') finish(e); else settle(e); S.cuts.length = 0; S.floats.length = 0; S.banner = null; for (const u of S.units.values()) u.shown = u.hp; },
  });

  function finish() { S.ending = 700; }
}

// 招式軌跡：依兵器類別六種
function drawCut(ctx, c, x, y, size) {
  const { e, color } = c;
  const k = clamp(c.t / c.len, 0, 1);
  const fx = x(e.from), tx = x(e.to);
  const dir = Math.sign(tx - fx) || 1;
  const cy = y(e.to) - size * 0.55;
  const S = size * (e.big ? 1.3 : 0.85);
  const fade = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'lighter';
  if (e.cat === 'spells' || e.cat === 'magic') {
    const p = ease(k / 0.5);
    const px = lerp(fx + dir * size * 0.3, tx, p);
    const g = ctx.createRadialGradient(px, cy, 0, px, cy, S * 0.34);
    g.addColorStop(0, '#fff'); g.addColorStop(0.3, rgba(color, 0.9 * fade)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g; ctx.fillRect(px - S * 0.4, cy - S * 0.4, S * 0.8, S * 0.8);
    ctx.strokeStyle = rgba(color, 0.5 * fade); ctx.lineWidth = S * 0.08; ctx.beginPath(); ctx.moveTo(px - dir * S * 0.7 * (1 - k), cy); ctx.lineTo(px, cy); ctx.stroke();
  } else if (e.cat === 'unarmed') {
    for (let i = -1; i <= 1; i++) {
      ctx.strokeStyle = rgba(color, 0.9 * fade); ctx.lineWidth = 3.2 * fade + 0.4;
      const a = tx + dir * (i * 9 - 12), len = S * 0.62 * ease(k / 0.5);
      ctx.beginPath(); ctx.moveTo(a + dir * 8, cy - S * 0.32); ctx.quadraticCurveTo(a + dir * 14, cy - S * 0.32 + len * 0.5, a - dir * 4, cy - S * 0.32 + len); ctx.stroke();
    }
  } else {
    const wide = e.cat === 'blade' ? 0.19 : e.cat === 'staff' ? 0.24 : 0.1;
    const sweep = ease(k / 0.55);
    const start = -2.2, end = start + 2.9 * sweep;
    const tail = Math.max(start, end - 1.9 * (1 - k * 0.6));
    const r = S * 0.62;
    ctx.translate(tx - dir * r * 0.35, cy + r * 0.1); ctx.scale(dir, 0.82); ctx.rotate(0.25 + Math.sin(c.seed) * 0.4);
    // 新月形刀光：外弧減內弧
    ctx.beginPath(); ctx.arc(0, 0, r, tail, end);
    ctx.quadraticCurveTo(Math.cos(end) * r * 0.96, Math.sin(end) * r * 0.96, Math.cos((end + tail) / 2) * r * (1 - wide * 2), Math.sin((end + tail) / 2) * r * (1 - wide * 2));
    ctx.quadraticCurveTo(Math.cos(tail) * r * 0.98, Math.sin(tail) * r * 0.98, Math.cos(tail) * r, Math.sin(tail) * r);
    const g = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r);
    g.addColorStop(0, rgba(color, 0)); g.addColorStop(0.8, rgba(color, 0.7 * fade)); g.addColorStop(1, rgba('#ffffff', 0.95 * fade));
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.restore();
}

export const topOf = (a) => (HEIGHT[a?.shape] || 1) * (RANK_SCALE[a?.rank] || 1);
