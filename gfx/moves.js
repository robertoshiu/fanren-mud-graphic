// 招式編排：依武功類別、招名與體型決定「拿什麼、怎麼站、怎麼打」。只有資料與插值，不碰畫布。
//  - 每招是一段關鍵影格：蓄勢 → 出手（t = STRIKE，與 effects.js 的命中同時）→ 收勢。
//  - 姿態參數見 figures.js 的 POSES；另有 go（前衝比例 0..1，1 為剛好打得到）。
import { clamp, lerp } from './util.js';
import { POSES } from './figures.js';

export const STRIKE = 0.6; // 出手在整段動作中的位置

const base = POSES.idle;
const P = (o) => ({ ...base, ...o });

// 架式：手上拿什麼就怎麼站
export const GUARD = Object.freeze({
  sword: P({ arm: 0.62, aim: -0.62, off: 0.35, step: 0.5, crouch: 0.12, lean: 0.04 }), // 劍尖斜指，左手捏訣
  blade: P({ arm: 0.7, aim: -1.28, off: 0.62, step: 0.8, crouch: 0.3, lean: 0.06 }), // 雙手豎刀在前，身形低沉
  whip: P({ arm: 0.42, aim: 0.75, off: 0.1, step: 0.35, lean: -0.05 }), // 鞭梢垂地
  staff: P({ arm: 0.5, aim: -0.85, off: 1, step: 0.7, crouch: 0.18 }), // 雙手斜持
  spear: P({ arm: 0.42, aim: -0.12, off: 1, step: 0.85, crouch: 0.3, lean: 0.05 }), // 平槍對敵
  unarmed: P({ arm: 0.98, off: 0.78, step: 0.6, crouch: 0.24, lean: 0.08 }), // 雙拳護胸
  spells: P({ arm: 0.8, off: 0.42, step: 0.05, hop: 0.05 }), // 離地寸許，法器懸於掌上
});

