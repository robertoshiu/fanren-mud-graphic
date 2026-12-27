// 階段一：同一場景、同一人物的三種畫風。程式只有一份，差別在原畫與少量參數。
import * as THREE from 'three/webgpu';
import { Fn, pass, texture, uniform, uv, vec2, vec3, vec4, float, mix, smoothstep, dot, normalize, pow, sin, time, screenUV, screenCoordinate, saturate, luminance } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { createEffects } from './effects.js';

export const RATIO = 1.6;
export const HOURS = [
  { name: '日暮', dir: [-0.85, 0.32, 0.42], sun: [2.05, 1.08, 0.52], amb: [0.40, 0.38, 0.52], fog: [1.0, 0.58, 0.32], top: [0.42, 0.36, 0.56], haze: 0.50 },
  { name: '子夜', dir: [0.60, 0.70, 0.35], sun: [0.34, 0.52, 0.92], amb: [0.055, 0.085, 0.17], fog: [0.10, 0.19, 0.38], top: [0.015, 0.035, 0.11], haze: 0.62 },
  { name: '晴晝', dir: [0.35, 0.85, 0.50], sun: [1.30, 1.22, 1.05], amb: [0.55, 0.62, 0.70], fog: [0.80, 0.91, 0.98], top: [0.30, 0.55, 0.85], haze: 0.36 },
];
// mute：燈光顏色收斂的程度，避免紙面被染成單一色；night：子夜的整體亮度；flat：保留原畫明暗的比例；sky：天空保留原畫的比例；grain：紙絹紋；gold：金線反光；blade：劍光色；dye：先去掉特效原色再上色；ink：劍光改為墨痕（白紙上加光看不見）
export const STYLES = {
  A: { name: '厚塗寫實', flat: 0.10, mute: 0, night: 1, sky: 0.0, grain: 0.0, gold: 0.0, blade: [1, 1, 1], dye: 0, ink: 0, glow: 0.85 },
  B: { name: '水墨厚塗', flat: 0.42, mute: 0.58, night: 0.62, sky: 0.80, grain: 0.045, gold: 0.0, blade: [0.72, 0.98, 1.12], dye: 0.2, ink: 1, glow: 0.55 },
  C: { name: '工筆重彩', flat: 0.36, mute: 0.28, night: 0.85, sky: 0.60, grain: 0.05, gold: 1.0, blade: [1.75, 1.12, 0.30], dye: 1, ink: 0, glow: 0.70 },
};

