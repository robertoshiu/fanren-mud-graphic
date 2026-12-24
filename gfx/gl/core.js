// WebGL 2 薄層：水墨著色的網格、實例化粒子、全幅天空。只供儀式、法寶檢視、三界星圖使用；用完即釋放。
export const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  norm(a) { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
// 4×4 矩陣（欄優先）
export const M4 = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; },
  look(e, c, u = [0, 1, 0]) { const z = V3.norm(V3.sub(e, c)), x = V3.norm(V3.cross(u, z)), y = V3.cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V3.dot(x, e), -V3.dot(y, e), -V3.dot(z, e), 1]; },
  move: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  scale: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  chain: (...m) => m.reduce((a, b) => M4.mul(a, b)),
  apply: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]],
};
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+7.1;a*=.5;}return v;}`;
const HEAD = '#version 300 es\nprecision highp float;\n';

// 頂點色的 alpha 是「會發光的程度」，不是透明度
const MESH_VS = `${HEAD}layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;
uniform mat4 uVP,uM;out vec3 vP,vN;out vec4 vC;
void main(){vec4 w=uM*vec4(aP,1.);vP=w.xyz;vN=mat3(uM)*aN;vC=aC;gl_Position=uVP*w;}`;
const MESH_FS = `${HEAD}in vec3 vP,vN;in vec4 vC;out vec4 o;
uniform vec3 uEye,uSun,uSunCol,uAmb,uFogCol,uRim,uGlow;uniform float uFog,uMistTop,uGlowTop,uGlowK,uAlpha,uGloss,uFlat;
void main(){
  if(uFlat>.5){o=vec4(vC.rgb*uGlow,1.)*uAlpha;return;}
  vec3 n=normalize(vN),v=normalize(uEye-vP);if(dot(n,v)<0.)n=-n;
  float d=dot(n,uSun),f=1.-max(dot(n,v),0.);
  float band=smoothstep(-.2,.08,d)*.42+smoothstep(.32,.62,d)*.58;
  vec3 c=vC.rgb*(uAmb+uSunCol*band);
  c=mix(c,vC.rgb*.14,smoothstep(.6,.95,f)*.6);
  c+=uRim*pow(f,2.6)*smoothstep(-.35,.5,d);
  c+=uSunCol*pow(max(dot(n,normalize(uSun+v)),0.),42.)*uGloss;
  float g=vC.a*uGlowK*smoothstep(uGlowTop+.12,uGlowTop-.12,vP.y);
  c=mix(c,vC.rgb*uGlow*(1.+max(g-1.,0.)),clamp(g,0.,1.)); // 發光處保留自身顏色，不疊成死白
  float dist=length(uEye-vP);float fog=1.-exp(-pow(dist*uFog,1.7));
  fog=max(fog,smoothstep(uMistTop,uMistTop-2.4,vP.y)*.92);
  o=vec4(mix(c,uFogCol,clamp(fog,0.,1.)*(1.-g*.5)),1.)*uAlpha;
}`;

const SPRITE_VS = `${HEAD}layout(location=0) in vec2 aQ;layout(location=1) in vec4 aPS;layout(location=2) in vec4 aC;layout(location=3) in vec2 aK;
uniform mat4 uVP;uniform vec3 uRight,uUp;out vec2 vQ;out vec4 vC;flat out vec2 vK;
void main(){float s=sin(aK.y),c=cos(aK.y);vec2 q=mat2(c,s,-s,c)*(aQ*(aK.x>2.5?vec2(.16,1.9):vec2(1.)));vQ=aQ;vC=aC;vK=aK;gl_Position=uVP*vec4(aPS.xyz+(uRight*q.x+uUp*q.y)*aPS.w,1.);}`;
const SPRITE_FS = `${HEAD}in vec2 vQ;in vec4 vC;flat in vec2 vK;out vec4 o;${NOISE}
void main(){float r=length(vQ),a;
  if(vK.x<.5)a=pow(max(0.,1.-r),2.2)+smoothstep(.2,.05,r)*.8;
  else if(vK.x<1.5)a=smoothstep(1.,.72,abs(vQ.x)*2.2+abs(vQ.y));
  else if(vK.x<2.5){float n=fbm(vQ*1.9+vK.y*9.);a=smoothstep(1.,.15,r)*smoothstep(.3,.75,n+.32*(1.-r));}
  else a=pow(max(0.,1.-abs(vQ.x)),2.)*pow(max(0.,1.-abs(vQ.y)),1.4);
  if(a<.004)discard;o=vec4(vC.rgb*vC.a*a,vC.a*a);}`;

const SKY_VS = `${HEAD}out vec2 vU;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;gl_Position=vec4(p,.9999,1.);}`;
const SKY_FS = `${HEAD}in vec2 vU;out vec4 o;uniform vec3 uTop,uMid,uLow,uSunC;uniform vec4 uSunP;uniform float uT,uCloud,uVortex,uTunnel,uAsp,uFlash;${NOISE}
void main(){vec2 u=vU;vec3 c=mix(uLow,uMid,smoothstep(0.,.5,u.y));c=mix(c,uTop,smoothstep(.42,1.,u.y));
  vec2 s=(u-uSunP.xy)*vec2(uAsp,1.);float sr=length(s);
  c+=uSunC*(exp(-sr*sr/max(.0001,uSunP.z*uSunP.z*9.))*.55+smoothstep(uSunP.z,uSunP.z*.93,sr)*.75*step(.5,uSunP.w))*uSunP.w;
  vec2 q=u*vec2(uAsp,1.);float n=fbm(q*vec2(2.2,4.6)+vec2(uT*.03,0.));
  c=mix(c,mix(uLow,vec3(1.),.12),smoothstep(.46,.8,n)*uCloud*.55);
  if(uVortex>0.){vec2 w=(u-vec2(.5,1.04))*vec2(uAsp,1.9);float r=length(w),a=atan(w.y,w.x);
    float m=fbm(vec2(a*1.6+r*5.-uT*.9,r*4.-uT*.25))*.7+fbm(vec2(a*3.2-uT*.5,r*9.))*.3;
    float k=smoothstep(1.25,.12,r)*uVortex;c=mix(c,mix(uTop*.22,uMid*.9,smoothstep(.35,.72,m)),k*.94);}
  if(uTunnel>0.){vec2 w=(u-.5)*vec2(uAsp,1.);float r=length(w)+.0001;vec2 d=w/r;
    float m=fbm(d*1.7+vec2(.28/r+uT*2.2,d.x*1.3)),st=pow(noise(d*13.+4.),4.5)*(.5+1.1*noise(vec2(.5/r+uT*5.,d.x*4.+d.y*7.)));
    vec3 t=mix(uTop*.35,uMid,smoothstep(.3,.8,m))+uSunC*(st*1.5*smoothstep(.02,.5,r)+exp(-r*r*26.)*1.35+exp(-r*5.)*.32);
    c=mix(c,t,uTunnel);}
  c+=(hash(gl_FragCoord.xy)-.5)*.014;o=vec4(c+uFlash,1.);}`;

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
  if (!gl) throw new Error('這個瀏覽器不支援 WebGL 2');
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`著色器連結失敗：${gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map((h) => gl.getShaderInfoLog(h)).join(' ')}`);
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const set = (prog, vals) => { for (const [k, v] of Object.entries(vals)) { const l = prog.u[k]; if (l == null) continue; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 16) gl.uniformMatrix4fv(l, false, v); else if (v.length === 4) gl.uniform4fv(l, v); else gl.uniform3fv(l, v); } };
  const mesh = program(MESH_VS, MESH_FS), sprite = program(SPRITE_VS, SPRITE_FS), sky = program(SKY_VS, SKY_FS);
  const empty = gl.createVertexArray();

  // 粒子：每枚 10 個浮點數（位置、大小、顏色、形狀與旋轉）
  const MAX = 900;
  const buf = new Float32Array(MAX * 10);
  const spriteVao = gl.createVertexArray(), spriteBuf = gl.createBuffer();
  gl.bindVertexArray(spriteVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
  [[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(l, 1); });
  gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);

  let cam = null, env = null;
  const G = {
    gl,
    get lost() { return gl.isContextLost(); },
    get aspect() { return canvas.width / canvas.height; },
    // 幾何（mesh.js 的頂點陣列，每頂點 10 個浮點數）→ 可重複使用的模型
    model(verts) {
      const vao = gl.createVertexArray(), b = gl.createBuffer();
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); });
      gl.bindVertexArray(null);
      return { vao, n: verts.length / 10, free() { gl.deleteBuffer(b); gl.deleteVertexArray(vao); } };
    },
    // 每格開始：設定鏡頭與環境，畫天空
    begin({ eye, at, fov = 0.8, up }, e) {
      const w = canvas.width, h = canvas.height;
      const view = M4.look(eye, at, up);
      cam = { vp: M4.mul(M4.persp(fov, w / h, 0.05, 200), view), eye, right: [view[0], view[4], view[8]], up: [view[1], view[5], view[9]] };
      env = { uSun: [0.4, 0.7, 0.5], uSunCol: [1, 0.95, 0.85], uAmb: [0.34, 0.38, 0.46], uFogCol: e.low, uFog: 0.03, uMistTop: -99, uRim: [0.4, 0.36, 0.26], uGloss: 0, ...e.light };
      env.uSun = V3.norm(env.uSun);
      gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      gl.disable(gl.BLEND); gl.depthMask(false); gl.useProgram(sky.p); gl.bindVertexArray(empty);
      set(sky, { uTop: e.top, uMid: e.mid, uLow: e.low, uSunC: e.sunCol || [1, 0.9, 0.7], uSunP: e.sun || [0.5, 0.7, 0.05, 0], uT: e.t || 0, uCloud: e.cloud ?? 0.5, uVortex: e.vortex || 0, uTunnel: e.tunnel || 0, uAsp: w / h, uFlash: e.flash || 0 });
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
      return cam;
    },
    // o：glow 顏色、glowK 強度、glowTop 發光高度、alpha、add 疊加發光（閃電、光環）、gloss 光澤
    draw(m, mat, o = {}) {
      gl.useProgram(mesh.p); gl.bindVertexArray(m.vao);
      const clear = o.add || (o.alpha ?? 1) < 1;
      if (clear) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, o.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); }
      set(mesh, { ...env, uVP: cam.vp, uM: mat, uEye: cam.eye, uGlow: o.glow || [1, 1, 1], uGlowK: o.glowK ?? 0, uGlowTop: o.glowTop ?? 99, uAlpha: o.alpha ?? 1, uGloss: o.gloss ?? env.uGloss, uFlat: o.add ? 1 : 0, ...(o.rim != null ? { uRim: env.uRim.map((v) => v * o.rim) } : {}) });
      gl.drawArrays(gl.TRIANGLES, 0, m.n);
      gl.depthMask(true);
    },
    // list：[x, y, z, 大小, r, g, b, a, 形狀 0 光點／1 稜片／2 雲／3 光束, 旋轉]
    sprites(list, add = true) {
      const n = Math.min(MAX, list.length);
      if (!n) return;
      for (let i = 0; i < n; i++) buf.set(list[i], i * 10);
      gl.useProgram(sprite.p); gl.bindVertexArray(spriteVao); gl.bindBuffer(gl.ARRAY_BUFFER, spriteBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, n * 10));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      set(sprite, { uVP: cam.vp, uRight: cam.right, uUp: cam.up });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.depthMask(true);
    },
    // 世界座標 → 畫布比例座標（0..1），z > 1 表示在鏡頭後
    project(p) { const c = M4.apply(cam.vp, p); return [c[0] / c[3] * 0.5 + 0.5, 0.5 - c[1] / c[3] * 0.5, c[3] > 0 ? c[2] / c[3] : 2]; },
    // 測試用：讀回畫面像素
    pixels() { const w = canvas.width, h = canvas.height, a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.width = canvas.height = 1; },
  };
  return G;
}
