// 洞府指令（修仙洞府格網編輯器）：cave open [格局]／preset <格局> [yes]／build／remove／plant／harvest／charge／upgrade／guard／settle。
export default [
  {
    name: 'cave', aliases: ['洞府', 'dongfu'],
    usage: 'cave [open [格局]|preset <array|garden|puppet|balanced> [yes]|build <設施> <x> <y>|remove <x> <y>|plant <x> <y>|harvest|charge <靈石>|upgrade|guard|settle]',
    help: '修仙洞府：築基 L230 起可 cave open 開闢（cave open <格局> 開闢並直接套用預設格局）；cave preset <array靈脈聚靈府|garden百草丹廬|puppet大衍傀儡府|balanced四象均衡府> 一鍵套用對稱預設格局（只收變動格位的建造費，拆換既有設施需加 yes）；也可於 16×16 格網 cave build <array聚靈大陣|garden靈藥園|alchemy丹房|puppet傀儡室|ward護洞禁制|path玉磚靈路> <x> <y>。cave plant <x> <y> 種靈草、cave harvest 收成、cave charge <靈石> 補充儲備解除休眠凍結、cave upgrade 晉階、cave guard 招募模擬散修護洞、cave settle 手動結算。',
    fn(me, arg, w) {
      const C = w.d.caveAbode;
      const parts = String(arg || '').trim().split(/\s+/).filter(Boolean);
      const sub = (parts[0] || '').toLowerCase();
      let out;
      if (!sub) out = C.statusText(me);
      else if (sub === 'open' || sub === '開闢') out = C.open(me, parts[1] || null);
      else if (sub === 'preset' || sub === '格局' || sub === '易型' || sub === 'layout') out = C.applyPreset(me, parts[1] || '', /^(yes|y|確認|是)$/i.test(parts[2] || ''));
      else if (sub === 'build' || sub === '建造') out = C.build(me, (parts[1] || '').toLowerCase(), Number(parts[2]), Number(parts[3]));
      else if (sub === 'remove' || sub === '拆除') out = C.remove(me, Number(parts[1]), Number(parts[2]));
      else if (sub === 'plant' || sub === '種植' || sub === '种植') out = C.plant(me, Number(parts[1]), Number(parts[2]));
      else if (sub === 'harvest' || sub === '收成' || sub === '收穫') out = C.harvest(me);
      else if (sub === 'charge' || sub === '儲備' || sub === '充能') out = C.charge(me, Number(parts[1]));
      else if (sub === 'upgrade' || sub === '晉階' || sub === '升级') out = C.upgrade(me);
      else if (sub === 'guard' || sub === '護洞' || sub === '護洞弟子') out = C.guard(me);
      else if (sub === 'settle' || sub === '結算') out = C.settle(me, false) ? null : '尚未到結算時間（每分鐘結算一次，離線最多累積 8 小時）。\n';
      else out = '未知洞府子指令。\n' + C.statusText(me);
      if (out) me.tell(out);
    },
  },
];
