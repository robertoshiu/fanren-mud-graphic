// GUIDE_D：三界新手引導。重要時機第一次發生時跳出一句提示（每種只出現一次，set hints off 可關），
// 以及 next 指令的「下一步做什麼」建議、features 三界修練系統總覽、guide 主題查詢與靈氣界橫幅。
import { LINGJIE_HELP_TOPICS, LINGJIE_TOPIC_ALIASES } from '../content/lingjie-help.js';

export const HINTS = {
  firstFight: '戰鬥開始了。打不過就 flee 逃跑，對方蓄力時用 defend 防禦；學了門派武功後可以用 perform 放絕招。網頁版下方會換成戰鬥按鈕。',
  lowHp: '你的氣血不多了！可以 flee 逃跑、exert recover 用內力療傷、或 eat salve 吃金瘡藥。到客棧、宗門客舍或傳送陣旁可以 rest 休息。',
  firstKill: '打倒妖獸了！用 loot 拿走屍體上的東西（set autoloot on 會自動拿）。名字有顏色的裝備帶有特殊屬性，look 可以看數值。',
  hungry: '肚子餓或口渴時會一直掉血。用 eat 吃東西、drink 喝水；溪邊、湖邊、泉畔可以 fill 把水壺裝滿。不知道去哪補給就輸入 supply。',
  pot: '你累積了一些潛能，可以拿來學武功了：到師門駐地向師父 learn 〈武功〉，基本功法也能自行練（help learn）。武功越高，打怪越輕鬆。',
  breakthrough: '你的經驗夠突破境界了！先 dazuo 打坐累積內力，再輸入 breakthrough 破境；瓶頸時可服突破丹（丹方與來源見 realm 指令）。',
  family: '拜師之後，用 skills 〈師父〉 看他能教什麼，learn 學門派武功，再用 enable 激發（例如 enable sword flying-sword）。師門任務用 ask 師父 about 任務 接取。',
  gear: '你拿到了一件帶特殊屬性的裝備！look 它可以看詳細數值。到各板塊坊市的煉器師可以用 enhance 強化。',
  heavy: '你的背包快裝不下了。賣掉用不到的東西（當舖 sell），或到錢莊用 store 寄存。',
  duel: '檢定戰／切磋：對有 spar 的人物可用 duel（或 fight）切磋；劇情 duel 採壓制功力，打掉對方半數氣血即過關，不必擊殺真身。',
  sectContrib: '師門貢獻可用於兌換：本派秘笈 12、信物 8、靈汐晶 6、專屬稱號 30；二階掌門需師門貢獻 20、經驗 5000。輸入 contribute 看用途與兌換，ask 師父 about 任務 接師門任務。',
  features: '【系統總覽】三界修練系統：打坐淬體破境、師門拜師與師門任務、三界主線、法體雙修與本命法寶、傀儡與靈獸、驚蟄十二變、洗靈池、靈潮天象、傳送陣與三界尋路。輸入 features 看總覽；guide 看主題。',
  lingjie_cultivate: '三界修練入門：dazuo 打坐累積內力、breakthrough 破境、realm 看境界；依出身走人界／靈界／仙界主線（quest），不熟的地方輸入 next 看下一步。',
};

