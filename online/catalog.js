// 原畫目錄：哪些房間、哪些人物已有原畫。沒列到的一律沿用原本的程式畫法。
// 姿勢欄位：h 相對成人站姿的高度（以頭部大小校準）；foot 腳底中心在圖寬的位置；shadow 影子寬；lift 離地高度。face：頭像在待機圖上的 [中心 x, 中心 y, 邊長]，以圖高為 1
export const SCENES = {
  'w-renjie-jingzhou/qixuan-outer-court': { art: 'yard', focus: 0.06 },
  'w-renjie-jingzhou/luori-cliff': { art: 'cliff', focus: 0.10 },
};
export const CAST = {
  hero: { face: [0.195, 0.085, 0.17], arm: 'sword', poses: { idle: { h: 1, foot: 0.402, shadow: 0.34 }, ready: { h: 0.88, foot: 0.448, shadow: 0.63 }, strike: { h: 0.75, foot: 0.372, shadow: 0.87 } } }, // 主角（男）
  hera: { face: [0.226, 0.105, 0.18], arm: 'sword', poses: { idle: { h: 1, foot: 0.472, shadow: 0.34 }, ready: { h: 0.85, foot: 0.411, shadow: 0.57 }, strike: { h: 0.78, foot: 0.344, shadow: 0.81 } } }, // 主角（女）
  quhun: { face: [0.247, 0.098, 0.18], arm: 'fist', poses: { idle: { h: 1.06, foot: 0.529, shadow: 0.39 }, strike: { h: 0.92, foot: 0.393, shadow: 0.64 } } }, // 曲魂
  wang: { face: [0.27, 0.1, 0.18], arm: 'sword', poses: { idle: { h: 1.02, foot: 0.588, shadow: 0.35 }, strike: { h: 0.76, foot: 0.301, shadow: 0.74 } } }, // 王絕楚
  youth: { face: [0.235, 0.098, 0.17], arm: 'sword', poses: { idle: { h: 1, foot: 0.587, shadow: 0.34 }, strike: { h: 0.74, foot: 0.379, shadow: 0.92 } } }, // 一般男修
  maid: { face: [0.189, 0.088, 0.165], arm: 'sword', poses: { idle: { h: 0.96, foot: 0.536, shadow: 0.34 }, strike: { h: 0.78, foot: 0.353, shadow: 1.0 } } }, // 一般女修
  dog: { face: [1.25, 0.25, 0.52], arm: 'claw', poses: { idle: { h: 0.56, foot: 0.469, shadow: 0.62 }, strike: { h: 0.58, foot: 0.45, shadow: 0.62, lift: 0.07 } } }, // 青竹野犬
  wolf: { face: [1.19, 0.25, 0.52], arm: 'claw', poses: { idle: { h: 0.7, foot: 0.486, shadow: 0.78 }, strike: { h: 0.7, foot: 0.45, shadow: 0.78, lift: 0.07 } } }, // 青毛狼
};
export const EFFECTS = ['slash', 'heavy', 'claw', 'fist'];

// 引擎送來的人物 → 原畫代號；沒有合適的就回 null
export function castOf(a, ref) {
  if (ref === 'me' || a.kind === 'player') return a.female ? 'hera' : 'hero';
  if (a.look === 'quhun') return 'quhun';
  if (a.look) return null;                       // 其他要角各有造型，還沒畫就不拿路人代替
  if (a.shape === 'beast') return /狼/.test(a.name) ? 'wolf' : /犬|狗/.test(a.name) ? 'dog' : null;
  if (a.shape !== 'human') return null;
  if (a.name === '王絕楚') return 'wang';
  return a.female ? 'maid' : 'youth';
}
