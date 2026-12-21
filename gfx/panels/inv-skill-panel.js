// gfx/panels/inv-skill-panel.js — 紙娃娃裝備槽、靈草／秘笈／法寶分類背包、門派武學與激發（enable）。
import { mountPanel } from './_shell.js';
const SLOTS = [['weapon', '兵器'], ['head', '頭部'], ['body', '道袍'], ['hands', '手部'], ['feet', '足部'], ['waist', '腰帶'], ['neck', '頸飾'], ['finger', '指環'], ['back', '披風']];
export function createInvSkillPanel(app) {
  const { el, body } = mountPanel('panel-invskill', '紙娃娃・背包・武功');
  let ent = null, inv = null, skills = null, sel = null;
  function render() {
    if (!body) return;
    const eq = ent?.equipment || {};
    const items = inv?.items || [];
    const inList = items.map((it) => `<div class="inv-item ${sel === it.name ? 'sel' : ''}" data-name="${it.name}">${it.name}${it.qty > 1 ? ` ×${it.qty}` : ''}${it.equipped ? ` <span class="tag">${it.equipped}</span>` : ''}</div>`).join('') || '<div class="muted">背包為空或尚未同步（輸入 inv 更新）。</div>';
    const sk = (skills?.items || []).map((s) => `<button class="btn ${s.enabled ? 'cyan' : ''}" data-cmd="learn ${s.id}">${s.name} Lv${s.lv || 1}${s.enabled ? '（已激發）' : ''}</button>`).join('') || '<div class="muted">輸入 skills 查看已學武功。</div>';
    body.innerHTML = `
      <div class="panel-section"><h4>紙娃娃裝備槽</h4>
        <div class="slot-grid">${SLOTS.map(([k, label]) => `<div class="slot"><span class="lbl">${label}</span>${eq[k] || '<span class="muted">空</span>'}</div>`).join('')}</div>
        <div class="muted">環繞飛劍 ${ent?.swords ?? 0} 柄｜主戰靈獸 ${ent?.pet || '無'}｜deploy ${(ent?.deploys || []).map((d) => d.name).join('、') || '無'}｜法相 ${ent?.form || '未展開'}</div>
        <button class="btn" data-cmd="equip">equip 裝備列表</button>
      </div>
      <div class="panel-section"><h4>背包（靈草／秘笈／法寶）</h4>
        <div class="inv-list">${inList}</div>
        <div>${sel ? `<button class="btn gold" data-cmd="look ${sel}">look ${sel}</button> <button class="btn cyan" data-cmd="equip ${sel}">equip ${sel}</button> <button class="btn" data-cmd="furnace target ${sel}">投入煉寶爐</button> <button class="btn" data-cmd="sell ${sel}">sell</button>` : '<span class="muted">點選物品後可 look／equip／投入煉寶爐／sell。</span>'}</div>
        <button class="btn" data-cmd="inv">inv 重新整理</button>
      </div>
      <div class="panel-section"><h4>門派武學與激發</h4>
        <div>${sk}</div>
        <button class="btn" data-cmd="skills">skills 重新整理</button>
        <button class="btn" data-cmd="enable">enable 說明</button>
        <button class="btn" data-cmd="perform">perform 絕招列表</button>
        <button class="btn" data-cmd="fabao">fabao 法寶輪盤</button>
      </div>`;
    body.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => app.sendCommand(b.dataset.cmd)));
    body.querySelectorAll('.inv-item').forEach((div) => div.addEventListener('click', () => { sel = div.dataset.name; render(); }));
  }
  return { el, open() { el?.classList.add('open'); render(); }, close() { el?.classList.remove('open'); }, update(d) { if (!d) return; if (d.scene) { const me = (d.scene.entities || []).find((e) => e.isPlayer); if (me) ent = me; } if (d.inv !== undefined) inv = d.inv; if (d.skills !== undefined) skills = d.skills; if (el?.classList.contains('open')) render(); } };
}
export default createInvSkillPanel;
