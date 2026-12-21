// 三界天時 daemon：十二時辰、天氣、日夜與靈潮天象（靈潮週期由 config.lingchaoEveryMin／lingchaoLastMin 控制）。
export const SHICHEN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const WEATHERS = [
  { name: '靈氣清朗', day: '天宇澄澈，靈氣如潮，遠山靈脈清晰可見。', night: '夜空明淨，靈氣化作點點螢光在山林間流轉。' },
  { name: '雲海翻湧', day: '大片靈雲在峰巒間翻湧，偶有日光穿雲而下。', night: '靈雲遮蔽星月，夜色中仍能感到充沛水靈氣。' },
  { name: '清風拂靈', day: '和煦靈風掠過原野，帶來靈草與山泉的清香。', night: '夜風微涼，吹得人神識一清。' },
  { name: '靈雨綿綿', day: '天空飄落細密靈雨，滴滴都帶著淡淡靈韻。', night: '靈雨在夜色中無聲潤物，山谷靈氣更盛。' },
  { name: '雷靈激盪', day: '雲層中雷光隱現，天地靈氣被牽引得澎湃激盪。', night: '墨色夜空時有雷靈遊走，照亮山川脈絡。' },
  { name: '靈霧繚繞', day: '一層靈霧籠罩四野，十步之外只餘朦朧人影。', night: '靈霧在月色下翻湧，連靈光都變得朦朧。' },
];

export default {
  init(world) {
    this.world = world;
    this.minutes = 0;
    this.weather = 0;
    this.lastSc = null;
  },

  now() {
    const s = this.world.state;
    const total = Math.floor((Date.now() - (s.epoch || Date.now())) / 60000) + (s.timeOffset || 0);
    const days = Math.floor(total / 12);
    return {
      shichen: total % 12,
      day: (days % 30) + 1,
      month: (Math.floor(days / 30) % 12) + 1,
      year: 1024 + Math.floor(days / 360),
    };
  },

  isNight() {
    const s = this.now().shichen;
    return s <= 2 || s >= 10;
  },

  timeText() {
    const t = this.now();
    return `三界曆 ${t.year} 年 ${t.month} 月 ${t.day} 日，${SHICHEN[t.shichen]}時`;
  },

  describe() {
    const t = this.now();
    const wth = WEATHERS[this.weather] || WEATHERS[0];
    let s = `    {CYN}【${SHICHEN[t.shichen]}時・${wth.name}】${this.isNight() ? wth.night : wth.day}{NOR}`;
    if (this.world.state.lingchao?.active) s += `\n    {HIY}天穹泛起潮汐般的靈光，充沛靈氣自八方湧來——靈潮湧動中！（打坐與淬體效率 +30%）{NOR}`;
    return s;
  },

  outdoorTell(text) {
    for (const p of this.world.players.values()) if (p.room()?.outdoor) p.tell(text + '\n');
  },

  minute() {
    const w = this.world;
    this.minutes++;
    const sc = this.now().shichen;
    if (sc === 3 && this.lastSc !== 3) this.outdoorTell('{HIY}東方的天際泛起魚肚白，新的一天開始了。{NOR}');
    if (sc === 10 && this.lastSc !== 10) this.outdoorTell('{BLU}太陽沉入地平線，夜幕籠罩了大地。{NOR}');
    this.lastSc = sc;
    if (w.rng.chance(0.15)) {
      const next = w.rng.int(WEATHERS.length);
      if (next !== this.weather) {
        this.weather = next;
        this.outdoorTell(`{CYN}天氣起了變化：${WEATHERS[next].day}{NOR}`);
      }
    }
    this.lingchaoTick();
  },

  // ---------- 靈潮湧動 ----------
  lingchaoActive() {
    return !!this.world.state.lingchao?.active;
  },

  lingchaoBonus() {
    return this.lingchaoActive() ? 1.3 : 1;
  },

  lingchaoTick() {
    const w = this.world;
    const every = Number(w.config?.lingchaoEveryMin ?? 60);
    const last = Math.max(1, Number(w.config?.lingchaoLastMin ?? 10));
    const ev = w.state.lingchao;
    if (ev?.active) {
      ev.left = (Number(ev.left) || 0) - 1;
      if (ev.left <= 0) {
        w.state.lingchao = { active: false };
        w.d.channel.system('{HIY}【靈潮】靈潮漸息，天地靈氣緩緩回歸平靜。{NOR}');
      }
      return;
    }
    if (every > 0 && this.minutes % every === 0) this.startLingchao(last);
  },

  startLingchao(minutes = null) {
    const w = this.world;
    const len = Math.max(1, Number(minutes ?? w.config?.lingchaoLastMin ?? 10));
    w.state.lingchao = { active: true, left: len };
    w.d.channel.system(`{HIY}【靈潮】靈潮湧動！天地靈氣暴漲，接下來 ${len} 分鐘全界打坐與淬體效率額外 +30%——把握時機修練！{NOR}`);
  },
};
