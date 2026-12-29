// 一名什麼都有的角色的分頁資料：以引擎實際輸出為底，補上裝備、道侶、傀儡與絕招，供瀏覽器檢查分頁圖示。
import { createPlayer, makeWorld } from '../_helpers.mjs';
export async function richData() {
  const w = makeWorld({ seed: 7 }), { player: p } = await createPlayer(w, { id: 'rich', name: '韓立', origin: '4' }), get = (k) => structuredClone(w.d.ui.build(p, k));
  const d = Object.fromEntries(['skills', 'sects', 'pocket', 'partner', 'fabao', 'puppet', 'cultivate', 'wuchang', 'furnace', 'gallery'].map((k) => [k, get(k)]));
  const defs = Object.values(w.d.skills.defs || w.d.skills.all?.() || {}), art = ['青元劍訣', '天雷淬體訣', '玄天仙藤鞭', '疾風九變', '萬載玄冰掌', '葉家千機陣', '青丘迷魂曲', '修羅血獄刀', '長春功', '歲月裁天術'];
  d.skills.skills.push(...art.map((name, i) => ({ id: `x${i}`, name, type: 'special', level: 900 + i, pct: i * 9, cats: ['sword'], enabledAs: i ? [] : ['sword'], canPractice: true })));
  d.skills.performs = ['青蓮劍陣', '九霄雷獄', '玄冰真元盾', '風雷瞬移'].map((name, i) => ({ key: `p${i}`, name, cost: 100, wait: 0, ok: true, skill: '青元劍訣', cat: 'sword' })); d.skills.lockedPerforms = ['血海斬天刃', '歲月逆轉輪'].map((name) => ({ name, skill: '天煞血元經', need: '需 1200 級' }));
  d.fabao.wheel.forEach((s, i) => { s.name = ['虛天鼎', '風雷翅', '元磁神山'][i] || null; }); d.fabao.choices.forEach((c, i) => { c.owned = i < 4; c.equipped = i < 3; }); d.fabao.natal2 = { name: '玄天斬靈劍' }; d.fabao.flame = { active: '乾藍冰焰', owned: ['乾藍冰焰', '太陽精火'] }; d.fabao.temperMats = [{ name: '中階妖血' }, { name: '天雷晶', rare: true }];
  const mate = (x, i) => ({ ...x, pct: 12, hp: 900, maxHp: 1000, atk: 50, def: 30, gear: { count: 1, dmg: 5, ac: 5 }, equip: { weapon: { name: '真仙聚靈杖' }, body: { name: '靈蠶法衣' } } }), P = d.partner.pool; d.partner.active = [P[0], P[1], P[6]].map(mate); d.partner.bench = [P[17], P[24]].map(mate); d.partner.released = [{ id: 'r', name: P[8].name, mode: 'roam', roomName: '天星城', pendingLootCount: 2 }];
  d.puppet.slots = d.puppet.slots.map((s, i) => (i < 3 ? { slot: i + 1, name: ['曲魂', '大衍古傀', '天都屍'][i], level: 1800, hp: 800, maxHp: 1000, pct: 80, atk: 9, def: 9, equip: { weapon: { name: '太乙裂空刃' } } } : s)); d.puppet.pet = { active: { name: '啼魂' }, count: 3 }; d.puppet.avatars = [{ name: '曲魂', level: 1800, hp: 9, maxHp: 9, deployed: true, deployedSlot: 1, protoId: 'quhun' }];
  d.pocket.partners = [{ id: 'a', name: P[0].name, roomName: '暖翠花軒', pendingLootCount: 1 }]; d.wuchang.joined = true; d.wuchang.mask = '貉十一'; d.furnace = { ...d.furnace, opened: true, targetName: '青竹蜂雲劍', materials: ['天雷晶'] }; d.gallery.items.forEach((x, i) => { x.owned = i < 7; });
  return { data: d, defs: defs.length };
}
