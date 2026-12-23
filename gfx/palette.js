// 色彩：靈根、品階，以及十二時辰的天空。
import { mix } from './util.js';

export const ELEMENTS = Object.freeze({
  metal: '#E8D9A0', wood: '#7FC58A', water: '#6FB4E8', fire: '#F0805A', earth: '#C9A06A',
  wind: '#8FD9C8', thunder: '#B79CF2', ice: '#BFE6F5', dark: '#A98BB8',
});
export const GOLD = '#E6C36A';
export const INK = '#0B0F1A';

// [天頂, 天腰, 地平線, 近景墨色]；索引即時辰：子丑寅卯辰巳午未申酉戌亥
const HOURS = [
  ['#0a1122', '#141f38', '#26365a', '#060a13'], ['#0a1122', '#131d35', '#243353', '#060a13'],
  ['#111a30', '#22304e', '#4c5a78', '#080d18'], ['#2f4058', '#75716f', '#d0a284', '#141b28'],
  ['#5c7786', '#95a49f', '#dccfae', '#1b2630'], ['#688792', '#a0b0a8', '#ddd6b9', '#1d2a33'],
  ['#6f919b', '#a9b9b0', '#e2dcc2', '#1f2d35'], ['#6b8b94', '#a6b2a4', '#e0d6b4', '#1e2b33'],
  ['#5f7480', '#a59f8c', '#dcbf92', '#1b2530'], ['#393d57', '#8b6a62', '#cf8a60', '#151a27'],
  ['#151c33', '#2f3352', '#5a5072', '#090e1a'], ['#0b1224', '#17213c', '#2c3a5e', '#070b15'],
];
const TONES = { blood: ['#5a1f26', 0.3], ice: ['#9fc4d8', 0.26], fire: ['#a8472a', 0.3] };
const QI = { rich: ['#5fb8b0', 0.1], xian: ['#c9a75c', 0.16] };
const DIM = { clear: 0, clouds: 0.12, breeze: 0, rain: 0.3, thunder: 0.42, mist: 0.1 };

// 依時辰、天氣、靈氣與地貌色調算出整張場景的用色
export function skyPalette(sky, scene) {
  const h = HOURS[sky?.shichen ?? 6] || HOURS[6];
  let [top, mid, low, ink] = h;
  const tint = (c, k) => { top = mix(top, c, k); mid = mix(mid, c, k); low = mix(low, c, k * 1.15); };
  if (scene?.tone && TONES[scene.tone]) tint(...TONES[scene.tone]);
  if (QI[scene?.qi]) tint(...QI[scene.qi]);
  const dim = DIM[sky?.weather] || 0;
  if (dim) { top = mix(top, '#1a2230', dim); mid = mix(mid, '#2a3442', dim); low = mix(low, '#5a6470', dim); }
  if (sky?.weather === 'mist') low = mix(low, '#cfd4cc', sky.night ? 0.12 : 0.35);
  const night = !!sky?.night;
  return {
    top, mid, low, ink, night,
    // 遠近墨色：越遠越接近地平線
    depth: (d) => mix(ink, mix(mid, low, 0.55), clamp01(d)),
    accent: night ? '#ffcf87' : GOLD,
  };
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
