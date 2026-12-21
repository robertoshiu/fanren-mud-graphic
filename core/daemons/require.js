// 任務導引：把三界主線／劇情／師門任務／懸賞的「去哪、找誰、怎麼做、前置條件」翻成玩家看得懂的提示。
import { FAMILIES, SECT_TOTAL_SLOTS } from '../sect-registry.js';

export default {
  init(world) {
    this.world = world;
  },

  roomOf(protoId) {
    const id = this.world.d.nav.spawnRoomOf(protoId);
    return id ? this.world.room(id) : null;
  },

  // 師門任務的指定覆命人：新任務由接任師父寫入 s.giver；舊存檔缺 s.giver 時以本門派實際師父補回。
  sectGiverId(p, s) {
    return s?.giver || p?.masterForFamily?.(s?.family) || p?.master || null;
  },

  sectGiver(p, s) {
    const id = this.sectGiverId(p, s);
    return id ? this.world.protos.get(id) : null;
  },

  familyHowTo(p) {
    return `拜師：靈界 22 大勢力分布八大板塊，同一世界最多可同時拜入 ${SECT_TOTAL_SLOTS - 13} 門師門（合計最多 ${SECT_TOTAL_SLOTS} 門）。輸入 sect 或 help family 查各派師父、位置與傳授武功；到師父面前 bai 〈師父〉 入門，ask 師父 about 任務 接師門任務。`;
  },

  // ---------- 物品從哪裡來 ----------
  // 劇情發放者：反查「前面步驟的獎勵由某位 NPC 發放此物」，供 itemSource／collect 提示使用。
  storyItemGiver(itemId) {
    const w = this.world;
    const story = w.d?.story;
    if (!itemId || !story?.lines) return null;
    for (const line of story.lines.values()) {
      const giverStep = line.steps.find((s) => (s.reward?.items || []).includes(itemId) && s.goal?.npc);
      if (!giverStep) continue;
      const npc = w.protos.get(giverStep.goal.npc);
      if (!npc) continue;
      const roomId = w.d.nav?.spawnRoomOf?.(giverStep.goal.npc);
      return { npc, room: roomId ? w.room(roomId) : null, line, giverStep };
    }
    return null;
  },

  itemSource(itemId) {
    const w = this.world;
    const out = [];
    const it = w.protos.get(itemId);
    for (const npc of w.protos.values()) {
      if (npc.kind !== 'npc') continue;
      const ref = (r) => w.resolveId(npc.zone, r);
      const room = this.roomOf(npc.id);
      if (!room) continue;
      if ((npc.drops || []).some((d) => ref(d.item) === itemId)) out.push(`打倒${npc.name}（${room.name}）有機會掉落`);
      if ((npc.carry || []).some((c) => ref(c) === itemId) && !w.d.combat.isProtected(npc)) out.push(`${npc.name}（${room.name}）身上帶著`);
      if ((npc.shop?.sells || []).some((r) => ref(r) === itemId)) out.push(`${room.name}的${npc.name}有賣`);
    }
    for (const room of w.rooms.values()) if ((room.spawns || []).some((s) => s.kind === 'item' && s.id === itemId)) out.push(`「${room.name}」地上撿得到`);
    if (!out.length) {
      const giver = this.storyItemGiver(itemId);
      if (giver) out.push(`由${giver.npc.name}${giver.room ? `（${giver.room.name}）` : ''}交付；若遺失可輸入 ask ${giver.npc.name} about 補發 重新領取`);
    }
    return out.length ? `${it?.name || itemId}：${out.slice(0, 3).join('；')}。` : '';
  },

  killHint(p, targetId) {
    const w = this.world;
    const proto = w.protos.get(targetId);
    if (!proto) return [];
    const out = [];
    const room = this.roomOf(targetId);
    if (room) out.push(`${proto.name}在「${room.name}」（travel ${room.id}）。`);
    const power = w.d.leveling?.levelOf?.(p) ?? w.d.skills.power(p);
    if (proto.level && proto.level > power + 5) out.push(`${proto.name}約 ${proto.level} 級，你目前 ${power} 級——先練功（hunt 看附近適合的對手）或找人組隊（help team）。`);
    return out;
  },

  storyLock(p, line) {
    const S = this.world.d.story;
    const need = (line.requires || []).filter((id) => !p.quests.linesDone?.includes(id)).map((id) => S.lines.get(id)).filter(Boolean);
    return need.map((l) => `要先完成劇情「${l.title}」：${S.startHint(l)}。`);
  },

  // ---------- 一個任務目標的所有條件說明 ----------
  goalHints(p, goal) {
    if (!goal) return [];
    const w = this.world;
    switch (goal.type) {
      case 'kill': return this.killHint(p, goal.target);
      case 'duel':
      case 'survive': {
        const proto = w.protos.get(goal.target);
        const room = this.roomOf(goal.target);
        const out = [];
        if (room) out.push(`${proto?.name || goal.target}在「${room.name}」（travel ${room.id}）。`);
        if (goal.type === 'duel') out.push(`劇情檢定戰：向${proto?.name || '對手'}切磋（fight ${proto?.name || ''} 或 duel ${proto?.name || ''}）；對方會壓制功力到你目前的實力，贏下切磋即推進，不必擊殺真身。`);
        else out.push(`劇情撐招檢定：與${proto?.name || '對手'}交手並撐過 ${Math.max(1, Math.round(Number(goal.rounds) || 3))} 回合（fight ${proto?.name || ''}）；不可落敗或昏迷，撐過即推進，不必擊殺真身。`);
        return out;
      }
      case 'give':
      case 'collect': {
        const out = [];
        const need = goal.count || 1;
        const have = p.inv.filter((o) => o.protoId === goal.item).length;
        if (have < need) { const src = this.itemSource(goal.item); if (src) out.push(src); }
        if (goal.type === 'give' && goal.npc) { const r = this.roomOf(goal.npc); if (r) out.push(`交給${w.protos.get(goal.npc)?.name}（${r.name}）：give 〈物品〉 to 〈人物〉。`); }
        return out;
      }
      case 'ask': {
        const r = this.roomOf(goal.npc);
        return r ? [`${w.protos.get(goal.npc)?.name}在「${r.name}」（travel ${r.id}）。`] : [];
      }
      case 'enter': {
        const r = w.room(goal.room);
        return r ? [`走到「${r.name}」（travel ${r.id}）。`] : [];
      }
      case 'join': return p.sectList?.().length || p.family ? [] : [this.familyHowTo(p)];
      case 'world': return [(w.d.service?.worldHint?.(p) || '三界以傳送陣互通；travel 可前往各地').trim()];
      case 'lines': return ['三界主線請輸入 quest 或 stories 查看；向各章關鍵人物打聽劇情。', (w.d.service?.worldHint?.(p) || '依主線提示前往傳送陣').trim()];
      default: return [];
    }
  },

  bountyHints(p, b) {
    return b ? this.killHint(p, b.target) : [];
  },

  // 師門任務（擊殺／收集／送信）的「去哪裡、找誰、怎麼做」提示；log、sectQuest、ui.quest 共用。
  sectHints(p, s) {
    if (!s) return [];
    const w = this.world;
    const kind = s.kind || 'kill';
    const famName = FAMILIES[s.family]?.name || '本門';
    const giver = this.sectGiver(p, s);
    if (s.n >= s.count) {
      if (!giver) return [`回去向${famName}的師父覆命：ask 師父 about 任務。`];
      const r = this.roomOf(giver.id);
      return [`回去向${giver.name}覆命${r ? `（${r.name}，travel ${r.id}）` : ''}：ask ${giver.name} about 任務。`];
    }
    if (kind === 'deliver') {
      const out = [];
      const npc = w.protos.get(s.target);
      const r = this.roomOf(s.target);
      if (npc && r) out.push(`${npc.name}在「${r.name}」（travel ${r.id}）。`);
      if (npc) out.push(`把${s.name}交給${npc.name}：give ${s.name} to ${npc.name}；送達後再回去向${giver?.name || '師父'}覆命。`);
      return out;
    }
    if (kind === 'collect') {
      const out = this.goalHints(p, { type: 'collect', item: s.item, count: s.count });
      if (s.hintNpc && w.protos.has(s.hintNpc)) out.push(...this.killHint(p, s.hintNpc));
      else if (s.hintRoom) {
        const r = w.room(s.hintRoom);
        if (r) out.push(`到「${r.name}」（travel ${r.id}）找${s.name}。`);
      }
      return out;
    }
    return this.killHint(p, s.target);
  },

  // ---------- 四欄任務導引（位置／等級／指令／前置） ----------
  worldKeyOf(zone) {
    return null;
  },

  roomLocation(p, room) {
    if (!room) return '';
    const w = this.world;
    const world = w.d.ui?.worldOf?.(room.zone) || '三界';
    return `「${room.name}」（${world}）；travel ${room.name}`;
  },

  goalRoomId(p, goal, ctx = {}) {
    const w = this.world;
    const nav = w.d.nav;
    if (ctx.roomId) return ctx.roomId;
    if (ctx.sect) return this.sectRoomId(p, ctx.sect);
    if (ctx.bounty) return nav.spawnRoomOf(ctx.bounty.target);
    if (!goal) return null;
    switch (goal.type) {
      case 'kill': case 'duel': case 'survive':
        return goal.room || nav.spawnRoomOf(goal.target);
      case 'ask': case 'give':
        return goal.room || nav.spawnRoomOf(goal.npc);
      case 'collect':
        return goal.room || nav.spawnRoomOf(goal.item) || nav.dropRoomOf(goal.item);
      case 'enter': return goal.room;
      case 'join': {
        const mid = p.master || p.sectList?.()[0]?.master || null;
        return mid ? nav.spawnRoomOf(mid) : null;
      }
      case 'world': case 'lines':
        return w.d.story?.goalRoom?.(p) || null;
      case 'realm': case 'chapter': case 'trial':
        return w.d.story?.goalRoom?.(p) || null;
      default: return null;
    }
  },

  sectRoomId(p, s) {
    const nav = this.world.d.nav;
    if (!s) return null;
    if (s.n >= s.count) {
      const giverId = this.sectGiverId(p, s);
      return giverId ? nav.spawnRoomOf(giverId) : null;
    }
    if ((s.kind || 'kill') === 'deliver') return nav.spawnRoomOf(s.target);
    if ((s.kind || 'kill') === 'collect') return s.hintRoom || nav.spawnRoomOf(s.hintNpc) || nav.dropRoomOf(s.item);
    return nav.spawnRoomOf(s.target);
  },

  targetLevel(p, goal, ctx = {}) {
    const w = this.world;
    if (ctx.sect) {
      const s = ctx.sect;
      if (s.n >= s.count) return null;
      if ((s.kind || 'kill') === 'collect') return w.protos.get(s.hintNpc)?.level ?? null;
      return w.protos.get(s.target)?.level ?? null;
    }
    if (ctx.bounty) return w.protos.get(ctx.bounty.target)?.level ?? null;
    if (!goal) return null;
    if (['kill', 'duel', 'survive'].includes(goal.type)) return w.protos.get(goal.target)?.level ?? null;
    if (goal.type === 'ask' || goal.type === 'give') return w.protos.get(goal.npc)?.level ?? null;
    return null;
  },

  goalLevelText(p, goal, ctx = {}) {
    const w = this.world;
    const power = w.d.leveling?.levelOf?.(p) ?? w.d.skills.power(p);
    const lvl = this.targetLevel(p, goal, ctx);
    const parts = [];
    if (lvl != null) {
      const gap = lvl - power;
      parts.push(`目標 Lv${lvl}／你目前 Lv${power}${gap > 0 ? `（高 ${gap} 級）` : gap < 0 ? `（低 ${Math.abs(gap)} 級）` : '（相當）'}`);
      if (gap > 15) parts.push('差距較大：先練功或組隊再挑戰');
      else if (gap > 5) parts.push('建議組隊或備足丹藥');
    } else {
      parts.push(`你目前 Lv${power}（此步驟無直接戰鬥目標）`);
    }
    const behind = ctx.behindCombat || ctx.line?.behindCombat || ctx.step?.behindCombat;
    const levels = ctx.levels || ctx.line?.levels || ctx.step?.levels || null;
    if (behind) {
      const nums = String(levels || '').match(/\d+/g)?.map(Number) || [];
      if (nums.length) {
        const hi = nums[nums.length - 1];
        parts.push(`必經敵區建議 Lv${nums[0]}–${hi}`);
        if (hi > power + 15) parts.push('先練功或組隊再穿越');
      } else parts.push('必經敵區（建議先練功或組隊）');
    }
    return parts.join('；');
  },

  sectCommand(p, s) {
    const w = this.world;
    const name = (id) => w.protos.get(id)?.name || id;
    const famName = FAMILIES[s.family]?.name || '本門';
    const giver = this.sectGiver(p, s);
    if (s.n >= s.count) return giver ? `ask ${giver.name} about 任務` : `回${famName}找師父：ask 師父 about 任務`;
    const kind = s.kind || 'kill';
    if (kind === 'deliver') return `give ${s.name} to ${name(s.target)}`;
    if (kind === 'collect') return `collect ${s.name} ×${s.count}（目前 ${s.n || 0}/${s.count}）`;
    return `kill ${name(s.target)}${(s.count || 1) > 1 ? ` ×${s.count}` : ''}`;
  },

  goalCommand(p, goal, ctx = {}) {
    const w = this.world;
    const name = (id) => w.protos.get(id)?.name || id;
    if (ctx.sect) return this.sectCommand(p, ctx.sect);
    if (ctx.bounty) return `kill ${name(ctx.bounty.target)}（懸賞目標）`;
    if (!goal) return '';
    const pureCmd = {
      kill: `kill ${name(goal.target)}${(goal.count || 1) > 1 ? ` ×${goal.count}` : ''}`,
      duel: `duel ${name(goal.target)}（或 fight ${name(goal.target)}）`,
      survive: `fight ${name(goal.target)}（撐過 ${Math.max(1, Math.round(Number(goal.rounds) || 3))} 回合）`,
      ask: `ask ${name(goal.npc)} about ${String(goal.topic || '劇情').split('|')[0]}`,
      give: `give ${name(goal.item)} to ${name(goal.npc)}`,
      enter: `travel ${w.room(goal.room)?.name || goal.room}（enter ${goal.room}）`,
      join: 'bai 〈靈界師父〉（sect 查名單）',
      world: 'travel 〈地標或傳送陣〉',
      lines: 'quest／stories 查看三界主線',
      trial: '突破境界或完成三界主線',
      realm: 'breakthrough（達突破門檻）',
      chapter: 'quest（查看主線進度）',
    };
    if (goal.type === 'collect') {
      const need = goal.count || 1;
      const have = p.inv.filter((o) => o.protoId === goal.item).length;
      return `collect ${name(goal.item)} ×${need}（目前 ${have}/${need}；${this.itemSource(goal.item) || '打倒掉落者或向商店取得'}）`;
    }
    return pureCmd[goal.type] || '';
  },

  goalPrereq(p, goal, ctx = {}) {
    const w = this.world;
    const parts = [];
    if (ctx.line) {
      const unmet = (ctx.line.requires || []).filter((id) => !p.quests.linesDone?.includes(id));
      if (unmet.length) parts.push(`前置：先完成〈${unmet.map((id) => w.d.story?.lines.get(id)?.title || id).join('〉、〈')}〉`);
      else if (ctx.line.requires?.length) parts.push(`前置：已完成〈${ctx.line.requires.map((id) => w.d.story?.lines.get(id)?.title || id).join('〉、〈')}〉`);
    }
    if (ctx.sect) {
      const s = ctx.sect;
      const famName = FAMILIES[s.family]?.name || '本門';
      const contrib = s.family ? (p.sectForFamily?.(s.family)?.contrib ?? p.contrib ?? 0) : (p.contrib ?? 0);
      parts.push(`${famName}師門任務（師門貢獻 ${contrib}）；${s.n >= s.count ? '已達標，回師父處覆命' : '完成後回本門師父覆命'}`);
    }
    if (ctx.bounty) parts.push('三界懸賞：向懸賞發布者接案後前往；可組隊');
    if (goal?.type === 'join') parts.push('尚未拜師；到師門駐地向師父 bai 入門（sect／help family 查名單）');
    if (goal?.type === 'duel') {
      const who = w.protos.get(goal.target)?.name || goal.target;
      parts.push(`切磋檢定：用 duel／fight 與${who}切磋（對方壓制功力），打掉對方半數氣血（50%）取勝即過關，非擊殺真身`);
    }
    if (goal?.type === 'survive') {
      const who = w.protos.get(goal.target)?.name || goal.target;
      parts.push(`切磋檢定：與${who}交手並撐過 ${Math.max(1, Math.round(Number(goal.rounds) || 3))} 回合即過關，非擊殺真身`);
    }
    const target = goal?.target ? w.protos.get(goal.target) : null;
    if (target?.aggressiveWhen) parts.push('此目標平時中立，只在對應劇情區間轉為敵對；先確認劇情進度');
    if (ctx.line?.behindCombat || ctx.step?.behindCombat || ctx.behindCombat) parts.push('此線位於敵區深處（behindCombat）：需先穿越必經敵區，建議先練功或組隊');
    if (goal?.type === 'collect') {
      const need = goal.count || 1;
      const have = p.inv.filter((o) => o.protoId === goal.item).length;
      if (have < need) parts.push(`背包目前 ${have}/${need}；${this.itemSource(goal.item) || '可打倒掉落者或向商店取得'}`);
    }
    if (goal?.type === 'realm') parts.push('境界條件：請輸入 realm 查看當前門檻與突破所需底蘊');
    if (goal?.type === 'chapter') parts.push('依三界主線進度推進');
    return parts.length ? parts.join('；') : '無特殊前置；依步驟執行即可';
  },

  questGuide(p, goal, ctx = {}) {
    const w = this.world;
    const room = w.room(ctx.roomId || this.goalRoomId(p, goal, ctx));
    const location = ctx.location || this.roomLocation(p, room) || '依任務提示前往';
    return {
      location,
      level: this.goalLevelText(p, goal, ctx),
      command: this.goalCommand(p, goal, ctx) || '依任務提示操作',
      prerequisite: this.goalPrereq(p, goal, ctx),
    };
  },

  entryGuide(p, entry) {
    if (!entry || entry.guide) return entry;
    const w = this.world;
    const roomId = w.d.nav.questRoom(p);
    const room = w.room(roomId);
    const location = this.roomLocation(p, room) || '依任務提示前往';
    const power = w.d.leveling?.levelOf?.(p) ?? w.d.skills.power(p);
    const guide = {
      location,
      level: `你目前 Lv${power}；依任務提示推進`,
      command: 'quest（查看進度）；travel quest 自動帶路',
      prerequisite: this.goalPrereq(p, null, {}),
    };
    return { ...entry, guide };
  },

  questTargetRooms(p) {
    const w = this.world;
    const nav = w.d.nav;
    const out = new Set();
    const add = (id) => { if (id && w.room(id)) out.add(id); };
    for (const [line, st] of w.d.story?.active(p) || []) {
      const step = w.d.story.current(line, st);
      if (step) add(this.goalRoomId(p, step.goal, { line, step }));
    }
    for (const s of this.world.d.quest?.sectQuestList?.(p) || []) add(this.sectRoomId(p, s));
    if (p.quests.bounty) add(nav.spawnRoomOf(p.quests.bounty.target));
    return out;
  },

  // 文字版：每條加上「條件」前綴
  text(lines, indent = '  ') {
    return lines.filter(Boolean).map((l) => `${indent}{CYN}▸ ${l}{NOR}\n`).join('');
  },
};
