// 骨相：每個人的臉型、眼、眉、鼻、口、鬚與髮際。face.js 依這裡的數值作畫。
// 座標同 face.js（臉中央為原點、下巴約 y=54）。沒寫的欄位用 BASE；同一行的人依名字挑不同骨相，再各自微調。
const BASE = {
  // 臉：cheek 顴寬、jaw 下顎寬、jy 下顎角高低、chin 下巴寬、cy 下巴高低、hollow 頰凹、square 下顎角的方正
  cheek: 35, jaw: 25, jy: 34, chin: 9, cy: 54, hollow: 0, square: 0,
  // 眼：ew 寬、eh 高、ex 間距、ey 高低、tilt 眼尾上揚、peak 眼弧最高處（-1 眼頭～1 眼尾）、iris 瞳大小、fold 雙眼皮、bag 眼袋、kind
  ew: 9.3, eh: 8, ex: 17.4, ey: 5, tilt: 0, peak: 0.3, iris: 0.68, fold: 1, bag: 0, kind: 'human',
  // 眉：bw 粗、by 與眼的距離、arch 眉峰、bt 眉尾上揚、bl 長、bk 樣式
  bw: 3.7, by: 0, arch: 0, bt: 0, bl: 1, bk: 'sword',
  // 鼻：nw 鼻翼寬、ny 鼻尖高低、nk 樣式；口：mw 寬、my 高低、lu／ll 上下唇厚、mk 樣式
  nw: 1, ny: 0, nk: 'straight', mw: 8.6, my: 37, lu: 1, ll: 1, mk: 'lips',
  fringe: 'part', up: false, ear: 'human', blush: 0,
};
const F0 = { cheek: 34.4, jaw: 21, jy: 34, chin: 6, cy: 52.4, ew: 9.7, eh: 10.8, iris: 0.62, bw: 1.9, by: 2.4, bk: 'willow', nw: 0.86, mw: 7.6, my: 35.4, ll: 1.15, blush: 1 };

