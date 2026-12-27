// Effekseer 畫在自己的 WebGL 畫布，再當成貼圖交給 Three.js。
// 這樣主畫面用 WebGPU 或 WebGL 2 都一樣，特效也能參加輝光與色調。
const once = (fn) => new Promise((ok, no) => fn(ok, (...e) => no(new Error(e.join(' ')))));

export async function createEffects({ wasm, width, height }) {
  const E = globalThis.effekseer;
  await once((ok, no) => E.initRuntime(wasm, ok, no));
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('沒有 WebGL 2，特效停用');
  const ctx = E.createContext();
  ctx.init(gl, { instanceMaxCount: 2000, squareMaxCount: 4000 });
  ctx.setRestorationOfStatesFlag(false);
  const list = new Map();
  let busy = 0;
  return {
    canvas,
    get active() { return busy > 0; },
    camera(proj, view) { ctx.setProjectionMatrix(proj); ctx.setCameraMatrix(view); },
    // 特效檔包成 JSON（base64）：有些網站主機不允許頁面直接讀取 .efk
    async load(id, url, scale = 1) {
      const dir = url.slice(0, url.lastIndexOf('/') + 1), res = await fetch(url); if (!res.ok) throw new Error(`特效檔 ${res.status}`);
      const data = Uint8Array.from(atob((await res.json()).efk), (c) => c.charCodeAt(0)).buffer;
      const e = await once((ok, no) => { const x = ctx.loadEffect(data, scale, () => setTimeout(() => ok(x)), no, (f) => dir + f); });
      list.set(id, e);
    },
    play(id, x, y, z, { rotation, scale, speed } = {}) {
      const h = ctx.play(list.get(id), x, y, z); if (!h) return null;
      if (rotation) h.setRotation(...rotation); if (scale) h.setScale(scale, scale, scale); if (speed) h.setSpeed(speed);
      busy = Math.max(busy, 150); return h;
    },
    // 回傳是否需要更新貼圖；沒有特效時不畫，省下每格的複製
    step(frames) {
      if (busy <= 0) return false;
      busy -= frames; ctx.update(frames);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (busy > 0) ctx.draw(); else ctx.stopAll();
      return true;
    },
  };
}
