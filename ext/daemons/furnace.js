// 天火煉寶爐 daemon（core/daemons/furnace.js）：整合 flame.js 異火體系，借鑒魔力爐「胚體＋法力＋詞綴」玩法，
// 以異火品階決定詞綴池，內建淬鍊保底計數（10 次必成）與防爆保護：煉寶失敗只損耗靈石與材料，絕不碎寶。
//  - 結丹 L459 起可開爐（open）；於洞府或仙界坊市煉寶爐皆可用。
//  - 投入法寶胚體（兵器／防具／法寶）、妖獸內丹與靈材、自身法力，選定已煉化的異火溫養。
//  - 異火由低至高：凡火（tier1）→ 乾藍冰焰（tier2）→ 五色寒焰（tier3）→ 紫羅極火（tier3）→ 太陽精火（tier4）。

export function worldPulses(world) {
  return Number(world?.pulses || 0);
}

export const FURNACE_MIN_LEVEL = 459;
export const FURNACE_PITY = 10;
export const FURNACE_MATERIALS = Object.freeze(['common/lingxi-crystal', 'common/rare-hide', 'common/fine-hide']);

export const FURNACE_FLAMES = Object.freeze([
  { id: 'mortal', name: '凡火', tier: 1, minLevel: 1, desc: '煉丹鑄器之凡火，溫養溫和。' },
  { id: 'ganlan', name: '乾藍冰焰', tier: 2, minLevel: 459, desc: '乾藍冰晶凝成的至寒異火，溫養法寶可添破魔之威。' },
  { id: 'wuse', name: '五色寒焰', tier: 3, minLevel: 666, desc: '五色流轉的寒焰（五行本源異火），可淬出神識與法體共鳴詞綴。' },
  { id: 'ziluo', name: '紫羅極火', tier: 3, minLevel: 987, desc: '紫羅極焰至陽至烈，溫養法寶可添雷抗與劍陣威力。' },
  { id: 'taiyang', name: '太陽精火', tier: 4, minLevel: 2027, desc: '仙界太陽真火，煉寶詞綴品階最高。' },
]);

// 詞綴池：key 對應 items.js 既有 mods 詞綴鍵（dmgPct／crit／leech／pierce／ac／hp／dodge／ward）。
export const FURNACE_AFFIX_POOL = Object.freeze([
  { key: 'pierce', name: '破魔', minTier: 2, base: 6, text: (v) => `破魔無視護甲 +${v}%` },
  { key: 'dmgPct', name: '神識增幅', minTier: 1, base: 4, text: (v) => `傷害 +${v}%` },
  { key: 'hp', name: '法體共鳴', minTier: 2, base: 40, text: (v) => `氣血 +${v}` },
  { key: 'ward', name: '雷抗', minTier: 2, base: 2, text: (v) => `減傷 +${v}%` },
  { key: 'crit', name: '劍陣威力', minTier: 3, base: 3, text: (v) => `暴擊 +${v}%` },
  { key: 'dodge', name: '靈動', minTier: 1, base: 3, text: (v) => `閃避 +${v}` },
  { key: 'leech', name: '噬靈', minTier: 3, base: 2, text: (v) => `吸血 +${v}%` },
]);

const int = (v, d = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : d; };

