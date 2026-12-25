// 聲音：全部現場合成，不載入任何檔案。預設關閉；開啟後才建立 AudioContext（瀏覽器也要求先有一次點擊）。
//  VOICES 是單次音效；BEDS 是持續的環境聲；琴聲依五聲音階零星撥奏。
const rand = (a, b) => a + Math.random() * (b - a); // 純裝飾，不影響遊戲
const cache = new WeakMap();
const store = (ac) => { let s = cache.get(ac); if (!s) cache.set(ac, (s = new Map())); return s; };

function noise(ac, brown = false) {
  const s = store(ac), key = brown ? 'brown' : 'white';
  if (s.has(key)) return s.get(key);
  const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  let v = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { v = (v + 0.02 * w) / 1.02; d[i] = v * 3.2; } else d[i] = w; }
  // 頭尾相接處交疊，循環時不會喀一聲
  const f = Math.round(ac.sampleRate * 0.05); for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k; }
  s.set(key, b);
  return b;
}
// 撥弦（Karplus–Strong）：每個音高算一次
function string(ac, hz, len = 2.6, damp = 0.4965) {
  const s = store(ac), key = `s${hz.toFixed(1)}|${damp}`;
  if (s.has(key)) return s.get(key);
  const sr = ac.sampleRate, n = Math.round(sr * len), p = Math.max(2, Math.round(sr / hz)), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), ring = new Float32Array(p);
  let prev = 0; for (let i = 0; i < p; i++) { prev = prev * 0.55 + (Math.random() * 2 - 1) * 0.45; ring[i] = prev; }
  for (let i = 0; i < n; i++) { const j = i % p, v = ring[j]; d[i] = v * Math.min(1, (n - i) / (sr * 0.4)); ring[j] = (v + ring[(j + 1) % p]) * damp; }
  s.set(key, b);
  return b;
}
const env = (ac, t, peak, attack, decay) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay); return g; };
const chain = (...n) => { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); return n[0]; };
function tone(ac, out, t, { type = 'sine', from, to = from, peak = 0.2, attack = 0.004, decay = 0.3 }) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); if (to !== from) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + attack + decay);
  chain(o, env(ac, t, peak, attack, decay), out); o.start(t); o.stop(t + attack + decay + 0.05);
}
function hiss(ac, out, t, { filter = 'bandpass', from, to = from, q = 1, peak = 0.2, attack = 0.01, decay = 0.2, brown = false }) {
  const n = ac.createBufferSource(); n.buffer = noise(ac, brown); const f = ac.createBiquadFilter(); f.type = filter; f.Q.value = q; f.frequency.setValueAtTime(from, t); if (to !== from) f.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
  chain(n, f, env(ac, t, peak, attack, decay), out); n.start(t, rand(0, 2)); n.stop(t + attack + decay + 0.05);
}
// 金屬聲：一組不成比例的泛音
const metal = (ac, out, t, base, peak, decay) => [1, 2.32, 3.87, 5.43, 7.18].forEach((k, i) => tone(ac, out, t, { from: base * k, peak: peak / (1 + i * 0.7), attack: 0.002, decay: decay / (1 + i * 0.45) }));
const pluck = (ac, out, t, hz, peak, damp) => { const s = ac.createBufferSource(); s.buffer = string(ac, hz, 2.6, damp); const g = ac.createGain(); g.gain.value = peak; chain(s, g, out); s.start(t); };

