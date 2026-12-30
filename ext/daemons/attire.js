// 身上穿的衣甲與手上的兵器：線上版據此替主角換裝，離線版據此換衣色。掛在分頁資料上，引擎只在內容有變時才送。
export const wornOf = (p) => { const it = p?.weapon?.(); return { wear: p?.equip?.body?.protoId || null, name: p?.equip?.body?.name || null, arm: it?.weapon ? { id: it.protoId, cat: it.weapon.skill, name: it.name } : null }; };
