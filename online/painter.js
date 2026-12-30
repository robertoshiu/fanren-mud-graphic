// 線上版的原畫繪圖層：場景與人物用 Three.js 畫在底下的畫布，其餘（名牌、血條、天氣、招名、傷害數字）仍由 gfx/stage.js 負責。
// 只接收「這一格要畫什麼」，不認得遊戲規則；任何錯誤都回報給舞台，舞台改用原本的畫法。
import { picture, where } from './pack.js';
import { tinted } from './dye.js';
import { armed, compose } from './arms.js';
import { PACK } from './cast.pack.js';
import * as THREE from 'three/webgpu';
import { Fn, pass, texture, uniform, uv, vec2, vec3, vec4, float, mix, smoothstep, max, dot, normalize, pow, sin, time, screenUV, screenCoordinate, saturate, luminance, positionLocal } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { createEffects } from './effects.js';
import { settle } from './motion.js';
import { createSprites } from './sprites.js';

const ART = 1.6;            // 母圖寬高比
const FEET = 0.62;          // 人物腳底在母圖由上往下的位置（見 art/blender/kit.py 的鏡位）
const MAX = 26;             // 同時最多幾個人物（含殘影）

// 十二時辰的燈光：由四個基準（子、卯、午、酉）內插，每刻都不同
const KEY = [
  { at: 0, dir: [0.60, 0.70, 0.35], sun: [0.30, 0.42, 0.70], amb: [0.10, 0.13, 0.21], fog: [0.13, 0.18, 0.29], top: [0.035, 0.055, 0.12], haze: 0.62 },
  { at: 3, dir: [0.85, 0.35, 0.42], sun: [1.30, 1.02, 0.84], amb: [0.44, 0.46, 0.54], fog: [0.95, 0.84, 0.78], top: [0.50, 0.58, 0.70], haze: 0.60 },
  { at: 6, dir: [0.35, 0.85, 0.50], sun: [1.12, 1.08, 1.00], amb: [0.54, 0.57, 0.60], fog: [0.90, 0.93, 0.94], top: [0.62, 0.72, 0.80], haze: 0.40 },
  { at: 9, dir: [-0.85, 0.32, 0.42], sun: [1.48, 1.02, 0.70], amb: [0.42, 0.39, 0.45], fog: [0.98, 0.76, 0.58], top: [0.50, 0.46, 0.54], haze: 0.50 },
  { at: 12, dir: [0.60, 0.70, 0.35], sun: [0.30, 0.42, 0.70], amb: [0.10, 0.13, 0.21], fog: [0.13, 0.18, 0.29], top: [0.035, 0.055, 0.12], haze: 0.62 },
];
export function lightAt(shichen) {
  const h = ((shichen % 12) + 12) % 12, i = KEY.findIndex((k, n) => h >= k.at && h < KEY[n + 1]?.at), a = KEY[i], b = KEY[i + 1], t = (h - a.at) / (b.at - a.at), mixv = (x, y) => (Array.isArray(x) ? x.map((v, n) => v + (y[n] - v) * t) : x + (y - x) * t);
  return Object.fromEntries(['dir', 'sun', 'amb', 'fog', 'top', 'haze'].map((k) => [k, mixv(a[k], b[k])]));
}
const WEATHER = { clear: [1, 1], clouds: [0.86, 1.15], breeze: [1, 1], rain: [0.68, 1.35], thunder: [0.56, 1.35], mist: [0.88, 1.75] }; // [亮度, 霧量]

