// 主角換裝：新衣的原畫備妥之前先穿著舊的，備妥那一刻才換，換上時身上閃一下。
import { dressOf } from './catalog.js';

// 頭像與立繪用的染色圖：和場上的著色器同一套規則（見 dye.js）
const stained = new Map(), lin = (v) => (v / 255) ** 2.2, step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function stain(img, key, dye) {
  if (!dye || !img) return img; const k = `${key}|${dye}`; if (stained.has(k)) return stained.get(k);
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), p = d.data, strong = Math.max(...dye) > 1.4;
  for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const r = lin(p[i]), b = lin(p[i + 2]), k = strong ? step(1.12, 1.35, (b + 0.004) / (r + 0.004)) : 1 - step(0.06, 0.20, r - b) * step(0.35, 0.60, r); for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, p[i + j] * (1 + (dye[j] - 1) * k) ** (1 / 2.2)); }
  x.putImageData(d, 0, 0); if (stained.size > 6) stained.delete(stained.keys().next().value); stained.set(k, c); return c;
}

export function createDress({ painter, me }) {
  let on = null, at = -1e9, female = null;
  const same = (p, q) => p && q && p.id === q.id && String(p.dye) === String(q.dye);
  // 站姿與動作都到齊才算備妥，打到一半才不會變回只有站姿
  const ready = (d) => painter.has(d.id) && painter.has(d.id, 'strike');
  return {
    now() {
      const v = me() || {}, want = dressOf(v); if (female !== !!v.female) { female = !!v.female; on = null; }
      if (same(on, want)) return on;
      if (!painter.has(want.id)) painter.warm(want.id);
      if (!on || ready(want)) { if (on) at = performance.now(); on = on || painter.has(want.id) ? want : null; }
      return on || want;
    },
    glow: (now) => Math.max(0, 1 - (now - at) / 520) ** 2,
  };
}