export const VOICES = {
  sword(ac, o, t, b) { hiss(ac, o, t, { from: 2200, to: 6200, q: 1.6, peak: b ? 0.3 : 0.18, attack: 0.05, decay: 0.16 }); metal(ac, o, t + 0.05, 1450, b ? 0.045 : 0.022, 0.5); },
  blade(ac, o, t, b) { hiss(ac, o, t, { from: 900, to: 2600, q: 1.1, peak: b ? 0.38 : 0.24, attack: 0.06, decay: 0.2 }); metal(ac, o, t + 0.07, 720, b ? 0.045 : 0.022, 0.4); },
  whip(ac, o, t, b) { hiss(ac, o, t, { from: 500, to: 3400, q: 2, peak: 0.16, attack: 0.14, decay: 0.06 }); hiss(ac, o, t + 0.17, { filter: 'highpass', from: 2400, peak: b ? 0.5 : 0.34, attack: 0.001, decay: 0.05 }); },
  staff(ac, o, t, b) { hiss(ac, o, t, { from: 260, to: 720, q: 1.4, peak: b ? 0.55 : 0.36, attack: 0.09, decay: 0.2 }); },
  fist(ac, o, t, b) { hiss(ac, o, t, { from: 420, to: 1100, q: 1, peak: b ? 0.32 : 0.2, attack: 0.03, decay: 0.09 }); },
  spells(ac, o, t, b) { [523, 784, 1175].forEach((f, i) => tone(ac, o, t + i * 0.045, { from: f, to: f * 1.5, peak: b ? 0.075 : 0.045, attack: 0.05, decay: 0.42 })); hiss(ac, o, t, { from: 1200, to: 4200, q: 3, peak: 0.08, attack: 0.12, decay: 0.3 }); },
  beast(ac, o, t, b) { tone(ac, o, t, { type: 'sawtooth', from: b ? 120 : 165, to: b ? 52 : 78, peak: b ? 0.16 : 0.09, attack: 0.04, decay: b ? 0.55 : 0.28 }); hiss(ac, o, t, { from: 480, to: 240, q: 1.2, peak: b ? 0.28 : 0.15, attack: 0.03, decay: 0.3, brown: true }); },
  hit(ac, o, t, b) { tone(ac, o, t, { from: b ? 150 : 190, to: 48, peak: b ? 0.55 : 0.28, attack: 0.002, decay: b ? 0.34 : 0.14 }); hiss(ac, o, t, { filter: 'lowpass', from: b ? 2400 : 1500, to: 240, q: 0.7, peak: b ? 0.4 : 0.22, attack: 0.001, decay: b ? 0.24 : 0.09 }); },
  parry(ac, o, t) { metal(ac, o, t, 1180, 0.1, 0.62); hiss(ac, o, t, { filter: 'highpass', from: 3600, peak: 0.12, attack: 0.001, decay: 0.04 }); },
  dodge(ac, o, t) { hiss(ac, o, t, { from: 700, to: 1900, q: 0.8, peak: 0.12, attack: 0.05, decay: 0.12 }); },
  fire(ac, o, t) { hiss(ac, o, t, { filter: 'lowpass', from: 420, to: 1900, q: 0.8, peak: 0.42, attack: 0.09, decay: 0.42, brown: true }); },
  ice(ac, o, t) { [2093, 2637, 3520, 4186].forEach((f, i) => tone(ac, o, t + i * 0.035, { from: f, peak: 0.045, attack: 0.002, decay: 0.34 })); },
  thunder(ac, o, t, b) { hiss(ac, o, t, { filter: 'highpass', from: 1400, peak: 0.36, attack: 0.001, decay: 0.08 }); hiss(ac, o, t + 0.03, { filter: 'lowpass', from: 520, to: 70, q: 0.6, peak: b ? 0.9 : 0.6, attack: 0.02, decay: b ? 1.6 : 0.8, brown: true }); },
  water(ac, o, t) { hiss(ac, o, t, { from: 380, to: 1500, q: 1.1, peak: 0.3, attack: 0.08, decay: 0.34 }); tone(ac, o, t + 0.1, { from: 420, to: 860, peak: 0.05, attack: 0.02, decay: 0.1 }); },
  down(ac, o, t) { tone(ac, o, t, { from: 96, to: 34, peak: 0.5, attack: 0.004, decay: 0.5 }); hiss(ac, o, t, { filter: 'lowpass', from: 700, to: 120, q: 0.6, peak: 0.3, attack: 0.004, decay: 0.32 }); },
  boss(ac, o, t) { tone(ac, o, t, { from: 62, to: 40, peak: 0.6, attack: 0.02, decay: 1.9 }); metal(ac, o, t + 0.56, 98, 0.24, 2.4); hiss(ac, o, t + 0.56, { filter: 'lowpass', from: 1200, to: 90, q: 0.6, peak: 0.4, attack: 0.003, decay: 1.1, brown: true }); },
  drum(ac, o, t, b) { tone(ac, o, t, { from: b ? 118 : 96, to: 46, peak: b ? 0.4 : 0.24, attack: 0.003, decay: 0.3 }); hiss(ac, o, t, { filter: 'lowpass', from: 900, to: 200, q: 0.5, peak: 0.07, attack: 0.001, decay: 0.05 }); },
  step(ac, o, t) { hiss(ac, o, t, { filter: 'lowpass', from: 900, to: 260, q: 0.6, peak: 0.13, attack: 0.004, decay: 0.07 }); },
  region(ac, o, t) { metal(ac, o, t, 196, 0.13, 3.2); [0, 0.34, 0.68].forEach((d, i) => pluck(ac, o, t + 0.3 + d, [196, 293.7, 440][i], 0.34)); },
  rise(ac, o, t) { [261.6, 293.7, 329.6, 392, 440, 523.3].forEach((f, i) => pluck(ac, o, t + i * 0.11, f, 0.34)); metal(ac, o, t + 0.7, 523, 0.07, 2.4); },
  bird(ac, o, t) { const f = rand(2300, 3300); for (let i = 0; i < 3; i++) tone(ac, o, t + i * 0.13, { from: f, to: f * rand(1.12, 1.4), peak: 0.03, attack: 0.02, decay: 0.07 }); },
  cricket(ac, o, t) { for (let i = 0; i < 6; i++) tone(ac, o, t + i * 0.052, { from: 4300, peak: 0.016, attack: 0.006, decay: 0.026 }); },
  drip(ac, o, t) { tone(ac, o, t, { from: rand(900, 1300), to: 1900, peak: 0.09, attack: 0.002, decay: 0.07 }); tone(ac, o, t + 0.24, { from: 1100, to: 1700, peak: 0.028, attack: 0.002, decay: 0.07 }); },
  crackle(ac, o, t) { for (let i = 0; i < 4; i++) hiss(ac, o, t + rand(0, 0.4), { from: rand(1500, 4200), q: 5, peak: rand(0.06, 0.2), attack: 0.001, decay: 0.02 }); },
  qin(ac, o, t, hz) { pluck(ac, o, t, hz || 220, 0.36); pluck(ac, o, t + 0.006, (hz || 220) / 2, 0.12); },
};
// 環境聲：[雜訊種類, 濾波, 頻率, Q, 起伏幅度, 起伏週期]
export const BEDS = { wind: [false, 'bandpass', 420, 0.7, 0.5, 9], water: [true, 'lowpass', 760, 0.5, 0.35, 6], rain: [false, 'highpass', 1900, 0.4, 0.08, 4], fire: [true, 'lowpass', 320, 0.6, 0.3, 2.3], cave: [true, 'lowpass', 150, 1.2, 0.3, 13] };
export function startBed(ac, out, name) {
  const [brown, type, hz, q, sway, period] = BEDS[name], n = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
  n.buffer = noise(ac, brown); n.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; a.gain.value = 1 - sway * 0.5; g.gain.value = 0;
  lfo.frequency.value = 1 / period; lg.gain.value = sway * 0.5; lfo.connect(lg); lg.connect(a.gain); chain(n, f, a, g, out); n.start(); lfo.start();
  return g.gain;
}
// 每種地貌的環境聲比例
const MIX = { mountain: { wind: 0.12 }, sect: { wind: 0.07 }, town: { wind: 0.05 }, grove: { wind: 0.09 }, water: { water: 0.3, wind: 0.06 }, cave: { cave: 0.4 }, demon: { cave: 0.4, wind: 0.1 }, altar: { wind: 0.06, cave: 0.15 }, ice: { wind: 0.2 }, steppe: { wind: 0.16 }, void: { cave: 0.42 }, volcano: { fire: 0.5, wind: 0.05 } };
export function mixOf(scene, sky) {
  const m = { ...(MIX[scene?.biome] || MIX.mountain) };
  if (scene?.indoor) for (const k of Object.keys(m)) if (k === 'wind') m[k] *= 0.3;
  if (!scene?.indoor && ['rain', 'thunder'].includes(sky?.weather)) m.rain = 0.11;
  return m;
}
// 琴曲音階：平地明亮，魔域低沉
const SCALE = { bright: [196, 220, 261.6, 293.7, 329.6, 392, 440], dark: [130.8, 146.8, 174.6, 196, 233.1, 261.6] };
const SPELL = { fire: 'fire', ice: 'ice', thunder: 'thunder', water: 'water' };

