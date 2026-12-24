// 修仙洞府 daemon（core/daemons/cave-abode.js）：借鑒 GKK 自由國土建造，純化為凡人修仙的個人洞府／開山立宗。
// 規則：
//  - 築基初期（L230，統一境界 index 2）起可於靈脈點開闢洞府；靈界／仙界的高階靈脈可升級洞府 tier 1→3。
//  - 洞府為 16×16 格網：以靈石鋪設「玉磚靈路」，並建造聚靈大陣、靈藥園、丹房、傀儡室、護洞禁制。
//  - 聚靈大陣依階數產出靈石並提升打坐／法體雙修效率；洞府儲備（reserve）不足時僅進入「陣法休眠凍結」，
//    補充靈石後立即恢復，絕不毀損建築（GKK 欠費滅國蒸發的痛點被徹底捨棄）。
//  - 靈藥園種植三界靈草，依「百年→千年→萬年」年份成熟，收成直接供應突破丹藥。
//  - 丹房／傀儡室於離線或掛機時自動煉丹、修復傀儡，結算上限 8 小時（免 BOT 掛機）。
//  - 護洞禁制抵禦定期觸發的「魔劫餘孽／仇家尋仇」守衛事件：成功擊退有獎，失敗只損失部分儲備，建築無損。
//  - 單機模式可招募模擬散修任護洞弟子（cave guard），無需多人連署。
//  - 四種對稱預設格局（CAVE_PRESETS）可在開闢時或之後一鍵套用（cave open <格局>／cave preset <格局>），
//    與單格 cave build 共用同一份 16×16 格網，不另存欄位：只對有變動的格位收建造費、拆掉的設施退回一半（同 cave remove），
//    原本就種在靈藥園且套用後仍是靈藥園的靈草保留不動。

const GRID = 16;
// 計時用真實時間，單位 15 秒（1 分鐘 = 4）。不能用 world.pulses：重新開啟頁面就歸零，離線收益永遠不會結算。
const PULSES_PER_MIN = 4;
const MAX_OFFLINE_PULSES = 8 * 60 * PULSES_PER_MIN; // 8 小時

export const CAVE_FACILITIES = Object.freeze({
  path: { name: '玉磚靈路', cost: 80, size: 1, key: 'path', desc: '鋪設靈脈玉磚，連結洞府各處設施。' },
  array: { name: '聚靈大陣', cost: 500, size: 1, key: 'array', income: 12, desc: '每分鐘凝聚靈石並提升洞府靈氣；階數越高收益越豐。' },
  garden: { name: '靈藥園', cost: 300, size: 1, key: 'garden', desc: '靈土藥圃，每格可植一株三界靈草（百年→千年→萬年）。' },
  alchemy: { name: '丹房', cost: 800, size: 1, key: 'alchemy', desc: '離線自動煉製突破丹藥（每 30 分鐘一爐，上限 8 小時）。' },
  puppet: { name: '傀儡室', cost: 900, size: 1, key: 'puppet', desc: '離線溫養修復受損傀儡，並可收容護洞傀儡。' },
  ward: { name: '護洞禁制', cost: 600, size: 1, key: 'ward', defense: 18, desc: '陣旗與禁制紋，提升洞府對魔劫餘孽與仇家尋仇的防禦。' },
});

// 四種對稱預設格局：以洞府中心（7.5, 7.5）為軸，sym4 取四象限鏡像、pt2 取中心點對稱。
const LAST = 15; // GRID - 1
const sym4 = (x, y, type) => [[x, y, type], [LAST - x, y, type], [x, LAST - y, type], [LAST - x, LAST - y, type]];
const pt2 = (x, y, type) => [[x, y, type], [LAST - x, LAST - y, type]];
const presetCells = (...groups) => {
  const byKey = new Map();
  for (const [x, y, type] of groups.flat()) byKey.set(`${x},${y}`, Object.freeze([x, y, type]));
  return Object.freeze([...byKey.values()]);
};

