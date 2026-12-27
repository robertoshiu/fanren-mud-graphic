// 階段零試作：分層原畫＋法線打光＋Effekseer＋輝光，同一份程式跑 WebGPU 與 WebGL 2。
import * as THREE from 'three/webgpu';
import { Fn, pass, texture, uniform, uv, vec2, vec3, vec4, float, mix, smoothstep, max, dot, normalize, pow, sin, time, mx_fractal_noise_float, screenUV, saturate, luminance } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { createEffects } from './effects.js';

const Q = new URLSearchParams(location.search);
const info = document.getElementById('info');
const canvas = document.getElementById('view');
const ART = 'assets/', RATIO = 1.6; // 母圖 16:10

const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: Q.has('gl') });
await renderer.init();
const backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));

const loader = new THREE.TextureLoader();
const load = async (f, srgb) => { const t = await loader.loadAsync(ART + f); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
const [color, normal, depth, heroC, heroN] = await Promise.all([load('cliff.color.webp', true), load('cliff.normal.webp'), load('cliff.depth.webp'), load('hero.color.webp', true), load('hero.normal.webp')]);

// 時辰：光的方向、顏色、環境光、霧色
const HOURS = [
  { name: '日暮', dir: [-0.85, 0.32, 0.42], sun: [2.05, 1.08, 0.52], amb: [0.40, 0.38, 0.52], fog: [1.0, 0.58, 0.32], top: [0.42, 0.36, 0.56], haze: 0.46 },
  { name: '子夜', dir: [0.60, 0.70, 0.35], sun: [0.34, 0.52, 0.92], amb: [0.055, 0.085, 0.17], fog: [0.10, 0.19, 0.38], top: [0.015, 0.035, 0.11], haze: 0.58 },
  { name: '晴晝', dir: [0.35, 0.85, 0.50], sun: [1.30, 1.22, 1.05], amb: [0.55, 0.62, 0.70], fog: [0.80, 0.91, 0.98], top: [0.30, 0.55, 0.85], haze: 0.32 },
];
const U = { dir: uniform(new THREE.Vector3()), sun: uniform(new THREE.Color()), amb: uniform(new THREE.Color()), fog: uniform(new THREE.Color()), top: uniform(new THREE.Color()), haze: uniform(0), look: uniform(new THREE.Vector2()), flash: uniform(new THREE.Color(0, 0, 0)), flashAt: uniform(new THREE.Vector2(0.5, 0.4)) };
let hour = Number(Q.get('hour')) || 0;
const applyHour = () => { const h = HOURS[hour % HOURS.length]; U.dir.value.set(...h.dir).normalize(); U.sun.value.setRGB(...h.sun); U.amb.value.setRGB(...h.amb); U.fog.value.setRGB(...h.fog); U.top.value.setRGB(...h.top); U.haze.value = h.haze; };
applyHour();

// 法線為攝影機空間；劍光也當成一盞燈，照到人與地
const shade = Fn(([base, n, at]) => {
  const N = normalize(n);
  const wrap = saturate(dot(N, U.dir).mul(0.75).add(0.25));
  const d = at.sub(U.flashAt).mul(vec2(RATIO, 1));
  const L = normalize(vec3(d.negate(), 0.22));
  const spark = saturate(dot(N, L)).div(dot(d, d).mul(26).add(1));
  return base.mul(U.amb.add(U.sun.mul(wrap)).add(U.flash.mul(spark)));
});

const scene = new THREE.Scene(), fxScene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-RATIO / 2, RATIO / 2, 0.5, -0.5, 0, 10); cam.position.z = 5;

// 場景：深度圖推動取樣位置形成視差；遠處加霧，霧會流動
const ground = new THREE.MeshBasicNodeMaterial();
ground.colorNode = Fn(() => {
  const z0 = texture(depth, uv()).r;                       // 1 近、0 遠
  const p = uv().add(U.look.mul(z0.sub(0.35)).mul(0.02));
  const g = texture(depth, p), z = g.b;
  const c = shade(texture(color, p).rgb, texture(normal, p).rgb.mul(2).sub(1), uv());
  const drift = mx_fractal_noise_float(vec3(uv().mul(vec2(3.2, 7)).add(vec2(time.mul(0.018), 0)), time.mul(0.02)), 3).mul(0.5).add(0.5);
  const far = smoothstep(0.62, 0.04, z);
  const low = smoothstep(0.62, 0.22, uv().y);              // 雲海聚在崖下
  const sky = float(1).sub(g.g);
  const f = saturate(far.mul(U.haze).mul(mix(float(0.55), float(1.25), drift)).mul(mix(float(0.35), float(1.5), low)));
  const cloud = texture(color, p).rgb;
  const skyLit = cloud.mul(cloud).mul(mix(U.fog, U.top, smoothstep(0.45, 1.0, uv().y))).mul(1.35); // 原畫的雲形保留，顏色換成當時的天色
  return vec4(mix(mix(c, skyLit, sky), U.fog, f), 1);
})();
const back = new THREE.Mesh(new THREE.PlaneGeometry(RATIO, 1), ground); scene.add(back);

