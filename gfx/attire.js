// 仙俠衣著：把人物的身分、境界或要角代號換成 figures-xian.js 要的規格。同一個名字永遠同一身。
import { mix, rgba } from './util.js';
import { outfitOf } from './wardrobe.js';
import { LOOK_ATTIRE } from './attire-looks.js';
import { visageOf } from './visage.js';
import { wearOf } from './wear.js';

// 主角五個境界：布衣 → 青衫 → 玄甲 → 紫金 → 白金仙尊
const HERO = [
  { mood: 'calm', gesture: 'aloof', main: '#4c6076', inner: '#c9ccc6', trim: '#8fa3b5', gold: '#a8906a', hair: '#1a1b26', eye: '#4a6a8c', style: 'tail', crown: 'cord', cord: '#b8c8d8', sleeves: 'bracer', belt: '#3a2c22', glow: '#a8d4ff' },
  { mood: 'gentle', gesture: 'seal', main: '#1f4e7a', inner: '#dfe6ea', trim: '#9cc4e0', gold: '#c0a468', hair: '#171a28', eye: '#3f7fc0', style: 'tail', crown: 'guan', sleeves: 'wide', tabard: '#e3e9ee', ribbons: '#8fbfe6', glow: '#8fd0ff', gem: '#5fd0ff' },
  { mood: 'proud', gesture: 'seal', main: '#1b2334', inner: '#b9c4d4', trim: '#5f86b8', gold: '#d2ae62', hair: '#20222f', eye: '#4aa0e0', style: 'tail', crown: 'guan', sleeves: 'bracer', bracer: 'gold', shoulder: 2, cape: '#1a3356', tabard: '#24466e', ribbons: '#6fa8e8', fancy: true, emblem: true, wild: true, glow: '#6fc0ff', gem: '#5fc8ff' },
  { mood: 'cold', gesture: 'orb', main: '#241f45', inner: '#e4def0', trim: '#8a74d8', gold: '#e2bd68', hair: '#d9d8ea', eye: '#8a6cf0', style: 'tail', crown: 'guan', sleeves: 'wide', shoulder: 2, cape: '#3b2f7a', tabard: '#efe9f8', ribbons: '#a894f4', halo: '#a88cff', mark: '#9a6cff', fancy: true, emblem: true, wild: true, glow: '#b79cff', gem: '#b48cff', volume: 14, hairLen: 1.15 },
  { mood: 'proud', gesture: 'seal', main: '#efe8dc', inner: '#ffffff', trim: '#c9a24e', gold: '#eac56c', hair: '#f3f1f8', eye: '#e0a83a', style: 'tail', crown: 'high', sleeves: 'wide', shoulder: 2, cape: '#26396a', tabard: '#2a4176', ribbons: '#9fd4ff', halo: '#ffd680', mark: '#ffb03a', fancy: true, wild: true, belt: '#2a3c66', glow: '#ffe2a0', gem: '#5fc8ff', volume: 16, hairLen: 1.25, lapel: '#2a4176' },
];
// 穿了特定衣甲就照那一套的底子與衣色；布衣或沒穿則看境界
const WORN = {
  qing: [1, { main: '#24605f', trim: '#8fc4ba', tabard: '#dfe8e2', ribbons: '#8fd0c0' }], can: [1, { main: '#d9e4ee', inner: '#ffffff', trim: '#8fb8dc', tabard: '#f2f6fa', ribbons: '#a8d0f0' }],
  xuan: [2, { main: '#17171c', inner: '#7a2028', trim: '#c79a45', tabard: '#24201c', cape: '#141318', ribbons: '#c79a45' }], bing: [2, { main: '#2c5f8c', inner: '#eef6ff', trim: '#cfe6f6', gold: '#dfe9f2', cape: '#9cc6e4', tabard: '#dcecf8', ribbons: '#bfe2ff' }],
  jin: [3, { main: '#8a6c24', inner: '#7a1f2c', trim: '#e0bd62', cape: '#6a1c28', tabard: '#a8842f', ribbons: '#d05a5a' }], xian: [4, { main: '#eef4fa', trim: '#8fc4e8', cape: '#cfe6f6', tabard: '#ffffff', ribbons: '#8fd0ff' }],
  ming: [2, { main: '#15282b', inner: '#2f6a68', trim: '#3fd0c0', gold: '#7a8a8c', cape: '#0c1416', tabard: '#1a3436', ribbons: '#3fd0c0' }], ziwei: [4, { main: '#4a2a78', inner: '#efe4ff', trim: '#e8c060', cape: '#5a2f92', tabard: '#7a52b0', ribbons: '#d8b0ff' }],
};
const EYES = ['#4a6a8c', '#5a4a3a', '#3f7f6a', '#6a5a9a', '#7a4a3a'];
const HAIRS = ['#191a24', '#1d1820', '#2a211e', '#20242e', '#3a2a2a'];

