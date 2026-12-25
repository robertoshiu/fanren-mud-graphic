// 圖形版獨有的分頁：洞府（引擎定點野外大洞府）、煉寶爐。資料由 ext/index.js 的 extraPanels 提供。
const KIND = { default: '靈傀', partner: '道侶', puppet: '傀儡' };
const pct = (x) => `${Math.round((Number(x) || 0) * 100)}%`;

export function installPanels(client) {
  const { h, act } = client;
  const btn = (label, cmd, props = {}) => h('button', { type: 'button', class: 'mini-btn', 'data-fk': `x:${cmd}`, onclick: () => act(cmd), ...props }, label);
  const sec = (t) => h('h2', { class: 'sec-title' }, t);

  let guardRoom = 'gate'; // 調派守洞的目標房間
  client.addTab({
    id: 'cave', label: '洞府',
    render(d) {
      if (!d) return h('p', { class: 'empty' }, '尚未取得洞府資料。');
      if (!d.established) {
        return h('div', { class: 'card' },
          h('p', { class: 'empty' }, `築基（L${d.openLevel}）後可於野外開闢定點大洞府：隨機從此地的上／下方向掛接秘徑，人界 4 房、靈界 7 房、仙界 10 房。低等外人看不見入口，闖入須破禁制與大陣，護衛見侵入者即主動開戰。`),
          d.canOpenHere
            ? h('div', { class: 'btns' }, btn('於此開闢洞府', 'cave open', { class: 'primary' }))
            : h('p', { class: 'note' }, d.level < d.openLevel ? `你目前 L${d.level}，尚未達築基。` : `此地不能開闢：${d.siteReason || '請到野外尋找靈地'}`),
          h('div', { class: 'btns' }, btn('三界專屬洞府情報', 'cave npcs'), btn('古修遺跡傳聞', 'cave ruins')));
      }
      const roomName = new Map((d.rooms || []).map((r) => [r.key, r.name]));
      if (!roomName.has(guardRoom)) guardRoom = 'gate';
      const vaultEmpty = !d.vault.items.length && !d.vault.gold;
      return [
        h('div', { class: 'card' },
          h('div', { class: 'row-main' }, h('span', { class: 'name' }, `${d.name}・${d.tierName}`), h('span', { class: `tag ${d.inCave ? 'on' : 'slot'}` }, d.inCave ? '身在洞府' : `${d.roomCount} 房`)),
          h('p', { class: 'note' }, `選址：${d.anchorName}（入口：${d.attachDirName}）｜隱匿門檻 L${d.detectLevel}｜禁制第 ${d.wardLevel} 重（${d.wardPower}）｜大陣第 ${d.arrayLevel} 重（${d.arrayPower}）`),
          h('p', { class: 'note' }, `洞內打坐 +${pct(d.auraBonus)}｜洞內渡劫削弱天劫 ${pct(d.tribulationReduce)}｜已斬侵入者 ${d.stats.intrudersSlain || 0}`),
          h('div', { class: 'btns' },
            btn('玉簡歸洞', 'cave return', { class: 'primary', disabled: d.inCave }),
            d.nextTier ? btn(`擴建・${d.nextTier.name}（L${d.nextTier.minLevel}，${d.nextTier.cost} 靈石）`, 'cave upgrade', { disabled: d.level < d.nextTier.minLevel }) : null,
            btn(`強化禁制（${d.fortifyCost.ward}）`, 'cave fortify ward', { disabled: d.wardLevel >= 10 }),
            btn(`強化大陣（${d.fortifyCost.array}）`, 'cave fortify array', { disabled: d.arrayLevel >= 10 }),
            btn('散修闖洞演練', 'cave raid'),
            btn('專屬洞府情報', 'cave npcs'),
            btn('古修遺跡傳聞', 'cave ruins'))),
        sec('洞府倉庫（侵入者戰利品）'),
        h('div', { class: 'card' },
          h('p', { class: 'note' }, vaultEmpty ? '倉庫空空如也；侵入者在洞府內伏誅後，物品與靈石會自動收進這裡。' : `靈石 ${d.vault.gold}｜${d.vault.items.length} 件：${d.vault.items.slice(0, 12).join('、')}${d.vault.items.length > 12 ? '…' : ''}`),
          h('div', { class: 'btns' }, btn('一鍵領取', 'cave claim', { class: 'primary', disabled: vaultEmpty }))),
        sec('駐守護衛'),
        h('ul', { class: 'list' }, (d.guards || []).map((g) => h('li', { class: 'card' },
          h('div', { class: 'row-main' },
            h('span', { class: 'name' }, `【${g.title}】${g.name}`),
            h('span', { class: `tag ${g.alive ? 'on' : 'warn'}` }, g.alive ? `${KIND[g.kind] || ''}・${roomName.get(g.roomKey) || g.roomKey}` : '凝聚中')),
          g.kind !== 'default' ? h('div', { class: 'btns' }, btn('撤回', `cave unguard ${g.name}`)) : null))),
        sec('調派守洞'),
        h('div', { class: 'inv-tabs', role: 'radiogroup', 'aria-label': '駐守房間' }, (d.rooms || []).map((r) => h('button', {
          type: 'button', role: 'radio', 'aria-checked': String(guardRoom === r.key), class: guardRoom === r.key ? 'on' : '', 'data-fk': `room:${r.key}`,
          onclick: () => { guardRoom = r.key; client.requestData('cave'); },
        }, r.name))),
        (d.benchPartners || []).length || (d.deployedPuppets || []).length
          ? h('div', { class: 'btns' },
            ...(d.benchPartners || []).map((pt) => btn(`派駐道侶・${pt.name}`, `cave guard partner ${pt.name} ${guardRoom}`)),
            ...(d.deployedPuppets || []).map((pp) => btn(`派駐傀儡・第 ${pp.slot} 槽 ${pp.name}`, `cave guard puppet ${pp.slot} ${guardRoom}`)))
          : h('p', { class: 'note' }, '後備欄沒有道侶、化身槽也沒有可派駐的傀儡（隨行道侶先 partner bench；傀儡先 deploy）。'),
        sec('賓客名單'),
        h('div', { class: 'card' },
          h('p', { class: 'note' }, d.whitelist.length ? `持玉牌直入、免受禁制大陣與護衛攻擊：${d.whitelist.join('、')}` : '尚無賓客。'),
          h('div', { class: 'btns' },
            h('button', { type: 'button', class: 'mini-btn', onclick: () => client.fill('cave invite ') }, '邀請賓客…'),
            h('button', { type: 'button', class: 'mini-btn', onclick: () => client.fill('cave relocate') }, '遷洞至此（需在野外）…'))),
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
