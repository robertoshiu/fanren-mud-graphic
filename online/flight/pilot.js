// 御劍的航行與群島佈局：純計算，不碰畫面。座標：x 向東、z 向南、y 向上；雲海面在 y = 0 附近。
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const hash = (s) => [...String(s)].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261), frac = (s, k) => ((hash(`${s}:${k}`) % 10007) / 10007);
const near = (a) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; }; // 角度收在 ±π

export const GAP = 158, CRUISE = 30, BOOST = 104, LOW = 9, HIGH = 118;

// 板塊依原作方位散開：先照方位放，再把太近的推開。同一份資料每次結果相同
export function arrange(blocks) {
  const at = blocks.map((b) => [Number(b.center?.[0]) || 0, -(Number(b.center?.[1]) || 0)]), span = (i) => { const v = at.map((p) => p[i]), lo = Math.min(...v), hi = Math.max(...v); return [(lo + hi) / 2, Math.max(1, (hi - lo) / 2)]; }, [mx, rx] = span(0), [mz, rz] = span(1), R = GAP * 0.62 * Math.sqrt(blocks.length);
  const home = at.map((p, i) => [((p[0] - mx) / rx) * R + (frac(blocks[i].id, 'x') - 0.5) * 40, ((p[1] - mz) / rz) * R * 0.86 + (frac(blocks[i].id, 'z') - 0.5) * 40]), pos = home.map((p) => [...p]);
  for (let n = 0; n < 260; n++) {
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) { const dx = pos[j][0] - pos[i][0], dz = pos[j][1] - pos[i][1], d = Math.hypot(dx, dz) || 0.01; if (d < GAP) { const k = (GAP - d) / d * 0.5; pos[i][0] -= dx * k; pos[i][1] -= dz * k; pos[j][0] += dx * k; pos[j][1] += dz * k; } }
    if (n < 200) pos.forEach((p, i) => { p[0] += (home[i][0] - p[0]) * 0.02; p[1] += (home[i][1] - p[1]) * 0.02; });
  }
  return blocks.map((b, i) => ({ id: b.id, x: pos[i][0], z: pos[i][1], y: (/tianting|kunwu|feiling|zhongtu/.test(b.id) ? 44 : 25) + (frac(b.id, 'y') - 0.5) * 16, w: 58 + clamp(((Number(b.roomCount) || 20) - 14) / 34, 0, 1) * 20 }));
}