// 可無縫重複的雜訊貼圖：R＝雲霧（多層柔和起伏）、G＝紙絹纖維、B＝細顆粒。預先算好，手機不必逐像素計算
function noiseTexture(n = 256) {
  let s = 1042; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const layer = (gx, gy) => { const g = Array.from({ length: gx * gy }, rnd); return (x, y) => { const u = x / n * gx, v = y / n * gy, i = u | 0, j = v | 0, e = (q) => q * q * (3 - 2 * q), a = e(u - i), b = e(v - j), at = (p, q) => g[(q % gy) * gx + (p % gx)]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const cloud = [[4, 4, 0.5], [8, 8, 0.27], [16, 16, 0.15], [32, 32, 0.08]].map(([a, b, w]) => [layer(a, b), w]), h = layer(8, 128), v = layer(128, 8), d = new Uint8Array(n * n * 4);
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { d[k] = cloud.reduce((q, [f, w]) => q + f(x, y) * w, 0) * 255; d[k + 1] = (h(x, y) + v(x, y)) * 127; d[k + 2] = rnd() * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

export async function createScene(canvas, { base = 'assets/', wasm = 'effekseer.wasm', forceWebGL = false, still = false, onError = () => {} } = {}) {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL });
  await renderer.init();
  const backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
  const loader = new THREE.TextureLoader();
  const load = async (f, srgb) => { const t = await loader.loadAsync(base + f); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  const sets = new Map();
  const fetchSet = (k) => { if (!sets.has(k)) sets.set(k, Promise.all([load(`${k}.cliff.webp`, true), load(`${k}.hero.webp`, true), load(`${k}.hero.normal.webp`)]).then(([cliff, hero, heroN]) => ({ cliff, hero, heroN })).catch((e) => { sets.delete(k); throw e; })); return sets.get(k); };
  const [normal, depth, first] = await Promise.all([load('cliff.normal.webp'), load('cliff.depth.webp'), fetchSet('A')]);

  const v3 = (n) => uniform(new THREE.Vector3(...(n || [0, 0, 0]))), num = (n = 0) => uniform(n);
  const U = { dir: v3(), sun: v3(), amb: v3(), fog: v3(), top: v3(), haze: num(), look: uniform(new THREE.Vector2()), flash: v3(), flashAt: uniform(new THREE.Vector2(0.6, 0.46)), flat: num(), sky: num(), grain: num(), gold: num(), dye: num(), ink: num(), blade: v3([1, 1, 1]), wind: num(still ? 0 : 1) };
  const noise = noiseTexture();
  const T = { cliff: texture(first.cliff), hero: texture(first.hero), heroN: texture(first.heroN) };

  // 一盞主光、一盞劍光；flat 越高，越尊重原畫自己的明暗
  const shade = Fn(([paint, n, at]) => {
    const N = normalize(n);
    const lit = U.amb.add(U.sun.mul(saturate(dot(N, U.dir).mul(0.75).add(0.25))));
    const even = U.amb.add(U.sun.mul(0.52));
    const d = at.sub(U.flashAt).mul(vec2(RATIO, 1)), L = normalize(vec3(d.negate(), 0.22));
    const spark = saturate(dot(N, L)).div(dot(d, d).mul(26).add(1));
    const isGold = smoothstep(0.10, 0.34, paint.r.sub(paint.b)).mul(smoothstep(0.30, 0.62, luminance(paint)));
    const glint = pow(saturate(dot(N, normalize(U.dir.add(vec3(U.look.x.mul(0.5), U.look.y.mul(0.3), 1))))), 10).mul(isGold).mul(U.gold);
    return paint.mul(mix(lit, even, U.flat).add(U.flash.mul(spark))).add(U.sun.mul(glint).mul(vec3(0.9, 0.62, 0.25)));
  });

  const scene = new THREE.Scene(), fxScene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-RATIO / 2, RATIO / 2, 0.5, -0.5, 0, 10); cam.position.z = 5;
  const ground = new THREE.MeshBasicNodeMaterial();
  ground.colorNode = Fn(() => {
    const p = uv().add(U.look.mul(texture(depth, uv()).r.sub(0.35)).mul(0.02));
    const g = texture(depth, p), z = g.b, paint = T.cliff.sample(p).rgb;
    const c = shade(paint, mix(texture(normal, p).rgb.mul(2).sub(1), vec3(0, 0, 1), smoothstep(0.50, 0.12, z).mul(0.88)), uv()); // 越遠越平，像隔著空氣
    const t = time.mul(U.wind);
    const drift = texture(noise, uv().mul(vec2(0.9, 1.7)).add(vec2(t.mul(0.006), 0))).r.mul(0.6).add(texture(noise, uv().mul(vec2(1.7, 3.1)).sub(vec2(t.mul(0.004), 0.37))).r.mul(0.4)).sub(0.22).mul(1.8).saturate();
    const far = smoothstep(0.62, 0.04, z), low = smoothstep(0.62, 0.22, uv().y);
    const mist = saturate(far.mul(U.haze).mul(mix(float(0.55), float(1.25), drift)).mul(mix(float(0.30), float(1.5), low)));
    const tint = mix(U.fog, U.top, smoothstep(0.45, 1.0, uv().y));
    const live = paint.mul(paint).mul(tint).mul(1.35);                       // 天色隨時辰
    const kept = paint.mul(mix(U.amb.add(U.sun.mul(0.5)), tint, 0.35));      // 保留紙、絹底色
    return vec4(mix(mix(c, mix(live, kept, U.sky), float(1).sub(g.g)), mix(U.fog, kept, U.sky.mul(0.55)), mist), 1);
  })();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(RATIO, 1), ground));

  const HERO = { x: -0.10, foot: -0.405, h: 0.50 };
  const aspectOf = (t) => t.image.width / t.image.height;
  const heroMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), heroW = num(HERO.h * aspectOf(first.hero));
  heroMat.colorNode = Fn(() => {
    const t = time.mul(U.wind), sway = sin(t.mul(1.3).add(uv().y.mul(4))).mul(0.0035).mul(smoothstep(0.75, 0.2, uv().y));
    const p = uv().add(vec2(sway, 0)), s = T.hero.sample(p), n = T.heroN.sample(p).rgb.mul(2).sub(1);
    const at = vec2(uv().x.sub(0.5).mul(heroW).add(HERO.x).div(RATIO).add(0.5), uv().y.mul(HERO.h).add(HERO.foot).add(0.5));
    const rim = pow(saturate(float(1).sub(n.z)), 2.2).mul(saturate(dot(normalize(vec3(n.xy, 0.2)), U.dir).add(0.2)));
    const foot = smoothstep(0.0, 0.10, uv().y).mul(0.35).add(0.65);          // 腳邊略暗，站得住地面
    return vec4(shade(s.rgb, n, at).mul(foot).add(U.sun.mul(rim).mul(float(0.35).mul(float(1).sub(U.flat)))), s.a);
  })();
  const heroMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), heroMat); heroMesh.position.set(HERO.x, HERO.foot + HERO.h / 2, 0.2); heroMesh.renderOrder = 2;
  const shadowMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); shadowMat.colorNode = vec4(0.02, 0.02, 0.04, smoothstep(0.5, 0.05, uv().sub(0.5).length()).mul(0.6));
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.055), shadowMat); shadow.position.set(HERO.x, HERO.foot + 0.014, 0.1); shadow.renderOrder = 1; scene.add(shadow, heroMesh);
  const fit = (t) => { const w = HERO.h * aspectOf(t); heroMesh.scale.set(w, HERO.h, 1); shadow.scale.x = w * 0.9; heroW.value = w; }; fit(first.hero);

  let fx = null, fxTex = null;
  const fxReady = (async () => {
    try {
      const e = await createEffects({ wasm, width: 1024, height: 640 });
      const c = new THREE.PerspectiveCamera(30, RATIO, 0.1, 100); c.position.set(0, 0, 20); c.updateMatrixWorld(); c.updateProjectionMatrix();
      e.camera(new Float32Array(c.projectionMatrix.elements), new Float32Array(c.matrixWorldInverse.elements));
      await e.load('slash', `${base}fx/slash.json`, 1);
      fxTex = new THREE.CanvasTexture(e.canvas); fxTex.colorSpace = THREE.SRGBColorSpace; fxTex.generateMipmaps = false; fxTex.minFilter = THREE.LinearFilter;
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      const f = texture(fxTex, uv()), c0 = f.rgb.mul(f.a);
      m.colorNode = vec4(mix(c0, vec3(luminance(c0)), U.dye).mul(U.blade), 1);
      fxScene.add(new THREE.Mesh(new THREE.PlaneGeometry(RATIO, 1), m)); fx = e;
    } catch (e) { onError(`特效無法啟動：${e.message}`); }
  })();

  const main = pass(scene, cam), light = pass(fxScene, cam), glow = bloom(light.getTextureNode(), 0.85, 0.55, 0);
  const post = new THREE.RenderPipeline(renderer);
  const weave = texture(noise, screenCoordinate.xy.div(vec2(311, 283))), fibre = weave.g.sub(0.5).mul(0.7).add(weave.b.sub(0.5).mul(1.1));
  const vig = mix(float(0.74), float(1), smoothstep(1.05, 0.35, screenUV.sub(0.5).length()));
  const stroke = smoothstep(0.04, 0.55, luminance(light.rgb)).mul(U.ink), calm = float(1).sub(U.ink.mul(0.82));
  post.outputNode = vec4(main.rgb.mul(float(1).sub(stroke.mul(0.94))).add(light.rgb.mul(1.5).mul(calm).mul(float(1).sub(stroke.mul(0.85)))).add(glow.rgb.mul(calm).mul(float(1).sub(stroke.mul(0.7)))).mul(float(1).add(fibre.mul(U.grain))).mul(vig), 1);
  renderer.toneMapping = THREE.NeutralToneMapping;

  const aim = new THREE.Vector2(), stat = { backend, frames: 0, fps: 0, fxUploads: 0 };
  let hour = 0, style = 'A', flash = 0, hold = false, last = 0, mark = 0, count = 0, want = 0;
  const setHour = (i) => {
    hour = i; const h = HOURS[i], s = STYLES[style], e = i === 1 ? s.night : 1;
    for (const k of ['sun', 'amb', 'fog', 'top']) { const c = h[k], g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; U[k].value.set(...c.map((v) => (v + (g - v) * s.mute) * e)); }
    U.dir.value.set(...h.dir).normalize(); U.haze.value = h.haze;
  };
  const setStyle = async (k) => {
    const id = ++want, set = await fetchSet(k); if (id !== want) return false;   // 快速連按時只套用最後一次
    T.cliff.value = set.cliff; T.hero.value = set.hero; T.heroN.value = set.heroN; fit(set.hero);
    const s = STYLES[k]; for (const p of ['flat', 'sky', 'grain', 'gold', 'dye', 'ink']) U[p].value = s[p]; U.blade.value.set(...s.blade); glow.strength.value = s.glow; style = k; setHour(hour); return true;
  };
  const slash = () => { if (!fx) return; fx.play('slash', 1.6, -0.6, 0); flash = 1; };
  const resize = (w, h, dpr) => {
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    const a = w / h, vh = a > RATIO ? RATIO / a : 1, vw = vh * a, oy = a > RATIO ? -(1 - vh) * 0.35 : 0, ox = a < 1 ? HERO.x + vw * 0.16 : 0;  // 直立手機把人物放在左三分之一
    cam.left = ox - vw / 2; cam.right = ox + vw / 2; cam.top = vh / 2 + oy; cam.bottom = -vh / 2 + oy; cam.updateProjectionMatrix();
  };
  renderer.setAnimationLoop((now) => {
    const dt = hold ? 0 : Math.min(100, now - (last || now)); last = now; count++;
    if (now - mark > 1000) { stat.fps = Math.round(count * 1000 / (now - mark)); mark = now; count = 0; }
    if (!hold) { U.look.value.lerp(aim, 0.06); flash *= Math.exp(-dt / 260); }
    const s = STYLES[style], f = flash * (s.ink ? 0.22 : 1), g = s.dye === 1 ? 2.6 : 0; U.flash.value.set((g || 1.5) * f * s.blade[0], (g || 2.6) * f * s.blade[1], (g || 4.2) * f * s.blade[2]);
    if (!hold && fx?.step(dt / 16.667)) { fxTex.needsUpdate = true; stat.fxUploads++; }
    post.render(); stat.frames++;
  });
  await setStyle('A');
  return { stat, HOURS, STYLES, fxReady, setHour, setStyle, slash, resize, look: (x, y) => { if (!still) aim.set(x, y); }, preload: () => Promise.allSettled(['B', 'C'].map(fetchSet)), get style() { return style; }, get hour() { return hour; }, get fx() { return !!fx; },
    // 檢查用：停在特效第 n 格
    freeze: (n) => { hold = true; U.look.value.set(0, 0); slash(); for (let i = 0; i < n; i++) fx.step(1); fxTex.needsUpdate = true; flash = Math.exp(-n / 16); }, resume: () => { hold = false; } };
}
