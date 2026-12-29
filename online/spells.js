// 法術與飛劍的編排：把一招的時間軸換成「這一格要畫哪些原畫、放哪裡、多大、消散到幾成」。
// 只算畫面，不碰節奏與血量；不認得 Three.js，方便測試。位置單位是舞台像素，y 向下。
const HIT = 0.45;                                                 // HIT 與 battle.js 的結算時點相同
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, out = (t) => 1 - (1 - clamp(t)) ** 3, inn = (t) => clamp(t) ** 2.2;
const rnd = (s, i) => { const n = Math.sin(s * 37.1 + i * 91.7) * 43758.5; return n - Math.floor(n); };

// 九靈根各自的飛彈、爆發、浪捲、天降、纏縛與飛劍；沒有專屬圖樣的，用同類圖樣染色
const own = (el, x = {}) => ({ shot: `shot_${el}`, burst: `burst_${el}`, wave: 'wave_wind', sky: `shot_${el}`, bind: 'bind_rope', sword: 'sword_jade', ...x });
export const KIT = {
  fire: own('fire', { wave: 'wave_fire', sky: 'meteor', sword: 'sword_fire', own: ['wave', 'sky'] }), ice: own('ice', { sky: 'icicle', sword: 'sword_ice', own: ['sky'] }), thunder: own('thunder', { sky: 'bolt', sword: 'sword_storm', own: ['sky'] }),
  water: own('water', { wave: 'wave_water', rise: true, own: ['wave', 'sky'] }), wind: own('wind', { own: ['wave', 'sky'] }), wood: own('wood', { bind: 'bind_vine', own: ['bind', 'sky'] }), earth: own('earth', { rise: true, own: ['sky'] }),
  metal: own('metal', { sky: 'sword_gold', bind: 'bind_chain', sword: 'sword_gold', own: ['sky', 'bind'] }), dark: own('dark', { sky: 'claw_ghost', bind: 'bind_chain', own: ['sky', 'bind'] }), none: own('spirit', { own: ['sky', 'bind', 'wave'] }),
};
const SOLO = new Set(['paper', 'seal', 'chime', 'sky', 'beam', 'blades', 'orb', 'fan', 'gale', 'bind', 'rain', 'palm']);
export const wants = (c) => SOLO.has(c.cut) || !!c.e.swords;
// 近戰：兵器與拳腳劃過空中留下的筆觸。沒有靈根時用原畫本色，有靈根才染色
export const MELEE = new Set(['crescent', 'needle', 'cross', 'cleft', 'wide', 'lash', 'ram', 'quake', 'lance', 'fist', 'heel', 'claws', 'fangs']);
export const melee = (c) => MELEE.has(c.cut) && !c.e.swords;

