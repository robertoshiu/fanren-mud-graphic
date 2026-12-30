// 身上穿的衣甲：線上版據此替主角換裝，離線版據此換衣色。掛在分頁資料上，引擎只在內容有變時才送。
export const wornOf = (p) => ({ wear: p?.equip?.body?.protoId || null, name: p?.equip?.body?.name || null });
