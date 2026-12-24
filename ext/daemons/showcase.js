// 圖形版的法寶閣與三界星圖資料。只讀狀態，不影響遊戲。
// 每件法寶的 items 是引擎中的物品代號，持有任一即算取得；鍵與 gfx/gl/treasures.js 對應。
export const GALLERY = Object.freeze([
  { id: 'zhangtian-ping', name: '掌天瓶', items: ['renjie/zhangtian-ping', 'xian/zhangtianping-unsealed', 'w-xianjie-gear/zhangtian-ping-full'], has: (p) => !!p.fanren?.bottle },
  { id: 'qingzhu-sword', name: '青竹蜂雲劍', items: ['w-lingjie-treasure/qingzhu-fengyun-sword', 'renjie/qingzhu-fengyun-jian', 'xian/qingzhufengyun-jian', 'xian/sj-x1-sword'], has: (p) => !!p.fanren?.fabao?.natal?.unlocked },
  { id: 'xutian-ding', name: '虛天鼎', items: ['renjie/xutian-ding', 'w-lingjie-treasure/xutian-ding-qianlan'], wheel: 'xutian-ding' },
  { id: 'fenglei-chi', name: '風雷翅', items: ['renjie/fenglei-chi'], wheel: 'fenglei-chi' },
  { id: 'yuanci-shenshan', name: '元磁神山', items: ['renjie/yuanci-shenshan'], wheel: 'yuanci-shenshan' },
  { id: 'ganlan-bingyan', name: '乾藍冰焰', items: ['renjie/qianlan-bingyan'], wheel: 'ganlan-bingyan' },
  { id: 'shanhe-zhu', name: '山河珠', items: ['w-lingjie-canon/shanhe-zhu'], wheel: 'shanhe-zhu' },
  { id: 'pingtian-chi', name: '平天尺', items: ['w-lingjie-treasure/pingtian-chi'], wheel: 'pingtian-chi' },
  { id: 'baling-chi', name: '八靈尺', items: ['renjie/baling-chi', 'w-lingjie-treasure/baling-chi'] },
  { id: 'suiyue-shendeng', name: '歲月神燈', items: ['xian/suiyue-shendeng', 'w-xianjie-gear/suiyue-shendeng'] },
  { id: 'xuantian-hulu', name: '玄天葫蘆', items: ['w-lingjie-treasure/xuantian-hulu', 'xian/xuantian-gourd', 'w-xianjie-gear/xuantian-hulu'] },
  { id: 'zhanling-jian', name: '玄天斬靈劍', items: ['w-lingjie-tianyuan/xuantian-zhanling-jian', 'w-lingjie-canon/xuantian-zhanling-jian'] },
]);

export function galleryOf(w, p) {
  const have = new Set([...(p.inv || []).map((it) => it.protoId), ...(p.storage || []).map((s) => s?.p || s?.id)]);
  const f = p.fanren?.fabao || {};
  return {
    items: GALLERY.map((g) => ({
      id: g.id, name: g.name,
      desc: g.items.map((id) => w.protos.get(id)?.desc).find(Boolean) || '',
      owned: g.items.some((id) => have.has(id)) || !!g.has?.(p) || (!!g.wheel && ((f.owned || []).includes(g.wheel) || (f.wheel || []).includes(g.name))),
    })),
  };
}

export const PLANES = Object.freeze(['renjie', 'lingjie', 'xianjie']);
export function atlasOf(w, p) {
  // 板塊與連線在開機後固定，只算一次
  w._atlas ||= PLANES.map((plane) => {
    const o = w.d.ui.overviewBlocks(plane);
    return { plane, blocks: o.blocks.map(({ id, name, short, levels, roomCount, center, entry }) => ({ id, name, short, levels, roomCount, center, entry })), links: o.links };
  });
  const zone = p.room?.()?.zone || null;
  return { here: zone === 'w-pocket-space' ? null : zone, planes: w._atlas };
}