export const PURE_THREE_REALMS_FEATURES = Object.freeze([
  { id: 'three-cultivate', name: '打坐・淬體・破境', min: 1, command: 'dazuo／temper／breakthrough／realm', where: '三界任一靈氣充盈處', desc: '打坐累積內力與修為，淬體強化根骨，築基起可開闢洞府（cave）；14 階境界由統一境界表驅動。' },
  { id: 'three-sect', name: '師門拜師與師門任務', min: 1, command: 'bai〈師尊〉／ask 師父 about 任務／contribute', where: '人界宗門／靈界 22 勢力駐地', desc: '每位師尊可傳本門內功、武功與絕招；師門任務累積貢獻可兌換秘笈、信物與稱號。' },
  { id: 'three-story', name: '三界主線與星圖', min: 1, command: 'quest／stories／map atlas／travel', where: '人界九大板塊至仙界十五仙域', desc: '由人界越國起步，經靈界百族疆域，終至仙界天庭；map atlas 看三界星圖，travel 自動經傳送陣尋路。' },
  { id: 'three-fabao', name: '法體雙修與本命法寶', min: 1, command: 'fabao／fabao equip／fabao natal／body', where: '任何地方，戰鬥中自動生效', desc: '法修與體修相輔相成；煉製本命法寶、溫養飛劍，體修共鳴提升氣血與防禦。' },
  { id: 'three-puppet', name: '傀儡・靈獸與驚蟄十二變', min: 1, command: 'deploy／pet／spirit bind／transform', where: '戰鬥與神識海', desc: '以神識操控傀儡與靈獸協戰；收集真靈精血解鎖驚蟄十二變法相。' },
  { id: 'three-wash', name: '雷鳴洗靈池', min: 1, command: 'wash／wash purify／wash awaken', where: '雷鳴大陸・洗靈池', desc: '以雷鳴靈泉洗鍊靈根與法體，可選擇風、雷、冰、暗等方向覺醒。' },
  { id: 'three-lingchao', name: '靈潮湧動天象', min: 1, command: 'look／dazuo／temper', where: '全三界', desc: '每 60 分鐘靈潮湧動 10 分鐘，全界靈氣暴漲，打坐與淬體效率額外提升 30%。' },
  { id: 'three-transport', name: '傳送陣與三界尋路', min: 1, command: 'travel〈地標〉／path〈地標〉／portal', where: '各板塊傳送陣與師門', desc: '三界板塊以傳送陣互通；輸入 travel 看地標、portal 看本房傳送陣，map atlas 看三界星圖。' },
  { id: 'three-cave', name: '修仙洞府與開山立宗', min: 230, command: 'cave／cave build／cave upgrade', where: '人界靈脈點（築基 L230 起）', desc: '於 16×16 洞府格網佈設聚靈陣、靈藥園、丹房、傀儡室與護洞禁制，靈石不足僅休眠凍結。' },
  { id: 'three-furnace', name: '天火煉寶爐', min: 459, command: 'furnace／furnace add／furnace fire', where: '結丹後任一洞府或坊市煉寶爐', desc: '投入法寶胚體、妖獸內丹與自身法力，選異火溫養詞綴；內建淬鍊保底與防爆保護。' },
  { id: 'three-wuchang', name: '無常盟面具與匿名拍賣', min: 2027, command: 'mask／wuchang／auction／barter', where: '仙界各仙域秘市', desc: '取得無常面具切換青／紅級代號，接神念懸賞、參與匿名拍賣與以物易物。' },
]);

