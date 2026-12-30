// 洞府的格局與操作：純資料與計算，不碰畫面。座標：x 向東、z 向南、y 向上；一間房 20×20，中心相距 30。
// 房間、費用、條件都來自引擎的洞府資料；這裡只決定擺在哪裡，以及點了之後送出哪一道既有指令。
export const CELL = 30, HALF = 10, WALL = 9, DOOR = { r: 2.85, y: 3.3 };
export const LINKS = [['gate', 'hall'], ['gate', 'vault'], ['gate', 'yard'], ['vault', 'alchemy'], ['hall', 'chamber'], ['yard', 'array_core'], ['chamber', 'time_tower'], ['array_core', 'puppet_hall'], ['alchemy', 'immortal_spring']];
export const SIDES = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
// 三階各有哪些房（預覽用；實際遊玩以引擎資料為準，測試會比對兩邊一致）
export const ROOMS = {
  gate: { tier: 1, name: '洞府玄關', x: 1, y: 3, desc: '石門內側靈紋流轉，左右矗立青銅陣柱，乃整座洞府迎敵阻煞之第一道門戶。' },
  hall: { tier: 1, name: '聚靈閉關室', x: 1, y: 2, desc: '地底靈脈匯聚於殿心玉台，清氣如霧、靈壓醇厚，在此打坐閉關事半功倍。' },
  vault: { tier: 1, name: '藏寶石庫', x: 2, y: 3, desc: '以玄鐵禁紋封存的藏寶石庫，凡闖陣伏誅者之遺物皆由大陣自動收攝於此。' },
  yard: { tier: 1, name: '靈獸護院', x: 0, y: 3, desc: '青石鋪地、古陣暗藏，乃護府靈傀、道侶與妖獸護衛巡守駐紮之所。' },
  alchemy: { tier: 2, name: '天火煉丹房', x: 2, y: 2, desc: '地火靈眼被七星陣盤鎖於爐底，丹香與鍛靈之氣交織不絕。' },
  chamber: { tier: 2, name: '百草靈藥圃', x: 1, y: 1, desc: '靈泉環繞的藥圃中百草吐納靈氣，亦是洞主與道侶靜修雙修之所。' },
  array_core: { tier: 2, name: '護府陣樞', x: 0, y: 2, desc: '十二面陣旗懸空旋轉，統御整座洞府的護洞禁制與護府大陣中樞。' },
  time_tower: { tier: 3, name: '渡劫法台', x: 1, y: 0, desc: '摹刻時間法則紋路的玄玉法台，台上靈氣化液，渡劫破境之威壓大減。' },
  puppet_hall: { tier: 3, name: '大衍傀儡庫', x: 0, y: 1, desc: '玉柱林立、煞氣森嚴，專供高階化身與傀儡戰陣演練與待命出擊。' },
  immortal_spring: { tier: 3, name: '太虛靈泉', x: 2, y: 1, desc: '一汪仙元靈泉自石髓湧出，滋養神識與肉身，靈光直透九霄。' },
};
export const TIERS = { 1: '靈脈洞府', 2: '洞天福地', 3: '仙脈洞天' };
// 每間房的燈色、微粒、陳設 [圖樣, x, z, 高, 點擊名稱]；主要陳設放最前面
export const DECOR = {
  gate: { light: [0.62, 0.95, 0.86], mote: 'mist', props: [['pillar', -6.6, -4.4, 6.6], ['pillar', 6.6, -4.4, 6.6], ['lion', -5.4, 5.6, 3.9], ['lion', 5.4, 5.6, 3.9, null, -1], ['lantern', -8.4, 1.6, 3.7], ['lantern', 8.4, 1.6, 3.7]] },
  hall: { light: [0.66, 1.0, 0.96], mote: 'mist', props: [['jadebed', 0, 0, 4.0, '玉台'], ['censer', -7.0, 5.8, 2.7], ['censer', 7.0, 5.8, 2.7], ['crystal', -8.0, -7.4, 3.4], ['crystal', 8.0, -7.4, 3.4]] },
  vault: { light: [1.0, 0.80, 0.42], mote: 'gold', props: [['chest', 0, -1.0, 4.4, '寶箱'], ['scrolls', 6.4, -5.0, 3.3], ['ingots', -6.6, -5.6, 2.9], ['ingots', 6.2, 3.6, 2.3, null, -1], ['lantern', -8.0, 6.6, 3.7]] },
  yard: { light: [1.0, 0.90, 0.68], mote: 'dust', props: [['rack', -6.8, -5.6, 4.4], ['dummy', 5.8, -6.4, 4.4], ['den', -6.2, 5.0, 3.6, '獸舍'], ['jar', 6.8, 5.8, 2.6]] },
  alchemy: { light: [1.0, 0.56, 0.22], mote: 'ember', props: [['furnace', 0, -0.6, 7.4, '丹爐'], ['cabinet', -7.4, -6.6, 5.0], ['bench', 7.0, -4.8, 3.2], ['firestone', 6.4, 5.6, 2.3], ['jug', -7.2, 5.2, 2.7]] },
  chamber: { light: [0.78, 1.0, 0.72], mote: 'firefly', props: [['tea', 0, -5.6, 4.6, '臥榻'], ['orchid', -5.6, 0.8, 2.8], ['lingzhi', 5.8, 1.2, 2.5], ['bamboo', -8.0, -7.2, 6.0], ['peach', 7.4, -6.6, 5.4], ['orchid', 5.4, 6.4, 2.6], ['lingzhi', -5.8, 6.8, 2.3]] },
  array_core: { light: [0.46, 0.70, 1.0], mote: 'star', props: [['core', 0, 0, 6.6, '陣樞']], flags: 12 },
  time_tower: { light: [1.0, 0.86, 0.46], mote: 'gold', props: [['sphere', 0, -0.4, 7.2, '法台'], ['censer', -7.2, 6.0, 2.7], ['censer', 7.2, 6.0, 2.7], ['stele', 7.6, -6.8, 4.8], ['stele', -7.6, -6.8, 4.8, null, -1]] },
  puppet_hall: { light: [1.0, 0.62, 0.48], mote: 'dust', props: [['puppets', 0, -3.4, 6.2, '傀儡架'], ['pillar', -7.6, -7.2, 6.6], ['pillar', 7.6, -7.2, 6.6], ['rack', -7.0, 4.8, 4.2], ['dummy', 7.2, 5.0, 4.2]] },
  immortal_spring: { light: [0.52, 0.98, 1.0], mote: 'mist', props: [['spring', 0, -6.0, 5.8, '靈泉'], ['boulder', -8.0, 5.4, 2.6], ['bamboo', 8.2, -5.2, 5.6], ['crystal', -8.2, -4.2, 3.6], ['lingzhi', 7.8, 6.2, 2.0]] },
};
export const MAIN = Object.fromEntries(Object.entries(DECOR).map(([k, v]) => [k, v.props.find((p) => p[4])]));

