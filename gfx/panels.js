// 圖形版獨有的分頁：煉寶爐。資料由 ext/index.js 的 extraPanels 提供。洞府分頁與文字版共用（web/cave-panel.js）。

export function installPanels(client) {
  const { h, act } = client;
  const btn = (label, cmd, props = {}) => h('button', { type: 'button', class: 'mini-btn', 'data-fk': `x:${cmd}`, onclick: () => act(cmd), ...props }, label);
  const sec = (t) => h('h2', { class: 'sec-title' }, t);

  client.addTab({
    id: 'furnace', label: '煉寶爐',
    render(d) {
      if (!d) return h('p', { class: 'empty' }, '尚未取得煉寶爐資料。');
      if (!d.opened) return h('div', { class: 'card' }, h('p', { class: 'empty' }, '結丹（L459）後可以開爐，為兵器與防具淬煉詞綴；失敗不會損毀。'), btn('開爐', 'furnace open'));
      const aff = d.targetAffixes || [], maxA = d.maxAffixes || 4, gears = d.gearChoices || [], mats = d.matChoices || [];
      return [
        h('div', { class: 'card' },
          h('div', { class: 'row-main' }, h('span', { class: 'name' }, d.targetName || '尚未放入法寶'), h('span', { class: 'tag slot' }, `成功率 ${d.chance}%`)),
          h('p', { class: 'note' }, `詞綴 ${aff.length}／${maxA}｜每次 ${d.goldCost} 靈石、${d.manaCost} 內力｜保底 ${d.pityCount}／${d.pityLimit}｜靈材 ${d.materials.length}／3${d.matBonusPct ? `（+${d.matBonusPct}%）` : ''}${d.materials.length ? `（${d.materials.join('、')}）` : ''}`),
          aff.length ? h('p', { class: 'note' }, aff.map((a) => `${a.name}（${a.text}）`).join('｜')) : null,
          h('div', { class: 'btns' }, btn('淬煉', 'furnace fire', { class: 'primary', disabled: !d.targetName || aff.length >= maxA }), btn('洗去重煉', 'furnace reset', { disabled: !d.targetName || !aff.length }), btn('取出', 'furnace take', { disabled: !d.targetName }))),
        gears.length ? [sec('點選放入法寶'), h('div', { class: 'btns' }, gears.map((g) => btn(`${g.name}（${g.affixes}/${maxA}）`, `furnace target ${g.uid}`)))] : null,
        mats.length ? [sec('點選加入靈材'), h('div', { class: 'btns' }, mats.map((m) => btn(`${m.name}×${m.count}`, `furnace add ${m.name}`)))] : null,
        sec('爐火'),
        h('div', { class: 'inv-tabs' }, d.flames.map((f) => h('button', { type: 'button', class: f.active ? 'on' : '', 'aria-pressed': String(f.active), 'data-fk': `fl:${f.id}`, onclick: () => act(`furnace flame ${f.id}`) }, f.name))),
        sec('可能淬出的詞綴'),
        h('ul', { class: 'list' }, d.previewAffixes.map((a) => h('li', { class: 'card' }, h('div', { class: 'row-main' }, h('span', { class: 'name' }, a.name), h('span', { class: 'lv' }, a.text))))),
      ];
    },
  });
}