export function createPilot(isles) {
  const S = { x: 0, y: 34, z: 0, yaw: 0, pitch: 0, bank: 0, speed: 0, mode: 'free', target: null, near: null, turn: 0, lift: 0, travelled: 0 }, edge = Math.max(...isles.map((i) => Math.hypot(i.x, i.z))) + 190;
  const by = new Map(isles.map((i) => [i.id, i])), stand = (i) => i.w * 0.98; // 停在島前多遠
  const api = {
    state: S, edge, by,
    // 從某座島前面開始，面向它
    start(id) { const i = by.get(id) || isles[0], a = Math.atan2(-i.x, -i.z) + 0.35, d = stand(i) * 1.25; Object.assign(S, { x: i.x + Math.sin(a) * d, z: i.z + Math.cos(a) * d, y: i.y + 8, speed: 0, pitch: 0, bank: 0, mode: 'hover', target: null }); S.yaw = Math.atan2(i.x - S.x, -(i.z - S.z)); S.near = S.last = i.id; },
    go(id) { if (!by.has(id)) return false; S.target = id; S.mode = 'auto'; return true; },
    stop() { S.mode = 'hover'; S.target = null; },
    // 直接到位（減少動態效果時使用）
    jump(id) { const i = by.get(id); if (!i) return false; const a = Math.atan2(S.x - i.x, S.z - i.z), d = stand(i); Object.assign(S, { x: i.x + Math.sin(a) * d, z: i.z + Math.cos(a) * d, y: i.y + 6, speed: 0, pitch: 0, bank: 0, mode: 'hover', target: null, near: id, last: id }); S.yaw = Math.atan2(i.x - S.x, -(i.z - S.z)); return true; },
    // steer：左右、上下各 -1..1；gas：1 加速、-1 減速
    step(ms, { steer = [0, 0], gas = 0 } = {}) {
      for (let left = Math.min(ms, 250); left > 0; left -= 16) tick(Math.min(16, left) / 1000, steer, gas);
      let best = null, bd = 1e9; for (const i of isles) { const d = Math.hypot(S.x - i.x, S.z - i.z); if (d < bd) { bd = d; best = i; } } const last = by.get(S.last); if (last && Math.hypot(S.x - last.x, S.z - last.z) < last.w * 1.25) best = last; else { S.last = null; if (!best || bd >= best.w * 1.35) best = null; } S.near = best?.id || null; return S; // 剛抵達的島優先，不會認成隔壁那座
    },
  };
  function tick(dt, steer, gas) {
    const hand = Math.abs(steer[0]) > 0.04 || Math.abs(steer[1]) > 0.04 || gas > 0; if (hand) { S.mode = 'free'; S.target = null; }
    let turn = steer[0] * 1.15, lift = steer[1] * 0.85, want = gas > 0 ? BOOST : gas < 0 ? 0 : S.mode === 'hover' ? 0 : CRUISE;
    if (S.mode === 'auto') {
      const i = by.get(S.target), dx = i.x - S.x, dz = i.z - S.z, d = Math.hypot(dx, dz), stopAt = stand(i), rest = d - stopAt, aim = near(Math.atan2(dx, -dz) - S.yaw); turn = clamp(aim * 2.4, -1.5, 1.5); lift = clamp(((i.y + 7 - S.y) / Math.max(24, rest * 0.5)) * 1.4 - S.pitch * 0.4, -0.7, 0.7);
      want = clamp(rest * 1.15, 0, BOOST) * clamp(1.25 - Math.abs(aim) * 0.9, 0.12, 1); if (rest < 2.5 && Math.abs(aim) < 0.12) { S.mode = 'hover'; S.last = S.target; S.target = null; }
    } else {
      // 飛得太遠：慢慢掉頭
      const out = Math.hypot(S.x, S.z); if (out > edge) turn += clamp(near(Math.atan2(-S.x, S.z) - S.yaw), -1, 1) * clamp((out - edge) / 60, 0, 1) * 1.8;
    }
    S.turn += (turn - S.turn) * Math.min(1, dt * 4.5); S.lift += (lift - S.lift) * Math.min(1, dt * 4);
    S.yaw = near(S.yaw + S.turn * dt); S.pitch += (clamp(S.lift, -0.62, 0.62) - S.pitch) * Math.min(1, dt * 3); S.bank += (clamp(S.turn * 0.85, -0.95, 0.95) * clamp(S.speed / CRUISE, 0.25, 1) - S.bank) * Math.min(1, dt * 4);
    S.speed += (want - S.speed) * Math.min(1, dt * (want > S.speed ? 1.6 : 2.4)); if (S.speed < 0.05 && want === 0) S.speed = 0;
    const f = S.speed * dt, c = Math.cos(S.pitch); S.x += Math.sin(S.yaw) * c * f; S.z -= Math.cos(S.yaw) * c * f; S.y += Math.sin(S.pitch) * f + (S.speed < 4 ? S.lift * 14 * dt : 0); S.travelled += f;
    if (S.y < LOW) { S.y = lerp(S.y, LOW, Math.min(1, dt * 6)); if (S.pitch < 0) S.pitch *= 1 - Math.min(1, dt * 6); } if (S.y > HIGH) { S.y = lerp(S.y, HIGH, Math.min(1, dt * 6)); if (S.pitch > 0) S.pitch *= 1 - Math.min(1, dt * 6); }
    // 不穿過島：靠太近就從旁滑開
    for (const i of isles) { const dx = S.x - i.x, dz = S.z - i.z, d = Math.hypot(dx, dz) || 0.01, r = i.w * 0.60, tall = i.w * 0.44; if (d < r && Math.abs(S.y - i.y) < tall) { const k = (r - d) * Math.min(1, dt * 9); S.x += dx / d * k; S.z += dz / d * k; } }
  }
  return api;
}
