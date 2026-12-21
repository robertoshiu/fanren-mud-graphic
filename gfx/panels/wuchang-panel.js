// gfx/panels/wuchang-panel.js — 仙界無常盟：面具切換（青／紅級代號）、神念懸賞、匿名拍賣、以物易物與警戒值條。
import { mountPanel } from './_shell.js';
export function createWuchangPanel(app) {
  const { el, body } = mountPanel('panel-wuchang', '無常盟・面具與秘市');
  let data = null;
  function render() {
    if (!body) return;
    const d = data || { masks: [], points: 0, alert: 0, quests: [], auction: { items: [], myBids: [] }, barterOrders: [] };
    const alert = Math.max(0, Math.min(100, d.alert || 0));
    body.innerHTML = `
      <div class="panel-section"><h4>面具代號（青級／紅級）</h4>
        ${d.hasMask ? `
          <div>${d.masks.map((m) => `<button class="btn ${m.active ? 'gold' : ''}" data-cmd="mask switch ${m.codename}">${m.tier}級・${m.codename}${m.active ? '（佩戴中）' : ''}</button>`).join('')}</div>
          <div>盟內積分 <span class="tag gold">${d.points}</span> ｜目前代號：<b>${d.activeMask ? `${d.activeMask.tier}級・${d.activeMask.codename}` : '未佩戴'}</b></div>
          <div class="muted">天庭警戒值 ${alert}%</div>
          <div class="alert-bar"><i style="width:${alert}%"></i></div>
          ${alert >= 70 ? '<div class="tag red">警戒過高：天庭可能派員追緝或於暗拍後伏擊（mask auction ambush 可反殺）</div>' : ''}`
        : '<div class="muted">尚未取得無常盟面具（真仙 L2027 起可於仙界秘市取得；輸入 mask 查詢）。</div>'}
        <button class="btn" data-cmd="mask">mask 無常盟狀態</button>
        <button class="btn" data-cmd="mask quest">mask quest 神念懸賞</button>
      </div>
      <div class="panel-section"><h4>神念懸賞（青級／紅級）</h4>
        ${(d.quests || []).map((q) => `<div class="affix ${q.accepted ? 'hot' : ''}"><span class="tag ${q.tier === '紅' ? 'red' : ''}">${q.tier}級</span>${q.name}（${q.targetName}）${q.done ? ' <span class="tag gold">已完成</span>' : q.accepted ? ` <span class="tag">進行中</span> <button class="btn" data-cmd="quest">quest 追蹤</button>` : ` <button class="btn cyan" data-cmd="mask accept ${q.id}">接取</button>`}</div>`).join('') || '<span class="muted">目前沒有懸賞（須佩戴面具）</span>'}
      </div>
      <div class="panel-section"><h4>匿名拍賣（每 15 分鐘一輪，即時倒數）</h4>
        <div class="muted">輪次：${d.auction?.cycle || '未開拍'}｜出價中：${(d.auction?.myBids || []).length} 件</div>
        ${(d.auction?.items || []).map((it) => `<div class="affix">${it.name || it.id || it} ${it.current ?? it.price ? `<span class="tag gold">${it.current ?? it.price} 仙元石</span>` : ''} <button class="btn" data-cmd="mask auction bid ${it.lotId || it.id || ''} ${(Number(it.current ?? it.price ?? 100) + 50)}">出價 +50</button> <button class="btn cyan" data-cmd="mask auction buy ${it.id || it.name || ''}">直購</button></div>`).join('') || '<span class="muted">目前沒有上架法寶（mask auction halls 查看六大會場）</span>'}
        <button class="btn" data-cmd="mask auction halls">六大會場</button>
        <button class="btn" data-cmd="mask auction ambush">反伏擊</button>
      </div>
      <div class="panel-section"><h4>以物易物（託管換寶）</h4>
        ${(d.barterOrders || []).map((o) => `<div class="affix">訂單 ${o.id}：${o.side || ''} ${o.offer || ''} → ${o.want || ''} <button class="btn" data-cmd="mask barter list">查看配對</button></div>`).join('') || '<span class="muted">目前沒有掛單（mask barter new <A> for <B>）</span>'}
        <button class="btn" data-cmd="mask barter list">mask barter list</button>
      </div>`;
    body.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => app.sendCommand(b.dataset.cmd)));
  }
  return { el, open() { el?.classList.add('open'); render(); }, close() { el?.classList.remove('open'); }, update(d) { data = d; if (el?.classList.contains('open')) render(); } };
}
export default createWuchangPanel;
