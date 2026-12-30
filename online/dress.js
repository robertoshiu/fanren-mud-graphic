// 主角換裝與換兵器：新的原畫備妥之前先維持舊的，備妥那一刻才換，換上時身上閃一下。
import { dressOf } from './catalog.js';
import { outfit } from './arms.js';
import { armOf } from './armory.js';

// 衣裝＋兵器 → 原畫代號。arm 沒給（還不知道）就是空手
export const lookOf = (v, arm = armOf(v?.arm)) => outfit(dressOf(v), arm);

export function createDress({ painter, me }) {
  let on = null, at = -1e9, female = null;
  const same = (p, q) => p && q && p.id === q.id;
  // 站姿與動作都到齊才算備妥，打到一半才不會變回只有站姿
  const ready = (d) => painter.has(d.id) && painter.has(d.id, 'strike');
  return {
    now() {
      const v = me() || {}, want = { id: lookOf(v) }; if (female !== !!v.female) { female = !!v.female; on = null; }
      if (same(on, want)) return on;
      if (!painter.has(want.id)) painter.warm(want.id);
      if (!on || ready(want)) { if (on) at = performance.now(); on = on || painter.has(want.id) ? want : null; }
      return on || want;
    },
    glow: (now) => Math.max(0, 1 - (now - at) / 520) ** 2,
  };
}