export default {
  init(world) {
    this.world = world;
  },

  ensure(p) {
    if (!p || !p.isPlayer) return null;
    if (!p.furnace || typeof p.furnace !== 'object' || Array.isArray(p.furnace)) {
      p.furnace = { opened: false, targetUid: null, activeFlame: 'mortal', materials: [], pity: 0, attempts: 0, successes: 0, lastResult: null };
    }
    const f = p.furnace;
    if (!Array.isArray(f.materials)) f.materials = [];
    if (!Number.isFinite(Number(f.pity))) f.pity = 0;
    if (!FURNACE_FLAMES.some((x) => x.id === f.activeFlame)) f.activeFlame = 'mortal';
    return f;
  },

  levelOf(p) {
    return int(this.world?.d?.leveling?.levelOf?.(p) ?? p?.level ?? 1, 1);
  },

  // 目前可駕馭的異火（依等級與已煉化異火解鎖）。
  flamesFor(p) {
    const L = this.levelOf(p);
    const owned = new Set(Array.isArray(p?.fanren?.flames) ? p.fanren.flames.map(String) : []);
    return FURNACE_FLAMES.filter((fl) => L >= fl.minLevel || (fl.id !== 'mortal' && owned.has(fl.id)));
  },

  flameById(id) {
    return FURNACE_FLAMES.find((fl) => fl.id === id || fl.name === id) || null;
  },

  open(p) {
    const f = this.ensure(p);
    if (f.opened) return `天火煉寶爐已開爐（爐火：${this.flameById(f.activeFlame)?.name || '凡火'}）。\n`;
    if (this.levelOf(p) < FURNACE_MIN_LEVEL) return `{YEL}開爐煉寶需結丹境界（L459）；你目前 L${this.levelOf(p)}。{NOR}\n`;
    f.opened = true;
    f.activeFlame = 'mortal';
    this.push(p);
    return '{HIG}【天火煉寶爐】{NOR}丹火升騰，爐門洞開。投入法寶胚體（furnace target <物品>）、選定異火（furnace flame <id>）、添入靈材（furnace add <靈材>），再輸入 furnace fire 溫養詞綴。\n煉寶失敗只損耗靈石與靈材，絕不碎寶；連續淬鍊 10 次必成一次（保底）。\n';
  },

  targetOf(p) {
    const f = this.ensure(p);
    if (!f.targetUid) return null;
    return (p.inv || []).find((it) => (it.uid === f.targetUid || it.id === f.targetUid)) || null;
  },

  setTarget(p, uidOrWord) {
    const f = this.ensure(p);
    if (!f.opened) return '尚未開爐；先輸入 furnace open。\n';
    const w = this.world;
    const word = String(uidOrWord || '').trim();
    if (!word) return `用法：furnace target <物品名或編號>（目前：${this.targetOf(p)?.name || '未選定'}）。\n`;
    const I = w.d.items;
    const it = (p.inv || []).find((o) => String(o.uid || o.id) === word || o.name === word || o.short?.().includes(word) || (o.ids || []).includes(word));
    if (!it) return `背包裡找不到「${word}」。\n`;
    if (!(I?.isGear?.(it) || it.type === 'treasure' || it.weapon || it.armor)) return `${it.name}不是可投入煉寶爐的法寶胚體（兵器／防具／法寶）。\n`;
    f.targetUid = it.uid || it.id;
    this.push(p);
    return `已將${it.name}置於爐心作為胚體。\n`;
  },

  setFlame(p, idOrName) {
    const f = this.ensure(p);
    if (!f.opened) return '尚未開爐；先輸入 furnace open。\n';
    const fl = this.flameById(String(idOrName || '').trim());
    if (!fl) return `沒有這種異火；已煉化爐火：${this.flamesFor(p).map((x) => `${x.name}(${x.id})`).join('、')}。\n`;
    if (!this.flamesFor(p).some((x) => x.id === fl.id)) return `尚未煉化或駕馭不了${fl.name}（需 L${fl.minLevel}）。\n`;
    f.activeFlame = fl.id;
    this.push(p);
    return `爐火已換為{ORANGE1}${fl.name}{NOR}（tier ${fl.tier}）：${fl.desc}\n`;
  },

  addMaterial(p, word) {
    const f = this.ensure(p);
    if (!f.opened) return '尚未開爐；先輸入 furnace open。\n';
    const word2 = String(word || '').trim();
    const it = (p.inv || []).find((o) => FURNACE_MATERIALS.includes(o.protoId) && (o.name === word2 || o.short?.().includes(word2) || o.protoId.endsWith(word2) || word2 === 'all'));
    if (!it) return `背包裡沒有可投入的靈材（${FURNACE_MATERIALS.map((id) => this.world.protos.get(id)?.name || id).join('、')}）。\n`;
    if (f.materials.length >= 3) return '爐中已投入 3 件靈材，難再容納更多。\n';
    if (word2 === 'all') return '用法：furnace add <靈材名>（一次投入一件）。\n';
    it.moveTo(null);
    f.materials.push(it.protoId);
    this.push(p);
    return `已投入靈材：${it.name}（爐中 ${f.materials.length}/3 件，可提升詞綴品階）。\n`;
  },

  manaCost(p) {
    const f = this.ensure(p);
    const fl = this.flameById(f.activeFlame) || FURNACE_FLAMES[0];
    return 40 + fl.tier * 30 + f.materials.length * 20;
  },

  goldCost(p) {
    const f = this.ensure(p);
    const fl = this.flameById(f.activeFlame) || FURNACE_FLAMES[0];
    return 120 * fl.tier;
  },

  // 本次（保底）保證成功？
  willGuarantee(p) {
    const f = this.ensure(p);
    return f.pity + 1 >= FURNACE_PITY;
  },

  successChance(p) {
    const f = this.ensure(p);
    const fl = this.flameById(f.activeFlame) || FURNACE_FLAMES[0];
    return Math.min(0.95, 0.55 + fl.tier * 0.08 + f.materials.length * 0.05 + (this.willGuarantee(p) ? 1 : 0));
  },

  fire(p) {
    const w = this.world;
    const f = this.ensure(p);
    if (!f.opened) return '尚未開爐；先輸入 furnace open。\n';
    const it = this.targetOf(p);
    if (!it) return '尚未選定法寶胚體；輸入 furnace target <物品>。\n';
    const fl = this.flameById(f.activeFlame) || FURNACE_FLAMES[0];
    const manaCost = this.manaCost(p);
    const goldCost = this.goldCost(p);
    if ((p.neili || 0) < manaCost) return `法力不足：催動${fl.name}需法力 ${manaCost}，你目前 ${p.neili || 0}（先 dazuo 打坐調息）。\n`;
    if ((p.gold || 0) < goldCost) return `靈石不足：煉寶需 ${goldCost} 靈石，你身上 ${p.gold || 0}。\n`;
    p.neili -= manaCost;
    p.gold -= goldCost;
    f.attempts++;
    f.materials = [];
    const guarantee = this.willGuarantee(p);
    const chance = Math.min(1, 0.55 + fl.tier * 0.08 + (guarantee ? 1 : 0));
    const success = guarantee || w.rng.chance(chance);
    if (!success) {
      f.pity++;
      f.lastResult = { ok: false, pity: f.pity, flame: fl.name };
      this.push(p);
      return `{YEL}爐火漸熄，詞綴未成（淬鍊保底 ${f.pity}/${FURNACE_PITY}）。${it.name}安然無損，僅損耗 ${goldCost} 靈石與 ${manaCost} 法力。{NOR}\n`;
    }
    const pool = FURNACE_AFFIX_POOL.filter((a) => fl.tier >= a.minTier);
    const pick = w.rng.pick(pool);
    const value = Math.max(1, Math.round(pick.base * (1 + (fl.tier - 1) * 0.4)));
    it.mods ||= {};
    it.mods[pick.key] = (Number(it.mods[pick.key]) || 0) + value;
    it.furnaceAffixes ||= [];
    it.furnaceAffixes.push({ name: pick.name, key: pick.key, value, flame: fl.name, text: pick.text(value) });
    w.d.items?.rename?.(it);
    f.pity = 0;
    f.successes++;
    f.lastResult = { ok: true, affix: pick.name, value, flame: fl.name };
    this.push(p);
    return `{HIG}【煉寶大成】{NOR}${fl.name}溫養之下，${it.name}添得詞綴 {HIY}${pick.name}{NOR}：${pick.text(value)}。\n（已附詞綴 ${it.furnaceAffixes.length} 條；可再次 furnace fire 繼續淬鍊。）\n`;
  },

  take(p) {
    const f = this.ensure(p);
    const it = this.targetOf(p);
    if (!it) return '爐中沒有法寶胚體。\n';
    const affixes = it.furnaceAffixes || [];
    f.targetUid = null;
    this.push(p);
    return `已自爐中取出${it.name}（詞綴 ${affixes.length} 條：${affixes.map((a) => a.name).join('、') || '無'}）。\n`;
  },

  // 給圖形面板／WS 的狀態快照（furnace_ui 封包）。
  snapshot(p) {
    const f = this.ensure(p);
    const fl = this.flameById(f.activeFlame) || FURNACE_FLAMES[0];
    const it = this.targetOf(p);
    const pool = FURNACE_AFFIX_POOL.filter((a) => fl.tier >= a.minTier);
    return {
      targetUid: f.targetUid,
      targetName: it?.name || null,
      flames: this.flamesFor(p).map((x) => ({ id: x.id, name: x.name, tier: x.tier, active: x.id === fl.id })),
      activeFlame: fl.id,
      materials: f.materials.map((id) => this.world.protos.get(id)?.name || id),
      manaCost: this.manaCost(p),
      goldCost: this.goldCost(p),
      chance: Math.round(Math.min(1, 0.55 + fl.tier * 0.08 + (this.willGuarantee(p) ? 1 : 0)) * 100),
      previewAffixes: pool.map((a) => ({ name: a.name, key: a.key, text: a.text(Math.max(1, Math.round(a.base * (1 + (fl.tier - 1) * 0.4)))) })),
      pityCount: f.pity,
      pityLimit: FURNACE_PITY,
      opened: f.opened,
    };
  },

  push(p) {
    if (p?.session?.data) p.session.data('furnace_ui', this.snapshot(p));
  },

  statusText(p) {
    const s = this.snapshot(p);
    const lines = [];
    if (!s.opened) {
      lines.push(`{HIC}◎ 天火煉寶爐 ◎{NOR}尚未開爐（需結丹 L459，目前 L${this.levelOf(p)}）。輸入 furnace open 開爐。`);
      return lines.join('\n') + '\n';
    }
    lines.push(`{HIC}◎ 天火煉寶爐 ◎{NOR}爐火：${s.flames.find((x) => x.active)?.name || '凡火'}（${s.flames.map((x) => x.name).join('／')}）`);
    lines.push(`  胚體：${s.targetName || '未選定（furnace target <物品>）'}｜靈材：${s.materials.join('、') || '無'}｜加成後成功率 ${s.chance}%`);
    lines.push(`  消耗：${s.goldCost} 靈石 + ${s.manaCost} 法力｜淬鍊保底 ${s.pityCount}/${s.pityLimit}`);
    lines.push(`  可煉詞綴：${s.previewAffixes.map((a) => a.name).join('、')}`);
    lines.push('  指令：furnace flame <id>｜furnace target <物品>｜furnace add <靈材>｜furnace fire｜furnace take');
    return lines.join('\n') + '\n';
  },
};