export function createSpells({ lite = () => false } = {}) {
  let left = [];                                            // 命中之後自己散去的圖樣，不受這一招的長度限制
  const kit = (c) => KIT[c.e.el] || KIT.none, weight = (e) => (e.ally ? 0.72 : e.big ? 1.32 : 0.92);
  const paint = (c, part) => (kit(c).own?.includes(part) || (part === 'shot' || part === 'burst') ? null : c.color); // 要不要染色

  // 進行中的一招。P：{ from:[x,腳底], to:[x,腳底], size, dir, dx }
  function live(c, P) {
    const L = [], e = c.e, K = kit(c), S = P.size * weight(e), dir = P.dir, k = c.t / c.len, seed = c.seed || 0, [fx, fy] = [P.from[0] + (P.dx || 0), P.from[1]], [tx, ty] = P.to, cy = ty - P.size * 0.5, hx = fx + dir * P.size * 0.34, hy = fy - P.size * 0.62;
    const add = (art, x, y, h, o = {}) => { L.push({ art, x, y, h, rot: 0, a: 1, dis: 0, tint: null, glow: 0.5, flip: 1, seed: rnd(seed, L.length), ...o }); };
    const f = clamp(k / HIT), g = clamp((k - HIT) / (1 - HIT)), miss = e.result === 'dodge', gone = miss ? g : clamp(g * 5), charge = clamp((k + 0.26) / 0.26);
    const track = (s, lift) => [lerp(hx, tx, s), lerp(hy, cy, s) - Math.sin(s * Math.PI) * P.size * lift];
    const aim = (s, lift) => { const [a, b] = track(Math.max(0, s - 0.04), lift), [x, y] = track(Math.min(1, s + 0.04), lift); return Math.atan2(y - b, x - a) - (dir < 0 ? Math.PI : 0); };
    const beyond = miss ? dir * P.size * 0.9 * g : 0;        // 沒打中：從身旁穿過去
    // 腳下法陣：重招才有
    if (e.big && !lite()) { const r = P.size * 1.15, on = out(charge) * (1 - g ** 2); add('circle', fx, fy - 1, r * (0.55 + 0.45 * out(charge)), { rot: dir * (c.t / 900 + seed), squash: 0.26, a: on, dis: g * 0.8, tint: c.color, glow: 0.9, layer: 'back' }); }
    // 掌中聚氣
    if (!e.swords && !['seal', 'sky', 'chime', 'fan', 'palm'].includes(c.cut) && k < 0.12) add('orb', hx, hy, S * 0.30 * out(charge), { a: charge * clamp((0.12 - k) * 12), tint: c.color, rot: c.t / 120, glow: 1.1, wob: 1 });

    if (e.swords) volley(add, c, P, { k, f, g, cy, S: P.size, hx: fx, tx, ty });
    else if (c.cut === 'orb' && k > 0) {
      const s = f ** 1.4, [x, y] = track(s, 0.16); if (gone < 1) for (let i = lite() ? 0 : 2; i >= 0; i--) { const q = Math.max(0, s - i * 0.09), [u, v] = track(q, 0.16); add(K.shot, (i ? u : x) + beyond, i ? v : y, S * 0.50 * (0.7 + 0.3 * s) * (1 - i * 0.14), { rot: aim(q, 0.16), flip: dir, a: (1 - i * 0.34) * clamp(k * 14), dis: Math.max(gone, i * 0.26), glow: i ? 0.3 : 1, wob: 1 }); }
    } else if (c.cut === 'beam' && k > 0) {
      const s = out(f * 1.15), thin = 1 - out(g), len = Math.hypot(tx - hx, cy - hy) * s, a = Math.atan2(cy - hy, tx - hx), mid = [hx + Math.cos(a) * len / 2, hy + Math.sin(a) * len / 2], tip = [hx + Math.cos(a) * len + beyond, hy + Math.sin(a) * len]; // 光柱圖是直的：轉平後由掌心伸到對手
      add('pillar', ...mid, len * 1.08, { w: S * (0.24 * thin + 0.03), rot: a + Math.PI / 2, tint: c.color, a: 0.8, dis: 0.38 + g * 0.5, glow: 0.5, wob: 1 }); add('pillar', ...mid, len * 1.04, { w: S * (0.09 * thin + 0.02), rot: a + Math.PI / 2, tint: c.color, mix: 0.6, dis: g * 0.9, glow: 0.7, wob: 1 });
      if (gone < 1) add(K.shot, ...tip, S * 0.34, { rot: a - (dir < 0 ? Math.PI : 0), flip: dir, dis: gone, glow: 0.9, wob: 1 });
    } else if (c.cut === 'blades' && k > 0) {
      for (let i = 0; i < (lite() ? 2 : 4); i++) { const s = clamp((k - i * 0.055) / (HIT - 0.10)); if (s <= 0) continue; const past = clamp((k - i * 0.055 - HIT + 0.10) / 0.34), y = lerp(hy, cy + (i - 1.5) * P.size * 0.15, s) - Math.sin(s * Math.PI) * P.size * (0.26 - i * 0.16); if (past < 1) add('crescent', lerp(hx, tx, s) + dir * past * P.size * 0.5, y, S * 0.50, { w: S * 0.30, flip: -dir, rot: dir * (rnd(seed, i) - 0.5) * 0.9, tint: c.color, // 凸面朝前
        dis: past, glow: 0.9 }); }
    } else if ((c.cut === 'gale' || c.cut === 'fan') && k > -0.1) {
      if (c.cut === 'fan') add('fan', hx, hy - P.size * 0.05, P.size * 0.46, { flip: dir, rot: dir * lerp(-1.1, 0.7, out((k + 0.1) / 0.4)), a: clamp((k + 0.1) * 10) * (1 - g), glow: 0.3, pivot: 0.35 });
      if (k > 0.02) { // 浪頭在結算那一刻拍到對手身上，浪身拖在後面
        const s = clamp(k / HIT) ** 0.8 + (k > HIT ? out(g) * 0.12 : 0), head = lerp(hx + dir * P.size * 0.45, tx + dir * P.size * 0.36, s), n = lite() || e.ally ? 1 : 2, W = S * lerp(0.95, 1.75, clamp(s));
        for (let i = n - 1; i >= 0; i--) { const w = W * (1 - i * 0.22); add(K.wave, head - dir * (w * 0.5 + i * P.size * 0.18), ty - P.size * (0.36 + i * 0.22), w * 0.46, { w, flip: dir, tint: paint(c, 'wave'), a: clamp(k * 9), dis: clamp(clamp((k - 0.52) / 0.48) * 0.95 + i * 0.14), glow: 0.4, wob: 1, layer: i ? 'back' : 'front' }); }
      }
    } else if (c.cut === 'paper') {
      for (let i = 0; i < 3; i++) { const s = out((k - i * 0.05 + 0.08) / (HIT - 0.02)); if (k - i * 0.05 < -0.08) continue; const x = lerp(hx, tx + (i - 1) * P.size * 0.26, s), y = lerp(hy, cy + [0.04, -0.20, 0.12][i] * P.size, s) - Math.sin(s * Math.PI) * P.size * (0.22 + i * 0.12); if (k < HIT + 0.05) add('talisman', x + (miss ? beyond : 0), y, S * 0.36, { rot: s < 1 ? Math.sin(k * 24 + i * 2) * 0.35 + dir * 0.35 : (i - 1) * 0.16, glow: 0.45 }); }
    } else if (c.cut === 'seal' && k > -0.2) {
      const s = inn((k + 0.06) / (HIT + 0.06)), H = S * 0.70; if (k < HIT) { add('circle', tx, ty - 1, P.size * lerp(1.3, 0.9, s), { squash: 0.26, a: 0.75 * charge, rot: c.t / 700, tint: c.color, glow: 0.7, layer: 'back' }); add('seal', tx, lerp(ty - P.size * 1.75, ty - H * 0.46, s), H * lerp(0.75, 1, charge), { a: charge, tint: e.el ? c.color : null, mix: 0.45, glow: 0.35 }); }
    } else if (c.cut === 'chime') {
      const swing = Math.sin(c.t / 34) * 0.22 * (1 - g); add('bell', hx - dir * P.size * 0.06, hy - P.size * 0.34, S * 0.52 * out(charge * 1.4), { rot: swing, a: 1 - g ** 2, dis: g * 0.8, glow: 0.45 });
      for (let i = 0; i < 3; i++) { const s = (k - i * 0.10) / HIT; if (s > 0 && s < 1.3) add('arcs', lerp(hx + dir * P.size * 0.1, tx, Math.min(1.1, s)), lerp(hy - P.size * 0.24, cy, clamp(s)), S * (0.34 + s * 0.42), { flip: dir, rot: Math.atan2(cy - hy, Math.abs(tx - hx)) * dir, a: clamp(s * 6) * (1 - i * 0.18), dis: clamp((s - 0.85) / 0.45), tint: e.el ? c.color : null, glow: 0.7 }); }
    } else if (c.cut === 'sky') sky(add, c, P, { K, k, g, S, tx, ty, cy, charge });
    else if (c.cut === 'bind' && k > 0) {
      const s = out(f); if (c.arm === 'whip') { const span = Math.abs(tx - hx) + P.size * 0.2; add('whip', hx + dir * span / 2, cy - P.size * 0.12, 0, { w: span, h: S * 0.36, flip: dir, wipe: [s, clamp((k - HIT) / 0.3), 0], tint: e.el ? c.color : null }); } // 鞭子自己捲過去
      else if (k < HIT) { for (let i = 0; i < 4; i++) { const q = s - i * 0.10; if (q > 0) { const [x, y] = track(q, 0.10 * Math.sin(i * 2 + k * 9)); add('orb', x, y, S * (0.22 - i * 0.03), { tint: c.color, a: 0.9 - i * 0.2, rot: k * 12, glow: 0.8, wob: 1 }); } } }
    } else if (c.cut === 'palm' && k > -0.1) {
      const s = out((k + 0.1) / (HIT + 0.1)), h = S * lerp(0.35, 0.86, s), dye = e.el && e.el !== 'metal' ? c.color : null; // 掌印本來就是金色
      add('palm', lerp(fx + dir * P.size * 0.42, tx, s) + beyond, lerp(hy, cy, s), h, { flip: dir, a: clamp((k + 0.1) * 9), dis: miss ? g : clamp(g * 1.2), tint: dye, glow: 0.9 });
      if (!lite() && s < 1) add('palm', lerp(fx + dir * P.size * 0.42, tx, Math.max(0, s - 0.14)), lerp(hy, cy, s), h * 0.86, { flip: dir, a: 0.4, dis: 0.35, tint: dye, glow: 0.3 });
    }
    return L;
  }

  // 近戰的一招。筆觸在出手那一刻現出（頭快、尾慢），命中後從尾端乾掉
  function strike(c, P) {
    const L = [], e = c.e, S = P.size * (e.ally ? 0.78 : e.big ? 1.22 : 1), dir = P.dir, k = c.t / c.len, seed = c.seed || 0, [tx, ty] = P.to, cy = ty - P.size * 0.5, fx = P.from[0] + (P.dx || 0), dye = e.el ? c.color : null, tilt = (rnd(seed, 3) - 0.5) * 0.3, heavy = c.arm === 'blade' || c.arm === 'staff';
    const add = (art, x, y, h, o = {}) => { L.push({ art, x, y, h, rot: 0, a: 1, dis: 0, tint: dye, mix: 0.72, glow: 0.55, flip: dir, seed: rnd(seed, L.length + 2), ...o }); };
    const sw = (from, d = 0) => { const q = k - d; return [out((q - from) / (HIT - from - 0.02)), clamp((q - 0.40) / 0.50) ** 0.8]; }, seen = (w) => w[0] > 0.02 && w[1] < 1, end = clamp((k - 0.55) / 0.45), past = e.result === 'dodge' ? dir * P.size * 0.25 * clamp((k - HIT) / 0.5) : 0;
    const arc = (art, o = {}) => { const w = sw(o.from ?? 0.16, o.late || 0); if (seen(w)) add(art, tx - dir * P.size * (o.back ?? 0.26) + past, cy + P.size * (o.y || 0), S * (o.h || 1.15) * (0.9 + 0.1 * w[0]), { rot: dir * (o.rot || 0), wipe: [w[0], w[1], 1], flop: o.up, dis: end * 0.7, ...o.more }); };
    const line = (art, len, o = {}) => { const w = sw(o.from ?? 0.20, o.late || 0), x1 = tx + dir * P.size * (o.over ?? 0.30) + past, a = dir * (o.rot || 0); if (seen(w)) add(art, x1 - dir * Math.cos(a) * S * len / 2, cy + P.size * (o.y || 0) - dir * Math.sin(a) * S * len / 2, 0, { w: S * len, h: S * (o.fat || 0.2), rot: a, wipe: [w[0], w[1], 0], dis: end * 0.7, ...o.more }); };
    const up = c.move === 'rise' || c.move === 'drag' || c.move === 'uppercut', edge = c.arm === 'blade' ? 'cleave' : 'slash';
    switch (c.cut) {
      case 'crescent': arc(edge, { rot: tilt + (up ? -0.25 : 0.2), up, h: edge === 'cleave' ? 1.2 : 1.15 }); if (e.big && !lite()) { arc(edge, { rot: tilt - 0.5, up: !up, late: 0.10, h: 1.35 }); const q = clamp((k - HIT) / 0.5); if (q > 0 && q < 1) add(edge, tx + dir * P.size * (0.05 + out(q) * 0.8), cy, S * 0.95, { dis: q, a: 0.9, rot: dir * 0.1 }); } break; // 重招：反手再一刀，劍氣透體而出
      case 'cross': arc(edge, { rot: 0.62 + tilt }); arc(edge, { rot: -0.62 + tilt, up: true, late: 0.10 }); if (e.big && !lite()) arc(edge, { rot: tilt, late: 0.18, h: 1.4 }); break;
      case 'cleft': arc('cleave', { rot: -0.18, h: e.big ? 1.32 : 1.2, y: -0.06, back: 0.20, from: 0.20 }); break;
      case 'wide': { const w = sw(0.14); if (seen(w)) add('sweep', tx - dir * P.size * 0.18 + past, cy + P.size * 0.06, 0, { w: S * 1.55, h: S * 0.62, rot: dir * (-0.10 + tilt * 0.4), wipe: [w[0], w[1], 0], dis: end * 0.7 }); if (e.big && !lite()) { const v = sw(0.14, 0.12); if (seen(v)) add('sweep', tx - dir * P.size * 0.10, cy - P.size * 0.18, 0, { w: S * 1.7, h: S * 0.55, rot: dir * 0.22, flip: -dir, wipe: [v[0], v[1], 0], dis: end * 0.7 }); } break; }
      case 'needle': line('stab', 1.55, { fat: 0.24, rot: tilt * 0.4 }); if (e.big && !lite()) { line('stab', 1.4, { fat: 0.20, rot: 0.14, y: 0.12, late: 0.07 }); line('stab', 1.4, { fat: 0.20, rot: -0.14, y: -0.14, late: 0.13 }); } break;
      case 'lance': line('lunge', 1.85, { fat: 0.30, over: 0.42 }); if (e.big && !lite()) { line('lunge', 1.6, { fat: 0.24, rot: 0.13, y: 0.14, over: 0.36, late: 0.08 }); line('lunge', 1.6, { fat: 0.24, rot: -0.13, y: -0.16, over: 0.36, late: 0.14 }); } break;
      case 'lash': { const x0 = fx + dir * P.size * 0.30, span = Math.abs(tx - x0) + P.size * 0.22, w = sw(0.12); if (seen(w)) add('whip', x0 + dir * span / 2, cy - P.size * 0.10, 0, { w: span, h: S * 0.42 * (1 - 0.35 * w[0]), rot: dir * 0.05, wipe: [w[0], w[1], 0], dis: end * 0.7 }); break; }
      case 'ram': { const w = sw(0.16); if (seen(w)) { add('sweep', tx - dir * P.size * 0.30 + past, cy + P.size * 0.10, 0, { w: S * 1.35, h: S * 0.50, rot: dir * -0.16, wipe: [w[0], w[1], 0], dis: end * 0.7 }); } line('club', 0.95, { fat: 0.30, over: 0.06, y: -0.04 }); break; }
      case 'quake': { const w = sw(0.18), H = S * (e.big ? 1.7 : 1.35); if (seen(w)) add('club', tx - dir * P.size * 0.06, ty - H * 0.5, 0, { w: H, h: S * 0.34, flip: 1, rot: Math.PI / 2 + dir * 0.10, wipe: [w[0], w[1], 0], dis: end * 0.7 }); break; } // 自上而下砸到地面
      case 'fist': { const n = e.big && !lite() ? 3 : 1; for (let i = 0; i < n; i++) { const go = 0.08 + i * 0.12, reach = (HIT - 0.08) * (n > 1 ? 0.74 : 1), s = clamp((k - go) / reach), g = clamp((k - go - reach) / 0.14); // 連環三拳：一拳散了下一拳才到
        if (s <= 0 || g >= 1) continue; const o = [0.04, -0.20, 0.16][i]; add('fist', lerp(fx + dir * P.size * 0.28, tx - dir * P.size * 0.10, s ** 1.5) + past * 2, cy + P.size * (o - 0.02) - (up ? P.size * 0.16 * (s - 0.6) : 0), S * (e.big ? 0.44 : 0.38) * (0.65 + 0.35 * s), { rot: up ? dir * -0.5 : 0, a: clamp(s * 5) * 0.92, dis: g, glow: 0.8 }); } break; } // 拳罡離手，撞上對方才散
      case 'heel': arc('kick', { h: 1.0, back: 0.30, y: 0.06, rot: -0.1 + tilt, more: {} }); if (e.big && !lite()) arc('kick', { h: 1.25, back: 0.18, rot: -0.7, late: 0.12 }); break;
      case 'claws': { const w = sw(0.24); if (seen(w)) add('claw', tx - dir * P.size * 0.02 + past, cy - P.size * 0.02, S * 0.86, { rot: dir * tilt, wipe: [w[0], w[1], 1], dis: end * 0.6 }); if (e.big && !lite()) { const v = sw(0.24, 0.12); if (seen(v)) add('claw', tx, cy, S * 0.95, { flip: -dir, wipe: [v[0], v[1], 1], dis: end * 0.6 }); } break; }
      case 'fangs': { const shut = inn((k - 0.10) / (HIT - 0.10)), g = clamp((k - HIT) / 0.45), gap = S * lerp(0.20, -0.12, shut), H = S * 0.80; if (k > 0.04 && g < 1) for (const [half, q] of [['back', -1], ['front', 1]]) add('fangs', tx, cy + q * gap, H, { half, layer: 'front', a: clamp((k - 0.04) * 9), dis: g, tint: null, glow: 0.2 }); break; }
      default:
    }
    // 起步的揚塵
    if (P.dx && Math.abs(P.dx) > P.size * 0.3 && !c.puffed && k > 0 && !lite()) { c.puffed = true; left.push({ t: 0, life: 420, art: 'puff', x: P.from[0] + P.dx * 0.25, y: P.from[1] + 3, h: P.size * 0.24, foot: 1, rot: 0, flip: -dir, tint: null, glow: 0, from: 0.5, to: 1.15, seed: rnd(seed, 8), a: 0.8, layer: 'back' }); }
    if (heavy) for (const q of L) q.glow *= 0.7; return L;
  }

  // 天降：雷劈、隕火、冰稜、鬼手、金劍，其餘是各靈根的飛彈如流星落下
  function sky(add, c, P, { K, k, g, S, tx, ty, charge }) {
    const e = c.e, art = K.sky, big = P.size * (e.big ? 1.9 : 1.5), tint = K.own?.includes('sky') ? null : c.color, n = lite() || e.ally ? 1 : e.big ? 5 : 3;
    add('circle', tx, ty - P.size * (e.big ? 1.72 : 1.5), P.size * 1.1 * out(charge), { squash: 0.24, a: charge * (1 - g), dis: g, rot: c.t / 500, tint: c.color, glow: 0.9, layer: 'back' });
    for (let i = 0; i < n; i++) {
      const j = (i * 2) % n, x = tx + (j - (n - 1) / 2) * P.size * 0.27 + (rnd(c.seed, i) - 0.5) * P.size * 0.1, main = j === (n - 1) / 2, wait = main ? 0 : 0.05 + i * 0.045, h = big * (main ? 1 : 0.68 + rnd(c.seed, i + 9) * 0.14), back = !main && i % 2 ? 'back' : 'front';
      if (art === 'bolt') { const q = (k - HIT + 0.12 - wait) / 0.5; if (q > 0 && q < 1) add(art, x, ty - h * 0.5, h, { flip: i % 2 ? -1 : 1, a: q < 0.12 || q > 0.2 ? 1 : 0.35, dis: clamp((q - 0.3) / 0.7), glow: 1.5, layer: back }); continue; } // 一閃、暗、再亮
      if (main) { const q = clamp((k - 0.06) / (HIT - 0.06)), z = clamp((k - HIT) / 0.45); if (q > 0 && z < 1) add('pillar', x, ty - h * (1 - q * 0.5), h * q, { w: P.size * 0.26 * (1 - z * 0.6), tint: c.color, a: 0.6, dis: 0.30 + z * 0.7, glow: 0.5, wob: 1, layer: 'back' }); } // 落點先亮起一道細光
      const s = inn((k - wait + 0.02) / HIT), z = clamp((k - HIT - wait) / 0.42), down = /^(shot|sword)/.test(art); if (k - wait < -0.02 || z >= 1) continue; // 其餘是有形的東西：落下、插地、散去
      const H = down ? big * (art[1] === 'w' ? 0.17 : 0.22) : h * (art === 'claw_ghost' ? 0.62 : 0.74), half = down ? big * (art[1] === 'w' ? 0.45 : 0.24) : H * 0.46; add(art, x - P.dir * (1 - s) * P.size * 0.35, lerp(ty - P.size * 2.0, ty - half, s), H * (main ? 1 : 0.8), { rot: down ? Math.PI / 2 : P.dir * -0.12 * (1 - s), tint, dis: z, glow: 0.6, layer: back });
    }
  }

  // 御劍：身後升起成扇 → 依序射出 → 穿過對手化墨；重招另有一口巨劍自天而落
  function volley(add, c, P, { k, cy, S, hx, tx, ty }) {
    const e = c.e, art = kit(c).sword, n = clamp(Math.round(e.swords), 2, lite() ? 6 : 12), dir = P.dir, rise = out((k + 0.26) / 0.24), len = S * (n <= 3 ? 0.98 : n <= 7 ? 0.76 : 0.64), ox = hx - dir * S * 0.06, oy = cy + S * 0.02, span = Math.min(1.2, n * 0.22), flight = HIT - 0.25;
    const sword = (x, y, rot, o) => add(art, x, y, len * 0.20, { w: len, rot, glow: 0.8, ...o }), wake = (x, y, rot, L, a) => add('pillar', x - Math.cos(rot) * L * 0.42, y - Math.sin(rot) * L * 0.42, L, { w: S * 0.075, rot: rot - Math.PI / 2, tint: e.el ? c.color : '#5fc79a', a, dis: 0.42, glow: 0.3, wob: 1 }); // 劍尾拖出的劍氣
    for (let i = 0; i < n; i++) {
      const q = n > 1 ? i / (n - 1) : 0.5, sp = lerp(2.3 + span, 2.3 - span, q), far = i % 2 && n > 6 ? 0.72 : 1, x0 = ox + dir * Math.cos(sp) * S * 0.86 * far, y0 = oy - Math.sin(sp) * S * 0.70 * far, face = Math.atan2(y0 - oy, x0 - ox), f = (k - 0.05 - q * 0.2) / flight, x1 = tx - dir * S * 0.02, y1 = cy + (((i * 5) % 7) - 3) * S * 0.06;
      if (f <= 0) { sword(lerp(ox, x0, rise), lerp(oy + S * 0.3, y0, rise) + Math.sin(c.t / 90 + i) * 2, face, { a: clamp(rise * 1.6), dis: 1 - clamp(rise * 1.4), layer: 'back' }); continue; }
      const mx = lerp(x0, x1, 0.3), my = Math.min(y0, y1) - S * 0.24, pos = (s) => [(1 - s) ** 2 * x0 + 2 * s * (1 - s) * mx + s * s * x1, (1 - s) ** 2 * y0 + 2 * s * (1 - s) * my + s * s * y1], turn = (s) => { const [a, b] = pos(Math.max(0, s - 0.05)), [x, y] = pos(Math.min(1, s + 0.01)); return Math.atan2(y - b, x - a); };
      if (f < 1) { const s = f * f; for (let j = lite() || n > 9 ? 1 : 2; j >= 0; j--) { const u = Math.max(0, s - j * 0.11), [x, y] = pos(u); if (!j && s > 0.05 && !lite()) wake(x, y, turn(u), len * (0.7 + s), 0.7); sword(x, y, s < 0.06 ? face : turn(u), { a: 1 - j * 0.36, dis: j * 0.28, glow: j ? 0.35 : 1 }); } continue; }
      const z = clamp((k - 0.05 - q * 0.2 - flight) / 0.34), a = turn(1); if (z < 1) sword(x1 + Math.cos(a) * S * 0.8 * out(z), y1 + Math.sin(a) * S * 0.5 * out(z), a, { dis: z, a: 1 - z * 0.4, glow: 0.7 });
    }
    if (e.big && n >= 5) { const s = inn((k - 0.12) / (HIT - 0.12)), z = clamp((k - HIT - 0.1) / 0.45), L = S * 1.7; if (k > 0.12 && z < 1) add(art, tx, lerp(ty - S * 2.7, ty - L * 0.47, s), L * 0.17, { w: L, rot: Math.PI / 2, dis: z, glow: 1.3 }); }
  }

  // 命中的那一刻：屬性爆發，與留在原地慢慢散去的東西
  function land(c, P) {
    const e = c.e, K = kit(c), S = P.size * weight(e), [tx, ty] = P.to, cy = ty - P.size * 0.5, seed = c.seed || 0, stay = (o) => left.push({ t: 0, life: 460, rot: 0, tint: null, glow: 1, flip: 1, from: 0.55, to: 1, seed: rnd(seed, left.length), ...o });
    if (e.result === 'dodge') return; const parry = e.result === 'parry', spell = wants(c), named = spell || !!e.el, hand = melee(c), hx = tx - P.dir * P.size * 0.10;
    if (hand) {                                             // 近戰：命中是墨星迸裂，架住是金屑；重手在地上揚塵
      if (parry) { stay({ art: 'clash', x: tx - P.dir * P.size * 0.26, y: cy - P.size * 0.06, h: S * 0.62, rot: seed, from: 0.35, to: 1.05, life: 320 }); return; }
      const edged = /crescent|cross|cleft|wide|needle|claws|fangs|lash/.test(c.cut), hy = cy + (rnd(seed, 6) - 0.5) * P.size * 0.18, strong = e.big || e.crit; // 刀劍爪牙：潑墨為主；拳棍：迸裂為主
      if (edged) stay({ art: 'burst_ink', x: hx + P.dir * P.size * 0.12, y: hy, h: S * (strong ? 0.80 : 0.44), rot: rnd(seed, 7) * 6, from: 0.35, to: 1.1, life: strong ? 420 : 260, glow: 0, a: 0.85, layer: strong ? 'back' : 'front' }); // 重招的墨潑在人後，不擋人
      stay({ art: 'impact', x: hx, y: hy, h: S * (edged ? 0.26 : 0.42) * (strong ? 1.35 : 1), rot: rnd(seed, 9) * 6, from: 0.5, to: 1.0, life: strong ? 300 : 210, glow: 0.7 });
      if (e.big || c.cut === 'quake' || c.cut === 'heel' || c.cut === 'cleft') stay({ art: 'puff', x: tx + P.dir * P.size * 0.10, y: ty + 4, h: P.size * (e.big ? 0.40 : 0.28), foot: 1, flip: -P.dir, from: 0.5, to: 1.25, life: 620, glow: 0, layer: 'back' });
      if (e.big && !edged && !lite()) stay({ art: 'burst_ink', x: tx, y: cy, h: P.size * 1.05, rot: seed, from: 0.5, to: 1.1, life: 520, glow: 0, layer: 'back' });
    }
    if (parry) { if (spell) stay({ art: 'arcs', x: tx - P.dir * P.size * 0.24, y: cy, h: S * 0.6, flip: -P.dir, tint: '#ffe6a6', life: 300 }); return; }
    if ((c.cut === 'quake' || c.cut === 'seal') && e.el !== 'earth') stay({ art: 'burst_earth', x: tx, y: ty + P.size * 0.04, h: S * 0.46, w: S * 1.05, foot: 1, life: 560, glow: 0.2 }); // 砸地：碎石貼地迸開
    if (c.cut === 'seal') stay({ art: 'seal', x: tx, y: ty, h: S * 0.70, foot: 1, from: 1, to: 1, hold: 0.30, life: 640, tint: e.el ? c.color : null, mix: 0.45, glow: 0.35 });
    if (c.cut === 'paper') for (let i = 0; i < 3; i++) stay({ art: 'talisman', x: tx + (i - 1) * P.size * 0.26, y: cy + [0.04, -0.20, 0.12][i] * P.size, h: S * 0.36, rot: (i - 1) * 0.16, from: 1, to: 1.06, hold: 0.1, life: 420, glow: 1.2 });
    if (c.cut === 'bind') for (let i = 0; i < (lite() ? 1 : 3); i++) for (const layer of ['back', 'front']) stay({ art: K.bind, x: tx, y: ty - P.size * (0.24 + i * 0.20), w: P.size * (0.80 - i * 0.06) * (e.big ? 1.15 : 1), squash: 0.30, from: 1.5, to: 0.9, hold: 0.55, life: 820 - i * 60, half: layer, layer, tint: paint(c, 'bind'), glow: 0.6, seed: rnd(seed, i) });
    if (!named) return;
    const h = P.size * (e.big ? 1.12 : e.ally ? 0.55 : 0.80) * (spell ? 1 : 0.72), on = K.rise ? { y: ty + P.size * 0.03, foot: 1 } : { y: cy };
    const jade = e.swords && !e.el; // 本命飛劍的青竹劍光
    if (c.cut === 'chime') stay({ art: 'burst_sound', x: tx, y: cy, h: h * 0.9, from: 0.3, to: 1.2, life: 480, tint: e.el ? c.color : null });
    if (!(c.cut === 'bind' && !e.big)) stay({ art: K.burst, x: tx, h: jade ? h * 0.8 : h, ...on, tint: jade ? '#6fd9a8' : null, rot: K.rise ? 0 : (rnd(seed, 5) - 0.5) * 0.7, flip: seed > 3 ? -1 : 1, life: e.big ? 720 : 460, hold: 0.12, wob: 1, glow: { earth: 0.1, wood: 0.45, water: 0.45 }[e.el] ?? 1, // 土石不發光
      spin: K.rise ? 0 : 0.25 });
    if (e.big && !lite() && !hand) { stay({ art: 'burst_ink', x: tx, y: cy, h: h * 1.25, rot: seed, from: 0.6, to: 1.15, life: 620, glow: 0, layer: 'back' }); stay({ art: 'circle', x: tx, y: ty - 1, h: P.size * 1.7, squash: 0.26, from: 0.4, to: 1.25, life: 560, tint: c.color, glow: 1, layer: 'back' }); }
  }

  return {
    live: (c, P) => (melee(c) ? strike(c, P) : live(c, P)), land,
    // 倒地、落地的揚塵
    puff(x, y, size) { left.push({ t: 0, life: 620, art: 'puff', x, y: y + 4, h: size * 0.36, foot: 1, rot: 0, flip: 1, tint: null, glow: 0, from: 0.5, to: 1.3, seed: rnd(x, 1), layer: 'front' }); },
     get busy() { return left.length > 0; }, clear() { left = []; },
    // 推進殘留的圖樣，回傳這一格要畫的清單
    linger(dt) {
      left = left.filter((q) => (q.t += dt) < q.life).slice(-40);
      return left.map((q) => { const t = q.t / q.life, s = lerp(q.from, q.to, out(t * 1.7)), hold = q.hold || 0, z = clamp((t - hold) / (1 - hold)); return { ...q, h: (q.h || 0) * s, w: q.w ? q.w * s : undefined, rot: q.rot + (q.spin || 0) * t, a: (q.a ?? 1) * (1 - z ** 4), dis: z ** 1.25, glow: q.glow * (1 - z), t: undefined }; });
    },
  };
}
