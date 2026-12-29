// 一次繪製指令畫完所有法術原畫：每張圖是一個實例，帶位置、旋轉、染色與消散程度。
// 白天以墨線與厚塗顯色，夜裡另送一份到輝光層。
import * as THREE from 'three/webgpu';
import { Fn, attribute, float, luminance, mix, positionLocal, saturate, smoothstep, texture, varying, vec2, vec3, vec4 } from 'three/tsl';
import { FX, FX_W, FX_H } from './fx.gen.js';

const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), CACHE = new Map();
const rgb = (c) => { let v = CACHE.get(c); if (!v) { const n = parseInt(String(c).slice(1), 16); CACHE.set(c, (v = [n >> 16, (n >> 8) & 255, n & 255].map((q) => lin(q / 255)))); } return v; };
const NAMES = ['iAt', 'iTurn', 'iCell', 'iTint', 'iLook', 'iWipe'];

export function createSprites({ scene, glowScene, noise, U, order = [3.5, 60], max = 72 }) {
  const tex = texture(new THREE.Texture()), stat = { drawn: 0, peak: 0 };
  const at = attribute('iAt', 'vec4'), turn = attribute('iTurn', 'vec4'), cell = varying(attribute('iCell', 'vec4')), tint = varying(attribute('iTint', 'vec4')), look = varying(attribute('iLook', 'vec4')), wipe = varying(attribute('iWipe', 'vec4')), at0 = varying(attribute('position', 'vec3').xy.add(0.5)), uv = () => at0;
  // 四角：先縮放、旋轉，再壓扁（法陣躺在地上），最後移到定位
  const place = Fn(() => { const p = positionLocal.xy.mul(at.zw), r = vec2(p.x.mul(turn.x).sub(p.y.mul(turn.y)), p.x.mul(turn.y).add(p.y.mul(turn.x)).mul(turn.z)); return vec3(r.add(at.xy), 0); })();
  const art = Fn(() => {
    const drift = noise.sample(uv().mul(1.3).add(vec2(U.t.mul(0.9).add(look.w.mul(7)), U.t.mul(-1.3)))).r.sub(0.5), q = uv().add(vec2(drift, drift.mul(-0.7)).mul(turn.w).mul(0.05)).clamp(0.004, 0.996), c = tex.sample(mix(cell.xy, cell.zw, q));
    const n = saturate(noise.sample(uv().mul(0.55).add(vec2(look.w.mul(3.7), look.w.mul(5.3)))).r.sub(0.24).mul(1.95)), d = look.y.mul(1.22), keep = smoothstep(d.sub(0.20), d, n), rim = smoothstep(d, d.add(0.09), n); // 消散：像墨乾了一樣從邊緣蝕去
    const l = luminance(c.rgb), dyed = mix(tint.rgb.mul(l).mul(2.1), vec3(1), smoothstep(0.55, 1.0, l).mul(0.65)), col = mix(c.rgb, dyed, tint.w);
    const s = mix(q.x, q.y.oneMinus(), wipe.z).add(drift.mul(0.10)), swept = smoothstep(wipe.x, wipe.x.sub(0.10), s).mul(smoothstep(wipe.y.sub(0.02), wipe.y.add(0.22), s)); // 揮出：筆觸由頭到尾現出，再從尾端乾掉
    return vec4(col.mul(mix(float(0.55), float(1), rim.max(smoothstep(0.02, 0.0, look.y)))), c.a.mul(keep).mul(look.x).mul(swept));
  });
  const layers = ['back', 'front'].map((id, i) => {
    const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute('position', base.attributes.position); g.instanceCount = 0;
    const buf = NAMES.map((n) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; });
    const mat = (blending, node) => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending }); m.side = THREE.DoubleSide; m.positionNode = place; m.colorNode = node; return m; };
    const mesh = new THREE.Mesh(g, mat(THREE.NormalBlending, art())), halo = new THREE.Mesh(g, mat(THREE.AdditiveBlending, Fn(() => { const c = art(); return vec4(c.rgb.mul(c.a).mul(look.z).mul(U.ink.oneMinus().pow(2)).mul(0.55), 1); })()));
    for (const m of [mesh, halo]) { m.frustumCulled = false; m.visible = false; } mesh.renderOrder = order[i]; scene.add(mesh); glowScene.add(halo);
    return { id, g, buf, mesh, halo };
  });
  return {
    stat, names: FX, ready: false,
    use(t) { tex.value = t; this.ready = true; },
    // list：編排好的圖樣（舞台像素）；X、Y、k 是舞台像素到畫面座標的換算
    set(list, X, Y, k) {
      stat.drawn = 0;
      for (const L of layers) {
        let n = 0; const [A, T, C, D, E, Q] = L.buf.map((b) => b.array);
        if (this.ready) for (const s of list) {
          if ((s.layer || 'front') !== L.id || n >= max) continue; const r = FX[s.art]; if (!r) continue; const [x0, y0, w0, h0] = r, ratio = w0 / h0; let h = s.h, w = s.w || h * ratio; if (!h) h = w / ratio; if (!(w > 0.5) || !(s.a > 0.01) || s.dis >= 1) continue;
          let v0 = 1 - (y0 + h0) / FX_H, v1 = 1 - y0 / FX_H, y = s.foot ? s.y - h / 2 : s.y; if (s.half) { const mid = (v0 + v1) / 2; const q = h / 4 * (s.squash || 1); if (s.half === 'back') { v0 = mid; y -= q; } else { v1 = mid; y += q; } h /= 2; } // 纏縛：後半圈在人後、前半圈在人前
          const i = n * 4, a = -(s.rot || 0), pv = (s.pivot || 0) * h, sx = X(s.x) + Math.sin(-a) * pv * k, sy = Y(y) + Math.cos(a) * pv * k; A[i] = sx; A[i + 1] = sy; A[i + 2] = w * k * (s.flip || 1); A[i + 3] = h * k * (s.flop ? -1 : 1);
          T[i] = Math.cos(a); T[i + 1] = Math.sin(a); T[i + 2] = s.squash || 1; T[i + 3] = s.wob ? 1 : 0; C[i] = x0 / FX_W; C[i + 1] = v0; C[i + 2] = (x0 + w0) / FX_W; C[i + 3] = v1;
          const c = s.tint ? rgb(s.tint) : [1, 1, 1]; D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = s.tint ? s.mix ?? 0.85 : 0; E[i] = s.a; E[i + 1] = Math.max(0, s.dis || 0); E[i + 2] = s.glow || 0; E[i + 3] = s.seed || 0; const v = s.wipe; Q[i] = v ? v[0] * 1.14 : 9; Q[i + 1] = v ? v[1] * 1.26 - 0.24 : -9; Q[i + 2] = v?.[2] ? 1 : 0; n++;
        }
        L.g.instanceCount = n; L.mesh.visible = L.halo.visible = n > 0; if (n) for (const b of L.buf) b.needsUpdate = true; stat.drawn += n;
      }
      stat.peak = Math.max(stat.peak, stat.drawn);
    },
  };
}
