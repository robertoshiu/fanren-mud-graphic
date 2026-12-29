// 動作系統：把戰鬥時間軸轉成「哪張姿勢、怎麼彎、往哪甩」。
// 原畫是一張張關鍵姿勢；這裡負責中間的生命感：蓄力下沉、出手拉伸、殘影、彎腰、衣袍慣性、命中頓挫、倒地彈跳與化墨。
// 只讀戰鬥狀態，不改節奏與血量。

// 招式 → 蓄勢姿勢、出手姿勢與特徵。leap 騰空高度、spin 旋身、low 蓄勢下沉、rise 出手時向上帶
const SEQ = {
  thrust: { from: 'ready', to: 'strike', low: 0.05, reach: 1.22 },
  slash: { from: 'ready', to: 'chop', low: 0.02 },
  rise: { from: 'guard', to: 'strike', low: 0.10, rise: 0.10 },
  whirl: { from: 'ready', to: 'strike', spin: 1, leap: 0.10 },
  chop: { from: 'ready', to: 'chop', leap: 0.26 }, cleave: { from: 'ready', to: 'strike', low: 0.06 }, drag: { from: 'guard', to: 'strike', low: 0.08 },
  smash: { from: 'ready', to: 'chop', leap: 0.28 }, sweep: { from: 'ready', to: 'strike', low: 0.06 }, pierce: { from: 'ready', to: 'strike', reach: 1.26 },
  lash: { from: 'ready', to: 'strike' }, coil: { from: 'ready', to: 'strike', spin: 1 },
  cast: { from: 'guard', to: 'cast', float: 0.05 }, call: { from: 'cast', to: 'cast', float: 0.09 }, command: { from: 'guard', to: 'cast', float: 0.05 }, finger: { from: 'guard', to: 'cast' },
  punch: { from: 'ready', to: 'strike', reach: 1.16 }, uppercut: { from: 'guard', to: 'strike', low: 0.10, rise: 0.12 }, palm: { from: 'ready', to: 'strike' }, kick: { from: 'ready', to: 'strike', leap: 0.10 }, claw: { from: 'ready', to: 'strike', leap: 0.14 },
  pounce: { from: 'ready', to: 'strike', leap: 0.24, low: 0.06 }, bite: { from: 'ready', to: 'strike', leap: 0.08 }, tail: { from: 'ready', to: 'strike', spin: 1, leap: 0.05 },
  dive: { from: 'ready', to: 'strike', leap: 0.2 }, strike: { from: 'ready', to: 'strike', reach: 1.2 }, sting: { from: 'ready', to: 'strike', leap: 0.12 }, slam: { from: 'ready', to: 'strike', leap: 0.12 }, jab: { from: 'ready', to: 'strike' },
};
const BLOW = 0.50, HOLD = 0.86;          // 出手與收勢在一招裡的時刻
const FALL = { stagger: 0.20, land: 0.38, fade: 0.62 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (t) => t * t * (3 - 2 * t);
export const FALL_MS = 1900;             // 倒地到化墨的總長；只是畫面，不影響結算

// 鏡頭震動的彈簧。切成 8 毫秒的小步來算：一格拖太久時，整步計算會越震越大，畫面會暴衝
export function settle(x, v, ms) {
  for (let left = Math.min(ms, 250); left > 0; left -= 8) { const h = Math.min(8, left) / 1000; v += (-x * 420 - v * 26) * h; x += v * h; }
  return [Math.max(-0.06, Math.min(0.06, x)), v];
}

export function createMotion({ has, thud = () => {} }) {
  const all = new Map(); let clock = 0;
  // 沒有那張姿勢時的替代順序
  const ALT = { chop: ['strike', 'ready', 'idle'], cast: ['guard', 'strike', 'ready', 'idle'], strike: ['ready', 'idle'], ready: ['guard', 'idle'], guard: ['ready', 'idle'], hurt: ['guard', 'idle'], down: ['hurt', 'idle'], walk: ['idle'], idle: [] };
  const pick = (id, pose) => [pose, ...ALT[pose], 'idle'].find((p) => has(id, p)) || 'idle';
  const state = (ref) => { let s = all.get(ref); if (!s) all.set(ref, (s = { pose: null, bend: 0, bv: 0, sx: 1, sy: 1, drag: 0, lastX: null, ghosts: [], mark: 0, phase: all.size * 1.7, hop: 0 })); return s; };

  // 回傳這個人本格要畫的圖（本體＋殘影）
  function pose(a, dt) {
    const s = state(a.ref), u = a.u, fighting = a.fighting, beast = a.beast, dir = a.dir;
    let want = 'idle', bend = 0, hop = 0, spin = 1, low = 0, alpha = a.alpha ?? 1, gone = 0, shake = 0, near = 0, k = 0, lift = 0, reach = 1;
    if (!u?.falling) s.thud = false;
    if (u?.falling) {
      const f = u.falling;
      if (f < FALL.stagger) { want = 'hurt'; bend = -0.20; hop = Math.sin(Math.PI * f / FALL.stagger) * 0.07; }                       // 被打飛一步
      else { want = 'down'; const g = (f - FALL.stagger) / (FALL.land - FALL.stagger); if (g < 1) hop = (1 - g * g) * 0.10; else low = Math.max(0, 0.12 * Math.exp(-(g - 1) * 5) * Math.cos((g - 1) * 14)); }
      if (f >= FALL.land && !s.thud) { s.thud = true; thud(a); }
      if (f > FALL.fade) gone = (f - FALL.fade) / (1 - FALL.fade);
    } else if (u && u.pose === 'attack' && (k = u.poseT / u.poseLen) < 1) {
      const q = SEQ[u.move] || SEQ[beast ? 'pounce' : 'slash'];
      if (k < BLOW) {
        const w = smooth(clamp(k / (BLOW * 0.8), 0, 1)); want = q.from; bend = -0.13 * w; low = (0.03 + (q.low || 0)) * w; lift = (q.float || 0) * w;
        if (q.leap && k > BLOW * 0.55) hop = q.leap * Math.sin(Math.PI * 0.5 * (k - BLOW * 0.55) / (BLOW * 0.45));
      } else if (k < HOLD) {
        const w = (k - BLOW) / (HOLD - BLOW); want = q.to; bend = 0.15 * (1 - w) + 0.03; hop = q.leap ? q.leap * Math.max(0, 1 - w * 5) : (q.rise || 0) * Math.sin(Math.PI * w); lift = q.float || 0; near = (want === 'chop' ? 0.34 : want === 'strike' ? 0.10 : 0) * Math.min(1, w * 9) * (1 - 0.5 * w); reach = 1 + ((q.reach || 1.12) - 1) * Math.max(0, 1 - w * 3.2);
      } else { const w = (k - HOLD) / (1 - HOLD); want = w < 0.55 ? (fighting ? 'guard' : q.from) : 'guard'; bend = -0.03 * (1 - w); lift = (q.float || 0) * (1 - w); }
      if (q.spin && k > 0.28 && k < 0.66) spin = Math.cos((k - 0.28) / 0.38 * Math.PI * 2);
    } else if (u && u.pose === 'hurt' && (k = u.poseT / (u.poseLen * 1.7)) < 1) {
      want = 'hurt'; bend = -0.17 * (1 - k); shake = (1 - k) ** 2; low = 0.03 * Math.sin(Math.PI * k);
    } else if (u && u.pose === 'parry' && (k = u.poseT / u.poseLen) < 1) {
      want = 'guard'; bend = -0.09 * (1 - k); low = 0.04 * (1 - k); shake = 0.5 * (1 - k) ** 2;
    } else if (u?.dodge > 0.05) { want = 'guard'; bend = -0.15 * u.dodge; hop = 0.10 * Math.sin(Math.PI * u.dodge); }
    else if (a.walk) { want = 'walk'; const t = clock * 0.0125; hop = Math.abs(Math.sin(t)) * 0.022; bend = 0.045 + Math.sin(t * 2) * 0.012; }
    else if (fighting) { want = beast ? (Math.sin(clock * 0.0011 + s.phase) > 0.2 ? 'ready' : 'idle') : 'guard'; low = 0.012 + 0.012 * Math.sin(clock * 0.0042 + s.phase); bend = 0.012 * Math.sin(clock * 0.0021 + s.phase); }
    else { low = 0.005 + 0.006 * Math.sin(clock * 0.0017 + s.phase); bend = 0.010 * Math.sin(clock * 0.0009 + s.phase * 2); }

    const got = pick(a.id, want);
    // 換姿勢：新姿勢立刻到位，舊姿勢化成淡墨殘影，出手那一下整個人被拉長
    if (s.pose && s.pose !== got) {
      s.ghosts.push({ pose: s.pose, x: a.x, t: 0, life: want === 'idle' || want === 'guard' ? 130 : 90, a: want === 'idle' || want === 'guard' ? 0.75 : 0.45, ink: false, hop: s.hop, sx: s.sx, sy: s.sy, bend: s.bend });
      if (want === 'strike' || want === 'chop' || want === 'cast') { s.sx = 1.20; s.sy = 0.93; s.bv += 1.6; } else if (want === 'hurt') { s.sx = 0.90; s.sy = 1.05; s.bv -= 2.2; } else if (want === 'down') { s.sx = 1.10; s.sy = 0.82; } else if (want === 'ready') { s.sx = 1.05; s.sy = 0.94; }
    }
    s.pose = got;
    const sec = dt / 1000, vx = s.lastX == null || dt <= 0 ? 0 : (a.x - s.lastX) / dt; s.lastX = a.x;
    s.bv += ((bend - s.bend) * 260 - s.bv * 19) * sec; s.bend = clamp(s.bend + s.bv * sec, -0.34, 0.34);                               // 彈簧：會過頭再回來
    const back = 1 - Math.exp(-dt / 75); s.sx += (1 - s.sx) * back; s.sy += (1 - s.sy) * back;
    s.drag += (clamp(-vx * dir * 0.16, -0.20, 0.20) - s.drag) * (1 - Math.exp(-dt / 90)); s.hop = hop + lift;
    // 高速位移留下墨影
    s.mark += dt; if (Math.abs(vx) > 0.35 && s.mark > 26) { s.mark = 0; s.ghosts.push({ pose: got, x: a.x, t: 0, life: 190, a: 0.34, ink: true, hop: s.hop, sx: s.sx, sy: s.sy, bend: s.bend }); }
    const figs = []; for (const g of s.ghosts) { g.t += dt; }
    s.ghosts = s.ghosts.filter((g) => g.t < g.life).slice(-6);
    const one = (o) => ({ id: a.id, dye: a.dye, size: a.size, dir, y: a.y, phase: s.phase, ...o });
    for (const g of s.ghosts) figs.push(one({ pose: g.pose, x: g.x, alpha: g.a * (1 - g.t / g.life) * alpha, hop: g.hop, sx: g.sx, sy: g.sy, bend: g.bend, drag: s.drag, ghost: g.ink, noShadow: true, order: a.order - 0.05 }));
    figs.push(one({ pose: got, x: a.x + near * a.size * dir + (shake ? Math.sin(clock * 0.09) * a.size * 0.022 * shake : 0), alpha, hop: s.hop, sx: s.sx * reach * (Math.abs(spin) < 0.12 ? 0.12 * Math.sign(spin || 1) : spin), sy: s.sy * (1 - low), bend: s.bend, drag: s.drag, flash: a.flash, gone, order: a.order, aura: a.aura && !(u?.falling > FALL.stagger) ? a.aura : null, rage: (u?.shown ?? 100) < 30 ? 1 : 0 }));
    return figs;
  }
  return { tick: (dt) => { clock += dt; }, pose, forget: (keep) => { for (const k of all.keys()) if (!keep.has(k)) all.delete(k); }, get clock() { return clock; } };
}