const cache = new Map();
export function attireOf(a) {
  const key = `${a.look || ''}|${a.name}|${a.female ? 1 : 0}|${a.tier ?? ''}|${a.rank || ''}|${a.wear || ''}`;
  let A = cache.get(key);
  if (A) return A;
  if (a.look && LOOK_ATTIRE[a.look]) A = { ...LOOK_ATTIRE[a.look] };
  else {
    const f = outfitOf(a), h = f.h, pick = (l, n = 0) => l[(h >>> n) % l.length];
    if (f.role === 'hero') { const [t, c] = WORN[wearOf(a.wear)?.[0]] || [Math.min(4, a.tier || 0)]; A = { ...HERO[t], ...c, female: !!a.female }; if (a.female) Object.assign(A, { crown: 'pins', style: 'loose', skin: 'fair', flower: mix(A.trim, '#ffffff', 0.4), shoulder: A.shoulder ? 1 : 0 }); } else {
      const dark = mix(f.silk, '#0c1020', 0.42);
      A = { main: dark, inner: mix(f.trim, '#f2efe6', 0.55), trim: mix(f.trim, f.silk, 0.25), gold: pick(['#cfa75c', '#b8bfc9', '#c89a58'], 2), hair: pick(HAIRS, 3), eye: pick(EYES, 5), female: !!a.female, skin: h % 3 ? 'fair' : 'warm', style: a.female ? 'loose' : h % 3 === 1 ? 'loose' : 'tail', crown: a.female ? 'pins' : h % 2 ? 'guan' : 'cord', sleeves: h % 2 || a.female ? 'wide' : 'bracer', tabard: h % 3 === 0 ? mix(f.trim, '#ffffff', 0.2) : null, wild: h % 4 === 0, flower: mix(f.trim, '#ffd0e0', 0.4), gem: pick(['#58d8c0', '#5fc8ff', '#e0605a', '#b48cff'], 4) };
      const R = {
        corpse: { skin: 'jade', main: '#1d2a2c', inner: '#5a6a5e', hat: 'official', talisman: true, eye: '#d8e07a', style: 'loose', crown: null, sleeves: 'wide', lip: '#4a3a44', glow: '#5fe0b0' }, child: { headScale: 1.32, crown: a.female ? 'pins' : 'cord', sleeves: 'bracer', short: true, style: 'tail', hairLen: 0.5, volume: 6, tabard: null },
        monk: { style: 'bald', crown: null, main: '#a8521f', inner: '#e8c078', trim: '#d8a040', gold: '#e2b658', skin: 'warm', sleeves: 'wide', beads: true, mid: beads, beard: f.beard ? 2 : 0, hairWhite: true }, boatman: { hat: 'bamboo', crown: null, style: 'loose', main: '#4a4636', inner: '#a89a74', sleeves: 'bracer', short: true, skin: 'warm', gold: '#8c7446', beard: h % 2 },
        robber: { main: '#1e1c26', inner: '#4a4450', trim: '#a8322c', gold: '#8f8a94', mask: '#5c1c20', hat: h % 2 ? 'bamboo' : null, crown: 'cord', cord: '#a8322c', sleeves: 'bracer', short: true, ribbons: '#a8322c', glow: '#ff6a5a' }, guard: { main: mix(f.silk, '#1a222e', 0.6), hat: 'helmet', crown: null, sleeves: 'bracer', bracer: 'gold', shoulder: 2, tabard: mix(f.silk, '#7a2a24', 0.35), cape: h % 2 ? mix(f.silk, '#5a1a1a', 0.5) : null, gold: '#c0a878', emblem: true },
        smith: { hat: 'scarf', crown: null, main: '#4a3026', inner: '#8a6a4a', sleeves: 'bracer', bare: true, short: true, skin: 'warm', beard: 1, tabard: '#7a5434', gold: '#c08a4a', bulk: 1.1 }, merchant: { hat: 'cap', crown: null, sleeves: 'wide', beard: 1, main: mix(f.silk, '#5a3a1a', 0.4), tabard: '#d8b878', gold: '#deb65a', fancy: true, skin: 'warm' },
        demon: { main: pick(['#2a1024', '#1c1430', '#34101a', '#141f26'], 1), inner: pick(['#7a2434', '#4a3a7a', '#8a3a2a', '#2f6a64'], 1), trim: '#c03a44', gold: pick(['#b8864a', '#a49ab4'], 3), skin: h % 2 ? 'ash' : 'pale', hair: pick(['#e6e2ee', '#a81e2a', '#17121c', '#4a2a6a'], 2), eye: pick(['#ff4a3a', '#ff9a3a', '#c85aff'], 1), horns: h % 3 ? pick(['#a03038', '#6a4a8a', '#c08a4a'], 2) : null, style: 'loose', crown: 'none', open: !a.female && h % 2 === 0, tattoo: '#c02a3a', shoulder: 2, cape: pick(['#4a1020', '#2a1a4a', '#1a1218'], 3), collar: '#1a0c16', wild: true, mark: pick(['#ff4a3a', '#c85aff'], 2), sleeves: h % 2 ? 'wide' : 'bracer', glow: '#ff5a6a', gem: '#ff4a4a', veins: h % 4 === 1 ? '#8a2a4a' : null, volume: 13 },
        elder: { hair: '#eceaf0', brow: '#dedbe2', age: !a.female || h % 2, beard: a.female ? 0 : 2, crown: a.female ? 'pins' : 'high', sleeves: 'wide', style: 'loose', main: mix(f.silk, '#1c2436', 0.55), cape: mix(f.silk, '#26304a', 0.4), fancy: true, tabard: mix(f.trim, '#ffffff', 0.3), emblem: true, halo: a.rank === 'boss' ? '#ffd680' : null }, clerk: { hat: 'official', crown: null, sleeves: 'wide', style: 'loose', beard: f.beard, tabard: mix(f.trim, '#ffffff', 0.15) },
        fairy: { main: mix(f.silk, '#e6eef8', 0.5), inner: '#ffffff', trim: mix(f.trim, '#a8c8f0', 0.4), ribbons: mix(f.silk, '#cfe4ff', 0.45), sleeves: 'wide', style: 'loose', crown: 'pins', mark: pick(['#e0506a', '#5fa8ff', '#b06cff'], 3), fancy: true, gold: '#e2c27a', volume: 13, hairLen: 1.2, tabard: mix(f.trim, '#ffffff', 0.5) }, daoist: { crown: 'guan', sleeves: 'wide', beard: h % 2, emblem: true, main: mix(f.silk, '#18202e', 0.5), inner: '#e6e6e2', cape: h % 2 ? mix(f.silk, '#dfe4ea', 0.4) : null, tabard: '#e8e8e4', lapel: '#1c2230' }, youth: {},
      }[f.role] || {};
      Object.assign(A, R);
      // 神情與站姿：各行各業有各自的樣子，同一行也不全相同
      const [moods, stands] = { corpse: [['dull'], ['undead']], child: [['merry'], ['wave', 'akimbo']], monk: [['sage'], ['pray']], boatman: [['merry', 'calm'], ['akimbo', 'tea']], robber: [['sly', 'fierce'], ['carry', 'akimbo']], guard: [['cold', 'fierce', 'calm'], ['akimbo', 'aloof']], smith: [['merry', 'calm'], ['akimbo']], merchant: [['merry', 'sly'], ['fan', 'tea', 'folded']], demon: [['sly', 'fierce', 'cold'], ['menace', 'orb', 'akimbo']], elder: [['sage', 'cold', 'merry'], ['folded', 'aloof', 'tea']], clerk: [['calm', 'gentle'], ['fan', 'folded']], fairy: [['gentle', 'proud', 'cold'], ['grace', 'orb', 'folded']], daoist: [['calm', 'sage', 'proud'], ['seal', 'aloof']], youth: [['calm', 'proud', 'gentle', 'cold', 'merry'], a.female ? ['grace', 'seal', 'folded', 'akimbo'] : ['seal', 'aloof', 'salute', 'akimbo', 'fan']] }[f.role] || [['calm'], ['aloof']];
      A.mood = pick(moods, 6); A.gesture = pick(stands, 9); A.gaze = pick([0.4, 0.1, -0.3], 11);
      if (a.female && !['monk', 'corpse'].includes(f.role)) { A.beard = 0; A.open = false; if (A.crown === 'guan' || A.crown === 'cord') A.crown = 'pins'; A.style = 'loose'; if (!A.ribbons && h % 2) A.ribbons = mix(A.trim, '#ffffff', 0.3); }
      if (/冰|雪|寒|霜/.test(a.name)) Object.assign(A, { hair: '#e6ecf6', glow: '#a8e4ff', main: mix(A.main, '#9cc4e4', 0.4), eye: '#5ab8f0' }); else if (/火|炎|焰|赤|朱/.test(a.name)) Object.assign(A, { hair: '#a8241c', main: mix(A.main, '#7a1a14', 0.5), glow: '#ff8a4a', eye: '#ff9a3a' }); else if (/白/.test(a.name)) A.main = mix(A.main, '#e6e8ea', 0.6);
      if (a.rank === 'boss') Object.assign(A, { fancy: true, volume: 15, hairLen: 1.25, shoulder: A.shoulder || (a.female ? 1 : 2), cape: A.cape || mix(A.main, '#0a0c16', 0.3), wild: !A.hat && A.style !== 'bald' });
    }
    if (f.role === 'monk') A.hair = '#e8e4e0';
  }
  { const f = outfitOf(a), v = A.vis = visageOf(a, f.role, f.h), n = (k, l) => l[(f.h >>> k) % l.length];
    // 魔、鬼、屍的膚色與瞳色跟著骨相走
    if (!a.look) { const s = { lord: ['blood', 'slate', 'blood'], lord2: ['dusk', 'slate'], lord3: ['bone', 'lead'], ghoul: ['bone', 'dusk', 'moss'], yaksha: ['blood', 'slate', 'moss'], wraith: ['spirit'], zombie: ['moss', 'bone'], puppet: ['bone', 'moss'], ironcorpse: ['lead'], beastkin: ['ash', 'warm'], temptress: ['pale', 'dusk'] }[v.key]; if (s) A.skin = n(5, s); if (['lord', 'lord2', 'lord3', 'yaksha'].includes(v.key)) { A.eye = n(8, ['#ffb02a', '#ff4a2a', '#ffe04a']); A.tattoo = A.skin === 'blood' ? '#2a0812' : n(3, ['#c0203a', '#3a0a2a', '#7a1ad0']); } if (v.key === 'wraith') { A.eye = '#9fe8ff'; A.hair = n(4, ['#dfe8f0', '#12141c']); } if (v.key === 'ironcorpse') A.eye = '#ff5a3a'; if (f.role === 'corpse') { A.lip = null; A.talisman = v.key === 'zombie'; if (v.key === 'ghoul') { A.hat = null; A.crown = 'none'; A.wild = true; A.hair = n(6, ['#d8d6cc', '#2a2024', '#6a2020']); } if (v.key === 'ironcorpse') { A.hat = null; A.crown = 'none'; A.shoulder = 2; A.plateTone = '#5a646c'; } if (v.key === 'puppet') { A.hat = null; A.crown = 'none'; } } }
  }
  if (A.vis.tone) A.skin = A.vis.tone;
  if (A.vis.hairdo && !A.hat && A.style !== 'bald' && ['pins', 'guan', 'cord'].includes(A.crown)) { A.band = A.vis.hairdo === 'band'; A.crown = A.band ? 'cord' : A.vis.hairdo; }
  if (A.vis.grow && !A.beard) { A.beard = 1; A.vis.whisk = A.vis.grow; }
  if (A.hat === 'helmet') { const k = A.vis.cheek * 10 | 0; A.plume ||= ['#b8332c', '#2f5fa8', '#d8d4c8', '#2c2a34', '#3f8a5a', '#c88a2a'][k % 6]; A.steel ||= ['#9fb0c2', '#c0a878', '#5a6472', '#a8b4b8'][(k >> 2) % 4]; }
  A.id = key; A.gold ||= '#d2ae62'; A.trim ||= '#9ab0c8'; A.name = a.name;
  if (cache.size > 400) cache.clear();
  cache.set(key, A);
  return A;
}
function beads(ctx, { top }) { for (let i = 0; i < 15; i++) { const a = i / 14 * Math.PI, x = -6.4 + i * 0.95, y = top + 3 + Math.sin(a) * 19; const g = ctx.createRadialGradient(x - 0.4, y - 0.5, 0, x, y, 1.5); g.addColorStop(0, '#c98a5a'); g.addColorStop(1, '#3a1a10'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 1.45, 0, Math.PI * 2); ctx.fill(); } }
export const auraTone = (A) => rgba(A.glow || A.trim, 0.5);