export const CAVE_PRESETS = Object.freeze({
  array: Object.freeze({
    key: 'array', name: '靈脈聚靈府', aliases: ['聚靈', '靈脈', '聚靈府', 'spirit'],
    desc: '聚靈大陣雙環居中、四角護洞禁制、玉磚靈路通四方，主打靈石產出與修煉加成。',
    cells: presetCells(sym4(7, 7, 'array'), sym4(5, 5, 'array'), sym4(7, 3, 'path'), sym4(3, 3, 'ward')),
  }),
  garden: Object.freeze({
    key: 'garden', name: '百草丹廬', aliases: ['藥園', '百草', '丹廬', 'herb'],
    desc: '四象限大片靈藥園環抱中央丹房與聚靈陣，主打靈草收成與離線煉丹。',
    cells: presetCells(sym4(5, 5, 'garden'), sym4(6, 5, 'garden'), pt2(7, 7, 'alchemy'), pt2(8, 7, 'array'), sym4(7, 3, 'path'), pt2(3, 3, 'ward')),
  }),
  puppet: Object.freeze({
    key: 'puppet', name: '大衍傀儡府', aliases: ['傀儡', '大衍', '傀儡府', 'guard'],
    desc: '四間傀儡室拱衛聚靈陣，外圍重重護洞禁制，主打傀儡溫養修復與防禦守衛。',
    cells: presetCells(sym4(6, 6, 'puppet'), pt2(7, 7, 'array'), sym4(7, 4, 'path'), sym4(3, 3, 'ward'), pt2(7, 2, 'ward')),
  }),
  balanced: Object.freeze({
    key: 'balanced', name: '四象均衡府', aliases: ['均衡', '四象', '均衡府', 'balance'],
    desc: '玉磚十字靈路分出四象：青龍藥園、朱雀丹房、白虎傀儡室、玄武禁制，中央聚靈大陣。',
    cells: presetCells(sym4(7, 7, 'array'), sym4(7, 4, 'path'), sym4(4, 7, 'path'),
      [[4, 5, 'garden'], [5, 4, 'garden']], [[11, 5, 'alchemy'], [10, 4, 'alchemy']],
      [[4, 10, 'puppet'], [5, 11, 'puppet']], [[11, 10, 'ward'], [10, 11, 'ward']]),
  }),
});

export function findCavePreset(word) {
  const w = String(word || '').trim().toLowerCase();
  if (!w) return null;
  return Object.values(CAVE_PRESETS).find((pr) => pr.key === w || pr.name === w || pr.aliases.some((a) => a.toLowerCase() === w)) || null;
}

export const CAVE_TIER_MAX = 3;
export const HERB_STAGES = Object.freeze([
  { stage: 1, name: '百年靈草', minPulses: 60, reward: 'common/zhuji-dan', rewardName: '築基丹' },
  { stage: 2, name: '千年靈草', minPulses: 240, reward: 'common/lianxu-dan', rewardName: '煉虛丹' },
  { stage: 3, name: '萬年靈草', minPulses: 720, reward: 'common/dujie-dan', rewardName: '渡劫丹' },
]);

const makeGrid = () => Array.from({ length: GRID }, () => Array(GRID).fill(null));
const inGrid = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < GRID && y >= 0 && y < GRID;
const int = (v, d = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : d; };

