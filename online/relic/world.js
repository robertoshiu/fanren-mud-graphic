// 法寶檢視的 3D 世界：立體模型來自原畫（art/tools/carve.py），貼圖由正面投影，圓身的側面依圓周取色。只負責畫。
import * as THREE from 'three/webgpu';
import { Fn, abs, asin, atan, attribute, cameraPosition, clamp, cos, dot, float, floor, fract, length, luminance, max, min, mix, normalize, pass, positionGeometry, positionWorld, pow, reflect, saturate, screenCoordinate, screenUV, sin, smoothstep, texture, uniform, uv, varying, vec2, vec3, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { RELIC } from './relic.gen.js';
import { LOOK, SKY } from './plan.js';

const TAU = Math.PI * 2, num = (v = 0) => uniform(v), v3 = (a = [0, 0, 0]) => uniform(new THREE.Vector3(...a));
const raw = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
// 模型檔：位置（16 位元）、貼圖座標（正面、側面）、法線與環境遮蔽、是否圓身、索引
export function unpack(j) {
  const n = j.n, p = new Int16Array(raw(j.p)), q = new Uint16Array(raw(j.uv)), r = new Int8Array(raw(j.nr)), d = new Uint8Array(raw(j.sd)), P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 4), S = new Float32Array(n);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = p[i * 3 + k] / j.k; N[i * 3 + k] = r[i * 4 + k] / 127; A[i * 4 + k] = q[i * 3 + k] / 60000; } A[i * 4 + 3] = r[i * 4 + 3] / 127; S[i] = d[i]; }
  return { P, N, A, S, I: new Uint16Array(raw(j.i)) };
}