// 雲霧、紙紋預先算成可重複的貼圖
function noiseTexture(n = 256) {
  let s = 1042; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const layer = (gx, gy) => { const g = Array.from({ length: gx * gy }, rnd); return (x, y) => { const u = x / n * gx, v = y / n * gy, i = u | 0, j = v | 0, e = (q) => q * q * (3 - 2 * q), a = e(u - i), b = e(v - j), at = (p, q) => g[(q % gy) * gx + (p % gx)]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const cloud = [[4, 4, 0.5], [8, 8, 0.27], [16, 16, 0.15], [32, 32, 0.08]].map(([a, b, w]) => [layer(a, b), w]), h = layer(8, 128), v = layer(128, 8), d = new Uint8Array(n * n * 4);
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { d[k] = cloud.reduce((q, [f, w]) => q + f(x, y) * w, 0) * 255; d[k + 1] = (h(x, y) + v(x, y)) * 127; d[k + 2] = rnd() * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export async function createPainter({ canvas, base = 'assets/', wasm = 'effekseer/effekseer.wasm', forceWebGL = false, catalog }) {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, alpha: true, forceWebGL });
  await renderer.init();
  const backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
  renderer.toneMapping = THREE.NeutralToneMapping;

  // ---------- 素材：用到才下載；同一張只抓一次，失敗可重試 ----------
  const loader = new THREE.TextureLoader(), files = new Map(), stat = { backend, frames: 0, ms: 0, loaded: 0, fx: false };
  const get = (f, srgb) => {
    if (!files.has(f)) files.set(f, picture(base, f.replace(/\.webp$/, '')).then((u) => loader.loadAsync(u)).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; stat.loaded++; return t; }).catch((e) => { files.delete(f); throw e; }));
    return files.get(f);
  };
  const ready = new Map(); // 已可使用的場景與人物
  const used = new Map(), group = (key) => key.split('.')[0], fetched = new Set(); let swept = 0;
  const need = (key, list) => {
    used.set(group(key), performance.now());
    if (ready.has(key)) return ready.get(key);
    ready.set(key, null);
    Promise.all(list.map(([f, s]) => get(f, s))).then((t) => { ready.set(key, t); api.onReady?.(key); }, () => { setTimeout(() => ready.delete(key), 4000); api.onFail?.(key); });
    return null;
  };
  // 只留最近用到的 3 張場景、9 套人物在顯示卡上，其餘釋放；再遇到時從瀏覽器快取取回
  const sweep = (now) => {
    if (now - swept < 3000) return; swept = now;
    for (const [head, keep] of [['s:', 3], ['c:', 9]]) {
      const old = [...used].filter(([g]) => g.startsWith(head)).sort((p, q) => q[1] - p[1]).slice(keep).filter(([, at]) => now - at > 15000);
      for (const [g] of old) { used.delete(g); for (const [key, set] of ready) if (set && group(key) === g) { ready.delete(key); for (const t of set) { t.dispose(); t.image?.close?.(); for (const [f, q] of files) q.then((x) => { if (x === t) files.delete(f); }, () => {}); } } }
    }
  };
  const sceneSet = (id) => need(`s:${id}`, [[`scenes/${id}.webp`, true], [`scenes/${id}.normal.webp`], [`scenes/${id}.depth.webp`]]);
  // 人物：站姿一檔、其餘動作一檔；每檔上半是顏色、下半是法線，載入後依 PACK 切開。透明處的底色要保留，所以不做預乘
  const slice = async (img, x, y, w, h, srgb) => {
    return skin(await createImageBitmap(img, x, y, w, h, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), srgb);
  };
  const skin = (im, srgb) => { const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
  };
  const poseSet = (id, pose) => {
    const key = `c:${id}.${pose}`; used.set(group(key), performance.now()); if (ready.has(key)) return ready.get(key);
    const kit = armed(id), body = kit?.body || id, part = pose === 'idle' ? 'idle' : 'moves', all = Object.keys(PACK[body] || {}).filter((p) => (p === 'idle') === (part === 'idle')), keys = all.map((p) => `c:${id}.${p}`); keys.forEach((k) => ready.set(k, null)); if (!all.includes(pose)) { ready.set(key, null); return null; }
    (async () => {
      const url = new URL(`${base}cast/${body}.${part}.webp`, document.baseURI).href;
      if (kit) { const made = await compose(id, all, url, new URL(base, document.baseURI).href); made.forEach(([c, n], i) => ready.set(keys[i], [skin(c, true), skin(n, false)])); stat.loaded++; api.onReady?.(keys[0]); if (part === 'idle') setTimeout(() => api.warm(id), 200); return; } // 主角拿著兵器：組好整套才換上
      const img = new Image(); img.src = url; await img.decode();
      const sets = await Promise.all(all.map((p) => { const [x, ny, w, h] = PACK[id][p]; return Promise.all([slice(img, x, 0, w, h, true), slice(img, x, ny, w, h, false)]); }));
      sets.forEach((s, i) => ready.set(keys[i], s)); stat.loaded++; api.onReady?.(keys[0]); if (part === 'idle') setTimeout(() => api.warm(id), 200);
    })().catch(() => { setTimeout(() => keys.forEach((k) => ready.delete(k)), 4000); api.onFail?.(key); });
    return null;
  };

  // ---------- 著色 ----------
  const v3 = (...n) => uniform(new THREE.Vector3(...n)), num = (n = 0) => uniform(n);
  const U = { dir: v3(0, 1, 0), sun: v3(1, 1, 1), amb: v3(0.4, 0.4, 0.4), fog: v3(1, 1, 1), top: v3(1, 1, 1), haze: num(0.4), look: uniform(new THREE.Vector2()), flash: v3(), flashAt: uniform(new THREE.Vector2(0.6, 0.5)), dim: num(0), ink: num(1), t: num(0), indoor: num(0), tint: v3(1, 1, 1) };
  const noise = noiseTexture(), blank = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); blank.needsUpdate = true;
  const shade = Fn(([paint, n, at, flat]) => {
    const N = normalize(n), lit = U.amb.add(U.sun.mul(saturate(dot(N, U.dir).mul(0.75).add(0.25)))), even = U.amb.add(U.sun.mul(0.52));
    const d = at.sub(U.flashAt).mul(vec2(ART, 1)), L = normalize(vec3(d.negate(), 0.22)), spark = saturate(dot(N, L)).div(dot(d, d).mul(22).add(1));
    return paint.mul(mix(lit, even, flat).add(U.flash.mul(spark)));
  });
  const scene = new THREE.Scene(), fxScene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-ART / 2, ART / 2, 0.5, -0.5, 0, 10); cam.position.z = 5;

  // 場景有兩張可交替，換房時溶接
  const makeGround = (order) => {
    const T = { c: texture(blank), n: texture(blank), d: texture(blank) }, o = num(0), flip = num(1), seam = num(0), side = num(1); // seam：走路過場時，接合的那一側化開
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    m.colorNode = Fn(() => {
      const q = vec2(uv().x.sub(0.5).mul(flip).add(0.5), uv().y);
      const p = q.add(U.look.mul(T.d.sample(q).r.sub(0.35)).mul(0.016)).clamp(0.002, 0.998), g = T.d.sample(p), z = g.b, paint = T.c.sample(p).rgb;
      const raw = T.n.sample(p).rgb.mul(2).sub(1), nn = vec3(raw.x.mul(flip), raw.yz);
      const c = shade(paint, mix(nn, vec3(0, 0, 1), smoothstep(0.50, 0.12, z).mul(0.88)), uv(), float(0.36));
      const drift = texture(noise, uv().mul(vec2(0.9, 1.7)).add(vec2(U.t.mul(0.006), 0))).r.mul(0.6).add(texture(noise, uv().mul(vec2(1.7, 3.1)).sub(vec2(U.t.mul(0.004), 0.37))).r.mul(0.4)).sub(0.22).mul(1.8).saturate();
      const far = smoothstep(0.62, 0.04, z), low = smoothstep(0.62, 0.22, uv().y);
      const mist = saturate(far.mul(U.haze).mul(mix(float(0.55), float(1.25), drift)).mul(mix(float(0.30), float(1.5), low)).mul(float(1).sub(U.indoor)));
      const tint = mix(U.fog, U.top, smoothstep(0.45, 1.0, uv().y)), kept = paint.mul(mix(U.amb.add(U.sun.mul(0.5)), tint, 0.45));
      return vec4(mix(mix(c, kept, float(1).sub(g.g)), mix(U.fog, kept, 0.42), mist).mul(float(1).sub(U.dim)).mul(U.tint), o.mul(smoothstep(0.0, 0.10, uv().y)).mul(mix(float(1), smoothstep(0.0, 0.15, mix(uv().x.oneMinus(), uv().x, side)), seam)));
    })();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(ART, 1), m); mesh.renderOrder = order; scene.add(mesh);
    return { mesh, T, o, flip, seam, side, id: null };
  };
  const grounds = [makeGround(0), makeGround(1)]; let front = 0;

  {
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); m.colorNode = vec4(0.012, 0.018, 0.020, smoothstep(1.0, 0.925, uv().y));
    const skirt = new THREE.Mesh(new THREE.PlaneGeometry(ART * 1.2, 3), m); skirt.position.set(0, -0.28 - 1.5, 0); skirt.renderOrder = 2; scene.add(skirt);
  }

  // 人物：同一盞燈、輪廓光、腳邊壓暗、衣袍隨風；受擊泛白
  const body = new THREE.PlaneGeometry(1, 1, 5, 22);
  const makeSprite = () => {
    const T = { c: texture(blank), n: texture(blank) }, u = { dir: num(1), a: num(1), at: uniform(new THREE.Vector4()), flash: num(0), wind: num(1), phase: num(0), ghost: num(0), bend: num(0), drag: num(0), wide: num(1), gone: num(0), dye: v3(1, 1, 1) };
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    m.colorNode = Fn(() => {
      const loose = smoothstep(0.72, 0.12, uv().y), sway = sin(U.t.mul(1.5).add(uv().y.mul(5)).add(u.phase)).mul(0.0045).add(sin(U.t.mul(0.7).add(u.phase)).mul(0.003)).mul(loose).mul(u.wind);
      const p = vec2(uv().x.sub(0.5).mul(u.dir).add(0.5).add(sway), uv().y), q = vec2(p.x, p.y.oneMinus()), s = T.c.sample(q), r = T.n.sample(q).rgb.mul(2).sub(1), n = vec3(r.x.mul(u.dir), r.yz); // 切開的圖由上往下存
      const at = vec2(uv().x.sub(0.5).mul(u.at.z).add(u.at.x), uv().y.mul(u.at.w).add(u.at.y));
      const rim = pow(saturate(float(1).sub(n.z)), 2.2).mul(saturate(dot(normalize(vec3(n.xy, 0.2)), U.dir).add(0.2)));
      // 換衣色時避開膚色（偏紅而亮的地方）
      const base = tinted(s.rgb, u.dye).mul(mix(vec3(1, 1, 1), U.tint, 0.45));
      const c = shade(base, n, at, float(0.30)).mul(smoothstep(0.0, 0.10, uv().y).mul(0.3).add(0.7)).add(U.sun.mul(rim).mul(0.26));
      // 倒下後化墨：由碎斑吃掉身形，邊緣留一圈濃墨
      const speck = texture(noise, uv().mul(vec2(1.6, 1.3))).r.mul(0.75).add(texture(noise, uv().mul(5)).b.mul(0.25)), cut = u.gone.mul(1.25).sub(0.12), stay = mix(float(1), smoothstep(cut, cut.add(0.10), speck), smoothstep(0.0, 0.05, u.gone)), edge = smoothstep(cut.add(0.26), cut.add(0.06), speck).mul(smoothstep(0.0, 0.08, u.gone));
      return vec4(mix(mix(c, vec3(0.05, 0.06, 0.08), max(u.ghost, edge)), mix(vec3(1.15, 1.08, 1.0), vec3(0.62, 0.10, 0.06), U.ink), u.flash), s.a.mul(u.a).mul(stay));
    })();
    // 身體不是一塊板子：以腳為根彎曲，下襬與長髮依慣性落後，彎越多頭越低
    m.positionNode = Fn(() => {
      const p = positionLocal, y = p.y.add(0.5), curve = pow(y, 1.7).mul(u.bend), hem = smoothstep(0.02, 0.16, y).mul(smoothstep(0.62, 0.14, y)), hair = smoothstep(0.78, 0.98, y);
      return vec3(p.x.add(curve.add(u.drag.mul(hem.mul(0.55).add(hair.mul(0.22)))).mul(u.wide)), p.y.sub(curve.abs().mul(y).mul(0.32)), p.z);
    })();
    const mesh = new THREE.Mesh(body, m); mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
    const sm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), sa = num(1); sm.colorNode = vec4(0.02, 0.02, 0.035, smoothstep(0.5, 0.05, uv().sub(0.5).length()).mul(0.55).mul(sa));
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sm); shadow.visible = false; scene.add(shadow);
    return { mesh, shadow, sa, T, u };
  };
  const pool = Array.from({ length: MAX }, makeSprite);

  // 首領氣焰：從腳下往上翻騰的墨煙，白天是染色的墨、夜裡發光；重傷時更盛
  const makeAura = () => {
    const u = { c: v3(1, 1, 1), a: num(0), rage: num(0), at: num(0) }, m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    m.colorNode = Fn(() => {
      const p = uv(), x = p.x.sub(0.5).mul(2), t = U.t.mul(mix(float(0.16), float(0.30), u.rage)).add(u.at);
      const sway = texture(noise, vec2(p.x.mul(0.30).add(u.at), p.y.mul(0.35).sub(t.mul(0.55)))).r.sub(0.5).mul(p.y).mul(0.9), q = vec2(p.x.add(sway), p.y);
      const n = texture(noise, vec2(q.x.mul(0.60).add(u.at), q.y.mul(0.42).sub(t.mul(0.75)))).r.mul(0.60).add(texture(noise, vec2(q.x.mul(1.45).sub(u.at), q.y.mul(0.90).sub(t.mul(1.5)))).r.mul(0.40));
      const w = x.add(sway.mul(2.4)), heat = w.mul(w).mul(-3.4).exp().mul(p.y.oneMinus().max(0.0).pow(0.75)).mul(smoothstep(0.0, 0.16, p.y));  // 中心最濃，往外往上散
      const k = smoothstep(float(0.50).sub(u.rage.mul(0.05)), 0.86, n.mul(0.60).add(heat.mul(0.60)));
      return vec4(mix(u.c.mul(1.25), mix(u.c, vec3(0.22, 0.22, 0.24), 0.35).mul(0.46), U.ink), k.mul(u.a));
    })();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh); return { mesh, u };
  };
  const auras = [makeAura(), makeAura()], hex = (c) => { const n = parseInt(String(c).slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v) => v * v); };

  // ---------- 特效 ----------
  let fx = null, fxTex = null, flash = 0, flashColor = [0.5, 0.9, 1];
  const FXW = 1024, FXH = 640, UNIT = 2 * 20 * Math.tan(Math.PI / 12); // 特效空間的可視高度
  const fxReady = (async () => {
    const e = await createEffects({ wasm, width: FXW, height: FXH }), c = new THREE.PerspectiveCamera(30, ART, 0.1, 100); c.position.set(0, 0, 20); c.updateMatrixWorld(); c.updateProjectionMatrix();
    e.camera(new Float32Array(c.projectionMatrix.elements), new Float32Array(c.matrixWorldInverse.elements));
    await Promise.all(catalog.effects.map((n) => e.load(n, `${base}fx/${n}.json`, 1)));
    fxTex = new THREE.CanvasTexture(e.canvas); fxTex.colorSpace = THREE.SRGBColorSpace; fxTex.generateMipmaps = false; fxTex.minFilter = THREE.LinearFilter;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), f = texture(fxTex, uv()); m.colorNode = vec4(f.rgb.mul(f.a), 1);
    fxScene.add(new THREE.Mesh(new THREE.PlaneGeometry(ART, 1), m)); fx = e; stat.fx = true;
  })().catch((e) => { stat.fxErr = e.message; });

  // ---------- 法術與飛劍的原畫 ----------
  const magic = createSprites({ scene, glowScene: fxScene, noise: texture(noise), U });

  // ---------- 後製：白紙上加光看不見，亮處改成墨痕 ----------
  const main = pass(scene, cam), light = pass(fxScene, cam), glow = bloom(light.getTextureNode(), 0.6, 0.55, 0), post = new THREE.RenderPipeline(renderer);
  const weave = texture(noise, screenCoordinate.xy.div(vec2(311, 283))), fibre = weave.g.sub(0.5).mul(0.7).add(weave.b.sub(0.5).mul(1.1));
  const stroke = smoothstep(0.04, 0.55, luminance(light.rgb)).mul(U.ink), calm = float(1).sub(U.ink.mul(0.72));
  const vig = mix(float(0.80), float(1), smoothstep(1.05, 0.35, screenUV.sub(0.5).length()));
  post.outputNode = vec4(main.rgb.mul(float(1).sub(stroke.mul(0.94))).add(light.rgb.mul(1.5).mul(calm).mul(float(1).sub(stroke.mul(0.8)))).add(glow.rgb.mul(calm)).mul(float(1).add(fibre.mul(0.045))).mul(vig), 1);

  // ---------- 每格 ----------
  // 畫布鋪滿整個主欄；母圖的腳底線對準舞台的地面線，母圖以下漸入墨色，由文字面板蓋住
  const F = { w: 0, h: 0 };
  function fit(w, h, dpr, feet, focus = 0) {
    if (F.w !== w || F.h !== h || F.dpr !== dpr) { Object.assign(F, { w, h, dpr }); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); }
    const A = Math.max(feet / FEET, w * 1.01 / ART); F.k = 1 / A; F.feet = feet;
    const room = Math.max(0, (ART - w * F.k) / 2), cx = Math.max(-room, Math.min(room, focus)); F.left = cx - w * F.k / 2;
    cam.left = F.left; cam.right = F.left + w * F.k; cam.top = Y(0); cam.bottom = Y(h); cam.updateProjectionMatrix();
  }
  const X = (px) => F.left + px * F.k, Y = (py) => 0.5 - FEET + (F.feet - py) * F.k;
  let clock = 0, last = 0, punch = 0, punchV = 0; const punchAt = { x: 0, y: 0 };

  const api = {
    stat, fxReady, onReady: null, catalog,
    // 預先下載：這一房與相鄰房
    // 先放進瀏覽器快取，不佔顯示記憶體
    preload: (id) => { if (!id || fetched.has(id)) return false; fetched.add(id); const all = [...new Set(['', '.normal', '.depth'].map((e) => where(base, `scenes/${id}${e}`)))]; for (const u of all) fetch(u).then((r) => r.blob()).then(() => { if (u === all.at(-1)) api.onReady?.(`f:${id}`); }).catch(() => {}); return true; },
    has: (id, pose = 'idle') => !!(catalog.cast[id]?.poses[pose] && ready.get(`c:${id}.${pose}`)),
    sceneReady: (id) => !!sceneSet(id),
    image: (id) => ready.get(`c:${id}.idle`)?.[0].image || null,
    sceneImage: (id) => ready.get(`s:${id}`)?.[0].image || null,
    paused: false, // 測試截圖用
    get backdrop() { const g = grounds[front]; return { id: g.id, raise: g.mesh.position.y }; }, // 測試用：目前的景與上移量
    // 先抓站姿讓人快點出現，其餘動作排在後面
    warm: (id) => { if (!catalog.cast[id] || !poseSet(id, 'idle')) return; for (const p of Object.keys(catalog.cast[id].poses)) poseSet(id, p); },
    size: fit,
    // figures：[{ id, pose, x, y, size, dir, alpha, rot, flash, phase, lean, hop, ghost, order }]，單位為舞台像素
    render({ id, mirror, shichen, weather, indoor, look = 0, dim = 0, still = false, figures, now, slide = null, tint = null, spells = [] }) {
      if (api.paused) return;
      const dt = Math.min(100, now - (last || now)); last = now; const t0 = performance.now(); if (!still) clock += dt / 1000; U.t.value = clock;
      const set = sceneSet(id), key = `${id}${mirror ? '~' : ''}`;
      if (set && grounds[front].id !== key) {
        front ^= 1; const g = grounds[front]; [g.T.c.value, g.T.n.value, g.T.d.value] = set; g.id = key; g.flip.value = mirror ? -1 : 1; g.mesh.position.y = catalog.raise?.[id] || 0; g.o.value = grounds[front ^ 1].id && !still ? 0 : 1; g.mesh.renderOrder = 1; grounds[front ^ 1].mesh.renderOrder = 0;
      }
      const g = grounds[front]; g.o.value = Math.min(1, g.o.value + dt / 520); if (slide) g.o.value = 1;                              // 走路過場：兩張景並排平移
      grounds[front ^ 1].mesh.visible = slide ? !!grounds[front ^ 1].id : g.o.value < 1; g.mesh.visible = true;
      const run = slide ? slide.dx * ART * 0.85 : 0; g.mesh.position.x = slide ? run * (1 - slide.e) : 0; grounds[front ^ 1].mesh.position.x = slide ? -run * slide.e : 0;
      g.seam.value = slide ? Math.min(1, (1 - slide.e) * 6) : 0; g.side.value = slide && slide.dx < 0 ? 0 : 1; grounds[front ^ 1].seam.value = 0;
      const L = lightAt(shichen), [bright, thick] = WEATHER[weather] || WEATHER.clear;
      for (const k of ['sun', 'amb', 'fog', 'top']) U[k].value.set(...L[k].map((v) => v * (k === 'sun' ? bright * bright : bright))); U.dir.value.set(...L.dir).normalize(); U.haze.value = Math.min(1, L.haze * thick); U.indoor.value = indoor ? 1 : 0; U.dim.value = dim; U.tint.value.set(...(tint || [1, 1, 1])); U.look.value.set(look, 0);
      const day = L.fog[1] * bright; U.ink.value = Math.min(1, Math.max(0, (day - 0.30) / 0.30));              // 天色越亮，劍光越像墨
      flash *= Math.exp(-dt / 240); const fk = flash * (1 - U.ink.value * 0.72); U.flash.value.set(flashColor[0] * 3.4 * fk, flashColor[1] * 3.4 * fk, flashColor[2] * 3.4 * fk);
      pool.forEach((s, i) => {
        const f = figures[i], def = f && catalog.cast[f.id], P = def && (def.poses[f.pose] || def.poses.idle), tex = P && (poseSet(f.id, def.poses[f.pose] ? f.pose : 'idle') || ready.get(`c:${f.id}.idle`));
        s.mesh.visible = !!tex; s.shadow.visible = !!tex && !f.noShadow; if (!tex) return;
        const pose = tex === ready.get(`c:${f.id}.${f.pose}`) ? P : def.poses.idle, img = tex[0].image, tall = f.size * pose.h * F.k, h = tall * (f.sy ?? 1), wide = tall * img.width / img.height, w = wide * Math.abs(f.sx ?? 1), d = (f.dir || 1) * Math.sign(f.sx ?? 1);
        [s.T.c.value, s.T.n.value] = tex; const cx = X(f.x) + (0.5 - pose.foot) * w * d, up = (f.hop || 0) + (pose.lift || 0), cy = Y(f.y) + up * f.size * F.k;
        // 以腳底為軸旋轉
        const r = f.rot || 0, ox = cx - X(f.x), oy = h * 0.5; s.mesh.position.set(X(f.x) + ox * Math.cos(r) - oy * Math.sin(r), cy + ox * Math.sin(r) + oy * Math.cos(r), 0); s.mesh.rotation.z = r; s.mesh.scale.set(w, h, 1); s.mesh.renderOrder = 4 + (f.order || 0);
        s.u.dir.value = d; s.u.a.value = f.alpha ?? 1; s.u.flash.value = f.flash || 0; s.u.phase.value = f.phase || 0; s.u.dye.value.set(...(f.dye || [1, 1, 1])); s.u.ghost.value = f.ghost ? 1 : 0; s.u.bend.value = (f.bend || 0) * (f.dir || 1); s.u.drag.value = (f.drag || 0) * (f.dir || 1); s.u.wide.value = h / Math.max(w, 1e-6); s.u.gone.value = f.gone || 0; s.u.wind.value = still ? 0 : 1; s.u.at.value.set(cx / ART + 0.5, cy + 0.5, w / ART, h);
        s.shadow.position.set(X(f.x), Y(f.y) + 0.002, 0); s.shadow.scale.set(f.size * F.k * (pose.shadow || 0.5) * (1 - up), f.size * F.k * 0.09, 1); s.shadow.renderOrder = 3; s.sa.value = (f.alpha ?? 1) * Math.max(0, 1 - up * 1.5) * (1 - (f.gone || 0));
      });
      const lords = figures.filter((f) => f.aura && catalog.cast[f.id]);
      auras.forEach((q, i) => {
        const f = lords[i]; q.mesh.visible = !!f; if (!f) return; const H = f.size * F.k * catalog.cast[f.id].tall, W = H * (1.75 + 0.2 * f.rage), T = H * (1.34 + 0.16 * f.rage);
        q.u.c.value.set(...hex(f.aura)); q.u.a.value = (0.72 + 0.22 * f.rage) * (f.alpha ?? 1); q.u.rage.value = f.rage; q.u.at.value = i * 0.37; q.mesh.position.set(X(f.x), Y(f.y) + T * 0.47, 0); q.mesh.scale.set(W, T, 1); q.mesh.renderOrder = 3.9 + (f.order || 0);
      });
      magic.set(spells, X, Y, F.k);
      // 重擊時鏡頭往落點一推，隨即彈回
      [punch, punchV] = settle(punch, punchV, dt); const z = 1 + Math.max(0, punch); // 只往前推、不往後拉，畫邊才不會露出來
      cam.zoom = z; cam.position.x = punchAt.x * (1 - 1 / z); cam.position.y = punchAt.y * (1 - 1 / z); cam.updateProjectionMatrix();
      if (fx?.step(dt / 16.667)) { fxTex.needsUpdate = true; stat.uploads = (stat.uploads || 0) + 1; }
      post.render(); stat.frames++; stat.ms += performance.now() - t0;
      sweep(performance.now()); stat.held = ready.size;
    },
    // 特效：位置用舞台像素，大小以人物高度為準
    play(name, px, py, size, { dir = 1, scale = 1, color, glow = 1, rot = 0 } = {}) {
      if (!fx) return false;
      const x = X(px), y = Y(py), k = size * F.k * UNIT / 6.2 * scale;
      fx.play(name, x * UNIT, y * UNIT, 0, { scale: k, rotation: [0, dir < 0 ? Math.PI : 0, rot] });
      flash = Math.max(flash, glow * 0.75); if (color) flashColor = color; U.flashAt.value.set(x / ART + 0.5, y + 0.5); return true;
    },
    magic, // 法術原畫：第一次進場景後才下載
    loadMagic: () => (api.magicReady ??= get('spells.webp', true).then((t) => { magic.use(t); return true; }, () => { api.magicReady = null; return false; })),
    // 法術的光照在人與景上
    flare(px, py, k, color) { flash = Math.max(flash, k); if (color) flashColor = hex(color); U.flashAt.value.set(X(px) / ART + 0.5, Y(py) + 0.5); },
    kick(px, py, k) { punchAt.x = X(px); punchAt.y = Y(py); punchV += k; },
    // 借給御劍雲海：同一塊畫布、同一個繪圖環境；用完歸還時重設大小
    lend: () => { api.paused = true; return { renderer, noise, giveBack() { F.w = 0; last = 0; api.paused = false; } }; },
    dispose: () => renderer.dispose(),
  };
  return api;
}
