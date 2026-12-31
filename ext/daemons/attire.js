// 身上穿的衣甲、手上的兵器、頭手腳與飾品：線上版據此替主角換裝，離線版據此換衣色。掛在分頁資料上，引擎只在內容有變時才送。
const at = (p, slot) => p?.equip?.[slot]?.protoId || null;
export const gearOf = (p) => { const g = { head: at(p, 'head'), feet: at(p, 'feet'), hands: at(p, 'hands'), acc: at(p, 'accessory') }; return Object.values(g).some(Boolean) ? g : null; };
export const wornOf = (p) => { const it = p?.weapon?.(); return { wear: p?.equip?.body?.protoId || null, name: p?.equip?.body?.name || null, arm: it?.weapon ? { id: it.protoId, cat: it.weapon.skill, name: it.name } : null, gear: gearOf(p) }; };
