// 收資料的入口：封包分派到畫面各部分，文字送往日誌。不匯入引擎。
// 特效暫時仍由文字關鍵字觸發，結構化戰鬥事件接上後移除。
const VFX_RULES = [
  [/大庚劍陣|庚金劍氣|劍雨/, 'dageng', 'high'],
  [/辟邪神雷|九天神雷|辟邪雷/, 'bixie', 'high'],
  [/乾藍冰焰|乾藍/, 'ganlan', 'mid'],
  [/紫羅極火|紫羅|太陽精火/, 'ziluo', 'mid'],
  [/五色寒焰|五彩火池/, 'wuse', 'mid'],
  [/真言化輪|時間法則|時間晶絲/, 'time', 'mid'],
  [/驚蟄十二變|真靈法相|法相|transform/, 'form', 'mid'],
  [/天劫|雷劫|破境|渡劫/, 'tribulation', 'high'],
  [/威壓|境界壓制|鎮壓/, 'suppress', 'low'],
];

export function createBridge(app, transport) {
  return {
    app, transport,
    onPacket(type, data) {
      if (type === 'gfx_scene') app.onScene?.(data);
      else if (type === 'three_realms_map') app.onMap?.(data);
      else if (type === 'realm_state') app.onRealm?.(data);
      else if (type === 'cave_abode') app.onCave?.(data);
      else if (type === 'furnace_ui') app.onFurnace?.(data);
      else if (type === 'wuchang_ui') app.onWuchang?.(data);
      else if (type === 'vitals') app.onVitals?.(data);
      else if (type === 'mode') app.onMode?.(data);
      app.onRawPacket?.(type, data);
    },
    // 原文（含色碼）直接進日誌；這裡不得回呼 app.onText，否則會無限遞迴
    ingest(text) {
      if (!text) return;
      app.log?.append(text);
      const clean = String(text).replace(/\{[A-Z0-9]+\}/g, '');
      for (const [rx, kind, mag] of VFX_RULES) if (rx.test(clean)) app.onVfx?.(kind, { mag });
    },
  };
}

export default { createBridge };