// 每格 [時刻, 姿態差異]；未寫的參數回到架式。go 為前衝比例
const F = (reach, frames, x = {}) => ({ reach, frames, ...x });
export const MOVES = {
  // ── 劍：輕靈，刺、撩、削、旋身 ──
  thrust: F(92, [[0.32, { arm: -0.05, aim: -0.04, off: 0.95, lean: -0.14, crouch: 0.45, step: 0.4, go: -0.08 }], [STRIKE, { arm: 1.02, aim: -0.03, off: -0.35, lean: 0.4, crouch: 0.4, step: 1.35, go: 1 }], [0.76, { arm: 1.02, aim: -0.03, off: -0.35, lean: 0.38, crouch: 0.4, step: 1.35, go: 1 }]]),
  slash: F(72, [[0.3, { arm: 2.35, aim: -2.5, off: 0.6, lean: -0.14, step: 0.5, go: 0.05 }], [STRIKE, { arm: 0.72, aim: 0.42, off: -0.2, lean: 0.3, step: 1.1, crouch: 0.2, go: 1 }], [0.74, { arm: 0.4, aim: 0.95, off: -0.2, lean: 0.3, step: 1.1, crouch: 0.25, go: 1 }]]),
  rise: F(72, [[0.3, { arm: -0.15, aim: 1.9, off: 0.7, lean: 0.12, crouch: 0.75, step: 0.8, go: 0.1 }], [STRIKE, { arm: 1.35, aim: -0.7, off: 0, lean: 0.1, step: 1, hop: 0.14, go: 1 }], [0.76, { arm: 2, aim: -1.6, off: 0, lean: -0.04, step: 0.8, hop: 0.1, go: 1 }]]),
  whirl: F(74, [[0.24, { arm: 1.1, aim: -0.4, off: 0.9, crouch: 0.6, lean: 0.1, go: 0.05 }], [0.44, { arm: 1.15, aim: -0.2, off: -0.5, hop: 0.28, turn: 1, step: 1, go: 0.6 }], [STRIKE, { arm: 0.8, aim: 0.3, off: -0.5, hop: 0.12, turn: 2, lean: 0.34, step: 1.3, go: 1 }], [0.76, { arm: 0.5, aim: 0.8, off: -0.3, turn: 2, lean: 0.3, crouch: 0.4, step: 1.3, go: 1 }]]),
  // 御劍：人不近身，劍指一引，飛劍自去
  command: F(0, [[0.3, { arm: 2.1, aim: -1.6, off: 0.85, lean: -0.08, hop: 0.06 }], [STRIKE, { arm: 1.02, aim: -0.05, off: 0.5, lean: 0.16, step: 0.7, hop: 0.02 }], [0.8, { arm: 1.02, aim: -0.05, off: 0.5, lean: 0.14, step: 0.7 }]]),
  // ── 刀：沉猛，力劈、橫斬、拖刀 ──
  chop: F(74, [[0.36, { arm: 2.45, aim: -2.75, off: 2.1, lean: -0.3, hop: 0.24, step: 0.7, go: 0.45 }], [STRIKE, { arm: 0.5, aim: 0.5, off: 0.6, lean: 0.52, crouch: 0.8, step: 1.4, go: 1 }], [0.82, { arm: 0.42, aim: 0.62, off: 0.6, lean: 0.52, crouch: 0.85, step: 1.4, go: 1 }]], { heavy: true }),
  cleave: F(76, [[0.34, { arm: -0.7, aim: 3.0, off: 0.9, lean: -0.2, crouch: 0.5, step: 0.9, go: 0.1 }], [STRIKE, { arm: 1, aim: -0.1, off: -0.7, lean: 0.36, crouch: 0.35, step: 1.35, go: 1 }], [0.8, { arm: 1.35, aim: -0.8, off: -0.7, lean: 0.3, crouch: 0.3, step: 1.35, go: 1 }]], { heavy: true }),
  drag: F(72, [[0.34, { arm: -0.5, aim: 2.25, off: 0.7, lean: 0.34, crouch: 0.6, step: 1.2, go: 0.5 }], [STRIKE, { arm: 1.5, aim: -0.85, off: 0.9, lean: 0.12, hop: 0.16, step: 1.1, go: 1 }], [0.8, { arm: 2.2, aim: -1.7, off: 0.9, lean: -0.1, hop: 0.06, step: 0.9, go: 1 }]], { heavy: true }),
  // ── 鞭：站在遠處，掄臂甩出 ──
  lash: F(205, [[0.34, { arm: 2.7, aim: -3, off: 0.2, lean: -0.26, step: 0.6, go: 0 }], [STRIKE, { arm: 1.08, aim: -0.05, off: -0.5, lean: 0.3, step: 1, go: 1 }], [0.8, { arm: 0.9, aim: 0.15, off: -0.4, lean: 0.24, step: 0.9, go: 1 }]]),
  coil: F(215, [[0.2, { arm: 2.2, aim: -1.6, off: 0.2, lean: -0.1 }], [0.42, { arm: 2.2, aim: -5.4, off: 0.4, lean: -0.05, go: 0.3 }], [STRIKE, { arm: 1.1, aim: -6.3, off: 0.4, lean: 0.18, step: 0.8, go: 1 }], [0.86, { arm: 0.5, aim: -6.1, off: 0.9, lean: -0.26, crouch: 0.3, step: 0.9, go: 0.7 }]]),
  // ── 棍杖：雙手長兵，掃、砸；槍則平刺 ──
  sweep: F(92, [[0.34, { arm: 0.2, aim: 2.95, off: 1, lean: -0.18, crouch: 0.4, step: 0.9, go: 0.05 }], [STRIKE, { arm: 0.98, aim: -0.06, off: 1, lean: 0.3, crouch: 0.3, step: 1.25, go: 1 }], [0.8, { arm: 1.3, aim: -0.6, off: 1, lean: 0.22, step: 1.2, go: 1 }]], { heavy: true }),
  smash: F(84, [[0.38, { arm: 2.2, aim: -2.35, off: 1, lean: -0.2, hop: 0.28, step: 0.8, go: 0.55 }], [STRIKE, { arm: 0.6, aim: 0.4, off: 1, lean: 0.5, crouch: 0.9, step: 1.4, go: 1 }], [0.84, { arm: 0.55, aim: 0.44, off: 1, lean: 0.5, crouch: 0.9, step: 1.4, go: 1 }]], { heavy: true }),
  pierce: F(108, [[0.34, { arm: -0.2, aim: -0.06, off: 1, lean: -0.16, crouch: 0.5, step: 0.6, go: -0.06 }], [STRIKE, { arm: 1.02, aim: -0.03, off: 1, lean: 0.36, crouch: 0.4, step: 1.45, go: 1 }], [0.74, { arm: 1.02, aim: -0.03, off: 1, lean: 0.34, crouch: 0.4, step: 1.45, go: 1 }]]),
  // ── 拳腳：貼身；拳、掌、指、爪、腿各不相同 ──
  punch: F(44, [[0.3, { arm: -0.35, off: 1, lean: -0.12, crouch: 0.35, step: 0.4, go: 0.25 }], [STRIKE, { arm: 1.04, off: -0.4, lean: 0.36, crouch: 0.25, step: 1.25, go: 1 }], [0.74, { arm: 1.04, off: -0.4, lean: 0.34, crouch: 0.25, step: 1.25, go: 1 }]]),
  uppercut: F(38, [[0.32, { arm: 0.05, off: 0.9, lean: 0.24, crouch: 0.95, step: 0.7, go: 0.6 }], [STRIKE, { arm: 1.75, off: 0.1, lean: -0.05, hop: 0.24, step: 0.6, go: 1 }], [0.76, { arm: 1.95, off: 0, lean: -0.1, hop: 0.3, step: 0.5, go: 1 }]]),
  palm: F(96, [[0.34, { arm: 0.1, off: 0.1, lean: -0.1, crouch: 0.6, step: 0.7, go: 0 }], [STRIKE, { arm: 0.98, off: 1.04, lean: 0.3, crouch: 0.35, step: 1.3, go: 1 }], [0.84, { arm: 0.98, off: 1.04, lean: 0.28, crouch: 0.35, step: 1.3, go: 1 }]]),
  finger: F(230, [[0.36, { arm: 1.7, off: 0.6, lean: -0.1, step: 0.2, go: 0 }], [STRIKE, { arm: 1.03, off: -0.2, lean: 0.12, step: 0.6, go: 1 }], [0.86, { arm: 1.03, off: -0.2, lean: 0.1, step: 0.6, go: 1 }]]),
  claw: F(40, [[0.32, { arm: 2.4, off: 1.9, lean: -0.1, hop: 0.26, step: 0.8, go: 0.5 }], [STRIKE, { arm: 0.62, off: 0.5, lean: 0.42, crouch: 0.5, step: 1.2, go: 1 }], [0.76, { arm: 0.2, off: 0.1, lean: 0.4, crouch: 0.6, step: 1.2, go: 1 }]]),
  kick: F(50, [[0.32, { arm: 0.5, off: 0.6, crouch: 0.5, lean: 0.1, step: 0.2, go: 0.5 }], [STRIKE, { arm: 0.1, off: -0.6, kick: 1, lean: -0.38, hop: 0.16, step: 0.2, go: 1 }], [0.76, { arm: 0.1, off: -0.6, kick: 1, lean: -0.36, hop: 0.12, step: 0.2, go: 1 }]]),
  // ── 術法：不近身。推掌祭出，或指天引落 ──
  cast: F(0, [[0.34, { arm: 1.5, off: 1.5, lean: -0.1, hop: 0.12, step: 0.1 }], [0.42, { arm: 1.3, off: 1.3, lean: -0.06, hop: 0.14, step: 0.1 }], [STRIKE, { arm: 1, off: 1, lean: 0.18, hop: 0.05, step: 0.5 }], [0.84, { arm: 1, off: 1, lean: 0.14, hop: 0.05, step: 0.5 }]]),
  call: F(0, [[0.3, { arm: 2.05, off: 0.6, lean: -0.1, hop: 0.2, step: 0.1 }], [0.44, { arm: 2.1, off: 0.7, lean: -0.12, hop: 0.24, step: 0.1 }], [STRIKE, { arm: 0.55, off: 0.5, lean: 0.24, hop: 0.02, crouch: 0.3, step: 0.6 }], [0.84, { arm: 0.55, off: 0.5, lean: 0.22, crouch: 0.3, step: 0.6 }]]),
  // ── 妖獸與異類 ──
  pounce: F(66, [[0.28, { crouch: 1.1, lean: -0.25, head: 0.4, go: -0.08 }], [0.46, { hop: 0.46, lean: 0.5, step: 1.5, arm: 1, wing: 1, go: 0.6 }], [STRIKE, { hop: 0.08, lean: 0.3, arm: 1, step: 1.2, head: 0.6, crouch: 0.3, go: 1 }], [0.8, { arm: 1, lean: 0.16, crouch: 0.5, step: 0.9, go: 0.9 }]]),
  bite: F(66, [[0.32, { head: -0.9, lean: 0.35, crouch: 0.4, step: 0.4, go: 0.3 }], [STRIKE, { head: 0.8, lean: 0.12, arm: 1.2, step: 1.3, crouch: 0.35, go: 1 }], [0.78, { head: 0.2, lean: 0.2, arm: 1.2, step: 1.1, go: 0.94 }]]),
  tail: F(60, [[0.3, { crouch: 0.6, wing: 0.1, go: 0.7 }], [STRIKE, { turn: 1, wing: 2.1, lean: 0.1, step: 0.9, crouch: 0.4, go: 1 }], [0.8, { turn: 1, wing: 1.4, crouch: 0.3, go: 1 }]]),
  dive: F(48, [[0.36, { hop: 0.45, wing: 1.2, lean: 0.4, go: 0.2 }], [STRIKE, { hop: -0.12, wing: 0.15, lean: -0.2, step: 1.6, go: 1 }], [0.8, { hop: 0.3, wing: 1.2, step: 1, go: 0.8 }]]),
  flap: F(0, [[0.24, { wing: 1.3, hop: 0.24, lean: 0.2 }], [0.42, { wing: -0.2, hop: 0.36 }], [STRIKE, { wing: 1.3, hop: 0.3, lean: 0.3, go: 0 }], [0.8, { wing: 0, hop: 0.24 }]]),
  strike: F(52, [[0.34, { crouch: 0.4, arm: -0.4, lean: 0.4, go: 0.1 }], [STRIKE, { arm: 1.6, lean: 0.7, wing: 1.4, go: 1 }], [0.76, { arm: 1.2, lean: 0.6, go: 0.95 }]]),
  sting: F(40, [[0.32, { hop: 0.5, wing: 1.6, lean: -0.4, go: 0.3 }], [STRIKE, { hop: 0.1, lean: 0.6, arm: 1.6, wing: 0.6, step: 1, go: 1 }], [0.78, { hop: 0.2, arm: 1, go: 0.9 }]]),
  slam: F(56, [[0.38, { arm: 2.3, lean: -0.24, hop: 0.2, step: 0.8, go: 0.5 }], [STRIKE, { arm: 0.35, lean: 0.5, crouch: 1, step: 1.3, go: 1 }], [0.84, { arm: 0.3, lean: 0.5, crouch: 1, step: 1.3, go: 1 }]], { heavy: true }),
  jab: F(60, [[0.34, { arm: -0.1, lean: -0.2, step: 0.6, go: 0.3 }], [STRIKE, { arm: 1.05, lean: 0.36, step: 1.3, go: 1 }], [0.78, { arm: 1.05, lean: 0.34, step: 1.3, go: 1 }]], { heavy: true }),
  haunt: F(40, [[0.3, { lean: -0.3, arm: 0.2, fade: 0.75, go: 0.1 }], [0.46, { fade: 0.85, hop: 0.2, go: 0.8 }], [STRIKE, { arm: 1.5, lean: 0.4, fade: 0, go: 1 }], [0.78, { arm: 1.2, lean: 0.3, go: 0.95 }]]),
  breath: F(0, [[0.36, { head: -0.8, lean: 0.4, crouch: 0.1, arm: 0.2, wing: 0.9 }], [STRIKE, { head: 0.5, lean: 0.24, arm: 1.4, step: 0.8, crouch: 0.3, wing: 1.2 }], [0.84, { head: 0.4, lean: 0.2, arm: 1.4, step: 0.8, crouch: 0.3, wing: 1 }]]),
};

