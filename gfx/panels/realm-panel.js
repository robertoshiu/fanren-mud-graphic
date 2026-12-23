// gfx/panels/realm-panel.js — 14 階境界突破、法體雙修、驚蟄十二變血譜與元磁機緣面板。
import { mountPanel } from './_shell.js';
export function createRealmPanel(app) {
  const { el, body } = mountPanel('panel-realm', '境界突破・法體雙修');
  let state = null;
  function render() {
    if (!body) return;
    const s = state || { realmName: '凡人', level: 1, cap: 19, stages: [], forms: [] };
    const pct = Math.max(0, Math.min(100, Math.round(((s.level - (3.14)) / 1) * 0)));
    const stages = (s.stages || []).map((st) => `<span class="tag ${st.index === s.realmIndex ? 'gold' : ''}" title="L${st.min}–L${st.cap}">${st.index + 1}.${st.name}</span>`).join('');
    body.innerHTML = `
      <div class="panel-section"><h4>統一九階・十四階境界表（凡人 → 道祖）</h4>
        <div style="line-height:2">${stages}</div>
        <div>目前：<b class="tag gold">${s.realmName}</b> L${s.level} ／ 鎖頂 L${s.cap}${s.nextRealm ? ` → 下一境：${s.nextRealm}（L${s.next}）` : '（已至道祖極限 L4599）'}</div>
        <div class="bar reson" style="height:12px"><i style="width:${Math.max(2, Math.min(100, Math.round((s.level / Math.max(1, s.cap)) * 100)))}%"></i><span>境界進度 ${s.level}/${s.cap}</span></div>
        <div class="muted">${s.milestone || ''}</div>
        <button class="btn gold" data-cmd="breakthrough">breakthrough 破境</button>
        <button class="btn" data-cmd="realm">realm 境界詳情</button>
        <button class="btn" data-cmd="dazuo">dazuo 打坐</button>
        ${s.tribulationReady ? '<span class="tag red">瓶頸已滿・可渡天劫</span>' : ''}
      </div>
      <div class="panel-section"><h4>法體雙修</h4>
        <div>體修等階：<b class="tag">L${s.bodyLevel || 1}</b>${s.bodyStage ? `・${s.bodyStage}` : ''}　法體共鳴：<b class="tag gold">${s.resonancePct || 0}%</b></div>
        <div class="bar reson"><i style="width:${Math.min(100, s.resonancePct || 0)}%"></i><span>共鳴 ${s.resonancePct || 0}%</span></div>
        <button class="btn" data-cmd="body">body 法體面板</button>
        <button class="btn" data-cmd="temper">temper 淬體</button>
        <button class="btn" data-cmd="body dual">body dual 雙修</button>
      </div>
      <div class="panel-section"><h4>驚蟄十二變・真靈血譜</h4>
        <div>${(s.forms || []).length ? s.forms.map((f) => `<span class="tag gold">${f}</span>`).join('') : '<span class="muted">尚未收集真靈精血（blood list 看血譜；靈界／仙界可展開完整法相）</span>'}</div>
        <button class="btn" data-cmd="transform">transform 展開法相</button>
        <button class="btn" data-cmd="transform off">transform off 收起</button>
        <button class="btn" data-cmd="blood list">blood list 血譜</button>
      </div>
      <div class="panel-section"><h4>元磁神光・機緣</h4>
        <div>${s.yuanciUnlocked ? '<span class="tag gold">已參悟元磁神光</span>' : '<span class="muted">未開啟（須五行靈根、元磁神山或天星宮飛昇繼承）</span>'}</div>
        <button class="btn" data-cmd="lingjie yuanci">lingjie yuanci 查詢</button>
      </div>`;
    body.querySelectorAll('[data-cmd]').forEach((b) => b.addEventListener('click', () => app.sendCommand(b.dataset.cmd)));
  }
  return { el, open() { el?.classList.add('open'); render(); }, close() { el?.classList.remove('open'); }, update(d) { state = d; if (el?.classList.contains('open')) render(); } };
}
export default createRealmPanel;