// 人物：同一盞燈＋輪廓光＋腳下陰影
const HERO = { x: -0.10, foot: -0.405, h: 0.50 };
const aspect = heroC.image.width / heroC.image.height;
const hero = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
hero.colorNode = Fn(() => {
  const sway = sin(time.mul(1.3).add(uv().y.mul(4))).mul(0.0035).mul(smoothstep(0.75, 0.2, uv().y)); // 衣襬微動，正式版改用骨架
  const p = uv().add(vec2(sway, 0));
  const t = texture(heroC, p), n = texture(heroN, p).rgb.mul(2).sub(1);
  const at = vec2(uv().x.sub(0.5).mul(HERO.h * aspect).add(HERO.x).div(RATIO).add(0.5), uv().y.mul(HERO.h).add(HERO.foot).add(0.5));
  const rim = pow(saturate(float(1).sub(n.z)), 2.2).mul(saturate(dot(normalize(vec3(n.xy, 0.2)), U.dir).add(0.2)));
  return vec4(shade(t.rgb, n, at).add(U.sun.mul(rim).mul(0.35)), t.a);
})();
const heroMesh = new THREE.Mesh(new THREE.PlaneGeometry(HERO.h * aspect, HERO.h), hero); heroMesh.position.set(HERO.x, HERO.foot + HERO.h / 2, 0.2); heroMesh.renderOrder = 2;
const shadowMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
shadowMat.colorNode = vec4(0, 0, 0, smoothstep(0.5, 0.05, uv().sub(0.5).length()).mul(0.62));
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(HERO.h * aspect * 0.95, 0.06), shadowMat); shadow.position.set(HERO.x, HERO.foot + 0.012, 0.1); shadow.renderOrder = 1;
scene.add(shadow, heroMesh);

// 特效
let fx = null, fxTex = null, fxErr = '';
try {
  fx = await createEffects({ wasm: '/vendor/effekseer/effekseer.wasm', width: 1024, height: 640 });
  const c = new THREE.PerspectiveCamera(30, RATIO, 0.1, 100); c.position.set(0, 0, 20); c.updateMatrixWorld(); c.updateProjectionMatrix();
  fx.camera(new Float32Array(c.projectionMatrix.elements), new Float32Array(c.matrixWorldInverse.elements));
  await fx.load('slash', ART + 'fx/slash.efk', 1);
  fxTex = new THREE.CanvasTexture(fx.canvas); fxTex.colorSpace = THREE.SRGBColorSpace; fxTex.generateMipmaps = false; fxTex.minFilter = THREE.LinearFilter; fxTex.premultiplyAlpha = false;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  m.colorNode = vec4(texture(fxTex, uv()).rgb.mul(texture(fxTex, uv()).a), 1); // 上傳時被還原成未預乘，這裡乘回來
  fxScene.add(new THREE.Mesh(new THREE.PlaneGeometry(RATIO, 1), m));
} catch (e) { fxErr = e.message; }

// 後製：輝光只取特效；色調映射；紙紋與暗角
const base = pass(scene, cam), light = pass(fxScene, cam);
const glow = bloom(light.getTextureNode(), 0.9, 0.55, 0.0);
const post = new THREE.RenderPipeline(renderer);
const vig = smoothstep(1.05, 0.35, screenUV.sub(0.5).length());
post.outputNode = vec4(base.rgb.add(light.rgb.mul(1.6)).add(glow.rgb).mul(mix(float(0.72), float(1), vig)), 1);
renderer.toneMapping = Q.get('tone') === 'aces' ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping;

function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  const a = w / h; // 滿版裁切
  const vh = a > RATIO ? RATIO / a : 1, vw = vh * a, oy = a > RATIO ? -(1 - vh) * 0.35 : 0;
  cam.left = -vw / 2; cam.right = vw / 2; cam.top = vh / 2 + oy; cam.bottom = -vh / 2 + oy; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
const aim = new THREE.Vector2();
addEventListener('pointermove', (e) => aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2));

let flash = 0;
const slash = () => { if (!fx) return; fx.play('slash', 1.6, -0.6, 0, { scale: 1 }); flash = 1; };
document.getElementById('slash').onclick = slash;
document.getElementById('time').onclick = () => { hour++; applyHour(); };

const stat = { frames: 0, ms: 0, backend, fx: !!fx, fxErr, fxUploads: 0 };
let last = performance.now(), hold = false;
renderer.setAnimationLoop((now) => {
  const dt = hold ? 0 : Math.min(100, now - last); last = now;
  U.look.value.lerp(aim, 0.06);
  flash *= Math.exp(-dt / 260); U.flash.value.setRGB(1.5 * flash, 2.6 * flash, 4.2 * flash); U.flashAt.value.set(0.60, 0.46);
  if (!hold && fx?.step(dt / 16.667)) { fxTex.needsUpdate = true; stat.fxUploads++; }
  const t = performance.now(); post.render(); stat.ms += performance.now() - t; stat.frames++;
  if (stat.frames % 30 === 0) info.textContent = `${backend}｜${HOURS[hour % HOURS.length].name}｜每格 ${(stat.ms / stat.frames).toFixed(1)} ms${fxErr ? `｜特效：${fxErr}` : ''}`;
});
// 把目前畫面畫進貼圖再讀回：無顯示卡的測試環境無法把 WebGPU 送上螢幕時，用來檢查真正的繪圖結果
async function readback(w = 480, h = 300) {
  const rt = new THREE.RenderTarget(w, h, { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace });
  renderer.setRenderTarget(rt); post.render(); renderer.setRenderTarget(null);
  const px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h); rt.dispose();
  return { w, h, px: Array.from(px), flip: !renderer.backend.isWebGPUBackend };
}
// 出劍並停在第 n 格：慢速環境也能檢查到劍光本身
function freeze(n) { hold = true; aim.set(0, 0); U.look.value.set(0, 0); slash(); for (let i = 0; i < n; i++) fx.step(1); fxTex.needsUpdate = true; stat.fxUploads++; flash = Math.exp(-n / 16); }
window.LAB = { freeze, resume: () => { hold = false; }, readback, stat, slash, U, setHour: (i) => { hour = i; applyHour(); }, HOURS };
info.textContent = backend;
