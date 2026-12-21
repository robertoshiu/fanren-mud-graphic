// NAV_D：三界尋路（path）、自動旅行（travel）、回城（recall）、區域表（areas）、傳送陣（portal）。
// 尋路以 BFS 走房間 exits，並把 room.portals（跨板塊傳送陣）視為虛擬邊 "portal:<roomId>"。
import { LANDMARKS, AREAS } from '../content/atlas.js';
import { DIR_NAMES, pad, cnum } from '../text.js';

const RECALL_COOLDOWN = 600; // 秒
const STEP_SECONDS = 1;
const REALM_LABEL = { renjie: '人界', lingjie: '靈界', xianjie: '仙界' };

export default {
  init(world) {
    this.world = world;
  },

  // 位面：依 zone 前綴判定（人界 w-renjie-、靈界 w-lingjie-、仙界 w-xianjie-）。
  planet(roomId) {
    const zone = String(roomId || '').split('/')[0];
    if (zone.startsWith('w-xianjie')) return 'xianjie';
    if (zone.startsWith('w-lingjie')) return 'lingjie';
    if (zone.startsWith('w-renjie')) return 'renjie';
    return 'renjie';
  },

  planetName(planet) {
    return REALM_LABEL[planet] || '三界';
  },

  canEnter(me, room) {
    if (!room || room.zone === 'ghost') return false;
    return true;
  },

  // 廣度優先尋路，回傳方向陣列（傳送陣為 "portal:<to>"）
  findPath(me, fromId, toId, avoid = null) {
    const w = this.world;
    if (fromId === toId) return [];
    const prev = new Map([[fromId, null]]);
    const queue = [fromId];
    while (queue.length && prev.size < 5000) {
      const id = queue.shift();
      const room = w.room(id);
      for (const [dir, to] of Object.entries(room?.exits || {})) {
        if (prev.has(to)) continue;
        const r = w.room(to);
        if (!this.canEnter(me, r)) continue;
        if (avoid && to !== toId && avoid(to)) continue;
        prev.set(to, [id, dir]);
        if (to === toId) return this._rebuild(prev, to);
        queue.push(to);
      }
      // 跨板塊／跨界只走傳送陣
      for (const po of room?.portals || []) {
        const to = po.to;
        if (!to || prev.has(to)) continue;
        const r = w.room(to);
        if (!r || !this.canEnter(me, r)) continue;
        if (avoid && to !== toId && avoid(to)) continue;
        prev.set(to, [id, `portal:${to}`]);
        if (to === toId) return this._rebuild(prev, to);
        queue.push(to);
      }
    }
    return null;
  },

  _rebuild(prev, to) {
    const path = [];
    let cur = to;
    while (prev.get(cur)) {
      const [p, d] = prev.get(cur);
      path.unshift(d);
      cur = p;
    }
    return path;
  },

  spawnRoomOf(protoId) {
    for (const room of this.world.rooms.values()) if (room.spawns.some((s) => s.id === protoId)) return room.id;
    return null;
  },

  // 怪物會掉落這個物品的房間（collect 任務導航用）
  dropRoomOf(itemId) {
    for (const p of this.world.protos.values()) {
      if (p.kind !== 'npc') continue;
      if ((p.drops || []).some((d) => this.world.resolveId(p.zone, d.item) === itemId)) return this.spawnRoomOf(p.id);
    }
    return null;
  },

  questRoom(me) {
    const storyRoom = this.world.d.story?.goalRoom(me);
    if (storyRoom) return storyRoom;
    const sectQuests = this.world.d.quest?.sectQuestList?.(me) || [];
    const s = sectQuests.find((q) => q.n >= q.count) || sectQuests[0];
    if (s) {
      if (s.n >= s.count) {
        // 送信／收集（有記錄 giver）回原師父；舊存檔沒有 giver 才退回目前 family 的師父。
        const giver = s.giver ? this.world.protos.get(s.giver) : null;
        const master = giver?.id || (s.family && me.masterForFamily?.(s.family)) || me.master;
        return master && this.spawnRoomOf(master);
      }
      if (s.kind === 'deliver') return this.spawnRoomOf(s.target);
      if (s.kind === 'collect') {
        return s.hintRoom || this.dropRoomOf(s.item) || (s.hintNpc && this.spawnRoomOf(s.hintNpc)) || this.spawnRoomOf(s.target);
      }
      return this.spawnRoomOf(s.target);
    }
    if (me.quests.bounty) return this.spawnRoomOf(me.quests.bounty.target);
    return null;
  },

  resolve(me, word) {
    const w = this.world;
    word = String(word || '').trim();
    if (!word) return null;
    if (/^(quest|任務)$/i.test(word)) return this.questRoom(me);
    // 補給：最近的休息處、食物、水源、打工處
    const S = w.d.service;
    const kind = /^(旅店|客棧|休息|旅館|rest|inn|sleep)$/i.test(word) ? 'inn'
      : /^(補給|食物|糧食|吃的|food|雜貨)$/i.test(word) ? 'food'
        : /^(水源|水|喝水|water)$/i.test(word) ? 'water'
          : /^(打工|工作|work|job)$/i.test(word) ? 'work' : null;
    if (kind && S) return S.nearest(me, kind)?.room.id || null;
    if (/^(練功|打怪|練級|hunt|train)$/i.test(word) && S) return S.nearestHunt(me);
    if (/^(錢莊|銀行|bank)$/i.test(word) && S) return S.nearest(me, 'bank')?.room.id || null;
    // 圖形介面點擊房間時送房間 id（例如 w-lingjie-tianyuan/tianyuan-south-gate）
    if (/^[a-z0-9-]+\/[a-z0-9-]+$/.test(word)) {
      const r = w.room(word);
      if (r && r.zone !== 'ghost') return r.id;
      const hr = me.room();
      const sectHit = w.d.sect?.resolveRoom?.(word, hr ? this.planet(hr.id) : null);
      return sectHit || null;
    }
    // 地標與房間重名時，優先目前所在的位面，再看是否同一個板塊。
    const here = me.room();
    const herePlanet = here ? this.planet(here.id) : null;
    const lm = [...LANDMARKS].sort((a, b) => Number(this.planet(b[1]) === herePlanet) - Number(this.planet(a[1]) === herePlanet));
    const exact = lm.find(([n]) => n === word);
    if (exact) return exact[1];
    const rooms = [...w.rooms.values()].filter((r) => r.zone !== 'ghost');
    const exactRoom = rooms.filter((r) => r.name === word)
      .sort((a, b) => (Number(this.planet(b.id) === herePlanet) - Number(this.planet(a.id) === herePlanet))
        || ((b.zone === here?.zone) - (a.zone === here?.zone)))[0];
    if (exactRoom) return exactRoom.id;
    // 支援門派名／familyId／師父名（精確匹配優先於部分地標或房名）。
    const sectRoom = w.d.sect?.resolveRoom?.(word, herePlanet);
    if (sectRoom) return sectRoom;
    const part = lm.find(([n]) => n.includes(word) || word.includes(n));
    if (part) return part[1];
    const byName = rooms.filter((r) => r.name.includes(word));
    byName.sort((a, b) => (Number(this.planet(b.id) === herePlanet) - Number(this.planet(a.id) === herePlanet))
      || ((b.zone === here?.zone) - (a.zone === here?.zone)));
    return byName[0]?.id || null;
  },

  compress(dirs) {
    const out = [];
    for (const d of dirs) {
      const last = out[out.length - 1];
      if (last && last.d === d) last.n++;
      else out.push({ d, n: 1 });
    }
    return out.map(({ d, n }) => d.startsWith('portal:')
      ? `傳送至${this.world.room(d.slice(7))?.name || '傳送陣'}${n > 1 ? `×${n}` : ''}`
      : `${n > 1 ? n : ''}${SHORT[d] || d}`).join(' ');
  },

  plan(me, word) {
    const w = this.world;
    const dest = this.resolve(me, word);
    if (!dest || !w.room(dest)) return { error: `找不到「${word}」這個地方。輸入 travel 看地標清單。` };
    const here = me.room();
    const target = dest;
    let note = '';
    if (this.planet(here.id) !== this.planet(dest)) {
      note = `${w.room(dest).name}位於${this.planetName(this.planet(dest))}；路線會自動經傳送陣前往。`;
    }
    if (here.id === target) return { dirs: [], dest, target, note };
    // 先找一條不經過致命危險區域的路；真的繞不開才走原路，並提醒
    const S = w.d.service;
    const deadly = S ? (id) => S.dangerFor(me, id) === 'deadly' : null;
    let dirs = deadly ? this.findPath(me, here.id, target, deadly) : null;
    let danger = [];
    if (!dirs) {
      dirs = this.findPath(me, here.id, target);
      if (dirs && S) danger = S.deadlyOnPath(me, here.id, dirs);
    }
    if (dirs && !danger.length && S?.dangerFor(me, target) === 'deadly') danger = [target];
    if (!dirs) return { error: '找不到能走過去的路（可先傳送到其他板塊傳送樞紐）。' };
    return { dirs, dest, target, note, danger };
  },

  path(me, word) {
    if (!word) return this.listLandmarks(me);
    const r = this.plan(me, word);
    if (r.error) return me.tell(r.error + '\n');
    const room = this.world.room(r.target);
    if (!r.dirs.length) return me.tell(`你已經在${room.name}了。${r.note ? r.note + '\n' : '\n'}`);
    me.tell(`往{HIC}${room.name}{NOR}的路（${r.dirs.length} 步）：{HIY}${this.compress(r.dirs)}{NOR}\n${r.note ? r.note + '\n' : ''}輸入 travel ${word} 可以自動走過去。\n`);
  },

  travel(me, word) {
    const w = this.world;
    if (!word) return this.listLandmarks(me);
    if (me.isFighting()) return me.tell('戰鬥中沒辦法趕路。\n');
    if (me.ghost) return me.tell('你的魂魄只能沿著迴廊往前走。\n');
    const r = this.plan(me, word);
    if (r.error) return me.tell(r.error + '\n');
    const room = w.room(r.target);
    if (!r.dirs.length) return me.tell(`你已經在${room.name}了。${r.note || ''}\n`);
    // 非經過危險區域不可：先提醒，一分鐘內再輸入一次才出發
    if (r.danger?.length) {
      const ack = me.travelAck;
      if (!(ack && ack.target === r.target && ack.until > w.pulses)) {
        me.travelAck = { target: r.target, until: w.pulses + 240 };
        const S = w.d.service;
        const names = [...new Set(r.danger.map((id) => w.room(id)?.name))].slice(0, 4);
        const worst = Math.max(...r.danger.map((id) => S.dangerOf(id)));
        return me.tell(`{HIR}⚠ 這條路繞不開危險區域：${names.join('、')}（會主動攻擊的敵人約 ${worst} 級，你的實力約 ${w.d.skills.power(me)}）。真的要走，一分鐘內再輸入一次同樣的 travel。{NOR}\n`);
      }
      me.travelAck = null;
    }
    const token = { confirmed: !!r.danger?.length };
    me.travelling = token;
    me.tell(`{HIC}你動身前往${room.name}（${r.dirs.length} 步，輸入 stop 停下）。{NOR}${r.note ? `\n${r.note}` : ''}\n`);
    let i = 0;
    const step = () => {
      if (me.travelling !== token || !me.env) return;
      if (me.isFighting() || me.unconscious > 0 || me.ghost) {
        me.travelling = null;
        return me.tell('{YEL}旅程被打斷了。{NOR}\n');
      }
      if (me.busy > 0) return w.callOut(step, STEP_SECONDS);
      const dir = r.dirs[i++];
      const before = me.room();
      if (dir.startsWith('portal:')) {
        const target = w.room(dir.slice(7));
        if (!target) { me.travelling = null; return me.tell('{YEL}傳送陣忽然黯淡，旅程中斷了。{NOR}\n'); }
        me.tell(`{HIC}${target.name}的傳送陣嗡然亮起，靈光一閃，你已踏上陣台。{NOR}\n`);
        w.d.move.teleport(me, target, `${me.name}步入傳送陣，靈光一閃消失在虛空。\n`, `虛空靈光一閃，${me.name}自傳送陣走出。\n`);
      } else w.d.move.go(me, dir);
      if (me.room() === before) {
        me.travelling = null;
        return me.tell('{YEL}前面的路走不通，旅程中斷了。{NOR}\n');
      }
      if (i >= r.dirs.length) {
        me.travelling = null;
        me.tell(`{HIG}你抵達了${me.room().name}。{NOR}\n`);
        return;
      }
      w.callOut(step, STEP_SECONDS);
    };
    w.callOut(step, STEP_SECONDS);
  },

  stop(me) {
    if (!me.travelling) return me.tell('你沒有在趕路。\n');
    me.travelling = null;
    me.tell('你停下了腳步。\n');
  },

  listLandmarks(me) {
    const w = this.world;
    const here = this.planet(me.room().id);
    const all = LANDMARKS.filter(([n, id, opt]) => !opt?.alias && w.room(id));
    const local = all.filter(([, id]) => this.planet(id) === here).map(([n]) => n);
    let o = `{HIC}${this.planetName(here)}的地標{NOR}（travel 〈地標〉 自動前往，path 〈地標〉 只看路線）：\n`;
    for (let i = 0; i < local.length; i += 6) o += '  ' + local.slice(i, i + 6).map((n) => pad(n, 12)).join('') + '\n';
    o += `  （三界共 ${all.length} 處地標，跨位面請直接輸入 travel 〈地名〉 或 map atlas 查星圖。）\n`;
    o += '也可以輸入房間的名字，或 travel quest 前往目前任務的地點。\n';
    me.tell(o);
  },

  areas(me) {
    const w = this.world;
    let o = '{HIC}◎ 三界區域一覽 ◎{NOR}（人界九大板塊／靈界八大板塊／仙界十五大板塊，板塊與跨界以傳送陣互通）\n';
    for (const realm of ['renjie', 'lingjie', 'xianjie']) {
      const zones = [...w.zones.values()].filter((z) => this.planet(z.id) === realm);
      if (!zones.length) continue;
      o += `{HIM}【${REALM_LABEL[realm]}】${zones.length} 大板塊${zones.reduce((n, z) => n + z.rooms.length, 0)} 房{NOR}\n`;
      for (const z of zones) {
        const area = AREAS.find((a) => a.zone === z.id);
        o += `  ${pad(z.name, 26)}${pad(`${z.rooms.length} 間`, 8)}${area?.levels || ''}\n`;
      }
    }
    me.tell(o + `目前你的實力約 ${w.d.skills.power(me)}。\n`);
  },

  recall(me) {
    const w = this.world;
    if (me.isFighting()) return me.tell('戰鬥中無法回城！\n');
    if (me.ghost) return me.tell('你的魂魄只能沿著迴廊往前走。\n');
    const wait = Math.ceil(((me.lastRecall ?? -Infinity) + RECALL_COOLDOWN * 4 - w.pulses) / 4);
    if (wait > 0) return me.tell(`回城玉符還在溫養，還要 ${Math.ceil(wait / 60)} 分鐘。\n`);
    const room = w.room(me.recall) || w.room('w-renjie-jingzhou/qixuan-outer-court') || w.room('w-lingjie-tianyuan/feisheng-platform');
    if (!room) return me.tell('回城座標已失，暫時無法回城。\n');
    me.lastRecall = w.pulses;
    me.travelling = null;
    me.tell('{HIC}你捏碎一枚回城玉符，周圍的景物化作流光……{NOR}\n');
    w.d.move.teleport(me, room, `${me.name}捏碎一枚回城玉符，化作一道流光消失了。\n`, `一道流光落下，${me.name}出現在這裡。\n`);
  },

  portal(me, arg) {
    const w = this.world;
    if (w.d.lingjie?.portalCommand) return w.d.lingjie.portalCommand(me, arg);
    return me.tell('此處沒有傳送陣。\n');
  },
};

const SHORT = { north: 'n', south: 's', east: 'e', west: 'w', up: 'u', down: 'd', northeast: 'ne', northwest: 'nw', southeast: 'se', southwest: 'sw', enter: 'enter', out: 'out' };

export { DIR_NAMES, cnum };