// 把引擎的房間資料排成立體格局：中心點、四面牆是實牆、門洞還是大門
export function layout(rooms, ghosts = []) {
  const all = [...rooms.map((r) => ({ ...r, ghost: false })), ...ghosts.map((r) => ({ ...r, ghost: true }))], has = new Map(all.map((r) => [r.key, r])), mx = 1, my = all.length ? (Math.min(...rooms.map((r) => r.y)) + 3) / 2 : 1.5;
  const at = (r) => [(r.x - mx) * CELL, (r.y - my) * CELL], out = all.map((r) => {
    const [x, z] = at(r), walls = {}; for (const [d, [dx, dz]] of Object.entries(SIDES)) { const l = LINKS.find((p) => p.includes(r.key) && (() => { const o = has.get(p[0] === r.key ? p[1] : p[0]); return o && !o.ghost && o.x - r.x === dx && o.y - r.y === dz; })()); walls[d] = r.key === 'gate' && d === 's' ? 'gate' : l && !r.ghost ? 'door' : 'solid'; } return { ...r, cx: x, cz: z, walls };
  });
  const by = new Map(out.map((r) => [r.key, r])), links = LINKS.filter(([a, b]) => by.has(a) && by.has(b)).map(([a, b]) => { const A = by.get(a), B = by.get(b); return { a, b, ghost: A.ghost || B.ghost, x: (A.cx + B.cx) / 2, z: (A.cz + B.cz) / 2, turn: A.cx !== B.cx, len: CELL - HALF * 2 }; });
  const solid = out.filter((r) => !r.ghost), lim = (k, f) => f(...solid.map((r) => r[k])); return { rooms: out, by, links, box: { x0: lim('cx', Math.min) - HALF, x1: lim('cx', Math.max) + HALF, z0: lim('cz', Math.min) - HALF, z1: lim('cz', Math.max) + HALF } };
}

// 人站哪裡：同一間房的人排在陳設前方，互不重疊
const STAND = [[-3.6, 5.2], [3.6, 5.2], [-6.9, 2.4], [6.9, 2.4], [0, 7.4], [-4.0, 8.2], [4.0, 8.2], [-8.2, -1.6], [8.2, -1.6]];
export const standAt = (n) => [STAND[n % STAND.length][0] + Math.floor(n / STAND.length) * 0.9, STAND[n % STAND.length][1] - Math.floor(n / STAND.length) * 0.9];

