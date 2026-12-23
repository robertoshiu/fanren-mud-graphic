// gfx/panels/furnace-panel.js — 天火煉寶爐與異火溫養介面（詞綴預覽／保底計數／防爆保護）。
import { mountPanel } from './_shell.js';
export function createFurnacePanel(app) {
  const { el, body } = mountPanel('panel-furnace', '天火煉寶爐・異火溫養');
  let data = null;
  function render() {
    if (!body) return;
    const d = data || { opened: false, flames: [], previewAffixes: [], materials: [] };
    body.innerHTML = `
      <div class="panel-section"><h4>爐況</h4>
        ${d.opened ? `
        <div><span class="tag gold">爐火：${d.flames?.find((f) => f.active)?.name || '凡火'}</span>
          <span class="tag">胚體：${d.targetName || '未選定'}</span><span class="tag">靈材 ${d.materials?.length || 0}/3</span></div>
        <div class="muted">消耗：${d.goldCost} 靈石 ＋ ${d.manaCost} 法力｜成功率 ${d.chance}%｜淬鍊保底 ${d.pityCount}/${d.pityLimit}（保底必成、失敗不碎寶）</div>`
        : '<div class="muted">尚未開爐（結丹 L459 起可 furnace open）。</div>'}
        <button class="btn gold" data-cmd="furnace open">furnace open 開爐</button>
        <button class="btn cyan" data-cmd="furnace fire">furnace fire 溫養詞綴</button>
        <button class="btn" data-cmd="furnace take">furnace take 取出</button>
      </div>
      <div class="panel-section"><h4>已煉化異火（點選切換）</h4>
        ${(d.flames || []).map((f) => `<button class="btn ${f.active ? 'gold' : ''}" data-cmd="furnace flame ${f.id}">${f.name}（tier ${f.tier}）</button>`).join('')}
      </div>
      <div class="panel-section"><h4>可煉詞綴（依異火品階）</h4>
        ${(d.previewAffixes || []).map((a) => `<div class="affix">${a.name}：${a.text}</div>`).join('') || '<span class="muted">開爐後依異火顯示</span>'}
      </div>
      <div class="panel-section"><h4>操作</h4>
        <button class="btn" data-cmd="furnace target">furnace target &lt;物品&gt;</button>
        <button class="btn" data-cmd="furnace add common/lingxi-crystal">投入靈汐晶</button>
        <button class="btn" data-cmd="inv">inv 查看背包</button>
      </div>`;
    body.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => app.sendCommand(b.dataset.cmd)));
  }
  return { el, open() { el?.classList.add('open'); render(); }, close() { el?.classList.remove('open'); }, update(d) { data = d; if (el?.classList.contains('open')) render(); } };
}
export default createFurnacePanel;