export const VISAGES = {
  // —— 男 ——
  hero: { cheek: 34.6, jaw: 24, jy: 35, chin: 8, bw: 3.9, bt: 1.2, tilt: 0.8, bl: 1.06 },
  plain: { cheek: 36, jaw: 27, jy: 35, chin: 11, cy: 52.6, ew: 8.4, eh: 6.6, bw: 3.3, arch: -0.8, bt: -0.6, nw: 1.2, nk: 'flat', mw: 9, fold: 0.3, fringe: 'side' },
  scholar: { cheek: 32.6, jaw: 20.5, jy: 34, chin: 7, cy: 54, eh: 8.6, bw: 2.4, by: 1.4, arch: 0.8, nw: 0.86, mw: 7.4, fringe: 'back' },
  noble: { cheek: 34, jaw: 23, chin: 8, cy: 55, ew: 10.2, eh: 7.2, tilt: 1.8, bw: 3.1, bt: 2.2, arch: 1.4, nw: 0.9, ny: 1, mw: 8, fringe: 'part' },
  broad: { cheek: 38, jaw: 32.5, jy: 37, chin: 15, cy: 55, square: 1, ew: 9, eh: 7, ex: 18.4, bw: 5.4, by: -0.4, arch: -1, nw: 1.35, nk: 'flat', mw: 10.6, my: 38.6, ll: 1.3, fringe: 'back', up: true },
  round: { cheek: 38.4, jaw: 32, jy: 32, chin: 14, cy: 49.6, ew: 8.4, eh: 8, ex: 17.8, bw: 2.8, by: 1.2, arch: 1, bt: -1, nw: 1.15, nk: 'bulb', ny: -1, mw: 8.4, my: 35, ll: 1.3, blush: 1, fringe: 'side' },
  long: { cheek: 31.4, jaw: 20, jy: 38, chin: 8.4, cy: 59.6, hollow: 0.55, ew: 9.4, eh: 6, ey: 3.6, bw: 2.8, bt: -1.4, ny: 3, nk: 'long', mw: 7.6, my: 41, lu: 0.8, fringe: 'back' },
  rough: { cheek: 37.6, jaw: 31, jy: 38, chin: 14, cy: 56, square: 0.7, ew: 9, eh: 7.4, bw: 6, bk: 'bushy', by: -0.6, nw: 1.45, nk: 'bulb', mw: 10.4, my: 38, ll: 1.4, fringe: 'messy', up: true, whisk: 3 },
  sly: { cheek: 34.6, jaw: 17.5, jy: 31, chin: 4.4, cy: 55.6, hollow: 0.6, ew: 9.6, eh: 4.8, ex: 16, tilt: 2.4, bw: 2.2, bt: 2.4, arch: 1.6, nw: 0.95, ny: 2, nk: 'hook', mw: 9.6, my: 38, lu: 0.6, ll: 0.7, fold: 0.2, fringe: 'back', whisk: 4 },
  honest: { cheek: 37, jaw: 29, jy: 34, chin: 12, cy: 52.6, ew: 8.8, eh: 9, bw: 4.2, by: 1, arch: 0.6, bt: -1.8, tilt: -1.4, nw: 1.25, nk: 'bulb', mw: 9.4, my: 36.4, ll: 1.3, fringe: 'messy', up: true },
  dashing: { cheek: 35, jaw: 23, jy: 34, chin: 7.4, cy: 54.6, ew: 10.4, eh: 8.4, tilt: 2.4, peak: 0.5, bw: 3.2, by: 0.6, arch: 1.8, bt: 2.6, nw: 0.88, mw: 9.2, my: 37, fringe: 'side', mole: [21, 15] },
  weary: { cheek: 35.4, jaw: 25, jy: 36, chin: 10, cy: 55.6, hollow: 0.5, ew: 9.6, eh: 6.4, tilt: -2, peak: 0, bw: 3, by: 1, arch: 0, bt: -2.2, nw: 1.05, ny: 1, nk: 'long', mw: 8, my: 38.6, bag: 1, fringe: 'messy' },
  stern: { cheek: 35.4, jaw: 28, jy: 38, chin: 11, cy: 57, square: 0.8, hollow: 0.35, ew: 9.6, eh: 5.8, bw: 4.6, by: -1.4, arch: -0.6, bt: 1.4, nw: 1, ny: 1.4, nk: 'hook', mw: 9, my: 39.6, lu: 0.6, ll: 0.8, fringe: 'back', scar: 'cheek' },
  boy: { cheek: 37, jaw: 28, jy: 31, chin: 9, cy: 47.6, ew: 10.4, eh: 12.6, ey: 7.4, iris: 0.7, bw: 2.6, by: 2, arch: 0.6, nw: 0.8, ny: -1.6, nk: 'button', mw: 7.2, my: 34, blush: 1.4, fringe: 'bangs' },
  // —— 長者 ——
  gaunt: { cheek: 33, jaw: 18.6, jy: 35, chin: 7, cy: 57.6, hollow: 1, ew: 8.8, eh: 5.6, ey: 5.4, bw: 3, bt: 1, bk: 'bushy', nw: 1, ny: 2.4, nk: 'hook', mw: 8, my: 39, lu: 0.5, ll: 0.6, bag: 1, wrinkle: 1, fringe: 'back', whisk: 5 },
  jolly: { cheek: 40, jaw: 35, jy: 33, chin: 16, cy: 51, ew: 9.6, eh: 6, ex: 18, tilt: -1.8, peak: 0, bw: 5, bk: 'long', by: 1.6, arch: 2, bt: -3, nw: 1.6, nk: 'bulb', mw: 10.4, my: 36, bag: 0.7, wrinkle: 0.8, blush: 2.2, fringe: 'back', whisk: 2 },
  dignified: { cheek: 36.4, jaw: 28.6, jy: 37, chin: 11, cy: 55.6, square: 0.5, ew: 9.8, eh: 6.8, bw: 4.6, bt: 1.8, bk: 'bushy', nw: 1.1, ny: 1.4, mw: 9, my: 38, bag: 0.6, wrinkle: 0.7, fringe: 'back', whisk: 5 },
  sageLong: { cheek: 32.4, jaw: 22, jy: 38, chin: 9, cy: 59, ew: 9.6, eh: 5, tilt: -0.8, bw: 4.2, bk: 'long', by: 2.6, arch: 1, bt: -3, nw: 1, ny: 3, nk: 'long', mw: 7.4, my: 41, bag: 0.8, wrinkle: 1, fringe: 'back', whisk: 2 },
  // —— 女 ——
  oval: { ...F0 },
  melon: { ...F0, cheek: 33.4, jaw: 18.6, chin: 4.2, cy: 54.6, ew: 10.6, eh: 8.8, tilt: 1.8, peak: 0.55, by: 1.4, arch: 0.6, bt: 0.8, ny: 0.8, mw: 6.4, my: 36.6, fringe: 'part' },
  sweet: { ...F0, cheek: 37, jaw: 27, jy: 32, chin: 7.4, cy: 48.6, ew: 9.6, eh: 12.4, ey: 6.6, iris: 0.68, tilt: -0.8, by: 3, arch: 1, bt: -0.8, nk: 'button', ny: -1.6, nw: 0.8, mw: 6.8, my: 33.6, ll: 1.4, blush: 1.6, fringe: 'bangs' },
  icy: { ...F0, cheek: 33, jaw: 20, jy: 36, chin: 5.6, cy: 56, ew: 10.8, eh: 7.2, tilt: 2.6, peak: 0.6, bw: 2.1, by: 1, arch: -0.6, bt: 2.4, ny: 1.6, mw: 6.4, my: 38, lu: 0.8, ll: 0.8, blush: 0.2, fringe: 'back' },
  mature: { ...F0, cheek: 35.6, jaw: 24, jy: 35, chin: 7.4, cy: 53.4, ew: 10.8, eh: 8.4, tilt: 1, by: 2.2, arch: 2.2, bt: 0.2, bw: 2.2, mw: 8.8, my: 36.2, lu: 1.35, ll: 1.6, blush: 0.7, fringe: 'side', mole: [10, 40] },
  lively: { ...F0, cheek: 35.4, jaw: 23, chin: 5.6, cy: 50.4, eh: 11.6, tilt: 1.2, bw: 2.8, by: 2, arch: 0.4, bt: 1.4, nk: 'button', mw: 8.8, my: 34.6, blush: 1.2, fringe: 'messy', freckle: true },
  soft: { ...F0, cheek: 35.8, jaw: 23.6, chin: 6.6, cy: 51.4, ew: 10.2, eh: 10.4, tilt: -1.9, peak: 0, by: 2.8, arch: 1.2, bt: -2, mw: 6.8, blush: 1.2, fringe: 'bangs', mole: [-21, 16] },
  gallant: { ...F0, cheek: 35, jaw: 25, jy: 36, chin: 7, cy: 54, ew: 10, eh: 8.6, tilt: 1.4, bw: 3.3, bk: 'sword', by: 0.8, arch: 0.2, bt: 2.2, nw: 0.95, ny: 0.8, mw: 8.2, my: 36.8, ll: 1, blush: 0.5, fringe: 'side' },
  dainty: { ...F0, cheek: 33.8, jaw: 21, chin: 5, cy: 50, ew: 8.8, eh: 9.4, ex: 16, ey: 6, tilt: 0.4, bw: 1.6, by: 3.2, arch: 1.4, nk: 'button', nw: 0.7, mw: 5.6, my: 34.4, lu: 1.2, ll: 1.4, blush: 1, fringe: 'part', mole: [0, 45] },
  plump: { ...F0, cheek: 39, jaw: 32, jy: 33, chin: 11, cy: 50, ew: 9.8, eh: 8.8, tilt: 0.8, bw: 2, by: 3, arch: 2.4, bt: 0, nw: 1, mw: 7, my: 34.6, lu: 1.3, ll: 1.7, blush: 1.4, fringe: 'back' },
  granny: { ...F0, cheek: 36, jaw: 24, jy: 34, chin: 8, cy: 51, hollow: 0.7, ew: 8.8, eh: 6, tilt: -1.6, bw: 2.4, by: 1.6, arch: 1.6, bt: -2, nw: 1.25, nk: 'hook', ny: 1.4, mw: 7.4, my: 36.4, lu: 0.5, ll: 0.6, bag: 1, wrinkle: 1, blush: 0.4, fringe: 'back' },
  // —— 魔修：仍是人骨，但削尖，有魔紋 ——
  fiend: { cheek: 35.4, jaw: 19.4, jy: 34, chin: 5, cy: 57.4, hollow: 0.8, ew: 10.6, eh: 6, tilt: 3.4, peak: 0.6, kind: 'slit', bw: 3.6, bt: 4, arch: 1.4, by: -0.6, bk: 'flame', nw: 0.95, ny: 2, nk: 'hook', mw: 9.6, my: 39.4, lu: 0.7, ll: 0.8, ear: 'point', fringe: 'back', paint: 'streak', fangs: 0.7 },
  zealot: { cheek: 34.6, jaw: 22, jy: 37, chin: 7, cy: 58, hollow: 1, ew: 9, eh: 7, ex: 17, kind: 'slit', bag: 1.4, bw: 1.6, bt: 2, by: 0.4, nw: 0.95, ny: 2.4, nk: 'long', mw: 10.6, my: 40, lu: 0.5, ll: 0.6, ear: 'point', fringe: 'messy', paint: 'tear' },
  // 魔君：眉骨隆起、顎寬而尖、黑眼金瞳、獠牙外露
  lord: { cheek: 39, jaw: 30, jy: 37, chin: 8.4, cy: 62, square: 1, hollow: 1, ew: 11, eh: 6.6, ex: 18, ey: 7, tilt: 4, peak: 0.6, kind: 'demon', bw: 6.4, bt: 5, arch: 0.4, by: -2.6, bk: 'ridge', nw: 1.35, ny: 2.4, nk: 'brute', mw: 13, my: 42, lu: 0.6, ll: 0.8, mk: 'snarl', fangs: 1.5, ear: 'demon', fringe: 'back', up: true, paint: 'lord', whisk: 6 },
  lord2: { cheek: 36.4, jaw: 23, jy: 38, chin: 6, cy: 64, hollow: 1.2, ew: 12, eh: 5.6, ex: 18, ey: 5, tilt: 5, peak: 0.7, kind: 'demon', bw: 4.4, bt: 7, arch: 2, by: -1.6, bk: 'flame', nw: 1.05, ny: 4, nk: 'hook', mw: 11.4, my: 45, lu: 0.5, ll: 0.6, mk: 'lips', fangs: 1.3, ear: 'demon', fringe: 'back', up: true, paint: 'third' },
  // 屍骨般的蒼老魔祖：無眉、裂口
  lord3: { cheek: 37.4, jaw: 26, jy: 40, chin: 12, cy: 63, square: 0.8, hollow: 1.7, ew: 10.4, eh: 7.6, ex: 18.4, ey: 6, tilt: 1.6, kind: 'void', bw: 5, bk: 'ridge', bt: 2.4, by: -1.4, nw: 1.05, ny: 2, nk: 'gone', mw: 14.6, my: 43, mk: 'teeth', fangs: 1.3, tusks: 0.9, ear: 'demon', fringe: 'back', up: true, paint: 'streak', whisk: 6 },
  temptress: { ...F0, cheek: 34, jaw: 18, chin: 3.6, cy: 56, ew: 11.8, eh: 8, tilt: 4, peak: 0.6, kind: 'demon', bw: 2.4, by: 1, arch: 1.6, bt: 4, ny: 1.2, mw: 8.6, my: 38, lu: 1.3, ll: 1.4, fangs: 0.8, ear: 'demon', blush: 0, paint: 'wing', fringe: 'part' },
  // 夜叉、修羅：獸相，闊鼻、下獠牙
  yaksha: { cheek: 41, jaw: 37, jy: 38, chin: 18, cy: 58, square: 1, ew: 10, eh: 9, ex: 20, ey: 4, tilt: 2.4, kind: 'demon', bw: 7, bk: 'ridge', bt: 3.4, by: -2, nw: 1.9, ny: 0, nk: 'brute', mw: 15, my: 40, mk: 'snarl', tusks: 1.6, ear: 'demon', fringe: 'messy', up: true, paint: 'lord', whisk: 3 },
  // 妖：尖顎、獸瞳、頰上斑紋
  beastkin: { cheek: 37.4, jaw: 21, jy: 32, chin: 4.6, cy: 53, ew: 11.4, eh: 8.4, ex: 18.6, tilt: 3.8, peak: 0.6, kind: 'slit', bw: 3, bt: 4.6, arch: 1, by: 0, bk: 'flame', nw: 0.9, nk: 'button', ny: -0.6, mw: 9.6, my: 36, fangs: 1, ear: 'demon', fringe: 'messy', paint: 'stripe' },
  // 鬼：長臉、空洞的眼、淚痕
  wraith: { cheek: 32, jaw: 18, jy: 38, chin: 6, cy: 62, hollow: 1.3, ew: 10.4, eh: 13, ex: 16.4, ey: 7, tilt: -2.4, kind: 'void', bw: 1.4, bt: -3, by: 1, nw: 0.8, ny: 3, nk: 'gone', mw: 6.4, my: 45, mk: 'wail', fringe: 'messy', paint: 'tear' },
  // —— 屍：枯頰、眼窩深陷、鼻塌、唇縮露齒 ——
  zombie: { cheek: 36.6, jaw: 23, jy: 38, chin: 10, cy: 58, square: 0.6, hollow: 1.6, ew: 9.6, eh: 9.6, ex: 17.6, ey: 6, tilt: -1, kind: 'dead', bw: 1.4, bk: 'thin', by: -1, nw: 1.1, nk: 'gone', mw: 12.4, my: 41, mk: 'teeth', fangs: 1.7, ear: 'human', fringe: 'messy', rot: 'crack' },
  puppet: { cheek: 37, jaw: 28, jy: 36, chin: 12, cy: 55, square: 0.8, hollow: 0.9, ew: 9.4, eh: 9, ex: 18, kind: 'dead', odd: true, bw: 1.2, bk: 'thin', nw: 1.2, nk: 'gone', mw: 13, my: 40, mk: 'stitch', fringe: 'back', rot: 'stitch' },
  ironcorpse: { cheek: 38, jaw: 32, jy: 38, chin: 15, cy: 58, square: 1, hollow: 1.2, ew: 9.6, eh: 6.6, ex: 18, ey: 6.4, tilt: 1.4, kind: 'void', bw: 6, bk: 'ridge', bt: 1.6, by: -2, nw: 1.3, nk: 'gone', mw: 12.6, my: 42, mk: 'teeth', tusks: 1.4, fringe: 'messy', up: true, rot: 'crack' },
  ghoul: { cheek: 35.4, jaw: 19, jy: 40, chin: 8, cy: 62, hollow: 1.9, ew: 11, eh: 11, ex: 17.4, ey: 5, tilt: 1.6, kind: 'dead', bw: 1, bk: 'thin', nw: 0.95, nk: 'gone', mw: 14.8, my: 43, mk: 'teeth', fangs: 1.2, tusks: 1, ear: 'point', fringe: 'messy', rot: 'crack' },
  // —— 十二要角 ——
  hanli: { cheek: 35.6, jaw: 26, jy: 35, chin: 10, cy: 53, ew: 8.8, eh: 6.8, bw: 3.6, arch: -1, bt: 0.2, nw: 1.12, nk: 'straight', mw: 8.8, my: 36.6, lu: 0.8, fold: 0.3, fringe: 'side' },
  nangongwan: { ...F0, cheek: 33.2, jaw: 18, chin: 4, cy: 54, ew: 10.8, eh: 9, tilt: 2, peak: 0.5, by: 2, arch: 1, bt: 0.6, ny: 0.8, mw: 6.2, my: 36.2, ll: 1.3, blush: 0.8, fringe: 'part' },
  mojuren: { cheek: 34, jaw: 17, jy: 33, chin: 5, cy: 58, hollow: 1.1, ew: 9.6, eh: 4.6, ex: 16, tilt: 2.2, bw: 3, bk: 'bushy', bt: 3, nw: 1.1, ny: 3.4, nk: 'hook', mw: 10, my: 40, lu: 0.4, ll: 0.6, bag: 1.4, wrinkle: 1.2, fringe: 'back', whisk: 1, mole: [14, 30] },
  quhun: { cheek: 38.4, jaw: 34, jy: 40, chin: 17, cy: 60, square: 1.2, hollow: 0.9, ew: 9.4, eh: 6.6, ex: 18, ey: 6, kind: 'dead', bw: 6.4, bk: 'ridge', by: -2.4, bt: 0, nw: 1.45, ny: 1, nk: 'brute', mw: 12, my: 43, mk: 'stitch', fringe: 'messy', rot: 'stitch' },
  lihuayuan: { cheek: 36, jaw: 28, jy: 37, chin: 10, cy: 56, square: 0.6, ew: 10, eh: 6.6, tilt: 1, bw: 5, bk: 'bushy', bt: 2.6, nw: 1.05, ny: 1.6, mw: 8.6, my: 38.4, bag: 0.5, wrinkle: 0.6, fringe: 'back', whisk: 5 },
  xiangzhili: { cheek: 42, jaw: 38, jy: 33, chin: 19, cy: 51, ew: 10, eh: 5.6, ex: 18.6, tilt: -2.4, peak: 0, bw: 5.4, bk: 'long', by: 2, arch: 2.4, bt: -3.4, nw: 1.85, nk: 'bulb', mw: 11.4, my: 36, bag: 0.8, wrinkle: 0.8, blush: 3, fringe: 'back', whisk: 2 },
  yuancha: { ...F0, cheek: 34.2, jaw: 17.6, chin: 3.4, cy: 57, ew: 12, eh: 7.6, tilt: 4.4, peak: 0.6, kind: 'demon', bw: 2.6, by: 0.8, arch: 1.4, bt: 4.6, ny: 1.6, mw: 9, my: 38.6, lu: 1.3, ll: 1.4, fangs: 1, ear: 'demon', blush: 0, paint: 'wing', fringe: 'back' },
  yinyue: { ...F0, cheek: 35, jaw: 18.6, jy: 31, chin: 3.8, cy: 51.4, ew: 11.4, eh: 8.6, tilt: 3.6, peak: 0.6, kind: 'slit', bw: 1.8, by: 2, arch: 0.6, bt: 3, nk: 'button', ny: -0.6, mw: 7.4, my: 34.8, blush: 1, fringe: 'side', paint: 'fox' },
  ziling: { ...F0, cheek: 36, jaw: 24, chin: 6.4, cy: 50.6, ew: 10.2, eh: 11.4, tilt: -1.7, peak: 0, by: 3, arch: 1.2, bt: -1.8, mw: 6.6, my: 34.8, ll: 1.4, blush: 1.4, fringe: 'bangs', mole: [21, 16] },
  dayan: { cheek: 32, jaw: 21, jy: 39, chin: 8, cy: 61, hollow: 0.5, ew: 9.8, eh: 5, tilt: -0.4, bw: 4.4, bk: 'long', by: 2.6, bt: -3, nw: 0.95, ny: 3.4, nk: 'long', mw: 7, my: 42, bag: 0.6, wrinkle: 1, fringe: 'back', whisk: 2 },
  baohua: { ...F0, cheek: 35.6, jaw: 23.6, jy: 35, chin: 6.6, cy: 54, ew: 11.4, eh: 7.8, tilt: 1.8, bw: 2.2, by: 2.6, arch: 2.6, bt: 0.6, mw: 9, my: 36.8, lu: 1.5, ll: 1.8, blush: 0.8, fringe: 'side', paint: 'petal' },
  maliang: { cheek: 34.4, jaw: 20.5, jy: 36, chin: 5.8, cy: 56.6, hollow: 0.65, ew: 10.6, eh: 6.4, tilt: 3, peak: 0.6, kind: 'slit', bw: 3.6, by: -0.6, arch: 1.2, bt: 3.4, bk: 'flame', nw: 0.92, ny: 1.8, nk: 'hook', mw: 8.8, my: 38.6, lu: 0.65, ll: 0.75, fringe: 'back', paint: 'streak' },
  guhuojin: { cheek: 36.8, jaw: 29.4, jy: 37, chin: 11.6, cy: 57, square: 0.85, ew: 10, eh: 6.4, tilt: 1.4, bw: 4.8, by: -0.8, arch: 0.8, bt: 2.2, bk: 'sword', nw: 1.05, ny: 1.6, nk: 'straight', mw: 9, my: 39.2, lu: 0.65, ll: 0.75, bag: 0.4, wrinkle: 0.5, fringe: 'back', whisk: 5 },
  yudianzhu: { cheek: 36.6, jaw: 24, jy: 36, chin: 7.4, cy: 56, hollow: 0.45, ew: 11, eh: 7.4, tilt: 3.4, peak: 0.6, kind: 'slit', bw: 4.2, by: -0.8, arch: 1.4, bt: 3.8, bk: 'flame', nw: 0.96, ny: 2, nk: 'hook', mw: 10.4, my: 39, lu: 0.7, ll: 0.85, fangs: 0.8, ear: 'point', fringe: 'back', paint: 'wing' },
  yuanyao: { ...F0, cheek: 34, jaw: 20.6, jy: 34, chin: 5.4, cy: 52.8, ew: 10.2, eh: 10.6, tilt: -1.1, peak: 0.1, by: 2.4, arch: 0.9, bt: -1.2, mw: 6.6, my: 35.6, ll: 1.25, blush: 0.9, fringe: 'part' },
  bingfeng: { ...F0, cheek: 33.4, jaw: 19.6, jy: 36, chin: 5, cy: 55.2, ew: 11.2, eh: 7.4, tilt: 3, peak: 0.65, kind: 'slit', bw: 2.2, by: 1, arch: 0.2, bt: 2.8, ny: 1.4, mw: 6.6, my: 37.4, lu: 0.8, ll: 0.9, blush: 0.15, fringe: 'back' },
  lingyuling: { ...F0, cheek: 34.4, jaw: 23.6, jy: 35, chin: 6.8, cy: 53.6, ew: 10.4, eh: 8.6, tilt: 1.6, bw: 3.2, by: 0.8, arch: 0.6, bt: 2.4, bk: 'sword', nw: 0.9, ny: 0.8, mw: 7.8, my: 36.4, ll: 1, blush: 0.35, fringe: 'back' },
  xiedaoren: { cheek: 38.2, jaw: 32, jy: 38, chin: 13.6, cy: 57, square: 1, ew: 9.4, eh: 6, ex: 18.2, bw: 5.6, by: -1.6, arch: -0.4, bt: 1.4, bk: 'ridge', nw: 1.15, ny: 1, nk: 'flat', mw: 9.2, my: 39.8, lu: 0.5, ll: 0.65, fringe: 'back', up: true },
};
// 各行各業可能出現的骨相
const POOL = {
  child: ['boy'], monk: ['round', 'broad', 'long', 'honest'], boatman: ['honest', 'rough', 'plain'], robber: ['sly', 'rough', 'stern'], guard: ['broad', 'stern', 'honest', 'plain'], smith: ['rough', 'broad'], merchant: ['round', 'sly', 'jolly'], elder: ['gaunt', 'dignified', 'sageLong', 'jolly'], clerk: ['scholar', 'long', 'stern'], daoist: ['noble', 'scholar', 'long', 'dignified'], youth: ['hero', 'scholar', 'noble', 'plain', 'broad', 'round', 'long', 'honest', 'dashing', 'weary', 'stern'],
};
const POOL_F = { child: ['sweet'], elder: ['granny', 'mature'], fairy: ['melon', 'icy', 'oval', 'mature', 'soft', 'dainty'], merchant: ['mature', 'lively'], daoist: ['icy', 'oval', 'melon'], other: ['oval', 'melon', 'sweet', 'icy', 'lively', 'soft', 'mature', 'gallant', 'dainty', 'plump'] };
const SHAPE = ['cheek', 'jaw', 'cy', 'ew', 'eh', 'ex', 'tilt', 'bw', 'bt', 'ny', 'mw', 'my'], AMP = { cheek: 1.2, jaw: 1.8, cy: 1.3, ew: 0.5, eh: 0.7, ex: 0.6, tilt: 0.7, bw: 0.5, bt: 0.8, ny: 0.8, mw: 0.9, my: 0.7 };

