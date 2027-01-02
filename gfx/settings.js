// 畫面偏好：只存在瀏覽器（與角色存檔分開）。quality：auto／text／standard／rich；rite（儀式動畫）：auto 首次完整、之後短版／full／short／off；sound／volume 聲音（預設關閉）；map 地圖 iso 斜角／flat 平面
const KEY = 'fanren-gfx:gfx';
const DEFAULTS = { quality: 'auto', open: true, merge: true, shake: true, flash: true, rite: 'auto', map: 'iso', sound: false, volume: 0.6, hdAssets: 'auto' };

export function createSettings(store = globalThis.localStorage) {
  let data = { ...DEFAULTS };
  try { data = { ...DEFAULTS, ...JSON.parse(store.getItem(KEY) || '{}') }; } catch { /* 偏好壞了就用預設 */ }
  const listeners = [];
  const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const s = {
    auto: 'standard', // auto 時的實際檔位，由效能偵測決定
    lite: false, // 標準畫質仍掉格時的省電檔：解析度 1 倍、粒子與飛劍減半（只在這次有效）
    get: (k) => data[k],
    set(k, v) {
      if (data[k] === v) return;
      data[k] = v;
      try { store.setItem(KEY, JSON.stringify(data)); } catch { /* 存不下就只在這次有效 */ }
      listeners.forEach((f) => f(k, v));
    },
    onChange: (f) => listeners.push(f),
    get level() { return data.quality === 'auto' ? s.auto : data.quality; },
    get still() { return !!motion?.matches; }, // 系統要求減少動態
    get shake() { return data.shake && !s.still; },
    get flash() { return data.flash && !s.still; },
  };
  motion?.addEventListener?.('change', () => listeners.forEach((f) => f('still', s.still)));
  return s;
}
