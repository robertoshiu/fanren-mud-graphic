// 圖形版獨有的分頁：洞府、煉寶爐。資料由 ext/index.js 的 extraPanels 提供。
const FAC = { path: ['路', '玉磚靈路'], array: ['聚', '聚靈大陣'], garden: ['藥', '靈藥園'], alchemy: ['丹', '丹房'], puppet: ['傀', '傀儡室'], ward: ['禁', '護洞禁制'] };
const PLANE = { xianjie: '仙界', lingjie: '靈界', renjie: '人界' };

export function installPanels(client) {
  const { h, act } = client;
  const btn = (label, cmd, props = {}) => h('button', { type: 'button', class: 'mini-btn', 'data-fk': `x:${cmd}`, onclick: () => act(cmd), ...props }, label);
  const sec = (t) => h('h2', { class: 'sec-title' }, t);

  let tool = 'array';
  let armed = null; // 會拆換既有設施的格局：第一下只「預備」，第二下才送出 cave preset <key> yes
  client.addTab({
    id: 'cave', label: '洞府',
    render(d) {
      if (!d) return h('p', { class: 'empty' }, '尚未取得洞府資料。');
      const presets = d.presets || [];
      if (!d.unlocked) return h('div', { class: 'card' },
        h('p', { class: 'empty' }, '築基（L230）後選一種預設格局，即可開闢自己的洞府（建造費依格局計算）：'),
        h('ul', { class: 'list' }, presets.map((pr) => h('li', { class: 'card' },
          h('div', { class: 'row-main' }, h('span', { class: 'name' }, pr.name), h('span', { class: 'lv' }, `${pr.cells} 格・約 ${pr.cost} 靈石`)),
          h('p', { class: 'note' }, pr.desc),
          h('div', { class: 'btns' }, btn(`開闢・${pr.name}`, `cave open ${pr.key}`))))),
        h('div', { class: 'btns' }, btn('只開闢空地（自行營建）', 'cave open')));
      const plot = new Map((d.gardenPlots || []).map((p) => [`${p.x},${p.y}`, p]));
      const cells = [];
      for (let y = 0; y < d.gridH; y++) for (let x = 0; x < d.gridW; x++) {
        const c = d.grid[y][x];
        const p = plot.get(`${x},${y}`);
        const label = c ? `${FAC[c][1]}${p?.planted ? `（${['生長中', '百年', '千年', '萬年'][p.stage] || ''}）` : ''}` : `空地，建造${FAC[tool][1]}`;
        const cmd = !c ? `cave build ${tool} ${x} ${y}` : c === 'garden' && !p?.planted ? `cave plant ${x} ${y}` : c === 'garden' ? 'cave harvest' : null;
        cells.push(h('button', { type: 'button', class: `cave-cell ${c || ''}${p?.stage ? ' ripe' : ''}`, title: `(${x},${y}) ${label}`, 'aria-label': `${x},${y} ${label}`, 'data-fk': `cv:${x}:${y}`, onclick: () => (cmd ? act(cmd) : null) }, c ? FAC[c][0] : ''));
      }
      return [
        h('div', { class: 'card' },
          h('div', { class: 'row-main' }, h('span', { class: 'name' }, `${PLANE[d.plane]}洞府・第 ${d.tier} 階`), h('span', { class: `tag ${d.frozen ? 'warn' : 'on'}` }, d.frozen ? '陣法休眠' : '運轉中')),
          h('p', { class: 'note' }, `儲備 ${d.reserve} 靈石｜聚靈 ${d.spiritStoneRate}／分｜維護 ${d.upkeep}／分｜護洞 ${d.raidsWon} 勝 ${d.raidsLost} 負${d.guard ? `｜護洞弟子 ${d.guard.name}` : ''}`),
          h('div', { class: 'btns' }, btn('收成靈草', 'cave harvest'), btn('存入 500 靈石', 'cave charge 500'), btn('晉階', 'cave upgrade'), btn('招護洞弟子', 'cave guard'))),
        sec('預設格局（一鍵套用）'),
        h('div', { class: 'inv-tabs', role: 'radiogroup', 'aria-label': '洞府格局' }, presets.map((pr) => {
          const on = d.preset === pr.key;
          const isArmed = armed === pr.key;
          const label = isArmed ? `確認改為${pr.name}？` : pr.name;
          const tip = `${pr.desc}｜${on ? '目前格局' : `${pr.cost >= 0 ? `花費 ${pr.cost}` : `退回 ${-pr.cost}`} 靈石${pr.removes ? `，拆換 ${pr.removes} 格既有設施` : ''}`}`;
          return h('button', {
            type: 'button', role: 'radio', 'aria-checked': String(on), class: on ? 'on' : isArmed ? 'warn' : '', title: tip, 'aria-label': `${pr.name}：${tip}`, 'data-fk': `preset:${pr.key}`,
            onclick: () => {
              if (on) return;
              if (pr.removes && !isArmed) { armed = pr.key; client.requestData('cave'); return; }
              armed = null;
              act(`cave preset ${pr.key}${pr.removes ? ' yes' : ''}`);
            },
          }, label);
        })),
        h('p', { class: 'note' }, `目前格局：${presets.find((pr) => pr.key === d.preset)?.name || '自訂'}。只對變動的格位收建造費，被換掉的設施退回一半靈石；靈藥園裡的靈草若格位不變會保留。`),
        sec('選擇要建造的設施，再點空地'),
        h('div', { class: 'inv-tabs', role: 'radiogroup', 'aria-label': '設施' }, Object.entries(FAC).map(([k, [, name]]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(tool === k), class: tool === k ? 'on' : '', 'data-fk': `tool:${k}`, onclick: () => { tool = k; client.requestData('cave'); } }, name))),
        h('div', { class: 'cave-grid', style: `--n:${d.gridW}` }, cells),
        h('p', { class: 'note' }, '拆除設施：cave remove 〈x〉 〈y〉，退回一半靈石。'),
      ];
    },
  });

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
