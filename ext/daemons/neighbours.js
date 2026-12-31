// 場景資料附上隔壁幾間房的地貌與房號：線上版據此只預先下載走得到的場景，不必整包抓。
import { biomeOf } from '../../core/daemons/view.js';
import { wornOf } from './attire.js';

export const neighboursOf = (w, room) => [...new Set(Object.values(room?.exits || {}))].slice(0, 8).map((id) => w.room(id)).filter(Boolean)
  .map((r) => ({ id: r.id, name: r.name, biome: biomeOf(r.id)?.[0] || 'mountain', seed: w.d.login.roomNum(r.id) || 7 }));

export function withNeighbours(w) {
  const view = w.d.view;
  return Object.assign(Object.create(view), { scene(p) { const s = view.scene.call(this, p); return s && { ...s, me: { ...s.me, ...((q) => ({ wear: q.wear, arm: q.arm, gear: q.gear }))(wornOf(p)) }, near: neighboursOf(w, p.room?.()) }; } });
}
