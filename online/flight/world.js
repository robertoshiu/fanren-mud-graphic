// 御劍雲海的 3D 世界：流動的雲海、立體浮雕的浮空島、光橋、雲團、仙鶴與御劍的人。只負責畫，航行由 pilot.js 計算。
// 遠處一律溶進同一片天幕，雲、島、橋才不會各自浮著。
import { picture } from '../pack.js';
import * as THREE from 'three/webgpu';
import { Fn, abs, asin, atan, attribute, cameraPosition, clamp, cos, dot, float, floor, fract, length, luminance, max, mix, mod, normalLocal, normalize, pass, positionGeometry, positionLocal, positionWorld, pow, saturate, screenCoordinate, screenUV, select, sin, smoothstep, step, texture, uniform, uv, varying, vec2, vec3, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { FLY } from './fly.gen.js';
import { RITE } from '../rite/rite.gen.js';

const AMP = 21, BASE = -7, REACH = 720; // 雲海起伏、基準高度、鋪到多遠
const TONE = {                          // 三界的雲影、地平線與天頂
  renjie: { shade: [0.46, 0.60, 0.68], haze: [0.80, 0.90, 0.92], top: [0.34, 0.55, 0.66], glow: [1.0, 0.93, 0.80] },
  lingjie: { shade: [0.47, 0.40, 0.66], haze: [0.84, 0.78, 0.95], top: [0.36, 0.32, 0.62], glow: [1.0, 0.82, 0.92] },
  xianjie: { shade: [0.68, 0.56, 0.52], haze: [0.98, 0.92, 0.82], top: [0.48, 0.60, 0.74], glow: [1.0, 0.88, 0.62] },
};
const v3 = (a = [0, 0, 0]) => uniform(new THREE.Vector3(...a)), num = (v = 0) => uniform(v), TAU = Math.PI * 2;

export function createWorld3({ renderer, base, noise, realm, isles, links, look, dye = null, lite = false, still = false }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, 1.6, 0.3, 1400), tone = TONE[realm] || TONE.renjie, loader = new THREE.TextureLoader(), stat = { frames: 0, tris: 0, calls: 0, loaded: 0 }, trash = [];
  const load = (f, srgb = true, wrap = false) => picture(base, f.includes('/') ? f : `fly/${f}`).then((u) => loader.loadAsync(u)).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (wrap) { t.wrapS = THREE.MirroredRepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } else { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; } trash.push(t); stat.loaded++; return t; });
  let clock = 0; const blank = new THREE.DataTexture(new Uint8Array([128, 150, 165, 255]), 1, 1); blank.needsUpdate = true; trash.push(blank); const none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); none.needsUpdate = true; trash.push(none);
  const U = { t: num(), sun: v3([1, 1, 1]), amb: v3([0.5, 0.5, 0.5]), dir: v3([0.5, 0.6, -0.6]), night: num(), at: v3(), right: v3([1, 0, 0]), up: v3([0, 1, 0]), man: v3(), rush: num(), shade: v3(tone.shade), haze: v3(tone.haze), top: v3(tone.top), glow: v3(tone.glow) };
  const mesh = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; scene.add(o); trash.push(g, m); return o; };
  const basic = (o = {}) => Object.assign(new THREE.MeshBasicNodeMaterial(o), { forceSinglePass: true }), N = (p) => texture(noise, p).level(0);

  // ---------- 天幕：一幅長卷繞半圈再鏡射，往上漸入天頂，夜裡有星 ----------
  const skyT = texture(blank, vec2(0.5)), seaT = texture(blank, vec2(0.5)), lit = U.amb.mul(0.86).add(U.sun.mul(0.43));
  const skyAt = Fn(([d]) => {
    const e = asin(clamp(d.y, -0.999, 0.999)), a = atan(d.x, d.z.negate()).div(TAU).mul(2), paint = skyT.sample(vec2(a.add(0.25), float(0.5).add(e.div(1.08)).clamp(0.01, 0.99))).level(0).rgb;
    const high = smoothstep(0.16, 0.52, e), day = mix(paint, U.top, high).mul(lit).mul(mix(vec3(1), mix(vec3(0.62, 0.70, 0.84), vec3(0.16, 0.20, 0.34), smoothstep(-0.02, 0.42, e)), U.night)), s = dot(d, U.dir), halo = pow(saturate(s), 14).mul(0.32).add(pow(saturate(s), 220).mul(0.8)).add(smoothstep(0.99935, 0.9996, s).mul(2.4));
    const g = vec2(a.mul(170), e.mul(56)), id = floor(g), r = fract(sin(dot(id, vec2(127.1, 311.7))).mul(43758.5453)), star = smoothstep(0.955, 1.0, r).mul(smoothstep(0.20, 0.02, length(fract(g).sub(0.5)))).mul(sin(U.t.mul(1.6).add(r.mul(900))).mul(0.3).add(0.8)).mul(smoothstep(0.10, 0.34, e)).mul(U.night).mul(1.8);
    return day.add(U.glow.mul(U.sun).mul(halo)).add(star);
  });
  mesh(new THREE.SphereGeometry(1000, 40, 20), Object.assign(basic({ side: THREE.BackSide, depthWrite: false, depthTest: false }), { colorNode: vec4(skyAt(normalize(positionGeometry)), 1), positionNode: positionLocal.add(U.at) }), -10);
  const veil = (c, p, from, to) => { const d = p.sub(cameraPosition), k = smoothstep(from, to, length(d)); return mix(c, skyAt(normalize(d)), k); };

  // ---------- 雲海：一張起伏的雲面，加上幾層鏤空的薄雲，邊緣才會毛茸茸 ----------
  const hill = Fn(([p]) => { const a = N(p.div(880).add(vec2(U.t.mul(0.0016), U.t.mul(0.0009)))).r, b = N(p.yx.div(251).sub(vec2(U.t.mul(0.0042), U.t.mul(0.0021)))).r, c = N(p.div(83).add(vec2(U.t.mul(0.010), 0))).r; return a.mul(0.56).add(b.mul(0.31)).add(c.mul(0.13)).sub(0.5).mul(2.1); });
  const tall = (p) => hill(p).mul(AMP).add(BASE);
  const cloudCol = Fn(([p, h]) => {
    const e = 5, hx = hill(p.add(vec2(e, 0))), hz = hill(p.add(vec2(0, e))), n = normalize(vec3(h.sub(hx).mul(AMP), e, h.sub(hz).mul(AMP))), l = saturate(dot(n, U.dir).mul(0.55).add(0.45)), deep = smoothstep(-0.55, 0.42, h);
    const band = smoothstep(0.30, 0.46, l.add(N(p.div(37)).r.sub(0.5).mul(0.24))).mul(0.55).add(smoothstep(0.58, 0.80, l).mul(0.45)), c = mix(U.shade, vec3(0.97, 0.975, 0.97), band.mul(deep.mul(0.75).add(0.25)));
    const d = length(p.sub(U.at.xz)), wob = N(p.div(140)).rb.sub(0.5).mul(0.16), a = seaT.sample(p.div(128).add(wob).add(vec2(U.t.mul(0.006), 0))).r, b = seaT.sample(p.yx.div(311).sub(wob).add(0.37)).r, brush = mix(b, a, smoothstep(210, 60, d).mul(0.62)); // 筆墨：近處細、遠處粗
    return mix(U.shade.mul(0.62), c.mul(1.10), smoothstep(0.40, 0.86, brush)).mul(U.amb.mul(0.86).add(U.sun.mul(l.mul(0.50)))).add(U.glow.mul(U.sun).mul(pow(saturate(dot(n, normalize(U.dir.add(vec3(0, 0.4, 0))))), 9).mul(0.10)));
  });
  const grid = (n) => { // 中央密、外圈疏的圓盤
    const g = new THREE.BufferGeometry(), p = [], idx = [], R = n, A = Math.round(n * 1.25); for (let i = 0; i <= R; i++) { const r = (i / R) ** 2.1 * REACH + i * 0.4; for (let j = 0; j < A; j++) { const a = (j + (i % 2) * 0.5) / A * TAU; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A, c = a + A, d = b + A; idx.push(a, b, c, b, d, c); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
  };
  const disc = grid(lite ? 84 : 128), sheet = (k, layers) => {
    const m = basic(k ? { transparent: true, depthWrite: false } : {}), xz = positionGeometry.xz.add(U.at.xz), h = varying(hill(xz)), w = varying(xz); m.side = THREE.DoubleSide; m.forceSinglePass = true;
    m.positionNode = vec3(xz.x, h.mul(AMP).add(BASE).add(k ? smoothstep(-0.4, 0.6, h).mul(k * 1.9).add(0.3) : 0), xz.y);
    const p3 = vec3(w.x, h.mul(AMP).add(BASE), w.y), c = veil(cloudCol(w, h), p3, 260, REACH * 0.90);
    if (k) { const q = N(w.div(47).add(vec2(U.t.mul(0.016 + k * 0.003), k * 0.37))).r.mul(0.62).add(N(w.div(17).sub(U.t.mul(0.02))).r.mul(0.38)), d = length(w.sub(U.at.xz)); m.colorNode = vec4(c.mul(1 + k * 0.02), smoothstep(0.40 + k * 0.075, 0.60 + k * 0.075, q).mul(0.72 - k * 0.12).mul(smoothstep(300, 120, d)).mul(smoothstep(2.5, 11, d))); }
    else m.colorNode = vec4(c, 1); return mesh(disc, m, k ? 6 + k : 0);
  };
  sheet(0); if (!lite) sheet(1);

  // ---------- 浮空島：原畫加深度做成浮雕，跟著視線轉、但永遠慢半拍，走近就看得出前後 ----------
  const relief = new THREE.PlaneGeometry(1, 1, lite ? 36 : 56, lite ? 26 : 40), land = isles.map((i) => {
    const F = FLY[i.id.replace(/^w-/, '')], T = texture(none), D = texture(blank), o = num(0), sun = v3([0.5, 0.5, 0.7]), w = i.w, h = w * F[1] / F[0], m = basic({ transparent: true }), Z = F[2] / (F[1] + F[2]); // 圖檔上半是顏色、下半左側是深度
    const cUV = (p) => vec2(p.x, p.y.mul(1 - Z).add(Z)), dUV = (p) => vec2(p.x.mul(0.5), p.y.mul(Z)), deep = (p) => D.sample(dUV(p.clamp(0.012, 0.988))).level(0).r;
    m.positionNode = vec3(positionLocal.x.mul(w), positionLocal.y.mul(h), deep(uv()).sub(0.30).mul(w * 0.52));
    m.colorNode = Fn(() => {
      const c = T.sample(cUV(uv().clamp(0.003, 0.997))), e = 0.016, n = normalize(vec3(deep(uv().sub(vec2(e, 0))).sub(deep(uv().add(vec2(e, 0)))).mul(4.5), deep(uv().sub(vec2(0, e))).sub(deep(uv().add(vec2(0, e)))).mul(4.5), 1));
      const l = saturate(dot(n, sun).mul(0.7).add(0.42)), rim = pow(float(1).sub(n.z), 2).mul(saturate(dot(n, sun))).mul(0.8), top = tall(positionWorld.xz), wet = smoothstep(top.add(10), top.sub(1.5), positionWorld.y);
      const lamp = smoothstep(0.62, 0.95, luminance(c.rgb)).mul(saturate(c.r.sub(c.b)).mul(2)).mul(U.night).mul(1.1), body = c.rgb.mul(U.amb.mul(0.90).add(U.sun.mul(l.mul(0.62)))).add(U.glow.mul(U.sun).mul(rim)).add(c.rgb.mul(lamp));
      return vec4(veil(mix(body, mix(U.shade, vec3(0.95), 0.62).mul(lit), wet.mul(0.92)), positionWorld, 210, 640), c.a.mul(o));
    })(); m.alphaTest = 0.30;
    const g = mesh(relief, m, 2); g.position.set(i.x, i.y, i.z); g.visible = false; return { ...i, mesh: g, o, sun, T, D, F, h, ready: false };
  });

  // ---------- 光橋：步行相連的是金色，傳送相連的是青色 ----------
  const spot = new Map(land.map((i) => [i.id, i])); {
    const p = [], q = [], idx = []; for (const l of links) {
      const a = spot.get(l.a), b = spot.get(l.b); if (!a || !b) continue; const A = new THREE.Vector3(a.x, a.y - 2, a.z), B = new THREE.Vector3(b.x, b.y - 2, b.z), len = A.distanceTo(B), dir = B.clone().sub(A).normalize(), S = A.clone().addScaledVector(dir, a.w * 0.40), E = B.clone().addScaledVector(dir, -b.w * 0.40), M = S.clone().lerp(E, 0.5); M.y += Math.min(30, len * 0.12);
      const c = new THREE.QuadraticBezierCurve3(S, M, E), n = 44; for (let i = 0; i <= n; i++) { const u = i / n, P = c.getPoint(u), t = c.getTangent(u), side = new THREE.Vector3(-t.z, 0, t.x).normalize(); for (const s of [-1, 1]) { p.push(P.x + side.x * s * 0.8, P.y, P.z + side.z * s * 0.8); q.push(u * len, s, l.walk ? 1 : 0, u); } if (i < n) { const k = p.length / 3 - 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    }
    if (idx.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aRoad', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(idx); const r = varying(attribute('aRoad', 'vec4')), m = basic({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      const run = fract(r.x.div(34).sub(U.t.mul(0.24))), flow = pow(run, 5).mul(smoothstep(1.0, 0.94, run)), edge = pow(smoothstep(1.0, 0.0, abs(r.y)), 1.6), // 一顆顆拖著尾巴的流光
        hue = mix(vec3(0.25, 0.95, 0.85), vec3(1.0, 0.74, 0.30), r.z), d = length(positionWorld.sub(cameraPosition)); m.colorNode = vec4(hue.mul(edge.mul(0.30).add(flow.mul(edge).mul(1.3))).mul(U.night.mul(0.7).add(0.65)), smoothstep(0, 0.06, r.w).mul(smoothstep(1, 0.94, r.w)).mul(smoothstep(520, 200, d))); mesh(g, m, 5);
    }
  }

  // ---------- 面向鏡頭的小圖：雲團、漂浮小島、仙鶴 ----------
  const flock = (count, cells, fill, { flap = 0, order = 7, soft = false }) => {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.instanceCount = count; const A = new Float32Array(count * 4), B = new Float32Array(count * 4), C = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) { const f = fill(i), c = cells[f.cell % cells.length]; A.set([f.x, f.y, f.z, f.s], i * 4); B.set([c[0], c[1], c[2], c[3]], i * 4); C.set([f.flip || 1, f.seed ?? Math.random(), f.ratio || c[4], f.a ?? 1], i * 4); }
    for (const [n, a] of [['iAt', A], ['iCell', B], ['iMore', C]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(a, 4)); const at = attribute('iAt', 'vec4'), cell = varying(attribute('iCell', 'vec4')), more = varying(attribute('iMore', 'vec4')), T = texture(none, vec2(0.5)), m = basic({ transparent: true, depthWrite: !soft, side: THREE.DoubleSide }), q = varying(positionGeometry.xy.add(0.5));
    let c0 = at.xyz; if (soft) c0 = vec3(at.x, at.y.add(tall(at.xz).mul(step(at.y, 40))), at.z); // 低處的雲團浮在雲面上，跟著起伏
    if (!soft && !flap) { const away = c0.sub(U.man), far = length(away); c0 = c0.add(away.div(max(far, 0.1)).mul(smoothstep(46, 6, far).mul(26))); } // 漂浮的小景會讓開航道
    if (flap) { const a = U.t.mul(0.10).add(more.y.mul(TAU)); c0 = c0.add(vec3(cos(a).mul(70), sin(a.mul(2.3)).mul(5), sin(a).mul(70))); }
    const c = varying(c0), size = at.w; m.positionNode = c0.add(U.right.mul(positionGeometry.x.mul(size).mul(more.z).mul(more.x))).add(U.up.mul(positionGeometry.y.mul(size)));
    const f = flap ? floor(mod(U.t.mul(5).add(more.y.mul(4)), 4)) : float(0), u = vec2(cell.x.add(q.x.add(f).mul(cell.z)), cell.y.add(q.y.mul(cell.w))), k = T.sample(u), d = length(c.sub(cameraPosition));
    const shade = soft ? mix(U.shade, vec3(1), smoothstep(0.35, 0.95, luminance(k.rgb))) : k.rgb; m.colorNode = vec4(veil(shade.mul(lit), c, soft ? 230 : 210, soft ? 560 : 640), k.a.mul(more.w).mul(soft ? smoothstep(8, 46, d).mul(smoothstep(500, 380, d)) : 1)); if (!soft) m.alphaTest = 0.4;
    mesh(g, m, order); return { T, A, B, C, g, count };
  };
  const rnd = (() => { let s = 20261230; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(), pick = (l) => l[Math.floor(rnd() * l.length)];
  const FAR = 500, banks = flock(lite ? 230 : 380, FLY.cloud, () => { const high = rnd() < 0.08, s = high ? 20 + rnd() * 22 : 10 + rnd() * rnd() * 30; return { x: rnd() * FAR * 2, z: rnd() * FAR * 2, y: high ? 62 + rnd() * 70 : s * 0.26, s, cell: Math.floor(rnd() * 99), flip: rnd() < 0.5 ? -1 : 1, seed: rnd(), a: high ? 0.7 : 0.95 }; }, { soft: true, order: 8 });
  // 雲團跟著人走（出了範圍就從另一頭進來），並由遠到近排好，前後才不會錯
  const seed = { A: banks.A.slice(), B: banks.B.slice(), C: banks.C.slice(), list: Array.from({ length: banks.count }, (_, i) => ({ i, x: 0, z: 0, d: 0 })) }, wrapTo = (v, c) => c - FAR + ((((v - c + FAR) % (FAR * 2)) + FAR * 2) % (FAR * 2));
  const drift = (c, fx, fz) => { for (const e of seed.list) { e.x = wrapTo(seed.A[e.i * 4] + clock * 1.6, c.x); e.z = wrapTo(seed.A[e.i * 4 + 2], c.z); e.d = (e.x - c.x) * fx + (e.z - c.z) * fz; } seed.list.sort((a, b) => b.d - a.d); seed.list.forEach((e, k) => { const i = e.i * 4; banks.A.set([e.x, seed.A[i + 1], e.z, seed.A[i + 3]], k * 4); for (const n of ['B', 'C']) for (let j = 0; j < 4; j++) banks[n][k * 4 + j] = seed[n][i + j]; }); for (const n of ['iAt', 'iCell', 'iMore']) banks.g.attributes[n].needsUpdate = true; };
  const kinds = { renjie: [0, 1, 2, 2], lingjie: [3, 4, 5, 2], xianjie: [6, 7, 8, 6] }[realm] || [0, 1, 2];
  const free = () => { for (let n = 0; n < 40; n++) { const a = rnd() * TAU, r = 60 + rnd() * 420, x = Math.cos(a) * r, z = Math.sin(a) * r; if (land.every((i) => Math.hypot(i.x - x, i.z - z) > i.w * 0.95)) return [x, z]; } return [500, 500]; };
  const deco = flock(lite ? 18 : 34, FLY.deco, () => { const [x, z] = free(); return { x, z, y: 9 + rnd() * 46, s: 7 + rnd() * 9, cell: pick(kinds), flip: rnd() < 0.5 ? -1 : 1, seed: rnd() }; }, { order: 3 });
  const cranes = flock(lite ? 6 : 15, FLY.crane, (i) => { const g = land[(i % 3) * 4 % land.length]; return { x: g.x + (i % 5) * 4, z: g.z + (i % 5) * 5, y: g.y + 26 + (i % 5) * 1.6, s: 4.2, cell: 0, flip: 1, seed: Math.floor(i / 5) * 0.31 + (i % 5) * 0.012 }; }, { flap: 1, order: 4 });

  // ---------- 目的地與所在地的光柱 ----------
  const pillar = (hue) => { const m = basic({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), a = num(0); m.colorNode = vec4(vec3(...hue).mul(smoothstep(1, 0.1, uv().y)).mul(sin(uv().y.mul(26).sub(U.t.mul(3))).mul(0.12).add(0.6)), a); const o = mesh(new THREE.CylinderGeometry(1.5, 3.2, 96, 20, 1, true), m, 5); o.visible = false; return { o, a }; };
  const here = pillar([1.0, 0.72, 0.28]), goal = pillar([0.25, 0.95, 0.85]);

  // ---------- 御劍的人：人是原畫，劍是真的模型 ----------
  const rider = new THREE.Group(); scene.add(rider); const jade = (col, hi, glow = 0) => { const m = basic(), n = normalize(varying(normalLocal)), l = saturate(n.y.mul(0.42).add(n.x.mul(0.34)).add(0.42)), z = positionLocal.z; m.colorNode = vec4(mix(vec3(...col), vec3(...hi), smoothstep(0.45, 0.95, l).add(N(vec2(z.mul(0.12), positionLocal.x.mul(0.3))).r.sub(0.5).mul(0.7)).saturate()).mul(U.amb.mul(0.8).add(U.sun.mul(l.mul(0.55)))).add(vec3(...hi).mul(glow)), 1); return m; };
  const blade = new THREE.BufferGeometry(); { const L = 5.4, W = 0.50, H = 0.17, B = 1.5, v = [[-W, 0, B], [0, H, B], [W, 0, B], [0, -H, B], [-W * 0.92, 0, -L + 1.0], [0, H, -L + 1.0], [W * 0.92, 0, -L + 1.0], [0, -H, -L + 1.0], [0, 0, -L]], f = [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 8], [5, 6, 8], [6, 7, 8], [7, 4, 8], [0, 3, 2], [0, 2, 1]]; blade.setAttribute('position', new THREE.Float32BufferAttribute(f.flatMap((t) => t.flatMap((i) => v[i])), 3)); blade.computeVertexNormals(); }
  const part = (g, m, x, y, z, ink = 0.035) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = 9; const e = basic({ side: THREE.BackSide }); e.colorNode = vec4(0.02, 0.03, 0.035, 1); e.positionNode = positionLocal.add(normalLocal.mul(ink)); const s = new THREE.Mesh(g, e); s.renderOrder = 9; o.add(s); rider.add(o); trash.push(g, m, e); return o; };
  const gold = () => jade([0.36, 0.22, 0.06], [1.0, 0.78, 0.36]); part(blade, jade([0.01, 0.20, 0.12], [0.30, 0.82, 0.50], 0.10), 0, 0, 0); for (const s of [-1, 1]) part(new THREE.ConeGeometry(0.13, 0.80, 8).rotateZ(-s * Math.PI / 2).rotateY(s * 0.38), gold(), s * 0.42, 0, 1.46, 0.025); part(new THREE.OctahedronGeometry(0.24, 1).scale(1, 0.6, 1.2), gold(), 0, 0, 1.56, 0.025); part(new THREE.CylinderGeometry(0.055, 0.075, 0.78, 8).rotateX(Math.PI / 2), jade([0.12, 0.03, 0.03], [0.52, 0.16, 0.12]), 0, 0, 2.05, 0.022); part(new THREE.OctahedronGeometry(0.115, 1), gold(), 0, 0, 2.48, 0.022);
  // 換了衣裝就用那一套的背影（飛昇的浮雕圖，上半是顏色），布衣才有入彎的另一張
  const base0 = look.split('_')[0], R = RITE[`${look}_rise`], suit = look !== base0 && R ? [0, R[2] / (R[1] + R[2]), 1, R[1] / (R[1] + R[2]), R[0] / R[1]] : null;
  const body = basic({ transparent: true, side: THREE.DoubleSide }), bodyT = texture(none), pose = uniform(new THREE.Vector4(0, 0, 0.25, 1)), sway = num(0); { const u = uv(), low = u.y, wind = sin(U.t.mul(7).add(u.y.mul(9))).mul(0.010).mul(smoothstep(0.75, 0.05, low)).mul(U.rush.mul(0.8).add(0.5)), k = bodyT.sample(vec2(pose.x.add(u.x.add(wind).clamp(0.004, 0.996).mul(pose.z)), pose.y.add(u.y.mul(pose.w)))); const cloth = dye ? k.rgb.mul(mix(vec3(...dye), vec3(1), smoothstep(0.06, 0.20, k.r.sub(k.b)).mul(smoothstep(0.35, 0.60, k.r)))) : k.rgb; body.colorNode = vec4(cloth.mul(U.amb.mul(0.95).add(U.sun.mul(0.50))), k.a); body.alphaTest = 0.25; }
  const man = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), body); man.renderOrder = 10; rider.add(man); trash.push(man.geometry, body);

  // ---------- 劍尾的光帶與疾風 ----------
  const TAIL = 46, tail = new THREE.BufferGeometry(), tp = new Float32Array((TAIL + 1) * 6), tu = new Float32Array((TAIL + 1) * 4), path = []; { const idx = []; for (let i = 0; i <= TAIL; i++) { tu.set([0, i / TAIL, 1, i / TAIL], i * 4); if (i < TAIL) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } tail.setAttribute('position', new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage)); tail.setAttribute('uv', new THREE.BufferAttribute(tu, 2)); tail.setIndex(idx); const m = basic({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), mid = smoothstep(0.5, 0.0, abs(uv().x.sub(0.5))); m.colorNode = vec4(mix(vec3(0.10, 0.75, 0.55), vec3(0.75, 1.0, 0.90), pow(mid, 3)).mul(mid).mul(pow(uv().y.oneMinus(), 1.6)).mul(1.15), U.rush.mul(0.75).add(0.12)); mesh(tail, m, 8); }
  { const n = lite ? 16 : 34, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1), A = new Float32Array(n * 4); g.index = b.index; g.setAttribute('position', b.attributes.position); g.instanceCount = n; for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = 3.2 + rnd() * 7; A.set([Math.cos(a) * r, Math.sin(a) * r * 0.75, rnd() * 60, 2 + rnd() * 5], i * 4); } g.setAttribute('iAt', new THREE.InstancedBufferAttribute(A, 4)); const at = attribute('iAt', 'vec4'), m = basic({ transparent: true, depthWrite: false }), z = mod(at.z.add(U.t.mul(95)), 60).sub(46), len = at.w.mul(U.rush); m.positionNode = vec3(at.x.add(positionLocal.x.mul(0.035)), at.y.add(positionLocal.x.mul(0.035)), z.add(positionLocal.y.mul(len))); m.colorNode = vec4(vec3(0.97).mul(lit), smoothstep(0.55, 1.0, U.rush).mul(0.55).mul(smoothstep(0.5, 0, abs(uv().y.sub(0.5))))); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 11; cam.add(o); scene.add(cam); trash.push(g, m); }

  // ---------- 後製：輝光、柔邊、紙紋 ----------
  const main = pass(scene, cam), glow = lite ? null : bloom(main.getTextureNode(), 0.30, 0.45, 1.12), post = new THREE.RenderPipeline(renderer), paper = texture(noise, screenCoordinate.xy.div(vec2(311, 283))), vig = mix(float(0.74), float(1), smoothstep(1.0, 0.36, screenUV.sub(0.5).length()));
  const all = (glow ? main.rgb.add(glow.rgb) : main.rgb).mul(vig).mul(float(1).add(paper.g.sub(0.5).mul(0.7).add(paper.b.sub(0.5).mul(1.0)).mul(0.040))); post.outputNode = fxaa(vec4(all, 1));

  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), fwd = new THREE.Vector3(), side = new THREE.Vector3(); let first = true, roll = 0, spin = 0, lift = 0;
  const api = {
    scene, cam, stat, land, lift: 0, // lift：把畫面往上推，讓出下方的說明卡
    ready: Promise.all([load(`sky-${realm}`, true, true).then((t) => { skyT.value = t; }), load('cloud').then((t) => { banks.T.value = t; }), load('sea', false, true).then((t) => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; seaT.value = t; }), load('deco').then((t) => { deco.T.value = t; cranes.T.value = t; }), load(suit ? `rite/${look}_rise` : 'rider').then((t) => { bodyT.value = t; })]),
    // 由近到遠一座一座載入
    async stream(from) { for (const i of [...land].sort((a, b) => Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z))) { try { const t = await load(i.id.replace(/^w-/, '')); if (api.gone) return; i.T.value = i.D.value = t; i.ready = true; i.mesh.visible = true; } catch { stat.missing = (stat.missing || 0) + 1; } } },
    light(L, night) { U.sun.value.set(...L.sun); U.amb.value.set(...L.amb.map((v, i) => v + night * [0.10, 0.12, 0.17][i])); const [x, y, z] = L.dir; U.dir.value.set(x, y * 0.72, -Math.abs(z) - 0.35).normalize(); U.night.value = night; },
    mark(cur, target) { for (const [p, id] of [[here, cur], [goal, target]]) { const i = spot.get(id); p.o.visible = !!i; if (i) p.o.position.set(i.x, i.y + 42, i.z); } goal.o.visible &&= target !== cur; },
    size(w, h, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    // 島在畫面上的位置（給名牌用）：[x, y, 距離]，不在前方時回傳 null
    where(i, w, h) { tmp.set(i.x, i.y + i.h * 0.52, i.z); const d = tmp.distanceTo(cam.position); tmp.project(cam); return tmp.z > 1 || tmp.z < -1 ? null : [(tmp.x * 0.5 + 0.5) * w, (0.5 - tmp.y * 0.5) * h, d]; },
    render(P, ms) {
      const dt = Math.min(100, ms) / 1000; if (!still) clock += dt; U.t.value = clock; const rush = Math.min(1, P.speed / 90), hover = P.mode === 'hover' ? 1 : 0; U.rush.value += (rush - U.rush.value) * Math.min(1, dt * 4);
      fwd.set(Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)); side.set(Math.cos(P.yaw), 0, Math.sin(P.yaw)); const bob = still ? 0 : Math.sin(clock * 1.7) * 0.18;
      // 鏡頭在身後偏上，轉彎時往外甩；停在島前時退遠、略偏一側，島和人都看得到
      if (hover && !still) spin += dt * 0.16; const isle = hover && spot.get(P.near), off = isle ? Math.sin(spin) * 0.16 + 0.10 : 0, back = 10.5 + rush * 3.5 + hover * 3, up = 3.7 + hover * 0.6; tmp.set(P.x, P.y + bob, P.z).addScaledVector(fwd, -back * Math.cos(off)).addScaledVector(side, back * Math.sin(off) - P.bank * 1.6); tmp.y += up - fwd.y * back * 0.35;
      tmp2.set(P.x, P.y + 1.9, P.z).addScaledVector(fwd, 16); if (isle) tmp2.lerp(aim.set(isle.x, isle.y + 4, isle.z), 0.45); tmp.x -= P.x; tmp.y -= P.y + bob; tmp.z -= P.z; tmp2.sub(rider.position.set(P.x, P.y + bob, P.z)); eye.lerp(tmp, first || still ? 1 : 1 - Math.exp(-dt * 4.2)); // 平滑的是「相對於人」的位置，飛再快也不會被甩開
       api.look ??= tmp2.clone(); api.look.lerp(tmp2, first || still ? 1 : 1 - Math.exp(-dt * 7)); first = false; tmp2.copy(api.look).add(rider.position);
      cam.position.set(P.x, P.y + bob, P.z).add(eye); if (cam.position.y < -2) cam.position.y = -2; cam.up.set(0, 1, 0); cam.lookAt(tmp2); roll += (P.bank * 0.24 - roll) * Math.min(1, dt * 4); cam.rotateZ(-roll); cam.fov = 56 + U.rush.value * 13; cam.updateProjectionMatrix(); lift += (api.lift - lift) * Math.min(1, dt * 4); cam.projectionMatrix.elements[9] -= lift; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(); drift(cam.position, Math.sin(P.yaw), -Math.cos(P.yaw)); U.at.value.copy(cam.position); U.man.value.copy(rider.position); U.right.value.setFromMatrixColumn(cam.matrixWorld, 0); U.up.value.setFromMatrixColumn(cam.matrixWorld, 1);
      // 島面向鏡頭，但只轉到八成
      for (const i of land) { if (!i.ready) continue; const a = Math.atan2(cam.position.x - i.x, cam.position.z - i.z), lag = Math.sin(a * 1.0 + i.x) * 0.30; i.mesh.rotation.y = a + lag; i.mesh.position.y = i.y + (still ? 0 : Math.sin(clock * 0.45 + i.x) * 0.7); i.o.value = Math.min(1, i.o.value + dt * 1.4); const s = U.dir.value, c = Math.cos(-(a + lag)), q = Math.sin(-(a + lag)); i.sun.value.set(s.x * c + s.z * q, s.y, Math.max(0.15, -s.x * q + s.z * c)).normalize(); const d = Math.hypot(cam.position.x - i.x, cam.position.z - i.z); i.mesh.renderOrder = 2 - d / 5000; i.mesh.visible = true; }
      rider.position.set(P.x, P.y + bob, P.z); rider.rotation.set(0, 0, 0); rider.rotateY(-P.yaw); rider.rotateX(P.pitch); rider.rotateZ(-P.bank * 0.8);
      const lean = Math.abs(P.bank) > 0.30, set = suit || FLY.rider[`${base0}_${lean ? 'turn' : 'go'}`], tallM = 3.55; pose.value.set(set[0], set[1], set[2], set[3]); man.scale.set(tallM * set[4] * (lean && P.bank < 0 ? -1 : 1), tallM, 1); man.position.set(0, tallM * 0.5 + 0.02, 0.35); man.rotation.set(-0.10 - U.rush.value * 0.14, 0, 0);
      // 光帶：記下劍尾走過的地方
      tmp.set(P.x, P.y + bob, P.z).addScaledVector(fwd, -1.6); if (!path.length || path[0].p.distanceTo(tmp) > 0.55) { path.unshift({ p: tmp.clone(), s: side.clone().multiplyScalar(0.5 + U.rush.value * 0.35) }); path.length = Math.min(path.length, TAIL + 1); }
      for (let i = 0; i <= TAIL; i++) { const q = path[Math.min(i, path.length - 1)], p = i ? q.p : tmp, w = 1 - i / TAIL * 0.7; tp.set([p.x - q.s.x * w, p.y, p.z - q.s.z * w, p.x + q.s.x * w, p.y, p.z + q.s.z * w], i * 6); } tail.attributes.position.needsUpdate = true; here.a.value = 0.30 + 0.08 * Math.sin(clock * 2); goal.a.value = 0.42 + 0.12 * Math.sin(clock * 3);
      renderer.info.reset?.(); post.render(); stat.frames++; const r = renderer.info.render; stat.tris = r.triangles; stat.calls = r.drawCalls ?? r.calls;
    },
    dispose() { api.gone = true; for (const t of trash) t.dispose?.(); post.dispose?.(); main.dispose?.(); glow?.dispose?.(); },
  };
  return api;
}
