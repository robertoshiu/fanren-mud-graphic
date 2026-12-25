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
      return [
        h('div', { class: 'card' },
          h('div', { class: 'row-main' }, h('span', { class: 'name' }, d.targetName || '尚未放入法寶'), h('span', { class: 'tag slot' }, `成功率 ${d.chance}%`)),
          h('p', { class: 'note' }, `每次 ${d.goldCost} 靈石、${d.manaCost} 內力｜保底 ${d.pityCount}／${d.pityLimit}｜靈材 ${d.materials.length}／3${d.materials.length ? `（${d.materials.join('、')}）` : ''}`),
          h('div', { class: 'btns' }, btn('淬煉', 'furnace fire', { class: 'primary', disabled: !d.targetName }), btn('取出', 'furnace take', { disabled: !d.targetName }), h('button', { type: 'button', class: 'mini-btn', onclick: () => client.fill('furnace target ') }, '放入法寶…'), h('button', { type: 'button', class: 'mini-btn', onclick: () => client.fill('furnace add ') }, '加入靈材…'))),
        sec('爐火'),
        h('div', { class: 'inv-tabs' }, d.flames.map((f) => h('button', { type: 'button', class: f.active ? 'on' : '', 'aria-pressed': String(f.active), 'data-fk': `fl:${f.id}`, onclick: () => act(`furnace flame ${f.id}`) }, f.name))),
        sec('可能淬出的詞綴'),
        h('ul', { class: 'list' }, d.previewAffixes.map((a) => h('li', { class: 'card' }, h('div', { class: 'row-main' }, h('span', { class: 'name' }, a.name), h('span', { class: 'lv' }, a.text))))),
      ];
    },
  });
}