export default {
  init(world) {
    this.world = world;
  },
  hints: HINTS,
  HINTS,

  hint(p, key) {
    if (!p?.isPlayer || p.settings?.hints === false) return;
    p.hintsSeen ||= [];
    if (p.hintsSeen.includes(key) || !HINTS[key]) return;
    p.hintsSeen.push(key);
    p.tell(`{HIG}【提示】${HINTS[key]}{NOR}\n`);
  },

  // next 指令：固定三項——① 主線下一步 ② 最適合等級的練功點 ③ 下一個三界修練系統
  next(p) {
    const w = this.world;
    const power = w.d.leveling?.levelOf?.(p) ?? w.d.skills.power(p);
    const tips = [];
    const active = w.d.story?.active?.(p) || [];
    if (active.length) {
      const [line, st] = active[0];
      const step = w.d.story.current(line, st);
      tips.push(`① 主線下一步《${line.title}》${step ? `第 ${st.step + 1}/${line.steps.length} 步：${step.desc}` : ''}（quest 看進度；travel quest 自動帶路）`);
    } else {
      const avail = (w.d.story?.available?.(p, true) || []).find(({ locked }) => !locked);
      if (avail) tips.push(`① 主線下一章《${avail.line.title}》：${w.d.story.startHint(avail.line)}（quest 看總覽）`);
      else tips.push('① 三界主線已走完：可探索各板塊、挑戰真靈與仙界終局（stories 可重看各大主線）。');
    }
    const spots = w.d.service?.huntSpots?.(p, 1) || [];
    const spot = spots[0];
    if (spot) tips.push(`② 練功：Lv${spot.proto.level} ${spot.proto.name}（${spot.room.name}，${spot.dist} 步）；hunt 看更多附近對手，或 dazuo／temper 修練。`);
    else tips.push('② 練功：在所在板塊打坐（dazuo）、淬體（temper）或找妖獸歷練；hunt 看附近對手。');
    const fs = this.featureList(p);
    const feat = fs.find((f) => f.unlocked && !f.seen) || fs.find((f) => f.unlocked) || fs.find((f) => !f.unlocked);
    if (feat) tips.push(`③ 三界修練系統：${feat.name}（${feat.unlocked ? '已解鎖' : `Lv${feat.min}+ 解鎖`}）— ${feat.command}。輸入 features 看全部。`);
    return tips.slice(0, 3);
  },

  featureList(p) {
    const power = this.world.d.leveling?.levelOf?.(p) ?? this.world.d.skills.power(p);
    const seen = p.featuresSeen || [];
    return PURE_THREE_REALMS_FEATURES.map((f) => ({
      ...f, implemented: true, unlocked: power >= f.min,
      seen: seen.includes(f.id),
      status: power >= f.min ? '已解鎖' : '未解鎖',
    }));
  },

  features(p, arg = '') {
    const power = this.world.d.leveling?.levelOf?.(p) ?? this.world.d.skills.power(p);
    const list = this.featureList(p);
    const q = String(arg || '').trim();
    if (q) {
      const low = q.toLowerCase();
      const f = list.find((x) => x.id === low || x.name.toLowerCase().includes(low) || x.name.includes(q));
      if (!f) return `沒有這個系統代號「${q}」。輸入 features 看三界修練系統總覽。\n`;
      p.featuresSeen ||= [];
      if (!p.featuresSeen.includes(f.id)) p.featuresSeen.push(f.id);
      return `{HIC}◆ ${f.name} ◆{NOR}\n狀態：${f.unlocked ? '已解鎖' : `未解鎖（需要 Lv${f.min}，目前 Lv${power}）`}\n入口：${f.command}\n地點：${f.where}\n說明：${f.desc}\n`;
    }
    let o = `{HIC}◎ 三界修練系統總覽（目前 Lv${power}）◎{NOR}\n`;
    for (const f of list) {
      o += `  ${f.seen ? '✔' : '○'} {HIY}${f.name}{NOR}（${f.unlocked ? '已解鎖' : `需 Lv${f.min}`}）\n`;
      o += `      入口：${f.command}｜地點：${f.where}\n      ${f.desc}\n`;
    }
    o += '輸入 features 〈代號〉 看詳情；next 給三個下一步；guide 看三界導引主題。\n';
    return o;
  },

  // 依實力推薦練功地點
  trainingSpot(p, power) {
    const spot = this.world.d.service?.huntSpots?.(p, 1)?.[0];
    return spot ? `以你目前的實力（約 ${power}），適合在「${spot.room.name}」附近的練功點歷練（Lv${spot.proto.level} ${spot.proto.name}）；也可 hunt 查更多對手。` : null;
  },

  // 依等級／地點／狀態觸發一次性提示（每種一次；set hints off 可關）。
  tick(p) {
    if (!p?.isPlayer || p.settings?.hints === false) return [];
    const fired = [];
    const before = p.hintsSeen?.length || 0;
    this.hint(p, 'lingjie_cultivate');
    if ((p.hintsSeen?.length || 0) > before) fired.push('lingjie_cultivate');
    return fired;
  },

  enter(p) {
    return this.tick(p);
  },

  onCommand(p) {
    return this.tick(p);
  },

  // ---------- 三界導引主題、靈氣界橫幅 ----------
  topic(p, arg) {
    const raw = String(arg || '').trim();
    if (!raw) return null;
    const low = raw.toLowerCase();
    const w = this.world;
    const lkey = LINGJIE_TOPIC_ALIASES[raw] || LINGJIE_TOPIC_ALIASES[low] || (LINGJIE_HELP_TOPICS[low] ? low : null);
    if (lkey && LINGJIE_HELP_TOPICS[lkey]) {
      this.checkHints(p);
      return LINGJIE_HELP_TOPICS[lkey] + '\n';
    }
    if (/^(features|功能|系統總覽|feature)$/i.test(low)) return this.features(p);
    if (/^(next|下一步)$/i.test(low)) return this.next(p).join('\n');
    if (/^(realm|境界)$/i.test(low)) return `【三界境界】\n${w.d.leveling?.statusText?.(p) || ''}\n（完整數值：realm；法體雙修：body；破境：breakthrough）\n`;
    if (/^(aura|靈氣|灵气|權限|权限)$/i.test(low)) return '【三界靈氣】\n人界靈氣（mortal_thin）、靈界靈氣（spirit_rich）、仙界仙靈氣（xianjie_immortal）三界靈氣皆可修仙；完整《驚蟄十二變》真靈法相須靈界或仙界方可展開。\n（即時狀態：realm aura；查看境界：realm；法體雙修：body）\n';
    if (/^(deploy|化身|傀儡|操縱實體)$/i.test(low)) return '【三界化身與操縱實體三槽】\ndeploy 看可部署清單；deploy 1|2|3 <單位> 部署、deploy recall <1|2|3|all> 收回、slots 看三槽獨立 HP。五子同心魔、大衍元嬰傀儡、蟹道人各佔一個獨立實體槽。\n';
    if (/^(yuanci|元磁|元磁神光)$/i.test(low)) return w.d.lingjie?.yuanciText?.(p) || '【元磁神光・機緣秘術】須五行靈根、元磁神山或元磁神光玉簡，或本傳天星宮飛昇繼承；輸入 lingjie yuanci 查詢／參悟。\n';
    if (/^(cave|洞府)$/i.test(low)) return '【修仙洞府】\n築基 L230 起可於靈脈點開闢洞府（cave open）；洞府為 16×16 格網：聚靈陣、靈藥園、丹房、傀儡室與護洞禁制。靈石不足時陣法休眠凍結，補充即恢復，絕不毀損建築。輸入 cave 查看洞府。\n';
    if (/^(furnace|天火煉寶爐|煉寶爐)$/i.test(low)) return '【天火煉寶爐】\n結丹 L459 起可開爐（furnace open）；投入法寶胚體、妖獸內丹與自身法力，選定異火（乾藍冰焰、紫羅極火等）溫養詞綴。內建淬鍊保底與防爆保護，絕不無故碎寶。\n';
    if (/^(wuchang|無常盟)$/i.test(low)) return '【無常盟】\n真仙 L2027 起取得無常面具（mask）；切換青／紅級代號、接神念懸賞、參與匿名拍賣（auction）與以物易物（barter）。警戒值（alert）過高會引來天庭或伏擊。\n';
    p?.tell?.('{CYN}（未知主題；三界篇可用：guide realm／aura／features／next／cave／furnace／wuchang，或 guide lingjie／sects／jingzhe／wash／maliang）{NOR}\n');
    return null;
  },

  auraBanner(aura) {
    switch (aura) {
      case 'mortal_thin': return '【凡人修仙人界】靈氣初萌：靈根、掌天瓶、法寶輪盤與化神飛昇盡在其中；完整《驚蟄十二變》須飛昇靈界方能啟用。';
      case 'spirit_rich': return '【靈界靈氣】靈氣充盈：靈根、法寶、傀儡與完整《驚蟄十二變》全面解鎖！';
      case 'xianjie_immortal': return '【仙界仙靈氣】仙靈之氣貫通仙竅：真仙至道祖五階全開，仙元石計價、時間法則流轉！';
      default: return '【靈氣界】' + (aura || '未知') + '：請輸入 realm aura 查看權限。';
    }
  },

  // 進入房間：跨 aura 顯示非一次性橫幅
  onEnterRoom(l, target) {
    if (!l?.isPlayer || !target) return [];
    const w = this.world;
    const aura = w.zones.get(target.zone)?.aura || 'spirit_rich';
    if (l.lastAura !== aura) {
      l.lastAura = aura;
      l.tell?.('{HIC}' + this.auraBanner(aura) + '{NOR}\n');
    }
    return this.checkHints(l);
  },

  // 三界版：一次性提示已由 tick 統一處理。
  checkHints() {
    return [];
  },
};