// 招名 → 招式。依序比對，第一個命中為準；cut 是 effects.js 的畫法
const BY_NAME = {
  sword: [[/陣|分光|飛劍|千雲|萬劍|分影/, 'command', 'rain'], [/刺|針|穿|貫|指|芒|點|絲/, 'thrust', 'needle'], [/迴|環|旋|舞|輪|捲|絞|盤/, 'whirl', 'cross'], [/斬|劈|斷|嶽|破/, 'slash', 'crescent'], [/挑|撩|沖|升/, 'rise', 'crescent']],
  blade: [[/劈|斷|岳|嶽|天|山/, 'chop', 'cleft'], [/捲|海|橫|掃|狂|連/, 'cleave', 'wide'], [/追|影|挑|喉|裂/, 'drag', 'crescent']],
  whip: [[/纏|縛|鎖|困|繞|絲|藤/, 'coil', 'bind']],
  staff: [[/槍|矛|戟|刺/, 'pierce', 'lance'], [/壓|岳|嶽|崩|砸|杵|鎮|山/, 'smash', 'quake'], [/掃|橫|濤|潮|海/, 'sweep', 'ram']],
  unarmed: [[/腿|腳|踢|蹴|踏/, 'kick', 'heel'], [/爪|鉗|撕|抓/, 'claw', 'claws'], [/指|劍氣/, 'finger', 'beam'], [/掌|印|手|推/, 'palm', 'palm'], [/拳|擊|崩|撼|碎/, 'punch', 'fist']],
  spells: [
    [/符|籙|咒|詛/, 'cast', 'paper'], [/印|山|塔|碑|鼎|鎮|壓/, 'call', 'seal'], [/鐘|鈴|音|琴|曲|吟|嘯|心|魂|神識/, 'cast', 'chime'],
    [/雷|霄|落|隕|星|日|月|降|天/, 'call', 'sky'], [/針|刺|矢|箭|絲|弧|光/, 'cast', 'beam'], [/刃|斬|劍|刀|羽/, 'cast', 'blades'], [/球|珠|彈/, 'cast', 'orb'], [/扇|風/, 'cast', 'fan'], [/息|焰|焚|火/, 'cast', 'gale'], [/藤|縛|纏|鎖|困|獄|封/, 'cast', 'bind']],
};
// 招名看不出來時（多半是普攻）輪著用，連打才不會每一下都一樣
const CYCLE = {
  sword: [['slash', 'crescent'], ['thrust', 'needle'], ['rise', 'crescent'], ['whirl', 'cross']],
  blade: [['chop', 'cleft'], ['cleave', 'wide'], ['drag', 'crescent']],
  whip: [['lash', 'lash'], ['lash', 'lash'], ['coil', 'bind']],
  staff: [['sweep', 'ram'], ['smash', 'quake']],
  unarmed: [['punch', 'fist'], ['kick', 'heel'], ['uppercut', 'fist'], ['palm', 'palm']],
  spells: [['cast', 'orb'], ['cast', 'paper'], ['cast', 'orb'], ['call', 'sky']],
};
const CREATURE = {
  beast: [['pounce', 'claws'], ['bite', 'fangs'], ['tail', 'wide']],
  bird: [['dive', 'claws'], ['flap', 'gale'], ['dive', 'claws']],
  serpent: [['strike', 'fangs'], ['strike', 'fangs'], ['breath', 'orb']],
  insect: [['sting', 'needle'], ['bite', 'fangs']],
  golem: [['slam', 'quake'], ['jab', 'fist']],
  spirit: [['haunt', 'claws'], ['breath', 'orb']],
};
const ELEMENT_CUT = { thunder: ['call', 'sky'], wind: ['cast', 'fan'], fire: ['cast', 'gale'], earth: ['call', 'seal'], wood: ['cast', 'bind'], ice: ['cast', 'blades'] };