export default {
  init(world) {
    this.world = world;
  },

  ensure(p) {
    if (!p || !p.isPlayer) return null;
    if (!p.cave || typeof p.cave !== 'object' || Array.isArray(p.cave)) {
      p.cave = {
        unlocked: false, plane: 'renjie', tier: 1, grid: makeGrid(),
        reserve: 0, frozen: false, plots: [], storehouse: {},
        settledPulses: worldPulses(this.world), lastRaid: worldPulses(this.world),
        raidsWon: 0, raidsLost: 0, guard: null,
      };
    }
    const c = p.cave;
    if (!Array.isArray(c.grid) || c.grid.length !== GRID) c.grid = makeGrid();
    if (!Array.isArray(c.plots)) c.plots = [];
    if (!c.storehouse || typeof c.storehouse !== 'object') c.storehouse = {};
    if (!Number.isFinite(Number(c.reserve))) c.reserve = 0;
    if (!Number.isFinite(Number(c.tier))) c.tier = 1;
    const now = worldPulses(this.world);
    c.settledPulses = stamp(c.settledPulses, now);
    c.lastRaid = stamp(c.lastRaid, now);
    for (const pl of c.plots) if (pl.planted) pl.plantedPulse = stamp(pl.plantedPulse, now);
    c.tier = Math.max(1, Math.min(CAVE_TIER_MAX, Math.round(c.tier)));
    return c;
  },

  levelOf(p) {
    return int(this.world?.d?.leveling?.levelOf?.(p) ?? p?.level ?? 1, 1);
  },

  // 開闢資格：統一 14 階境界 index >= 2（築基初期 L230）。
  canOpen(p) {
    return this.levelOf(p) >= 230;
  },

  open(p, presetKey = null) {
    const c = this.ensure(p);
    if (!c) return '此身無法開闢洞府。\n';
    if (c.unlocked) return `你已開闢洞府（${c.plane}・第 ${c.tier} 階）；輸入 cave 查看洞府。\n`;
    if (!this.canOpen(p)) return `{YEL}開闢洞府需達築基初期（L230）；你目前 L${this.levelOf(p)}。先修煉破境再來選一處靈脈。{NOR}\n`;
    const room = p.room?.();
    c.plane = this.planeAt(room);
    c.unlocked = true;
    c.tier = this.tierForPlane(c.plane);
    c.reserve = Math.max(Number(c.reserve) || 0, 200);
    c.settledPulses = worldPulses(this.world);
    const chosen = presetKey ? findCavePreset(presetKey) : null;
    let out = `{HIG}【洞府開闢】{NOR}你於${room?.name || '靈脈點'}闢開一處${c.plane === 'xianjie' ? '仙家洞府' : c.plane === 'lingjie' ? '靈界洞府' : '人界洞府'}（第 ${c.tier} 階）。\n`;
    if (chosen) out += this.applyPreset(p, chosen.key, true);
    else {
      if (presetKey) out += `{YEL}沒有「${presetKey}」這套格局。{NOR}\n`;
      this.push(p);
    }
    out += `${this.presetHint()}\n也可用 cave build <設施> <x> <y> 逐格微調（array 聚靈大陣／garden 靈藥園／alchemy 丹房／puppet 傀儡室／ward 護洞禁制／path 玉磚靈路）。\n建築消耗靈石；聚靈大陣每分鐘凝聚靈石，儲備不足時僅休眠凍結、絕不毀損。\n`;
    return out;
  },

  planeAt(room) {
    const zone = room?.zone || '';
    return zone.startsWith('w-xianjie') ? 'xianjie' : zone.startsWith('w-lingjie') ? 'lingjie' : 'renjie';
  },
  tierForPlane(plane) {
    return plane === 'xianjie' ? 3 : plane === 'lingjie' ? 2 : 1;
  },

  presetHint() {
    return `預設格局一鍵套用：cave preset <${Object.keys(CAVE_PRESETS).join('|')}>（${Object.values(CAVE_PRESETS).map((pr) => pr.name).join('／')}）。`;
  },

  // 單格建造費（依洞府階數加成，與 cave build 一致）與拆除退費（與 cave remove 一致）。
  buildCost(c, type, tier = c.tier) {
    return Math.round(CAVE_FACILITIES[type].cost * (1 + (tier - 1) * 0.5));
  },
  refundOf(type) {
    return Math.round(CAVE_FACILITIES[type].cost * 0.5);
  },

  // 套用格局的差異：只對變動的格位收費，被換掉的既有設施退回一半。
  // tier：尚未開闢時以所在位面的開闢階數估價（面板顯示用）。
  presetPlan(c, preset, tier = c.tier) {
    const target = new Map(preset.cells.map(([x, y, type]) => [`${x},${y}`, type]));
    let build = 0; let refund = 0; let changed = 0; let removes = 0;
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      const cur = c.grid[y][x] || null;
      const want = target.get(`${x},${y}`) || null;
      if (cur === want) continue;
      changed++;
      if (cur) { refund += this.refundOf(cur); removes++; }
      if (want) build += this.buildCost(c, want, tier);
    }
    return { build, refund, net: build - refund, changed, removes };
  },

  // 目前格網恰好等於哪一套預設格局（動態比對，不另存欄位）。
  presetMatch(c) {
    for (const pr of Object.values(CAVE_PRESETS)) if (this.presetPlan(c, pr).changed === 0) return pr.key;
    return null;
  },

  applyPreset(p, key, confirmed = false) {
    const c = this.ensure(p);
    if (!c?.unlocked) return '尚未開闢洞府；先輸入 cave open <格局>。\n';
    const preset = findCavePreset(key);
    if (!preset) {
      const list = Object.values(CAVE_PRESETS).map((pr) => `  ${pr.key.padEnd(9)}${pr.name}：${pr.desc}（約 ${this.presetPlan(c, pr).net} 靈石）`).join('\n');
      return `${key ? `沒有「${key}」這套格局。` : ''}{HIC}◎ 洞府預設格局 ◎{NOR}\n${list}\n用法：cave preset <格局>（已有設施要被換掉時需加 yes 確認）。\n`;
    }
    const plan = this.presetPlan(c, preset);
    if (!plan.changed) return `洞府已是「${preset.name}」格局。\n`;
    if (plan.removes && !confirmed) {
      return `{YEL}套用「${preset.name}」會拆換 ${plan.removes} 格既有設施（退回 ${plan.refund} 靈石），新建花費 ${plan.build} 靈石，淨支出 ${plan.net} 靈石。{NOR}\n確認請輸入 cave preset ${preset.key} yes。\n`;
    }
    if (plan.net > (p.gold || 0)) {
      this.push(p);
      return `{YEL}套用「${preset.name}」需淨支出 ${plan.net} 靈石，你身上只有 ${p.gold || 0}。{NOR}先賺些靈石再來，或用 cave build 逐格營建。\n`;
    }
    p.gold = (p.gold || 0) - plan.net;
    const keepPlots = new Map(c.plots.map((pl) => [`${pl.x},${pl.y}`, pl]));
    c.grid = makeGrid();
    c.plots = [];
    for (const [x, y, type] of preset.cells) {
      if (!inGrid(x, y) || !CAVE_FACILITIES[type]) continue;
      c.grid[y][x] = type;
      if (type === 'garden') c.plots.push(keepPlots.get(`${x},${y}`) || { x, y, planted: false, plantedPulse: 0, stage: 0 });
    }
    this.push(p);
    const money = plan.net >= 0 ? `花費 ${plan.net} 靈石` : `退回 ${-plan.net} 靈石`;
    return `{HIG}【洞府易型】{NOR}洞府格局改為「${preset.name}」（${money}）：${preset.desc}\n`;
  },

  facilityCount(c, key) {
    let n = 0;
    for (const row of c.grid) for (const cell of row) if (cell === key) n++;
    return n;
  },

  spiritRate(p) {
    const c = this.ensure(p);
    if (!c?.unlocked || c.frozen) return 0;
    return this.facilityCount(c, 'array') * (CAVE_FACILITIES.array.income + c.tier * 2);
  },

  // 靈石儲備每分鐘維護費：設施數 × tier；由 reserve 扣除。
  upkeepOf(c) {
    let n = 0;
    for (const row of c.grid) for (const cell of row) if (cell) n++;
    return Math.max(0, n * c.tier);
  },

  build(p, type, x, y) {
    const c = this.ensure(p);
    if (!c?.unlocked) return '尚未開闢洞府；先輸入 cave open。\n';
    const def = CAVE_FACILITIES[type];
    if (!def) return `沒有「${type}」這類設施；可用：array／garden／alchemy／puppet／ward／path。\n`;
    x = int(x, -1); y = int(y, -1);
    if (!inGrid(x, y)) return `座標需在 0–${GRID - 1} 之間（x y）。\n`;
    if (c.grid[y][x]) return `(${x},${y}) 已建有${CAVE_FACILITIES[c.grid[y][x]]?.name || c.grid[y][x]}，請先 cave remove ${x} ${y}。\n`;
    const cost = Math.round(def.cost * (1 + (c.tier - 1) * 0.5));
    if ((p.gold || 0) < cost) return `興建${def.name}需 ${cost} 靈石，你身上只有 ${p.gold || 0}。\n`;
    p.gold -= cost;
    c.grid[y][x] = type;
    if (type === 'garden') c.plots.push({ x, y, planted: false, plantedPulse: 0, stage: 0 });
    this.push(p);
    return `{HIG}【洞府營建】{NOR}於 (${x},${y}) 建成${def.name}，花費 ${cost} 靈石。${def.desc}\n`;
  },

  remove(p, x, y) {
    const c = this.ensure(p);
    if (!c?.unlocked) return '尚未開闢洞府。\n';
    x = int(x, -1); y = int(y, -1);
    if (!inGrid(x, y) || !c.grid[y][x]) return '這裡沒有可拆除的設施。\n';
    const key = c.grid[y][x];
    c.grid[y][x] = null;
    c.plots = c.plots.filter((pl) => !(pl.x === x && pl.y === y));
    const refund = Math.round(CAVE_FACILITIES[key].cost * 0.5);
    p.gold = (p.gold || 0) + refund;
    this.push(p);
    return `已拆除 (${x},${y}) 的${CAVE_FACILITIES[key].name}，回收 ${refund} 靈石。\n`;
  },

  upgrade(p) {
    const c = this.ensure(p);
    if (!c?.unlocked) return '尚未開闢洞府。\n';
    if (c.tier >= CAVE_TIER_MAX) return `洞府已達最高第 ${CAVE_TIER_MAX} 階。\n`;
    const cost = 2000 * c.tier;
    if ((p.gold || 0) < cost) return `洞府升級至第 ${c.tier + 1} 階需 ${cost} 靈石，你身上只有 ${p.gold || 0}。\n`;
    p.gold -= cost;
    c.tier++;
    this.push(p);
    return `{HIG}【洞府晉階】{NOR}洞府升至第 ${c.tier} 階：聚靈收益、靈藥園地力與護洞禁制威力同步提升。\n`;
  },

  // 補充洞府儲備（靈石），並解除休眠凍結。
  charge(p, n) {
    const c = this.ensure(p);
    if (!c?.unlocked) return '尚未開闢洞府。\n';
    n = int(n, 0);
    if (n <= 0) return `用法：cave charge <靈石數>（目前洞府儲備 ${c.reserve}）。\n`;
    if ((p.gold || 0) < n) return `你身上只有 ${p.gold || 0} 靈石。\n`;
    p.gold -= n;
    const was = c.frozen;
    c.reserve += n;
    if (c.reserve > 0 && c.frozen) c.frozen = false;
    this.push(p);
    return `已存入 ${n} 靈石至洞府儲備（共 ${c.reserve}）。${was ? '{HIG}陣法休眠解除，聚靈大陣重新運轉！{NOR}\n' : '\n'}`;
  },

  plant(p, x, y) {
    const c = this.ensure(p);
    if (!c?.unlocked) return '尚未開闢洞府。\n';
    x = int(x, -1); y = int(y, -1);
    const plot = c.plots.find((pl) => pl.x === x && pl.y === y);
    if (!plot) return `(${x},${y}) 不是靈藥園格位（先 cave build garden ${x} ${y}）。\n`;
    if (plot.planted) return `(${x},${y}) 已種有靈草（${HERB_STAGES[Math.min(plot.stage, 2)].name}，cave harvest 收成）。\n`;
    plot.planted = true;
    plot.plantedPulse = worldPulses(this.world);
    plot.stage = 0;
    this.push(p);
    return `已於 (${x},${y}) 種下三界靈草；靈藥園地力會隨時間催熟（百年→千年→萬年）。\n`;
  },

  herbStageAt(plot, now) {
    const age = Math.max(0, now - (plot.plantedPulse || 0));
    let stage = 0;
    for (const s of HERB_STAGES) if (age >= s.minPulses * (1)) stage = s.stage;
    return stage;
  },

  harvest(p) {
    const c = this.ensure(p);
    if (!c?.unlocked) return '尚未開闢洞府。\n';
    if (c.frozen) return '{YEL}陣法休眠凍結中：靈藥園地力停滯；cave charge <靈石> 補充儲備後即可恢復收成。{NOR}\n';
    const now = worldPulses(this.world);
    const got = [];
    for (const plot of c.plots) {
      if (!plot.planted) continue;
      const stage = this.herbStageAt(plot, now);
      if (stage < 1) continue;
      const def = HERB_STAGES[stage - 1];
      const it = this.giveItem(p, def.reward, 1);
      plot.planted = false; plot.stage = 0; plot.plantedPulse = 0;
      got.push(`${def.name}→${it?.name || def.rewardName}`);
    }
    this.push(p);
    return got.length ? `{HIG}【靈藥園收成】{NOR}${got.join('、')}已入囊中（可直接用於突破或煉丹）。\n` : '靈藥園裡的靈草尚未成熟（百年需 15 分鐘、千年 1 小時、萬年 3 小時）。\n';
  },

  // 招募模擬散修任護洞弟子（單機模式亦可）。
  guard(p) {
    const c = this.ensure(p);
    if (!c?.unlocked) return '尚未開闢洞府。\n';
    if (c.guard) return `護洞弟子已是${c.guard.name}（防禦 +${c.guard.defense}）。\n`;
    const sims = this.world?.d?.sim?.all?.() || [];
    const pick = sims.find((s) => s && !s.dead && s.level <= this.levelOf(p) + 200) || null;
    if (!pick) return '目前找不到可招募的模擬散修。\n';
    c.guard = { name: pick.name, defense: Math.max(10, Math.round((pick.level || 60) / 20)) };
    this.push(p);
    return `{HIG}【護洞弟子】{NOR}模擬散修${pick.name}應募而來，為你鎮守洞府（防禦 +${c.guard.defense}）。\n`;
  },

  // 洞府結算：離線／掛機最多 8 小時。產出靈石、煉丹、修復傀儡、靈草年份、魔劫守衛。
  settle(p, silent = false) {
    const c = this.ensure(p);
    if (!c?.unlocked) return null;
    const now = worldPulses(this.world);
    const elapsedPulses = Math.min(MAX_OFFLINE_PULSES, Math.max(0, now - c.settledPulses));
    if (elapsedPulses < PULSES_PER_MIN) return null;
    const minutes = Math.floor(elapsedPulses / PULSES_PER_MIN);
    c.settledPulses += minutes * PULSES_PER_MIN;
    const notes = [];
    // 1) 聚靈大陣產出與維護
    const rate = this.facilityCount(c, 'array') * (CAVE_FACILITIES.array.income + c.tier * 2) * (c.plane === 'xianjie' ? 3 : c.plane === 'lingjie' ? 2 : 1);
    const upkeep = this.upkeepOf(c);
    if (!c.frozen) {
      c.reserve += rate * minutes;
      c.reserve = Math.max(0, c.reserve - upkeep * minutes);
      if (c.reserve <= 0 && upkeep > 0) {
        c.frozen = true;
        notes.push('洞府靈石儲備耗盡，陣法進入休眠凍結（建築完好；cave charge 補充即恢復）。');
      }
    } else if (c.reserve > 0) {
      c.frozen = false;
    }
    // 2) 丹房：每 30 分鐘一爐（上限已由 8 小時上限涵蓋），材料以靈石儲備折算。
    const alchemy = this.facilityCount(c, 'alchemy');
    if (alchemy > 0 && !c.frozen && minutes >= 30) {
      const batches = Math.floor(minutes / 30) * alchemy;
      for (let i = 0; i < batches; i++) {
        const pill = c.tier >= 3 ? 'common/huashen-dan' : c.tier === 2 ? 'common/lianxu-dan' : 'common/zhuji-dan';
        const got = this.giveItem(p, pill, 1);
        c.storehouse[pill] = (c.storehouse[pill] || 0) + 1;
        if (i === 0) notes.push(`丹房開爐：${got?.name || pill} ×${batches}`);
      }
    }
    // 3) 傀儡室：修復受損傀儡（每分鐘回復 2% 最大氣血）。
    const puppetRoom = this.facilityCount(c, 'puppet');
    if (puppetRoom > 0 && !c.frozen) {
      const slots = p.fanren?.slots || [];
      let repaired = 0;
      for (const sl of slots) {
        if (sl && sl.maxHp > 0 && sl.hp < sl.maxHp) {
          sl.hp = Math.min(sl.maxHp, sl.hp + Math.ceil(sl.maxHp * 0.02 * minutes));
          repaired++;
        }
      }
      if (repaired) notes.push(`傀儡室溫養修復了 ${repaired} 具傀儡。`);
    }
    // 4) 靈藥園年份推進（由 plantedPulse 與目前脈衝推算，無需額外寫入）。
    // 5) 魔劫守衛：每 30 分鐘（120 pulses）可能觸發一次。
    const sinceRaid = now - c.lastRaid;
    if (sinceRaid >= 120) {
      c.lastRaid = now - (sinceRaid % 120);
      const defense = this.facilityCount(c, 'ward') * CAVE_FACILITIES.ward.defense * c.tier + (c.guard?.defense || 0) + Math.round(this.levelOf(p) / 50);
      const roll = (this.world.rng?.int?.(100) ?? 50) + defense;
      if (roll >= 70) {
        c.raidsWon++;
        p.gold = (p.gold || 0) + 120;
        notes.push(`{HIG}護洞禁制擊退魔劫餘孽／仇家尋仇（防禦 ${defense}）：獲得 120 靈石戰利品。{NOR}`);
      } else {
        c.raidsLost++;
        const loss = Math.min(c.reserve, 60);
        c.reserve -= loss;
        notes.push(`{YEL}魔劫餘孽闖入洞府（防禦 ${defense}）：耗去 ${loss} 靈石儲備退敵；建築安然無損。{NOR}`);
      }
    }
    this.push(p);
    if (!silent && notes.length) p.tell(notes.map((n) => `{CYN}【洞府】${n}{NOR}`).join('\n') + '\n');
    return { minutes, notes, frozen: c.frozen, rate };
  },

  giveItem(p, protoId, count = 1) {
    const w = this.world;
    if (!w.protos.has(protoId)) return null;
    let out = null;
    for (let i = 0; i < count; i++) {
      const it = w.clone(protoId);
      it.moveTo(p);
      out = it;
    }
    return out;
  },

  // 給圖形面板／WS 的狀態快照（cave_abode 封包）。
  snapshot(p) {
    const c = this.ensure(p);
    const facilities = [];
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (c.grid[y][x]) facilities.push({ type: c.grid[y][x], x, y });
    const now = worldPulses(this.world);
    return {
      unlocked: c.unlocked, plane: c.plane, tier: c.tier, frozen: c.frozen,
      preset: c.unlocked ? this.presetMatch(c) : null,
      presets: Object.values(CAVE_PRESETS).map((pr) => {
        const plan = this.presetPlan(c, pr, c.unlocked ? c.tier : this.tierForPlane(this.planeAt(p.room?.())));
        return { key: pr.key, name: pr.name, desc: pr.desc, cost: plan.net, removes: plan.removes, cells: pr.cells.length };
      }),
      spiritStoneRate: this.spiritRate(p), reserve: c.reserve, upkeep: this.upkeepOf(c),
      gridW: GRID, gridH: GRID, grid: c.grid.map((row) => [...row]), facilities,
      gardenPlots: c.plots.map((pl) => ({ x: pl.x, y: pl.y, planted: pl.planted, stage: this.herbStageAt(pl, now) })),
      raidsWon: c.raidsWon, raidsLost: c.raidsLost, guard: c.guard,
    };
  },

  push(p) {
    this.world.d.ui.push(p, 'cave');
  },

  // 定時心跳（由 world.minute 呼叫）：對所有在線玩家結算洞府。
  minute() {
    for (const p of this.world?.players?.values?.() || []) {
      if (p.session) this.settle(p, false);
    }
  },

  statusText(p) {
    const c = this.ensure(p);
    const s = this.snapshot(p);
    const lines = [];
    if (!c.unlocked) {
      lines.push(`{HIC}◎ 修仙洞府 ◎{NOR}尚未開闢（需築基初期 L230，目前 L${this.levelOf(p)}）。`);
      lines.push('  開闢後可於 16×16 格網佈設聚靈大陣、靈藥園、丹房、傀儡室與護洞禁制。輸入 cave open 開闢，或 cave open <格局> 開闢並直接套用預設格局：');
      for (const pr of Object.values(CAVE_PRESETS)) lines.push(`    ${pr.key.padEnd(9)}${pr.name}：${pr.desc}`);
      return lines.join('\n') + '\n';
    }
    const counts = {};
    for (const f of s.facilities) counts[f.type] = (counts[f.type] || 0) + 1;
    const facText = Object.entries(counts).map(([k, n]) => `${CAVE_FACILITIES[k].name}×${n}`).join('、') || '尚未建造設施';
    lines.push(`{HIC}◎ 修仙洞府（${c.plane === 'xianjie' ? '仙界' : c.plane === 'lingjie' ? '靈界' : '人界'}・第 ${c.tier} 階${c.frozen ? '・{HIR}陣法休眠凍結中{NOR}' : ''}）◎{NOR}`);
    const match = this.presetMatch(c);
    lines.push(`  格局：${match ? CAVE_PRESETS[match].name : '自訂'}｜設施：${facText}`);
    lines.push(`  洞府儲備：${c.reserve} 靈石｜聚靈收益：${s.spiritStoneRate} 靈石/分｜維護：${s.upkeep} 靈石/分`);
    lines.push(`  靈藥園：${c.plots.filter((pl) => pl.planted).length} 株種植中｜護洞防禦：${c.raidsWon} 勝 ${c.raidsLost} 負${c.guard ? `｜護洞弟子：${c.guard.name}` : ''}`);
    lines.push(`  ${this.presetHint()}`);
    lines.push('  指令：cave preset <格局> [yes]｜cave build <array|garden|alchemy|puppet|ward|path> <x> <y>｜cave remove <x> <y>｜cave plant <x> <y>｜cave harvest｜cave charge <靈石>｜cave upgrade｜cave guard｜cave settle');
    return lines.join('\n') + '\n';
  },
};


function worldPulses(world) { return Math.floor((world?.clock?.() ?? Date.now()) / 15000); }
// 舊存檔記的是開機後拍數，數值遠小於真實時間；一律視為「現在」，避免一次補滿 8 小時
const EPOCH_MIN = 1e8;
const stamp = (v, now) => (Number(v) >= EPOCH_MIN ? Number(v) : now);

