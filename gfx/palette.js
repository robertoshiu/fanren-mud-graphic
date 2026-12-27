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
  ['#071433', '#16356a', '#4c7fae', '#050a18'], ['#071230', '#143060', '#44749f', '#050a18'],
  ['#0e1c44', '#2c4a80', '#7f8fb8', '#070d1e'], ['#27457a', '#8a7a9c', '#f0b890', '#121a30'],
  ['#3a719c', '#8fb4c4', '#f4deb4', '#16283a'], ['#2f7cb0', '#8cc0d6', '#f2ead0', '#163044'],
  ['#2a7cb8', '#8ac4de', '#f0efdc', '#163448'], ['#3a80ae', '#96c0cc', '#f4e4bc', '#183042'],
  ['#41688e', '#b0a08c', '#f6cc90', '#182a3c'], ['#2c3668', '#a8627a', '#f8a868', '#141a30'],
  ['#101a48', '#3a3f7e', '#8a6c9c', '#080d22'], ['#081538', '#193868', '#5480aa', '#060b1a'],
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