export const isHuman = (shape) => !CREATURE[shape];
// 手上拿的東西；未知類別當拳腳
export function armOf(cat, skill = '') {
  if (cat === 'staff') return /槍|矛|戟/.test(skill || '') ? 'spear' : 'staff';
  return cat === 'magic' ? 'spells' : GUARD[cat] ? cat : 'unarmed';
}

// 無屬性時各類武功的本色：兵器冷光、鞭影、銅棍、拳勁、靈光
export const TONE = Object.freeze({ sword: '#a9d6f2', blade: '#f0b98a', whip: '#e6a3cf', staff: '#e6c06c', spear: '#b9dfe2', unarmed: '#f5ad7c', spells: '#9fb8ff' });
// 前手的位置（人形 100 單位，腳底為原點、y 向上為負），讓鞭子與法器接得上手
export const handAt = (p) => { const a = lerp(1.32, -0.06, p.arm), y = -77 + p.crouch * 9 + Math.sin(a) * 30; return [6.5 + Math.cos(a) * 30 - y * p.lean * 0.9, y - p.hop * 100]; };

// 這一下怎麼打：{ move, cut, arm }。n 是這個人出過幾招，讓普攻輪替
export function moveOf(e, shape = 'human', n = 0) {
  const arm = armOf(e.cat, e.skill);
  const cat = arm === 'spear' ? 'staff' : arm;
  const turn = (list) => list[n % list.length];
  if (!isHuman(shape)) {
    const [move, cut] = cat === 'spells' ? ['breath', BY_NAME.spells.find(([re]) => re.test(e.skill || ''))?.[2] || 'orb'] : turn(CREATURE[shape]);
    return { move, cut, arm: null };
  }
  if (e.swords) return { move: 'command', cut: 'rain', arm };
  if (arm === 'spear') return { move: 'pierce', cut: 'lance', arm };
  // 武功名每次都一樣，只有大招與同伴的招名才拿來判斷；普攻用武功名挑一半、輪替一半
  const named = e.skill ? BY_NAME[cat].find(([re]) => re.test(e.skill)) : null;
  if (named && (e.big || e.ally || n % 2 === 0)) return { move: named[1], cut: named[2], arm };
  if (cat === 'spells' && ELEMENT_CUT[e.el] && n % 2) { const [move, cut] = ELEMENT_CUT[e.el]; return { move, cut, arm }; }
  const [move, cut] = turn(CYCLE[cat]);
  return { move, cut, arm };
}