export function createSound(settings) {
  let ac = null, master = null, beds = null, where = {}, fighting = false, timer = 0, nextNote = 0, beat = 0, nextBeat = 0, busy = 0;
  const wanted = () => settings.get('sound') && !document.hidden;
  function boot() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (ac || !Ctx) return;
    ac = new Ctx();
    master = ac.createGain(); master.gain.value = 0;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; chain(master, lim, ac.destination);
    beds = Object.fromEntries(Object.keys(BEDS).map((k) => [k, startBed(ac, master, k)]));
    nextNote = ac.currentTime + 1.5;
  }
  function blend() {
    if (!ac) return;
    const m = mixOf(where.scene, where.sky);
    for (const k of Object.keys(beds)) beds[k].setTargetAtTime((m[k] || 0) * (fighting ? 0.45 : 1), ac.currentTime, 0.8);
  }
  function sync() {
    if (wanted()) {
      boot(); if (!ac) return;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      master.gain.setTargetAtTime(settings.get('volume'), ac.currentTime, 0.12); blend();
      timer ||= setInterval(tick, 250);
    } else if (ac) { clearInterval(timer); timer = 0; master.gain.setTargetAtTime(0, ac.currentTime, 0.05); setTimeout(() => { if (!wanted()) ac.suspend().catch(() => {}); }, 300); }
  }
  function play(name, arg) {
    if (!ac || !timer || ac.state !== 'running' || !VOICES[name]) return;
    const now = ac.currentTime; busy = busy > now ? busy : now;
    if (busy - now > 0.09) return; // 同一瞬間太多聲音就略過
    busy += 0.012;
    VOICES[name](ac, master, now + 0.005, arg);
  }
  // 琴聲、鼓點與蟲鳥，由計時器零星觸發
  function tick() {
    if (!ac || ac.state !== 'running') return;
    const now = ac.currentTime, { scene, sky } = where, out = !scene?.indoor, wet = ['rain', 'thunder'].includes(sky?.weather);
    if (fighting) {
      while (nextBeat < now + 0.3) { nextBeat = Math.max(nextBeat, now); const b = beat++ % 8; if ([0, 3, 4, 6].includes(b)) VOICES.drum(ac, master, nextBeat, b === 0); nextBeat += 0.27; }
      nextNote = Math.max(nextNote, now + 3);
      return;
    }
    if (nextNote < now + 0.3) {
      const s = ['demon', 'void', 'cave', 'volcano'].includes(scene?.biome) ? SCALE.dark : SCALE.bright, n = 1 + Math.floor(rand(0, 4)); let i = Math.floor(rand(0, s.length)), t = now + 0.1;
      for (let k = 0; k < n; k++) { VOICES.qin(ac, master, t, s[i]); i = Math.max(0, Math.min(s.length - 1, i + Math.floor(rand(-2, 3)))); t += rand(0.32, 0.95); }
      nextNote = t + rand(4, 10);
    }
    const lively = ['mountain', 'grove', 'sect', 'water', 'steppe', 'town'].includes(scene?.biome);
    if (out && lively && !wet && Math.random() < (sky?.night ? 0.1 : 0.05)) VOICES[sky?.night ? 'cricket' : 'bird'](ac, master, now + 0.05);
    if (scene?.biome === 'cave' && Math.random() < 0.06) VOICES.drip(ac, master, now + 0.05);
    if (scene?.biome === 'volcano' && Math.random() < 0.3) VOICES.crackle(ac, master, now);
    if (sky?.weather === 'thunder' && Math.random() < 0.02) VOICES.thunder(ac, master, now, true);
  }
  // 記著要開聲音的人：等第一次點擊或按鍵再啟動（瀏覽器規定）
  const wake = () => { if (settings.get('sound')) sync(); };
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (ac) sync(); });
  settings.onChange((k) => { if (k === 'sound' || k === 'volume') sync(); });

  return {
    play,
    scene(scene, sky) { where = { scene, sky }; blend(); },
    fight(on) { if (fighting === on) return; fighting = on; beat = 0; if (ac) nextBeat = ac.currentTime + 0.1; blend(); },
    // 出招與命中
    swing(arm, el, big, beast) { play(beast ? 'beast' : { sword: 'sword', blade: 'blade', whip: 'whip', staff: 'staff', spear: 'staff', spells: 'spells' }[arm] || 'fist', big); if (SPELL[el] && (big || arm === 'spells')) play(SPELL[el], big); },
    get state() { return ac ? ac.state : 'off'; },
  };
}