const fmt = (n) => Number(n || 0).toLocaleString('zh-TW'), pct = (x) => `${Math.round((Number(x) || 0) * 100)}%`;
// 某間房能做的事。每一項不是送出既有指令（cmd），就是打開既有分頁（tab）；why 有值時不能按，並說明原因
export function actionsOf(d, key, { tabs = () => true } = {}) {
  const out = [], add = (label, more) => out.push({ label, why: '', ...more }), inside = d.inCave, busy = d.fighting ? '戰鬥中' : '', home = busy || (inside ? '' : '先歸洞'), lack = (cost) => (d.gold < cost ? `還差 ${fmt(cost - d.gold)} 靈石` : ''), next = d.nextTier;
  if ((next?.rooms || []).some((r) => r.key === key)) { add(`擴建為${next.name}（${fmt(next.cost)} 靈石）`, { cmd: 'cave upgrade', confirm: `確定花 ${fmt(next.cost)} 靈石擴建？`, main: true, why: busy || (d.level < next.minLevel ? `需 L${next.minLevel}，目前 L${d.level}` : lack(next.cost)) }); return out; }
  if (key !== d.hereKey) add(inside ? '走過去' : '玉簡直達', { cmd: `cave return ${key}`, walk: true, why: busy, main: true });
  if (key === 'gate') { if (inside || d.inAnyCave) add('出洞', { cmd: 'cave leave', why: busy }); add('散修闖洞演練', { cmd: 'cave raid', why: busy, confirm: '引一名劫修闖入玄關？' }); }
  if (key === 'hall' || key === 'immortal_spring') add(`打坐（+${pct(d.auraBonus)}）`, { cmd: 'dazuo auto', why: home });
  if (key === 'hall' || key === 'time_tower') add('嘗試突破', { cmd: 'breakthrough', why: home, confirm: '現在嘗試突破？' });
  if (key === 'vault') { const n = d.vault.items.length; add(n || d.vault.gold ? `全部領取（${n} 件・${fmt(d.vault.gold)} 靈石）` : '全部領取', { cmd: 'cave claim', why: n || d.vault.gold ? '' : '石庫是空的', main: !!(n || d.vault.gold) }); }
  if (key === 'array_core' || (key === 'gate' && !d.rooms.some((r) => r.key === 'array_core'))) for (const [name, k, level] of [['護洞禁制', 'ward', d.wardLevel], ['護府大陣', 'array', d.arrayLevel]]) add(level >= 10 ? `${name}已圓滿` : `強化${name}（${fmt(d.fortifyCost[k])}）`, { cmd: `cave fortify ${k}`, why: level >= 10 ? '已達十重' : lack(d.fortifyCost[k]) });
  if (key === 'alchemy' && tabs('furnace')) add('開煉寶爐', { tab: 'furnace' });
  if (key === 'chamber' && tabs('partner')) add('道侶與雙修', { tab: 'partner' });
  if ((key === 'puppet_hall' || key === 'yard') && tabs('puppet')) add('傀儡與化身', { tab: 'puppet' });
  return out;
}
export function postings(d, key) { // 可派駐到這間的人
  return [...(d.benchPartners || []).map((x) => ({ label: `道侶・${x.name}`, cmd: `cave guard partner ${x.name} ${key}` })), ...(d.guardChoices?.avatars || []).map((x) => ({ label: `化身・${x.name}${x.slot ? '（隨行中）' : ''}`, cmd: `cave guard avatar ${x.name} ${key}` })), ...(d.guardChoices?.units || []).map((x) => ({ label: `傀儡・${x.name}${x.slot ? '（隨行中）' : ''}`, cmd: `cave guard puppet ${x.name} ${key}` }))];
}
// 還沒開闢洞府的人可以先逛樣品屋：三階各一座，所有操作停用
export function sample(tier) {
  const pack = (t) => Object.entries(ROOMS).filter(([, r]) => t(r.tier)).map(([key, r]) => ({ key, name: r.name, desc: r.desc, x: r.x, y: r.y })), G = [['gate', '護府青銅靈傀'], ['yard', '護府青銅靈傀'], ['puppet_hall', '護府青銅靈傀']].filter(([k]) => ROOMS[k].tier <= tier);
  return { preview: true, established: true, name: `${TIERS[tier]}（樣品）`, realm: { 1: '人界', 2: '靈界', 3: '仙界' }[tier], tier, tierName: TIERS[tier], rooms: pack((t) => t <= tier), nextTier: null, guards: G.map(([roomKey, name], i) => ({ id: `s${i}`, kind: 'default', name, title: '', roomKey, level: [230, 600, 2027][tier - 1], alive: true, fighting: false, backMin: 0 })), hereKey: 'hall', inCave: true, inAnyCave: true, fighting: false, gold: 0, level: 0, vault: { items: ['樣品'], gold: 1 }, wardLevel: tier * 3, arrayLevel: tier * 3, auraBonus: [0.08, 0.14, 0.22][tier - 1], tribulationReduce: [0.10, 0.18, 0.28][tier - 1], fortifyCost: { ward: 0, array: 0 }, whitelist: [], benchPartners: [], guardChoices: null, caves: [] };
}
