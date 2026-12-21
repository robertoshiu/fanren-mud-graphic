// gfx/panels/atlas-panel.js — 三界星圖切換器（人界／靈界／仙界）＋區域板塊清單與尋路。
import { mountPanel } from './_shell.js';
export function createAtlasPanel(app) {
  const { el, body } = mountPanel('panel-atlas', '三界星圖・板塊切換');
  let data = null, plane = 'renjie';
  function render() {
    if (!body) return;
    plane = plane || data?.activePlane || 'renjie';
    const boards = data?.boards?.[plane] || [];
    const curZone = data?.currentZone;
    body.innerHTML = `
      <div class="panel-section">
        <h4>選定位面</h4>
        <button class="btn ${plane === 'renjie' ? 'gold' : ''}" data-plane="renjie">人界（9 板塊・168 房）</button>
        <button class="btn ${plane === 'lingjie' ? 'gold' : ''}" data-plane="lingjie">靈界（8 板塊・205 房）</button>
        <button class="btn ${plane === 'xianjie' ? 'gold' : ''}" data-plane="xianjie">仙界（15 板塊・336 房）</button>
        <div class="muted">目前所在：${data?.currentRoom || '—'}（${data?.currentZone || ''}）｜三界實掛 ${data?.totals?.rooms || 0} 房／${data?.totals?.zones || 0} 板塊</div>
      </div>
      <div class="panel-section"><h4>${plane === 'renjie' ? '人界九大板塊' : plane === 'lingjie' ? '靈界八大板塊' : '仙界十五大板塊'}</h4>
        ${boards.map((b) => `<div class="atlas-board ${b.mounted ? 'mounted' : ''} ${b.zone === curZone ? 'current' : ''}" data-zone="${b.zone}" data-name="${b.name}">
          <span>${b.name}</span><span class="muted">${b.levels || ''}｜${b.rooms || 0} 房${b.mounted ? '' : '（未掛載）'}</span></div>`).join('')}
      </div>
      <div class="panel-section"><h4>本房傳送陣</h4>
        ${(data?.unlockedPortals || []).length ? data.unlockedPortals.map((p) => `<button class="btn cyan" data-travel="${p.name}">傳送至 ${p.name}</button>`).join('') : '<span class="muted">此房沒有傳送陣（各板塊傳送樞紐設有 portal）</span>'}
        <div class="muted">點選板塊可 travel 前往同名地標；或輸入 map renjie／lingjie／xianjie 看文字星圖。</div>
      </div>`;
    body.querySelectorAll('[data-plane]').forEach((b) => b.addEventListener('click', () => { plane = b.dataset.plane; app.sendCommand(`map ${plane}`); render(); }));
    body.querySelectorAll('.atlas-board').forEach((b) => b.addEventListener('click', () => { app.sendCommand(`travel ${b.dataset.name}`); }));
    body.querySelectorAll('[data-travel]').forEach((b) => b.addEventListener('click', () => app.sendCommand(`travel ${b.dataset.travel}`)));
  }
  return { el, open() { el?.classList.add('open'); render(); }, close() { el?.classList.remove('open'); }, update(d) { data = d; if (d?.activePlane) plane = d.activePlane; if (el?.classList.contains('open')) render(); } };
}
export default createAtlasPanel;
