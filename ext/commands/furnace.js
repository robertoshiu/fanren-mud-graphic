// 天火煉寶爐指令：furnace open／target／flame／add／fire／take。
export default [
  {
    name: 'furnace', aliases: ['煉寶爐', '天火煉寶爐', 'lianbao'],
    usage: 'furnace [open|target <物品>|flame <異火>|add <靈材>|fire|take]',
    help: '天火煉寶爐：結丹 L459 起 furnace open 開爐；furnace target <物品> 投入法寶胚體；furnace flame <mortal|ganlan|wuse|ziluo|taiyang> 選定異火；furnace add <靈材> 添靈材提升詞綴品階；furnace fire 溫養詞綴（失敗不碎寶，10 次保底必成）；furnace take 取出法寶。',
    fn(me, arg, w) {
      const F = w.d.furnace;
      const parts = String(arg || '').trim().split(/\s+/).filter(Boolean);
      const sub = (parts[0] || '').toLowerCase();
      let out;
      if (!sub) out = F.statusText(me);
      else if (sub === 'open' || sub === '開爐') out = F.open(me);
      else if (sub === 'target' || sub === '胚體' || sub === '靶') out = F.setTarget(me, parts.slice(1).join(' '));
      else if (sub === 'flame' || sub === '異火' || sub === '炉火') out = F.setFlame(me, parts[1] || '');
      else if (sub === 'add' || sub === '靈材' || sub === '加料') out = F.addMaterial(me, parts.slice(1).join(' '));
      else if (sub === 'fire' || sub === '煉製' || sub === '温养') out = F.fire(me);
      else if (sub === 'take' || sub === '取出') out = F.take(me);
      else out = '未知煉寶爐子指令。\n' + F.statusText(me);
      if (out) me.tell(out);
    },
  },
];
