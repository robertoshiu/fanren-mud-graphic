// 登入頁主視覺：三界各一張原畫。依深度圖做視差，流霧、飛塵與天光緩緩移動；換界時以墨色化開。
// 頁面一開始就有靜態原畫；這裡只負責讓它活起來，沒有 WebGL 也不影響。
const REALMS = ['renjie', 'lingjie', 'xianjie'];
const FOCUS = { renjie: 0.69, lingjie: 0.69, xianjie: 0.69 };   // 直式畫面以人物為中心
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision mediump float;varying vec2 v;uniform sampler2D A,B,Da,Db;uniform float k,t,ar,fa,fb,slim;uniform vec2 look;uniform vec3 mist;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fog(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}
vec2 fit(float f){float s=ar*.6;vec2 q=v-.5;if(slim>.5){float g=.76;return vec2(clamp(f,s*.5/g,1.-s*.5/g)+q.x*s/g,min(v.y/g,.985));}q/=1.035+.012*sin(t*.11);return s<1.?vec2(clamp(f,s*.5,1.-s*.5)+q.x*s,q.y+.5):vec2(q.x+.5,.5+q.y/s);}
vec4 pic(sampler2D C,sampler2D D,float f){vec2 u=fit(f);float d=texture2D(D,u).r;u-=look*vec2(.016,.008)*(d-.35);d=texture2D(D,u).r;return vec4(texture2D(C,u).rgb,d);}
void main(){vec4 c=pic(A,Da,fa);if(k<1.){vec4 b=pic(B,Db,fb);float e=n(v*vec2(ar,1.)*5.)*.7+n(v*vec2(ar,1.)*17.)*.3;float m=smoothstep(e-.12,e+.12,k*1.24-.12);c=mix(b,c,m);c.rgb*=1.-.75*(1.-abs(m*2.-1.))*step(.01,k);}
float far=1.-c.a;vec2 w=vec2(v.x*ar,v.y);float f=fog(w*vec2(1.5,3.2)+vec2(t*.045,t*.008))*fog(w*vec2(.8,2.)-vec2(t*.028,0.)+4.);
c.rgb=mix(c.rgb,mist,clamp(f*1.7*far*smoothstep(.95,.25,v.y),0.,.5));
c.rgb+=mist*.05*sin(t*.35+v.x*3.)*far;
vec2 g=w*vec2(9.,9.)+vec2(t*.16,t*.10);vec2 gi=floor(g),gf=fract(g)-.5;float r=h(gi);vec2 o=vec2(h(gi+3.)-.5,h(gi+9.)-.5)*.6;float s=smoothstep(.045,.0,length(gf-o))*step(.80,r)*(.5+.5*sin(t*1.4+r*40.));c.rgb+=mist*s*.8;
if(slim>.5){vec3 up=(texture2D(A,vec2(.35,.97)).rgb+texture2D(A,vec2(.55,.95)).rgb+texture2D(A,vec2(.9,.97)).rgb)/3.;c.rgb=mix(c.rgb,mix(up,mist,.12),smoothstep(.70,.79,v.y));}
float dark=slim>.5?max(smoothstep(.40,.05,v.y)*.72,smoothstep(.55,.95,v.y)*.55):max(smoothstep(.62,.02,v.x)*.62,smoothstep(.34,.0,v.y)*.72);c.rgb*=1.-dark;gl_FragColor=vec4(c.rgb,1.);}`;
const MIST = { renjie: [0.96, 0.88, 0.76], lingjie: [0.62, 0.60, 0.92], xianjie: [1.0, 0.93, 0.76] };

export function startTitle({ base, still }) {
  const box = document.querySelector('.title-art'), stage = document.getElementById('login-stage'); if (!box || !stage) return;
  const fall = () => { if (!box.isConnected) return; box.remove(); if (window.FANREN_PAINTED) window.FANREN_PAINTED.title = false; window.FANREN_GFX?.reopen?.(); };
  const img = box.querySelector('img'); if (!window.FANREN_PAINTED) { fall(); return; }
  img.addEventListener('error', fall, { once: true }); if (img.complete && !img.naturalWidth) { fall(); return; }
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }), sets = new Map();
  const get = (r) => { if (!sets.has(r)) sets.set(r, Promise.all([load(`${base}assets/title/${r}.webp`), load(`${base}assets/title/${r}.depth.webp`)])); return sets.get(r); };
  let realm = stage.dataset.realm || 'renjie', dead = false, gl = null, tex = null, raf = 0;
  const c = document.createElement('canvas'); gl = c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  let U = {}, front = 0, k = 1, busy = null, t0 = performance.now(), last = 0; const at = ['renjie', 'renjie'], look = { x: 0, y: 0, tx: 0, ty: 0 };
  const put = (slot, [a, d]) => [a, d].forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + slot * 2 + i); gl.bindTexture(gl.TEXTURE_2D, tex[slot * 2 + i]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); });
  function setup() {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); const loc = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['A', 'B', 'Da', 'Db', 'k', 't', 'ar', 'fa', 'fb', 'slim', 'look', 'mist']) U[n] = gl.getUniformLocation(p, n);
    tex = [0, 1, 2, 3].map((i) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const [n, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, n, v); return x; });
  }
  function draw(now) {
    const w = stage.clientWidth, h = stage.clientHeight, r = Math.min(1.25, devicePixelRatio || 1), W = Math.round(w * r), H = Math.round(h * r); if (!W || !H) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; gl.viewport(0, 0, W, H); }
    look.x += (look.tx - look.x) * 0.05; look.y += (look.ty - look.y) * 0.05; const m = MIST[at[front]], b = front ^ 1;
    gl.uniform1i(U.A, front * 2); gl.uniform1i(U.Da, front * 2 + 1); gl.uniform1i(U.B, b * 2); gl.uniform1i(U.Db, b * 2 + 1);
    gl.uniform1f(U.k, k); gl.uniform1f(U.t, (now - t0) / 1000); gl.uniform1f(U.ar, w / h); gl.uniform1f(U.fa, FOCUS[at[front]]); gl.uniform1f(U.fb, FOCUS[at[b]]); gl.uniform1f(U.slim, w < 720 ? 1 : 0); gl.uniform2f(U.look, look.x, look.y); gl.uniform3f(U.mist, ...m);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) {
    raf = 0; if (dead) return; if (stage.classList.contains('is-entered')) { end(); return; }
    raf = requestAnimationFrame(frame); if (document.hidden || now - last < 30 || document.querySelector('dialog.cx[open]')) return; const dt = Math.min(100, now - last); last = now; if (k < 1) k = Math.min(1, k + dt / 1100); draw(now);
  }
  async function show(r) {
    busy = r; const set = await get(r); if (busy !== r || dead) return; busy = null;
    if (!c.isConnected) { put(front, set); put(front ^ 1, set); at[0] = at[1] = r; k = 1; draw(performance.now()); box.append(c); if (!still) raf = requestAnimationFrame(frame); return; }
    front ^= 1; put(front, set); at[front] = r; k = still ? 1 : 0; if (still) draw(performance.now());
  }
  function end() { if (dead) return; dead = true; cancelAnimationFrame(raf); watch.disconnect(); ro.disconnect(); removeEventListener('pointermove', move); gl?.getExtension('WEBGL_lose_context')?.loseContext(); setTimeout(() => box.remove(), 600); }
  const move = (e) => { look.tx = (e.clientX / innerWidth - 0.5) * 2; look.ty = (e.clientY / innerHeight - 0.5) * -2; };
  const watch = new MutationObserver(() => { if (stage.classList.contains('is-entered')) { end(); return; } const r = stage.dataset.realm; if (r && r !== realm && REALMS.includes(r)) { realm = r; if (gl) show(r).catch(() => {}); else img.src = `${base}assets/title/${r}.webp`; } });
  const ro = new ResizeObserver(() => { if (c.isConnected && still) draw(performance.now()); });
  watch.observe(stage, { attributes: true, attributeFilter: ['data-realm', 'class'] }); ro.observe(stage); if (!still) addEventListener('pointermove', move, { passive: true });
  if (gl) { try { setup(); show(realm).then(() => REALMS.forEach((r) => get(r).catch(() => {})), () => {}); } catch (e) { console.warn('[title] 改用靜態主視覺', e); gl = null; } }
}
