// gfx/panels/cave-panel.js — 修仙洞府 16×16 格網編輯器（聚靈陣／藥園／丹房／傀儡室／護洞禁制／玉磚靈路）。
import { mountPanel } from './_shell.js';
const LABEL = { path: '路', array: '聚', garden: '藥', alchemy: '丹', puppet: '傀', ward: '禁' };
export function createCavePanel(app) {
  const { el, body } = mountPanel('panel-cave', '修仙洞府・格網營建');
  let data = null, sel = 'array', picked = null;
  function render() {
    if (!body) return;
    const d = data || { unlocked: false, gridW: 16, gridH: 16, grid: [], facilities: [], gardenPlots: [], tier: 1, reserve: 0, frozen: false, spiritStoneRate: 0, upkeep: 0 };
    const grid = d.grid?.length ? d.grid : Array.from({ length: 16 }, () => Array(16).fill(null));
    const cells = [];
    for (let y = 0; y < (d.gridH || 16); y++) for (let x = 0; x < (d.gridW || 16); x++) {
      const c = grid[y]?.[x];
      cells.push(`<div class="cave-cell ${c || ''}" data-x="${x}" data-y="${y}" title="(${x},${y})${c ? ` ${LABEL[c] || c}` : ''}">${c ? (LABEL[c] || '') : ''}</div>`);
    }
    body.innerHTML = `
      <div class="panel-section"><h4>洞府狀態</h4>
        ${d.unlocked ? `
        <div><span class="tag gold">${d.plane === 'xianjie' ? '仙界' : d.plane === 'lingjie' ? '靈界' : '人界'}・第 ${d.tier} 階</span>
          <span class="tag">儲備 ${d.reserve} 靈石</span><span class="tag">聚靈 ${d.spiritStoneRate}/分</span><span class="tag">維護 ${d.upkeep}/分</span>
          ${d.frozen ? '<span class="tag red">陣法休眠凍結中</span>' : '<span class="tag">運轉中</span>'}</div>
        <div class="muted">護洞戰績 ${d.raidsWon || 0} 勝 ${d.raidsLost || 0} 負${d.guard ? `｜護洞弟子：${d.guard.name}` : ''}｜靈藥園 ${d.gardenPlots?.filter((p) => p.planted).length || 0} 株種植中</div>`
        : '<div class="muted">尚未開闢：築基 L230 起可於靈脈點開闢（cave open）。</div>'}
        <button class="btn gold" data-cmd="cave open">cave open 開闢</button>
        <button class="btn" data-cmd="cave upgrade">cave upgrade 晉階</button>
        <button class="btn" data-cmd="cave charge 500">cave charge 500 補儲備</button>
        <button class="btn" data-cmd="cave guard">cave guard 護洞弟子</button>
        <button class="btn" data-cmd="cave settle">cave settle 結算</button>
      </div>
      <div class="panel-section"><h4>選擇設施（點選後點格網建造）</h4>
        ${Object.entries(LABEL).map(([k, v]) => `<button class="btn ${sel === k ? 'gold' : ''}" data-type="${k}">${v} ${({ path: '玉磚靈路', array: '聚靈大陣', garden: '靈藥園', alchemy: '丹房', puppet: '傀儡室', ward: '護洞禁制' })[k]}</button>`).join('')}
        <button class="btn" data-cmd="cave harvest">cave harvest 收成</button>
        <button class="btn" data-cmd="cave remove">cave remove</button>
      </div>
      <div class="panel-section"><h4>16×16 洞府格網${picked ? `（已選 (${picked.x},${picked.y})）` : ''}</h4>
        <div class="cave-grid">${cells.join('')}</div>
        <div class="muted">左鍵點空格：以選定設施建造（cave build）；點有設施的格：選取後可種植（靈藥園格）或拆除。</div>
      </div>`;
    body.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => { sel = b.dataset.type; render(); }));
    body.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => app.sendCommand(b.dataset.cmd)));
    body.querySelectorAll('.cave-cell').forEach((c) => c.addEventListener('click', () => {
      const x = Number(c.dataset.x), y = Number(c.dataset.y);
      const type = c.classList.contains('cave-cell') ? [...c.classList].find((k) => LABEL[k]) : null;
      picked = { x, y };
      if (!type) app.sendCommand(`cave build ${sel} ${x} ${y}`);
      else if (type === 'garden') app.sendCommand(`cave plant ${x} ${y}`);
      else app.sendCommand(`cave remove ${x} ${y}`);
      render();
    }));
  }
  return { el, open() { el?.classList.add('open'); render(); }, close() { el?.classList.remove('open'); }, update(d) { data = d; if (el?.classList.contains('open')) render(); } };
}
export default createCavePanel;
