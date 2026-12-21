// 凡人修仙傳・三界篇 統一純血入口（core/three-realms-index.js）。
// 伺服器版（server/）、單機版（web/local-three-realms.js）與打包單檔共用：
// 註冊人界／靈界／仙界所需的全部引擎、daemon 與指令，掛載三界 32 大板塊，
import { World } from './world.js';
import { Session } from './session.js';
import { threeRealmsContent, THREE_REALMS_ITEMS } from './content/index.js';
import { registerZoneLandmarks } from './content/atlas.js';
import { RENJIE_ZONE_IDS } from './content/renjie-world.js';
import { XIANJIE_ZONE_IDS } from './content/xianjie-world.js';
import skills from './daemons/skills.js';
import combat from './daemons/combat.js';
import life from './daemons/life.js';
import death from './daemons/death.js';
import move from './daemons/move.js';
import login from './daemons/login.js';
import rank from './daemons/rank.js';
import channel from './daemons/channel.js';
import emote from './daemons/emote.js';
import nature from './daemons/nature.js';
import cultivate from './daemons/cultivate.js';
import quest from './daemons/quest.js';
import social from './daemons/social.js';
import nav from './daemons/nav.js';
import team from './daemons/team.js';
import story from './daemons/story.js';
import items from './daemons/items.js';
import guide from './daemons/guide.js';
import ui from './daemons/ui.js';
import service from './daemons/service.js';
import require from './daemons/require.js';
import sim from './daemons/sim.js';
import leveling from './daemons/leveling.js';
import worldmap from './daemons/world-map.js';
import fanren from './daemons/fanren.js';
import renjie from './daemons/renjie.js';
import lingjie from './daemons/lingjie.js';
import xianstory from './daemons/xianstory.js';
import body from './daemons/body.js';
import sect from './daemons/sect.js';
import pet from './daemons/pet.js';
import partner from './daemons/partner.js';
import flame from './daemons/flame.js';
import treasure from './daemons/treasure.js';
import wuchang from './daemons/wuchang.js';
import wuchangauction from './daemons/wuchang-auction.js';
import caveAbode from './daemons/cave-abode.js';
import furnace from './daemons/furnace.js';
import std from './commands/std.js';
import usr from './commands/usr.js';
import skillCmds from './commands/skill.js';
import worldCmds from './commands/world.js';
import navCmds from './commands/nav.js';
import fanrenCmds from './commands/fanren.js';
import levelingCmds from './commands/leveling.js';
import lingjieCmds from './commands/lingjie.js';
import bodyCmds from './commands/body.js';
import sectCmds from './commands/sect.js';
import caveCmds from './commands/cave.js';
import furnaceCmds from './commands/furnace.js';

// 三界起始點（亦為三種開局出身的起點）。
export const THREE_REALMS_START = 'w-renjie-jingzhou/qixuan-outer-court';

export const THREE_REALMS_DAEMONS = Object.freeze({
  skills, combat, life, death, move, login, rank, channel, emote, nature, cultivate, quest, social, nav, team, story,
  items, guide, ui, service, require, sim, leveling, worldmap, fanren, renjie, lingjie, xianstory, body, sect, pet,
  partner, flame, treasure, wuchang, wuchangauction, caveAbode, furnace,
});

export const THREE_REALMS_COMMAND_LISTS = Object.freeze([
  std, usr, skillCmds, worldCmds, navCmds, fanrenCmds, levelingCmds, lingjieCmds, bodyCmds, sectCmds, caveCmds, furnaceCmds,
]);

export function createWorld(opts = {}) {
  const w = new World({ ...opts, pureLingjie: true });
  // 三界純血模式：所有文案、貨幣（靈石／仙元石）與規則都走三界修仙分支。
  w.pureLingjie = true;
  w.threeRealms = true;
  w.state = { claims: {}, top: {}, epoch: Date.now(), lingchao: null };
  if (w.config.lingchaoEveryMin == null) w.config.lingchaoEveryMin = 60;
  if (w.config.lingchaoLastMin == null) w.config.lingchaoLastMin = 10;
  for (const [name, d] of Object.entries(THREE_REALMS_DAEMONS)) w.registerDaemon(name, Object.create(d));
  for (const list of THREE_REALMS_COMMAND_LISTS) w.registerCommands(list);
  const content = opts.content || threeRealmsContent();
  w.load({ ...content, zones: [...(content.zones || [])] });
  for (const [id, proto] of Object.entries(THREE_REALMS_ITEMS)) if (!w.protos.has(id)) w.protos.set(id, { ...proto });
  // 依序掛載三界：靈界（含地淵擴充）→ 人界 9 板塊 → 仙界 15 板塊。
  w.d.lingjie.install();
  w.d.lingjie.installRenjie();
  w.d.lingjie.installXianjie();
  // 三界全房登錄為 travel 地標（travel／path 指令）。
  registerZoneLandmarks(w, ['w-lingjie-mortal', 'w-lingjie-tianyuan', 'w-lingjie-fengyuan-clans', 'w-lingjie-leiming', 'w-lingjie-xuetian', 'w-lingjie-lingzu', 'w-lingjie-wilds', 'w-lingjie-mojie']);
  registerZoneLandmarks(w, [...RENJIE_ZONE_IDS]);
  registerZoneLandmarks(w, [...XIANJIE_ZONE_IDS]);
  if (w.config) {
    w.config.startRoom = THREE_REALMS_START;
    w.config.name = '凡人修仙傳・三界篇';
  }
  try { w.d.sim.spawnAll(); } catch { /* 模擬修士於上述各 install 已生成 */ }
  return w;
}

export async function restoreState(w) {
  const s = await w.storage.loadState();
  if (s) Object.assign(w.state, s);
  if (!w.state.epoch) w.state.epoch = Date.now();
  if (w.state.lingchao?.active === undefined) w.state.lingchao = null;
}

export { World, Session };
