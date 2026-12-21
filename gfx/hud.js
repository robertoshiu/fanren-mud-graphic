// gfx/hud.js — 圖文雙軌 HUD：氣血／精神／法力／法體共鳴條、目標血條、境界徽章、靈潮提示與兩層式招式熱鍵列。
// 兩層式：上層為固定戰鬥按鈕＋分類頁籤（#hotbar-tabs），下層為招式晶片（#hotbar-chips），綁定 1–9 與 F1–F12。
const CMD_TABS = [
  { id: 'battle', label: '戰鬥', cmds: [['look', '察看'], ['kill', '攻擊'], ['fight', '切磋'], ['perform', '絕招'], ['flee', '逃跑'], ['dazuo', '打坐'], ['dodge', '閃避'], ['defend', '防禦'], ['loot', '摸屍']] },
  { id: 'cultivate', label: '修練', cmds: [['realm', '境界'], ['breakthrough', '破境'], ['body', '法體'], ['fabao', '法寶'], ['deploy', '傀儡'], ['pet', '靈獸'], ['transform', '法相'], ['status', '狀態'], ['hunt', '練功']] },
  { id: 'travel', label: '遊歷', cmds: [['map atlas', '三界星圖'], ['travel quest', '任務尋路'], ['travel 旅店', '客棧'], ['supply', '補給'], ['quest', '任務'], ['stories', '劇情'], ['sect', '師門'], ['inv', '背包'], ['skills', '武功']] },
  { id: 'system', label: '洞府', cmds: [['cave', '洞府'], ['furnace', '煉寶爐'], ['mask', '無常盟'], ['shop', '坊市'], ['save', '存檔'], ['features', '系統'], ['next', '下一步'], ['help', '說明'], ['wuchang', '無常盟']] },
];

export function createHud(app) {
  const $ = (id) => (typeof document !== 'undefined' ? document.getElementById(id) : null);
  const el = {
    name: $('v-name'), realm: $('v-realm'), hp: $('v-hp'), hpT: $('v-hp-t'), jing: $('v-jing'), jingT: $('v-jing-t'),
    neili: $('v-neili'), neiliT: $('v-neili-t'), reson: $('v-reson'), resonT: $('v-reson-t'),
    targetCard: $('target-hud'), tName: $('t-name'), tRealm: $('t-realm'), tHp: $('t-hp'), tHpT: $('t-hp-t'),
    badge: $('realm-badge'), lingchao: $('lingchao-chip'), tabs: $('hotbar-tabs'), chips: $('hotbar-chips'),
  };
  let activeTab = 0;
  let dynamicPerforms = [];

  const pct = (v, m) => `${Math.max(0, Math.min(100, Math.round((Number(v) || 0) / Math.max(1, Number(m) || 1) * 100)))}%`;
  const setBar = (bar, txt, v, m, label) => {
    if (bar) bar.style.width = pct(v, m);
    if (txt) txt.textContent = `${label} ${Math.round(Number(v) || 0)}/${Math.round(Number(m) || 0)}`;
  };

  function renderChips() {
    if (!el.chips) return;
    const tab = CMD_TABS[activeTab] || CMD_TABS[0];
    const list = [...dynamicPerforms.slice(0, 6), ...tab.cmds.map(([cmd, label]) => ({ label, cmd }))].slice(0, 12);
    el.chips.innerHTML = '';
    list.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'chip' + (c.disabled ? ' disabled' : '');
      b.innerHTML = `<span class="key">${i + 1 <= 9 ? i + 1 : `F${i - 8}`}</span>${c.label}`;
      b.title = c.cmd || '';
      b.addEventListener('click', () => app.sendCommand(c.cmd));
      el.chips.appendChild(b);
    });
    app._chipList = list;
  }

  function renderTabs() {
    if (!el.tabs) return;
    el.tabs.innerHTML = '';
    CMD_TABS.forEach((t, i) => {
      const b = document.createElement('button');
      b.className = 'hot-tab' + (i === activeTab ? ' active' : '');
      b.textContent = t.label;
      b.addEventListener('click', () => { activeTab = i; renderTabs(); renderChips(); });
      el.tabs.appendChild(b);
    });
  }

  function triggerHotIndex(i) {
    const list = app._chipList || [];
    const c = list[i];
    if (c && c.cmd && !c.disabled) app.sendCommand(c.cmd);
  }

  function installHotkeys() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key >= '1' && e.key <= '9') { triggerHotIndex(Number(e.key) - 1); e.preventDefault(); }
      else if (/^F([1-9]|1[0-2])$/.test(e.key)) { triggerHotIndex(8 + Number(e.key.slice(1)) - 1); e.preventDefault(); }
      else if (e.key === 'Escape') app.closePanels?.();
    });
  }

  return {
    renderTabs, renderChips, installHotkeys, triggerHotIndex,
    setVitals(v) {
      if (!v) return;
      if (el.name) el.name.textContent = v.name || '修士';
      if (el.realm) el.realm.textContent = v.realm || '';
      setBar(el.hp, el.hpT, v.hp, v.maxHp, '氣血');
      setBar(el.jing, el.jingT, v.jing, v.maxJing, '精神');
      setBar(el.neili, el.neiliT, v.neili, v.maxNeili, '法力');
      const reson = v.body?.ratio != null ? Math.round(Number(v.body.ratio) * 100) : Number(v.resonancePct) || 0;
      if (el.reson) el.reson.style.width = `${Math.max(0, Math.min(100, reson))}%`;
      if (el.resonT) el.resonT.textContent = `法體共鳴 ${reson}%${v.body?.stage ? `・${v.body.stage}` : ''}`;
      if (el.lingchao) {
        const lc = v.lingchao || {};
        el.lingchao.textContent = lc.active ? `靈潮湧動中（餘 ${lc.left ?? '?'} 分，效率 +30%）` : '';
        el.lingchao.className = lc.active ? 'active' : '';
      }
      if (v.performs && Array.isArray(v.performs)) {
        dynamicPerforms = v.performs.filter(Boolean).map((p) => ({ label: p.name || p.label || String(p), cmd: p.cmd || `perform ${p.key || p.name || p}` }));
        if (app.mode === 'playing') renderChips();
      }
    },
    setRealm(state) {
      if (!state || !el.badge) return;
      el.badge.textContent = `${state.realmName} L${state.level}（cap L${state.cap}）${state.tribulationReady ? '・可破境' : ''}`;
      el.badge.title = state.milestone || '';
    },
    setTarget(ent) {
      if (!el.targetCard) return;
      if (!ent) { el.targetCard.classList.remove('show'); return; }
      el.targetCard.classList.add('show');
      if (el.tName) el.tName.textContent = ent.name;
      if (el.tRealm) el.tRealm.textContent = `${ent.realm || ''} L${ent.level || ''}`;
      setBar(el.tHp, el.tHpT, ent.hpPct, 100, '');
      if (el.tHpT) el.tHpT.textContent = `${ent.hpPct ?? 100}%`;
    },
    refresh() { renderTabs(); renderChips(); },
  };
}

export { CMD_TABS };
export default createHud;
