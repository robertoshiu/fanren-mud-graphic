// 戰鬥演出：把 combat 事件排成時間軸。只負責表現，血量一律以引擎送來的值為準。
//  - 不延後引擎、不擋輸入；落後超過 2 秒直接跳到最新狀態。
import { clamp, ease, lerp } from './util.js';
import { ELEMENTS, GOLD } from './palette.js';
import { heightOf, POSES, poseMix, HEIGHT, RANK_SCALE } from './figures.js';
import { GUARD, handAt, isHuman, MOVES, moveOf, poseAt, TONE } from './moves.js';
import { drawCut, drawTrail, sparkOf } from './effects.js';
import { LOOK_HEIGHT } from './looks.js';

export const MAX_LAG = 2000;
const HIT_MS = 340;
const BIG_MS = 760;
const ALLY_MS = 230;
// 動作本身比節拍長：下一招可以在收勢時接上，節奏不變而看得清楚蓄勢與出手
const SHOW = { hit: 600, big: 980, ally: 660 };
const TRAIL_MS = 150;
const STEPS = 16; // 一招分成幾格身形

export function createBattle({ settings, sparks }) {
  const S = {
    on: false, fightId: null, seq: -1, foes: [], units: new Map(),
    queue: [], lag: 0, now: 0, floats: [], cuts: [], banner: null, shakeT: 0, stop: 0, shapeOf: null, focus: null, ending: 0, onEnd: null, onUpdate: null, onAct: null, onSound: null, cutSkin: null, onLand: null, fallMs: 620, endMs: 700, overhead: false, hold: 0,
  };
  const unit = (ref) => {
    let u = S.units.get(ref);
    if (!u) S.units.set(ref, (u = { ref, hp: 100, shown: 100, pose: 'idle', poseT: 1e9, poseLen: 1, off: 0, offFrom: 0, flash: 0, down: 0, enter: 0, phase: S.units.size * 1.7, arm: null, count: 0, trail: [] }));
    return u;
  };
  // 協戰出招彼此重疊：每人只佔一小段時間，不拖慢節奏
  const duration = (e) => (e.t === 'attack' ? (e.ally ? ALLY_MS : e.big ? BIG_MS : HIT_MS) : e.t === 'down' ? 420 : e.t === 'guard' ? 120 : e.t === 'ability' ? 520 : 0);

  // 直接套用事件的結果，不播動畫（追趕進度時用）
  function settle(e) {
    if (e.left != null) unit(e.t === 'ability' ? e.from : e.to).hp = e.left;
    if (e.t === 'down' && e.dead) unit(e.to).down = 1;
  }

  function play(e, x) {
    const to = unit(e.to || 'me');
    if (e.t === 'attack') {
      const from = unit(e.from);
      const len = e.ally ? SHOW.ally : e.big ? SHOW.big : SHOW.hit;
      const shape = S.shapeOf?.(e.from) || 'human';
      const m = moveOf(e, shape, from.count++);
      const reach = MOVES[m.move].reach;
      const color = ELEMENTS[e.el] || (S.foes.some((f) => f.ref === e.from && f.hostile !== false) ? '#ffa184' : TONE[m.arm] || '#eef4f7');
      if (e.from === 'me' && e.to !== 'me') S.focus = e.to;
      from.base = from.poseT < from.poseLen ? S.stance(e.from).pose : null; // 還沒收勢就接招：從目前的姿態接過去
      if (m.arm) from.arm = m.arm;
      from.trail.length = 0;
      if (e.ally) {
        S.onAct?.(e.from); // 站不下時輪到他上場
        if (e.skill) S.floats.push({ ref: e.from, text: e.skill, t: 0, color: ELEMENTS[e.el] || '#f0dca8', size: 13, centre: true });
      }
      // 前衝到剛好打得到的距離；術法與御劍（reach 為 0）留在原地
      const gap = x(e.to) - x(e.from);
      Object.assign(from, { pose: 'attack', move: m.move, poseT: 0, poseLen: len * 0.8, color, lunge: reach ? Math.sign(gap) * Math.max(0, Math.abs(gap) - (reach / 100) * S.size) : 0 });
      S.onSound?.('swing', { arm: m.arm, el: e.el, big: e.big, beast: !isHuman(shape), ally: e.ally });
      S.cuts.push({ e, cut: m.cut, move: m.move, arm: m.arm, t: -len * 0.26, len: len * 0.5, color, seed: Math.random() * 6 }); // 純裝飾，不影響遊戲
      if (e.big && e.skill) S.banner = { text: e.skill, t: 0, len: 900, color: ELEMENTS[e.el] || GOLD };
    } else if (e.t === 'guard') {
      S.floats.push({ ref: e.to, text: `護 ${e.dmg}`, t: 0, color: '#c9b8f0', size: 14, dy: -0.25 });
      const g = S.guards?.(e.from);
      if (g) S.onAct?.(g);
      if (g) Object.assign(unit(g), { pose: 'parry', poseT: 0, poseLen: 460, lunge: (x(e.to) - x(g)) * 1.2 });
    } else if (e.t === 'awe') {
      S.floats.push({ ref: e.to, text: e.skill || '失神', t: 0, color: '#ffe08a', size: 15, dy: -0.2 });
    } else if (e.t === 'ability') {
      settle(e);
      S.onSound?.('beast', { big: true });
      S.banner = { text: e.skill, t: 0, len: 760, color: '#ff9a7a' };
    } else if (e.t === 'down') {
      S.onSound?.('down', {});
      Object.assign(to, { pose: 'hurt', poseT: 0, poseLen: 500, falling: 0.001, dead: e.dead });
    }
  }

  let posed = null; // 兩次 step 之間姿態不變：每格每人只算一次
  // 同伴接連命中：數字錯開，不疊成一團
  let hits = 0;
  const spread = () => { const i = hits++ % 4; return { dx: [0.34, -0.5, 0.62, -0.24][i], dy: [0.16, 0.02, -0.12, -0.26][i] }; };

  // 刀光抵達時的結果
  function land(c, x, y, size) {
    const { e } = c;
    const to = unit(e.to);
    const [tx, ty] = [x(e.to), y(e.to)];
    const dir = Math.sign(tx - x(e.from)) || 1;
    const inked = S.onLand?.(c, tx, ty, size, dir); // 線上版：命中的特效交給原畫層
    S.onSound?.(e.result === 'hit' ? 'hit' : e.result === 'parry' ? 'parry' : 'dodge', { big: e.big || e.crit, ally: e.ally });
    if (e.result === 'hit') {
      to.hp = e.left;
      Object.assign(to, { pose: 'hurt', poseT: 0, poseLen: 260, flash: settings.flash ? 1 : 0, knock: dir * (e.big ? 16 : 8) });
      S.floats.push({ ref: e.to, text: `${e.n > 1 ? `×${e.n} ` : ''}${e.dmg}`, t: 0, color: e.to === 'me' ? '#ff8a78' : e.big || e.crit ? GOLD : '#f4f1e6', size: e.big || e.crit ? 23 : 16, ...(e.ally ? spread() : { dy: 0 }) });
      // 金屑先灑，屬性火花疊在上面
      if (!inked && (e.to !== 'me' || e.big)) sparks.burst(tx, ty - size * 0.5, '#ffe9b8', e.big ? 16 : 6, { dir, shape: 'dot', speed: 150 });
      // 屬性火花圖形較大：少放幾枚、少往前衝，免得糊成一團或蓋住傷害數字
      const shaped = e.el && sparkOf(e.el) !== 'dot';
      if (!inked) sparks.burst(tx - (shaped ? dir * size * 0.12 : 0), ty - size * 0.55, c.color, e.big ? (shaped ? 24 : 34) : shaped ? 9 : 12, { dir: shaped ? dir * 0.2 : dir, shape: sparkOf(e.el), speed: e.big ? 220 : 130 });
      if (e.big && settings.shake) S.shakeT = 260;
      if (e.big || (MOVES[c.move]?.heavy && !e.ally)) S.stop = e.big ? 80 : 45; // 打中的一瞬略頓，重招才有份量
    } else {
      const parry = e.result === 'parry';
      S.floats.push({ ref: e.to, text: parry ? '架' : '閃', t: 0, color: parry ? '#ffe6a6' : '#bfe6f5', size: 16, dy: 0 });
      if (parry) Object.assign(to, to.pose === 'attack' && to.poseT < to.poseLen ? {} : { pose: 'parry', poseT: 0, poseLen: 320, lunge: 0 });
      if (!parry) Object.assign(to, { dodge: 1 });
      else if (!inked) sparks.burst(tx - dir * size * 0.2, ty - size * 0.6, '#ffe6a6', 14, { speed: 170 });
    }
  }

  return Object.assign(S, {
    // 收到一則 combat
    push(d) {
      posed = null;
      if (d.fightId !== S.fightId) { S.fightId = d.fightId; S.units.clear(); S.queue.length = 0; S.floats.length = 0; S.cuts.length = 0; S.seq = -1; S.foes = []; S.lag = 0; S.focus = null; S.stop = 0; S.hold = 0; S.banner = null; }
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
      posed = null;
      if (!S.on) return;
      Object.assign(S, { size, x, y });
      if (S.hold > 0) { S.hold -= dt; return; } // 首領登場中：動作先按住
      const speed = 1 + clamp(S.queue.length / 4, 0, 1.6); // 積壓越多播越快
      const s = dt * speed * (S.stop > 0 && !S.queue.length ? 0.12 : 1);
      S.stop = Math.max(0, S.stop - dt);
      S.lag -= s;
      while (S.queue.length && S.lag <= 0) {
        const e = S.queue.shift();
        if (e.t === 'end') { finish(e); continue; }
        play(e, x);
        S.lag = Math.max(0, S.lag) + duration(e);
      }
      for (const u of S.units.values()) {
        u.poseT += s;
        for (const q of u.trail) q.t += dt;
        while (u.trail.length && u.trail[0].t > TRAIL_MS) u.trail.shift();
        u.enter = Math.min(1, u.enter + dt / 420);
        u.shown = lerp(u.shown, u.hp, 1 - Math.exp(-dt / 140));
        if (Math.abs(u.shown - u.hp) < 0.3) u.shown = u.hp;
        u.flash = Math.max(0, (u.flash || 0) - dt / 160);
        u.knock = (u.knock || 0) * Math.exp(-dt / 120);
        u.dodge = Math.max(0, (u.dodge || 0) - dt / 320);
        if (u.falling && u.falling < 1) u.falling = Math.min(1, u.falling + dt / S.fallMs);
      }
      for (let i = S.cuts.length - 1; i >= 0; i--) {
        const c = S.cuts[i];
        const before = c.t;
        c.t += s;
        if (before < c.len * 0.45 && c.t >= c.len * 0.45) land(c, x, y, size);
        if (c.t > c.len) S.cuts.splice(i, 1);
      }
      // 同一人身上接連跳出的字往上疊，不蓋在一起
      for (let i = 1; i < S.floats.length; i++) { const f = S.floats[i]; if (f.t || f.centre) continue; const near = S.floats.slice(0, i).filter((q) => !q.centre && q.ref === f.ref && q.t < 420 && Math.abs((q.dx || 0) - (f.dx || 0)) < 0.3); if (near.length) f.dy = Math.max(f.dy || 0, ...near.map((q) => (q.dy || 0) + 0.17)); }
      for (let i = S.floats.length - 1; i >= 0; i--) if ((S.floats[i].t += dt) > 900) S.floats.splice(i, 1);
      if (S.banner && (S.banner.t += dt) > S.banner.len) S.banner = null;
      S.shakeT = Math.max(0, S.shakeT - dt);
      if (S.ending > 0 && (S.ending -= dt) <= 0) { S.on = false; S.fightId = null; S.onEnd?.(); }
      posed = new Map();
    },
    // 目前姿態與位移
    stance(ref) {
      let s = posed?.get(ref);
      if (!s) { s = S.pose(ref); posed?.set(ref, s); }
      return s;
    },
    pose(ref) {
      const u = unit(ref);
      const k = clamp(u.poseT / u.poseLen, 0, 1);
      const rest = isHuman(S.shapeOf?.(ref) || 'human') ? GUARD[u.arm] || POSES.idle : POSES.idle;
      let pose, lunge = 0;
      if (u.pose === 'attack' && k < 1) {
        // 身形按固定格數取樣，同一招的影格才能重複使用；位移、騰空、轉身仍逐格平滑
        const raw = poseAt(u.move, k, rest, u.base || rest);
        pose = { ...poseAt(u.move, Math.round(k * STEPS) / STEPS, rest, u.base || rest), hop: raw.hop, turn: raw.turn, go: raw.go, fade: raw.fade };
        lunge = (u.lunge || 0) * pose.go;
      } else {
        const w = k < 0.3 ? ease(k / 0.3) : k < 0.6 ? 1 : 1 - ease((k - 0.6) / 0.4);
        pose = poseMix(rest, POSES[u.pose] || rest, u.pose === 'attack' ? 0 : Math.round(w * 5) / 5);
        if (u.pose === 'parry') lunge = (u.lunge || 0) * w;
      }
      return { pose, steady: k >= 1, fade: pose.fade || 0, dx: lunge + (u.knock || 0), dodge: u.dodge || 0, flash: u.flash || 0, fall: u.falling || 0, gone: u.dead && u.falling >= 1, enter: ease(u.enter), striking: u.pose === 'attack' && k > 0.3 && k < 0.74 };
    },
    // 兵器揮過的殘影（畫在人物之後、刀光之前）
    drawTrails(ctx) { for (const u of S.units.values()) if (u.trail.length > 1) drawTrail(ctx, u.trail, u.color || '#eef4f7', TRAIL_MS); },
    draw(ctx, x, y, size, w, h) {
      for (const c of S.cuts) if (c.t > 0 || c.e.swords) {
        const st = S.stance(c.e.from), dir = Math.sign(x(c.e.to) - x(c.e.from)) || 1; // 線上版的原畫特效接手這一招時，不再畫程式刀光
        if (S.cutSkin?.(c, dir, x, y, size)) continue;
        const [hx, hy] = handAt(st.pose);
        c.dx = st.dx;
        c.hand = c.arm ? [x(c.e.from) + st.dx + (dir * hx * size) / 100, y(c.e.from) + (hy * size) / 100] : null;
        drawCut(ctx, c, x, y, size);
      } // 飛劍在出手前就要升起
      for (const f of S.floats) {
        const k = f.t / 900;
        // 招名浮在頭上，傷害從肩旁往上飄；都不進入上方血條區
        const px0 = x(f.ref) + (f.centre ? 0 : size * ((S.overhead ? 0.05 : 0.4) + (f.dx || 0)) * (f.ref === 'me' ? -1 : 1)), top = Math.max(S.ceiling || 0, y(f.ref) - size * (f.centre ? S.headOf?.(f.ref) || 1 : (S.overhead ? Math.min(1, S.headOf?.(f.ref) || 1) : 0.74) + (f.dy || 0)) - ease(k) * (f.centre ? 8 : 26));
        ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        ctx.font = `700 ${Math.round(f.size * (k < 0.12 ? 1.35 - k * 2.9 : 1))}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;
        ctx.textAlign = 'center'; ctx.lineJoin = 'round';
        const half = (f.half ??= f.text.length * f.size * 0.52 + 5), px = clamp(px0, half, w - half); // 不超出畫面
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,11,20,.85)'; ctx.strokeText(f.text, px, top);
        ctx.fillStyle = f.color; ctx.fillText(f.text, px, top);
      }
      ctx.globalAlpha = 1;
    },
    // 招名畫在人物後面：跳起來的人不會被字蓋住
    drawBanner(ctx, w, h) {
      if (S.banner) {
        const k = S.banner.t / S.banner.len;
        const a = k < 0.15 ? k / 0.15 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
        // 招式名放在雙方之間、頭頂的高度，底下襯一筆淡墨；窄畫面字數多就縮小
        const slim = w < 560;
        const fs = slim ? Math.min(24, (w * 0.4) / S.banner.text.length) : Math.min(38, h * 0.13);
        ctx.globalAlpha = a;
        ctx.font = `700 ${fs}px "Noto Serif TC","Songti TC","PMingLiU",serif`;
        ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(6,9,16,.9)';
        const bx = w / 2 + (k - 0.5) * (slim ? 8 : 26), by = Math.max((S.ceiling || 0) + fs, h * (slim ? 0.36 : 0.3)), bw = (S.banner.text.length * fs) / 2 + fs * 1.1;
        const g = ctx.createLinearGradient(bx - bw, 0, bx + bw, 0);
        g.addColorStop(0, 'rgba(6,9,16,0)'); g.addColorStop(0.22, 'rgba(6,9,16,.62)'); g.addColorStop(0.78, 'rgba(6,9,16,.62)'); g.addColorStop(1, 'rgba(6,9,16,0)');
        ctx.fillStyle = g; ctx.fillRect(bx - bw * clamp(k * 7, 0, 1), by - fs * 0.98, bw * 2 * clamp(k * 7, 0, 1), fs * 1.32);
        ctx.strokeText(S.banner.text, bx, by); ctx.fillStyle = S.banner.color; ctx.fillText(S.banner.text, bx, by);
        ctx.globalAlpha = 1;
      }
    },
    // 正在發光的招式，供人物與地面染色
    glows(x) { return S.cuts.filter((c) => c.t > c.len * 0.15 && !c.e.ally).slice(-3).map((c) => ({ x: x(c.e.to), color: c.color, k: (c.e.big ? 1 : 0.55) * Math.sin(Math.PI * clamp(c.t / c.len, 0, 1)) })); },
    // 大招時壓暗背景的程度（畫在人物之前，人物與數字維持明亮）
    dim() {
      if (!S.banner) return 0;
      const k = S.banner.t / S.banner.len;
      return 0.5 * (k < 0.15 ? k / 0.15 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
    },
    shake() { return S.shakeT > 0 ? [Math.sin(S.shakeT * 0.09) * 6 * (S.shakeT / 260), Math.cos(S.shakeT * 0.13) * 3 * (S.shakeT / 260)] : [0, 0]; },
    // 分頁回到前景：不補播，只顯示最新狀態
    skip() { posed = null; S.hold = 0; for (const e of S.queue.splice(0)) if (e.t === 'end') finish(e); else settle(e); S.cuts.length = 0; S.floats.length = 0; S.banner = null; S.stop = 0; for (const u of S.units.values()) { u.shown = u.hp; u.trail.length = 0; } },
  });

  function finish() { S.ending = S.endMs; }
}

export const topOf = (a) => (LOOK_HEIGHT[a?.look] || heightOf(a) || HEIGHT[a?.shape] || 1) * (RANK_SCALE[a?.rank] || 1);