const kindOf = (a, role, h) => {
  const n = a.name || '', L = (l) => l[(h >>> 7) % l.length];
  if (role === 'hero') return a.female ? 'melon' : 'hero';
  if (/婆/.test(n)) return 'granny';
  if (role === 'corpse') return /傀/.test(n) ? 'puppet' : /鐵|銀|銅|金|甲/.test(n) ? 'ironcorpse' : /煞|魔|鬼/.test(n) ? 'ghoul' : L(['zombie', 'ghoul', 'zombie']);
  if (/夜叉|修羅|羅剎/.test(n)) return a.female ? 'temptress' : 'yaksha';
  if (/鬼(?!面|靈門|谷)|怨靈|幽魂|陰魂/.test(n) && !/君|尊|王|祖/.test(n)) return 'wraith'; // 人類修士名中帶冥、幽、陰的不算鬼
  if (role !== 'demon' && /魔(將|衛|兵|侍|卒|使)/.test(n)) return a.female ? 'temptress' : L(['fiend', 'yaksha', 'zealot']);
  if (role === 'demon') {
    if (/妖/.test(n)) return 'beastkin';
    if (a.female) return 'temptress';
    return a.rank === 'boss' || /君|尊|王|祖|帝|主/.test(n) ? L(['lord', 'lord2', 'lord3']) : L(['fiend', 'zealot']);
  }
  return a.female ? L(POOL_F[role] || POOL_F.other) : L(POOL[role] || POOL.youth);
};
// 普通人的骨、眼、眉、鼻、口各自抽取再重組，同行之間才不會撞臉
const GENES = [['ew', 'eh', 'ex', 'ey', 'tilt', 'peak', 'iris', 'fold', 'bag'], ['bw', 'by', 'arch', 'bt', 'bl', 'bk'], ['nw', 'ny', 'nk'], ['mw', 'lu', 'll'], ['fringe', 'up']];
const EXTRA = [{}, {}, {}, {}, {}, {}, { mole: [21, 17] }, { mole: [-19, 27] }, { mole: [11, 41] }, { bag: 0.9 }, { freckle: true }, { scar: 'cheek' }, { scar: 'cheek' }];
const RECOMBINE = new Set(['monk', 'boatman', 'robber', 'guard', 'smith', 'merchant', 'elder', 'clerk', 'fairy', 'daoist', 'youth']);
const scramble = (h) => { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
export function visageOf(a, role, h0) {
  const own = a.look && VISAGES[a.look]; let h = scramble(h0); const key = own ? a.look : kindOf(a, role, h), v = { ...BASE, ...VISAGES[key], key };
  if (own || role === 'hero') return v;
  const roll = (n) => { h = scramble(h + 0x9e3779b9); return h % n; };
  if (v.kind === 'human' && RECOMBINE.has(role) && key !== 'granny') {
    const pool = a.female ? (role === 'elder' ? POOL_F.other : POOL_F[role] || POOL_F.other) : role === 'elder' ? POOL.elder : [...(POOL[role] || POOL.youth), ...POOL.youth];
    for (const G of GENES) { const from = { ...BASE, ...VISAGES[pool[roll(pool.length)]] }; for (const k of G) v[k] = from[k]; }
    v.my = v.cy * 0.36 + 17.6 + Math.max(0, v.ny) * 0.5; // 口的高低隨下巴與鼻尖
    Object.assign(v, { mole: null, freckle: false, scar: null }, role === 'elder' ? null : EXTRA[roll(a.female ? 11 : 13)]);
    if (!a.female) { v.whisk = role === 'elder' ? [2, 5, 1, 2][roll(4)] : [1, 4, 5, 3][roll(4)]; if (role === 'youth' && roll(5) < 2) v.grow = v.whisk; }
    v.hairdo = a.female ? ['pins', 'bun', 'twin', 'phoenix', 'ribbon', 'side'][role === 'elder' ? [1, 3][roll(2)] : roll(6)] : ['guan', 'cord', 'pin', 'band'][roll(4)];
    v.tone = (a.female ? ['fair', 'fair', 'fair', 'warm', 'wheat'] : ['fair', 'fair', 'warm', 'tan', 'wheat'])[roll(5)];
  }
  for (const k of SHAPE) v[k] += (roll(17) / 8 - 1) * AMP[k];
  return v;
}