export function createRelic3({ renderer, base, noise, lite = false, still = false }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1.6, 0.1, 200), loader = new THREE.TextureLoader(), trash = [], stat = { frames: 0, tris: 0, calls: 0 }, cache = new Map();
  const load = (f, { srgb = true, wrap = false } = {}) => loader.loadAsync(`${base}${f}.webp`).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; trash.push(t); return t; });
  const dot1 = (...c) => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; trash.push(t); return t; }, blank = dot1(34, 38, 44, 255);
  const U = { t: num(), c: v3([0.5, 0.8, 1]), right: v3([1, 0, 0]), up: v3([0, 1, 0]), eye: v3([0, 0, 5]), key: v3([-0.4, 0.7, 0.6]), show: num(0), lock: num(0) }, N2 = (p) => texture(noise, p).level(0);
  const basic = (o = {}) => Object.assign(new THREE.MeshBasicNodeMaterial(o), { forceSinglePass: true }), put = (g, m, order = 0, to = scene) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; to.add(o); trash.push(g, m); return o; };
  const sat = (c) => max(c.r, max(c.g, c.b)).sub(min(c.r, min(c.g, c.b)));

  // ---------- 藏寶閣 ----------
  const skyT = texture(blank, vec2(0.5)), hall = (d, blur = 0) => { const e = asin(clamp(d.y, -0.999, 0.999)), a = atan(d.x, d.z.negate()).div(TAU).mul(4); return skyT.sample(vec2(a.add(0.5), float(0.50).add(e.div(0.80)).clamp(0.02, 0.98))).level(blur).rgb; };
  put(new THREE.SphereGeometry(60, 32, 16), Object.assign(basic({ side: THREE.BackSide, depthWrite: false, depthTest: false }), { colorNode: Fn(() => { const d = normalize(positionGeometry), c = hall(d, 1.0), l = luminance(c); return vec4(mix(vec3(l), c, 0.72).mul(0.34).mul(mix(vec3(1), U.c, 0.22)).mul(smoothstep(-1.1, 0.35, d.y).mul(0.6).add(0.4)), 1); })(), positionNode: positionGeometry.add(U.eye) }), -10);
  // 石座：石面紋理沿用洞府的岩地，中央是發光的陣紋
  const landT = texture(blank, vec2(0.5)), FLOOR = -1.42; {
    const prof = [[0.001, 0], [1.02, 0], [1.10, -0.05], [1.10, -0.16], [1.22, -0.20], [1.24, -0.42], [1.46, -0.50], [1.50, -0.80], [1.30, -1.5], [0.7, -3.0], [0.001, -3.2]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), g = new THREE.LatheGeometry(prof, 72), m = basic(), n = normalize(varying(attribute('normal', 'vec3')));
    m.colorNode = Fn(() => { const p = positionWorld, w = abs(n).pow(3), s = w.x.add(w.y).add(w.z), c = landT.sample(p.zy.mul(0.30)).rgb.mul(w.x).add(landT.sample(p.xz.mul(0.30)).rgb.mul(w.y)).add(landT.sample(p.xy.mul(0.30)).rgb.mul(w.z)).div(s), R = length(p.xz), l = saturate(dot(n, normalize(U.key))).mul(0.5).add(0.16), a = atan(p.z, p.x), top = smoothstep(0.7, 0.95, n.y), ring = (r, w2) => smoothstep(w2, w2 * 0.35, abs(R.sub(r)));
      const tick = smoothstep(0.42, 0.5, abs(fract(a.div(TAU).mul(48)).sub(0.5))).mul(smoothstep(0.70, 0.72, R)).mul(smoothstep(0.86, 0.84, R)), petal = smoothstep(0.045, 0.012, abs(R.sub(abs(sin(a.mul(4).add(U.t.mul(0.12)))).mul(0.20).add(0.36)))), lines = max(max(ring(0.90, 0.014), ring(0.66, 0.010)), max(tick.mul(0.8), petal.mul(0.8))).mul(top), pulse = sin(U.t.mul(1.6).sub(R.mul(5))).mul(0.25).add(0.75), shade = smoothstep(0.0, 0.9, R).mul(0.55).add(0.45);
      return vec4(c.mul(0.9).mul(l).mul(mix(float(1), shade, top)).add(U.c.mul(lines).mul(pulse).mul(1.25)).add(U.c.mul(smoothstep(1.25, 0, R)).mul(0.05)).mul(smoothstep(-3.4, -1.3, p.y)), 1); })(); const o = put(g, m); o.position.y = FLOOR;
  }

  // ---------- 微粒與異象 ----------
  const R = rng(20261230), KIND = { mist: [90, 0.34, 0.12, 0.10], frost: [120, 0.035, 0.10, 1.1], gold: [110, 0.026, 0.16, 1.2], ember: [130, 0.036, 0.42, 1.5], bolt: [70, 0.028, 0.5, 1.2], star: [120, 0.030, 0.05, 1.3], water: [110, 0.040, 0.22, 0.9], soul: [60, 0.42, 0.18, 0.11], feather: [34, 0.10, -0.12, 0.75], swords: [80, 0.026, 0.14, 1.1], rings: [80, 0.026, 0.10, 1.0], eight: [80, 0.026, 0.12, 1.0] }, MAX = 130;
  const quads = (n, names) => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.instanceCount = n; trash.push(g, b); return [g, ...names.map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; })]; };
  const [mg, mA, mB] = quads(MAX, ['iAt', 'iMore']); { const at = attribute('iAt', 'vec4'), more = attribute('iMore', 'vec4'), life = varying(fract(at.y.add(U.t.mul(more.y)))), a = at.x.add(U.t.mul(more.w)), m = basic({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), p = varying(positionGeometry.xy), s = varying(more.z), c0 = vec3(cos(a).mul(at.z), life.mul(2.9).sub(1.4), sin(a).mul(at.z)); m.positionNode = c0.add(U.right.mul(positionGeometry.x.mul(at.w))).add(U.up.mul(positionGeometry.y.mul(at.w))); m.colorNode = vec4(U.c.mul(pow(smoothstep(0.5, 0, length(p)), 2)).mul(s), smoothstep(0, 0.18, life).mul(smoothstep(1, 0.65, life)).mul(U.show)); const o = new THREE.Mesh(mg, m); o.frustumCulled = false; o.renderOrder = 7; scene.add(o); trash.push(m); }
  const motes = (kind) => { const [n, size, speed, power] = KIND[kind] || KIND.gold; for (let i = 0; i < MAX; i++) { const on = i < (lite ? n * 0.5 : n); mA.array.set([R() * TAU, R(), 0.55 + R() * 1.25, on ? size * (0.5 + R()) : 0], i * 4); mB.array.set([0, speed * (0.5 + R() * 0.8), power, (R() - 0.35) * 0.35], i * 4); } mA.needsUpdate = mB.needsUpdate = true; };
  // 電光：幾條繞著法寶的折線，每次閃現換形狀
  const BOLT = 5, SEG = 12, bp = new Float32Array(BOLT * SEG * 6), bg = new THREE.BufferGeometry(), ba = num(0); { const idx = []; for (let b = 0; b < BOLT; b++) for (let i = 0; i < SEG - 1; i++) { const k = (b * SEG + i) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } bg.setAttribute('position', new THREE.BufferAttribute(bp, 3).setUsage(THREE.DynamicDrawUsage)); bg.setIndex(idx); const m = basic({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); m.colorNode = vec4(mix(U.c, vec3(1), 0.55).mul(2.2), ba); put(bg, m, 8).visible = true; }
  const zap = () => { for (let b = 0; b < BOLT; b++) { const on = R() < 0.7; let a = R() * TAU, y = -0.7 + R() * 1.3, r = 0.75 + R() * 0.3; for (let i = 0; i < SEG; i++) { a += (R() - 0.4) * 0.26; y += (R() - 0.42) * 0.22; const w = on ? 0.008 * (1 - i / SEG) : 0, x = Math.cos(a) * r, z = Math.sin(a) * r; bp.set([x, y - w, z, x, y + w, z], (b * SEG + i) * 6); } } bg.attributes.position.needsUpdate = true; };
  // 五色環、八靈光球、星圖環
  const hoop = [0, 1, 2, 3, 4].map((i) => { const m = basic({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), col = v3([1, 1, 1]), a = num(0), ang = uv().x; m.colorNode = vec4(col.mul(pow(sin(ang.mul(TAU).add(U.t.mul(1.4 + i * 0.3))).mul(0.5).add(0.5), 3).mul(1.4).add(0.35)), a.mul(U.show)); const o = put(new THREE.TorusGeometry(1, 0.006, 5, 90), m, 6); o.visible = false; return { o, col, a }; });
  const FIVE = [[1, 0.85, 0.5], [0.45, 0.9, 0.5], [0.4, 0.7, 1], [1, 0.45, 0.3], [0.85, 0.65, 0.4]];

  // ---------- 法寶本體 ----------
  let cur = null; const holder = new THREE.Group(); scene.add(holder);
  function body(g, T, id, { copy = false } = {}) {
    const L = LOOK[id] || {}, [W, H, Z] = RELIC[id], K = Z / (H + Z), tex = texture(T, vec2(0.5)), a = varying(attribute('aMap', 'vec4')), round = varying(attribute('aRound', 'float')), n0 = varying(attribute('normal', 'vec3')), P = varying(positionGeometry);
    const cu = (p) => vec2(p.x, p.y.mul(1 - K).add(K)), hu = (p) => tex.sample(vec2(p.x.mul(0.5), p.y.mul(K)).clamp(vec2(0.003, 0.003), vec2(0.497, K - 0.003))).r, asp = W / H;
    const shape = () => { const p = positionGeometry, y = p.y, t = U.t; let q = p; if (L.move === 'flap') q = vec3(p.x.mul(cos(sin(t.mul(1.7)).mul(0.16).add(0.16))), y.add(sin(t.mul(1.7)).mul(abs(p.x)).mul(0.03)), p.z.sub(pow(abs(p.x), 1.4).mul(sin(t.mul(1.7)).mul(0.22).add(0.24)))); if (L.move === 'flame') q = vec3(p.x.add(sin(t.mul(2.6).add(y.mul(5))).mul(0.035).mul(smoothstep(-0.4, 1, y))), y, p.z.add(cos(t.mul(2.1).add(y.mul(4))).mul(0.030).mul(smoothstep(-0.4, 1, y)))); if (L.move === 'cloth') q = vec3(p.x, y, p.z.add(sin(t.mul(1.8).add(y.mul(4)).add(p.x.mul(3))).mul(0.055).mul(smoothstep(0.62, -0.6, y)))); if (L.move === 'silk') q = vec3(p.x, y, p.z.add(sin(t.mul(1.2).add(p.x.mul(4))).mul(0.03).mul(smoothstep(0.92, 0.5, abs(p.x))))); if (L.move === 'fan') q = vec3(p.x, y, p.z.add(sin(t.mul(1.5)).mul(0.07).mul(smoothstep(-0.5, 1, y)))); return q; };
    const holderN = uniform(new THREE.Matrix3()), m = basic({ side: THREE.DoubleSide }); m.positionNode = shape();
    m.colorNode = Fn(() => {
      const n = normalize(n0), only = smoothstep(1.4, 1.6, round), wz = pow(abs(n.z), 9).add(0.00001).mul(only.oneMinus()), wx = pow(abs(n.x), 9).mul(round.min(1)).max(only), s = wz.add(wx), fu = a.xy, su = vec2(a.z, a.y), c = tex.sample(cu(fu.clamp(0.003, 0.997))).rgb.mul(wz).add(tex.sample(cu(su.clamp(0.003, 0.997))).rgb.mul(wx)).div(s);
      // 起伏：正面與側面各取一次梯度，推動法線
      const e = 0.006, d = (p) => vec2(hu(p.sub(vec2(e, 0))).sub(hu(p.add(vec2(e, 0)))), hu(p.sub(vec2(0, e * asp))).sub(hu(p.add(vec2(0, e * asp))))), df = d(fu), ds = d(su), bump = 0.9, N0 = normalize(n.add(vec3(df.x, df.y, 0).mul(bump).mul(wz.div(s))).add(vec3(0, ds.y, ds.x).mul(bump).mul(wx.div(s)))), Nw = normalize(holderN.mul(N0));
      const V = normalize(cameraPosition.sub(positionWorld)), KEY = normalize(U.key), l = saturate(dot(Nw, KEY)), back = saturate(dot(Nw, normalize(vec3(KEY.x.negate(), 0.25, KEY.z.negate())))), H2 = normalize(KEY.add(V)), gold = smoothstep(0.05, 0.26, c.r.sub(c.b)).mul(smoothstep(0.16, 0.50, luminance(c))), dark = smoothstep(0.30, 0.02, sat(c)).mul(smoothstep(0.05, 0.25, luminance(c))), metal = saturate(gold.add(dark.mul(0.45))).mul(L.gloss ?? 0.6), rough = mix(float(3.6), float(1.6), saturate(metal));
      const env = hall(reflect(V.negate(), Nw), rough), fres = pow(float(1).sub(saturate(dot(Nw, V))), 4), spec = pow(saturate(dot(Nw, H2)), mix(float(18), float(70), saturate(metal))).mul(L.gloss ?? 0.6), ao = a.w;
      const diff = c.mul(vec3(0.32, 0.35, 0.42).add(vec3(0.78, 0.73, 0.65).mul(l)).add(U.c.mul(back).mul(0.42))), refl = env.mul(1.6).mul(mix(vec3(0.9), c.mul(1.7).add(0.12), gold)).mul(metal.mul(0.62).add(fres.mul(0.40)).add(0.02)), bright = smoothstep(0.20, 0.62, luminance(c)).mul(smoothstep(0.22, 0.52, sat(c))), pulse = sin(U.t.mul(1.7).add(P.y.mul(3))).mul(0.22).add(0.78);
      const lit = diff.mul(metal.mul(0.30).oneMinus()).add(refl).add(vec3(1, 0.96, 0.88).mul(spec).mul(metal.mul(0.9).add(0.12))).mul(ao.mul(0.75).add(0.25)).add(c.mul(bright).mul(pulse).mul((L.glow ?? 0.6) * 0.62)).add(U.c.mul(fres).mul(0.34));
      const stone = vec3(luminance(c)).mul(0.16).add(0.02).mul(l.mul(1.1).add(0.35)).add(U.c.mul(fres).mul(0.30)); // 還沒取得：只看得出輪廓
      return vec4(mix(lit, stone, U.lock), 1);
    })();
    const ink = basic({ side: THREE.BackSide }); ink.colorNode = vec4(0.012, 0.016, 0.022, 1); ink.positionNode = shape().add(attribute('normal', 'vec3').mul(mix(float(copy ? 0.02 : 0.0085), float(0.0015), smoothstep(1.4, 1.6, attribute('aRound', 'float')))));
    return { m, ink, holderN };
  }
  const file = (id) => fetch(`${base}relic/${id}.json`).then((r) => { if (!r.ok) throw new Error(`${id} ${r.status}`); return r.json(); }), solid = (j) => { const D = unpack(j), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(D.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D.N, 3)); g.setAttribute('aMap', new THREE.BufferAttribute(D.A, 4)); g.setAttribute('aRound', new THREE.BufferAttribute(D.S, 1)); g.setIndex(new THREE.BufferAttribute(D.I, 1)); trash.push(g); return g; };
  const model = (id) => { if (!cache.has(id)) cache.set(id, Promise.all([file(id), load(`relic/${id}`), LOOK[id].fx === 'swords' ? file(`${id}-lo`) : null]).then(([j, t, lo]) => { const g = solid(j); return { g, t, lo: lo && solid(lo), tris: g.index.count / 3 }; }).catch((e) => { cache.delete(id); throw e; })); return cache.get(id); };
  // 換一件：載入後才換，換的時候原地化光
  async function show(id, { locked = false } = {}) {
    const L = LOOK[id]; if (!L) return false; const token = api.token = (api.token || 0) + 1, M = await model(id); if (api.gone || token !== api.token) return false;
    for (const o of [...holder.children]) { holder.remove(o); o.traverse((q) => q.material?.dispose()); } cur = { id, L, parts: [], tris: M.tris }; const { m, ink, holderN } = body(M.g, M.t, id), solo = new THREE.Group(); holder.add(solo); for (const [mat, ord] of [[ink, 2], [m, 3]]) { const o = new THREE.Mesh(M.g, mat); o.frustumCulled = false; o.renderOrder = ord; solo.add(o); o.material = mat; } cur.solo = solo; cur.N = holderN; cur.swarm = null;
    if (L.fx === 'swords' && !locked) { const s = body(M.lo, M.t, id, { copy: true }), n = lite ? 8 : 14; cur.swarm = { N: s.holderN, list: Array.from({ length: n }, (_, i) => { const o = new THREE.Group(); for (const mat of [s.ink, s.m]) { const q = new THREE.Mesh(M.lo, mat); q.frustumCulled = false; q.renderOrder = 2; o.add(q); } o.scale.setScalar(0.24); holder.add(o); return { o, a: i / n * TAU, k: i % 2 }; }) }; }
    U.c.value.set(...L.c); U.lock.value = locked ? 1 : 0; U.show.value = 0; motes(locked ? 'mist' : L.fx); hoop.forEach((h, i) => { const on = !locked && (L.fx === 'rings' || (L.fx === 'star' && i < 3) || (L.fx === 'water' && i < 2)); h.o.visible = on; h.col.value.set(...(L.fx === 'rings' ? FIVE[i] : L.c)); h.a.value = on ? 0.8 : 0; }); return true;
  }

  const main = pass(scene, cam), glow = lite ? null : bloom(main.getTextureNode(), 0.36, 0.55, 1.0), post = new THREE.RenderPipeline(renderer), paper = texture(noise, screenCoordinate.xy.div(vec2(311, 283))), vig = mix(float(0.50), float(1), smoothstep(1.0, 0.30, screenUV.sub(0.5).length())), all = (glow ? main.rgb.add(glow.rgb) : main.rgb).mul(vig).mul(float(1).add(paper.g.sub(0.5).mul(0.7).add(paper.b.sub(0.5)).mul(0.045))); post.outputNode = fxaa(vec4(all, 1));
  const view = { yaw: 0.5, pitch: 0.14, zoom: 1, w: 1, h: 1, side: 0, lift: 0, touched: -1e9 }, tmp = new THREE.Vector3(); let clock = 0, spin = 0, flash = 0;
  const api = {
    scene, cam, stat, view, show, clear() { for (const o of [...holder.children]) { holder.remove(o); o.traverse((q) => q.material?.dispose()); } cur = null; }, side: 0, lift: 0, get id() { return cur?.id || null; }, get facts() { return cur && { id: cur.id, tris: cur.tris }; },
    ready: Promise.all([load('relic/hall').catch(() => load('cave/sky-xianjie')).then((t) => { t.wrapS = THREE.MirroredRepeatWrapping; skyT.value = t; }), load('cave/ground', { wrap: true }).then((t) => { landT.value = t; })]),
    size(w, h, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); view.w = w; view.h = h; cam.aspect = w / h; },
    orbit(dx, dy) { view.yaw -= dx; view.pitch = Math.min(1.3, Math.max(-0.5, view.pitch + dy)); view.touched = clock; },
    zoom(k) { view.zoom = Math.min(2.4, Math.max(0.65, view.zoom * k)); view.touched = clock; },
    render(ms) {
      const dt = Math.min(100, ms) / 1000; if (!still) clock += dt; U.t.value = clock; U.show.value = Math.min(1, U.show.value + dt * 0.9); const s = U.show.value, pop = still ? 1 : 1 - (1 - s) ** 3; if (!still && clock - view.touched > 2.4) spin += dt * 0.42;
      const d = (view.w < view.h ? 7.6 : 5.6) / view.zoom, yaw = view.yaw, c = Math.cos(view.pitch); cam.position.set(Math.sin(yaw) * c * d, Math.sin(view.pitch) * d, Math.cos(yaw) * c * d); cam.lookAt(0, -0.12, 0); cam.updateProjectionMatrix(); const k = Math.min(1, dt * 5); view.side += (api.side - view.side) * k; view.lift += (api.lift - view.lift) * k; cam.projectionMatrix.elements[8] -= view.side; cam.projectionMatrix.elements[9] -= view.lift; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
      U.eye.value.copy(cam.position); U.right.value.setFromMatrixColumn(cam.matrixWorld, 0); U.up.value.setFromMatrixColumn(cam.matrixWorld, 1); U.key.value.set(Math.sin(yaw - 0.7), 0.85, Math.cos(yaw - 0.7));
      if (cur) {
        const L = cur.L, g = cur.solo; g.position.y = (still ? 0 : Math.sin(clock * 1.1) * 0.035) - (1 - pop) * 0.35; g.rotation.set(0, spin, L.spin === 'disc' ? clock * 0.55 : L.spin === 'slow' ? clock * 0.22 : 0, 'YXZ'); g.scale.setScalar((0.72 + pop * 0.28) * (L.size || 1)); g.updateMatrixWorld(true); cur.N.value.setFromMatrix4(g.matrixWorld).multiplyScalar(1 / g.scale.x);
        if (cur.swarm) { for (const q of cur.swarm.list) { const a = q.a + clock * (q.k ? 0.5 : -0.34), r = q.k ? 1.25 : 0.95; q.o.position.set(Math.cos(a) * r, Math.sin(clock * 1.3 + q.a * 3) * 0.12 + (q.k ? -0.1 : 0.35), Math.sin(a) * r); q.o.rotation.set(0, -a, 0); q.o.scale.setScalar(0.24 * pop); } cur.swarm.N.value.identity(); }
        if (L.fx === 'bolt' && !U.lock.value) { flash -= dt; if (flash <= 0 && !still) { zap(); flash = 0.35 + R() * 1.1; ba.value = 1; } ba.value *= Math.exp(-dt * 7); } else ba.value = 0;
        hoop.forEach((h, i) => { if (!h.o.visible) return; const q = clock * (0.3 + i * 0.12) + i * 1.3, r = (L.fx === 'rings' ? 1.02 + i * 0.07 : 1.15 + i * 0.12) * (0.6 + pop * 0.4); h.o.scale.setScalar(r); if (L.fx === 'rings') { h.o.position.y = -0.55 + i * 0.27; h.o.rotation.set(Math.PI / 2 + Math.sin(q) * 0.14, Math.cos(q) * 0.14, 0); } else h.o.rotation.set(Math.PI / 2 + 0.5 * Math.sin(q), q, 0); });
      }
      renderer.info.reset?.(); post.render(); stat.frames++; const r = renderer.info.render; stat.tris = r.triangles; stat.calls = r.drawCalls ?? r.calls;
    },
    dispose() { api.gone = true; for (const o of [...holder.children]) holder.remove(o); for (const t of trash) t.dispose?.(); post.dispose?.(); main.dispose?.(); glow?.dispose?.(); },
  };
  return api;
}