const KEYS = [...Object.keys(base), 'go', 'fade'];
const mixAll = (a, b, t) => { const o = {}; for (const k of KEYS) { const x = a[k] || 0; o[k] = x + ((b[k] || 0) - x) * t; } return o; };
// 蓄勢漸緩、出手加速、收勢漸緩
const EASE = { wind: (t) => 1 - (1 - t) ** 2, hit: (t) => t ** 2.2, back: (t) => t * t * (3 - 2 * t) };

// 在時刻 k（0..1）的姿態。from 為起手時的姿態（連招時從上一招接過來），rest 為架式
export function poseAt(move, k, rest, from = rest) {
  const m = MOVES[move];
  const last = [1, rest];
  let prev = [0, from];
  for (const f of [...m.frames, last]) {
    if (k <= f[0] || f === last) {
      const t = clamp((k - prev[0]) / Math.max(1e-6, f[0] - prev[0]), 0, 1);
      const e = f[0] === STRIKE ? EASE.hit : f[0] < STRIKE ? EASE.wind : EASE.back;
      const target = f === last ? { ...rest, turn: Math.round(prev[1].turn || 0) % 2 ? 0 : prev[1].turn || 0 } : { ...rest, ...f[1] };
      return mixAll(f === m.frames[0] ? from : { ...rest, ...prev[1] }, target, e(t));
    }
    prev = f;
  }
  return rest;
}
