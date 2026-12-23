// gfx/panels/companion-panel.js — 靈獸（1 主戰＋2 靈海）、deploy 實體（3 槽）與雙修道侶面板。
import { mountPanel } from './_shell.js';
export function createCompanionPanel(app) {
  const { el, body } = mountPanel('panel-companion', '靈獸・傀儡・道侶');
  let ent = null;
  function render() {
    if (!body) return;
    const deploys = ent?.deploys || [];
    body.innerHTML = `
      <div class="panel-section"><h4>主戰靈獸（1 主戰＋2 靈海）</h4>
        <div>${ent?.pet ? `<span class="tag gold">出戰：${ent.pet}</span>` : '<span class="muted">尚未指派主戰靈獸（pet active <靈獸>）</span>'}</div>
        <button class="btn" data-cmd="pet">pet 靈獸狀態</button>
        <button class="btn" data-cmd="pet active">pet active 出戰</button>
        <button class="btn" data-cmd="spirit">spirit 神識海（2 位）</button>
      </div>
      <div class="panel-section"><h4>deploy 部署實體（3 獨立實體槽）</h4>
        <div class="slot-grid">${[0, 1, 2].map((i) => { const d = deploys[i]; return `<div class="slot"><span class="lbl">槽位 ${i + 1}</span>${d ? `${d.name}<br><span class="muted">HP ${d.hpPct ?? 100}%</span>` : '<span class="muted">空</span>'}</div>`; }).join('')}</div>
        <button class="btn gold" data-cmd="deploy 1">deploy 1</button>
        <button class="btn" data-cmd="deploy 2">deploy 2</button>
        <button class="btn" data-cmd="deploy 3">deploy 3</button>
        <button class="btn" data-cmd="deploy recall all">全部收回</button>
        <button class="btn" data-cmd="slots">slots 槽位 HP</button>
        <div class="muted">五子同心魔／大衍元嬰傀儡／蟹道人各佔一槽；功法施放（perform）與實體部署（deploy）嚴格區分。</div>
      </div>
      <div class="panel-section"><h4>道侶與法體</h4>
        <button class="btn" data-cmd="dualcult">dualcult 雙修名單</button>
        <button class="btn" data-cmd="partner">partner 道侶狀態</button>
        <button class="btn" data-cmd="body">body 法體</button>
      </div>`;
    body.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => app.sendCommand(b.dataset.cmd)));
  }
  return { el, open() { el?.classList.add('open'); render(); }, close() { el?.classList.remove('open'); }, update(scene) { const me = (scene?.entities || []).find((e) => e.isPlayer); if (me) ent = me; if (el?.classList.contains('open')) render(); } };
}
export default createCompanionPanel;
