// 法寶閣與三界星圖：兩個分頁加上各自的檢視視窗。WebGL 只在視窗開著時存在，關閉即釋放。
import { clamp, el } from './util.js';
import { icon } from './icons.js';
import { createGL } from './gl/core.js';
import { treasureView } from './gl/treasures.js';
import { atlasView } from './gl/atlas.js';

const PLANE = { renjie: '人界', lingjie: '靈界', xianjie: '仙界' };

// 星圖標籤用短地名：大區名在前的取後段，只留第一個地點；完整名稱顯示在資訊卡
export function shortName(b) {
  const parts = String(b.short || b.name).split('・');
  const s = /^(天南|大晉|亂星海|風元(大陸)?)$/.test(parts[0]) && parts[1] ? parts[1] : parts[0];
  return s.replace(/(與|＆|、|（).*$/, '') || s;
}

// 可拖曳旋轉的檢視窗。make(G) 回傳 { draw(t, dt, view) }；沒有 WebGL 時 onFail 顯示替代內容
function viewer({ cls, title, settings, make, onFail, onFrame, view }) {
  const stage = el('div', { class: 'view-stage' });
  const close = el('button', { type: 'button', class: 'view-close', 'aria-label': '關閉' }, '✕');
  const dlg = el('dialog', { class: `gfx-view ${cls}`, 'aria-label': title }, el('div', { class: 'view-head' }, el('h2', {}, title), close), stage);
  document.body.append(dlg);
  let G = null, scene = null, raf = 0, last = 0, t = 0;
  const canvas = el('canvas', { class: 'view-canvas', tabindex: '0', role: 'img', 'aria-label': `${title}，可用方向鍵旋轉、加減鍵縮放` });
  const quit = () => { cancelAnimationFrame(raf); ro.disconnect(); G?.dispose(); G = null; dlg.remove(); };
  dlg.addEventListener('close', quit);
  close.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  const size = () => { const d = Math.min(settings.level === 'rich' ? 2 : 1.25, window.devicePixelRatio || 1); canvas.width = Math.max(2, Math.round(stage.clientWidth * d)); canvas.height = Math.max(2, Math.round(stage.clientHeight * d)); };
  const ro = new ResizeObserver(() => { if (G) size(); });
  dlg.showModal();
  try {
    stage.prepend(canvas);
    size();
    G = createGL(canvas);
    scene = make(G);
    const frame = (ts) => {
      if (!G) return;
      if (G.lost) { fail(); return; }
      const dt = Math.min(0.1, (ts - (last || ts)) / 1000);
      last = ts;
      if (!settings.still) t += dt;
      if (!settings.still && !drag && ts - touched > 2500 && view.spin) view.yaw += dt * view.spin;
      scene.draw(t, dt, view);
      onFrame?.(G, scene, stage);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  } catch (e) { console.warn('[gfx] 無法使用 3D 檢視：', e?.message || e); fail(); }
  function fail() { cancelAnimationFrame(raf); try { G?.dispose(); } catch { /* 環境已遺失 */ } G = null; canvas.remove(); stage.classList.add('flat'); onFail(stage); }
  ro.observe(stage);

  // 拖曳旋轉、滾輪與雙指縮放、鍵盤
  let drag = null, touched = -1e9, pinch = 0;
  const pts = new Map();
  const zoom = (k) => { view.zoom = clamp(view.zoom * k, view.zoomMin ?? 0.6, view.zoomMax ?? 2.2); touched = performance.now(); };
  canvas.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); drag = [e.clientX, e.clientY]; pinch = 0; });
  canvas.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    touched = performance.now();
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch); pinch = d; return; }
    view.yaw -= (e.clientX - drag[0]) * 0.008; view.pitch = clamp(view.pitch + (e.clientY - drag[1]) * 0.006, view.pitchMin ?? -1.2, view.pitchMax ?? 1.35);
    drag = [e.clientX, e.clientY];
  });
  const up = (e) => { pts.delete(e.pointerId); pinch = 0; drag = pts.size ? [...pts.values()][0] : null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : 0.91); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: [0.14, 0], ArrowRight: [-0.14, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (k) { view.yaw += k[0]; view.pitch = clamp(view.pitch + k[1], view.pitchMin ?? -1.2, view.pitchMax ?? 1.35); } else if (e.key === '+' || e.key === '=') zoom(1.12); else if (e.key === '-') zoom(0.89); else return;
    touched = performance.now();
    e.preventDefault();
  });
  return { dlg, stage, get gl() { return G; }, get scene() { return scene; } };
}

// 線上版可以接手法寶檢視（原畫立體版）：回傳 true 表示已處理
let deluxe = null;
export const setTreasureView = (fn) => { deluxe = fn; };
export function installShowcase(client, settings) {
  const { h, act } = client;
  const api = { view: null };

  function openTreasure(it) {
    if (deluxe?.(it)) return;
    api.view = viewer({
      cls: 'treasure', title: it.name, settings, view: { yaw: 0.5, pitch: 0.2, zoom: 1, spin: 0.45, zoomMin: 0.7 },
      make: (G) => treasureView(G, it.id),
      onFail: (stage) => stage.append(el('div', { class: 'view-icon' }, icon('fabao'))),
    });
    api.view.dlg.append(el('p', { class: 'view-desc' }, it.desc || '一件來歷不凡的法寶。'), el('p', { class: 'view-hint' }, '拖曳旋轉，滾輪或雙指縮放；鍵盤可用方向鍵與 ＋ －。'));
  }

  client.addTab({
    id: 'gallery', label: '法寶閣',
    render(d) {
      if (!d) return h('p', { class: 'empty' }, '尚未取得法寶閣資料。');
      const n = d.items.filter((x) => x.owned).length;
      return [
        h('p', { class: 'note' }, `二十四件標誌法寶，已得 ${n} 件。得到後可以取出細看。`),
        h('div', { class: 'gallery' }, d.items.map((it) => h('button', {
          type: 'button', class: `card relic${it.owned ? '' : ' locked'}`, 'data-fk': `relic:${it.id}`, onclick: () => (it.owned ? openTreasure(it) : act(`intel ${it.name}`)),
          'aria-label': `${it.name}，${it.owned ? '細看' : '尚未取得，查來源'}`,
        }, icon(it.owned ? 'fabao' : 'misc'), h('span', { class: 'name' }, it.name), h('span', { class: 'lv' }, it.owned ? '細看' : '查來源')))),
      ];
    },
  });

  // 選中的板塊：前往、看該區地圖
  function openAtlas(d) {
    const planeOf = (zone) => Math.max(0, d.planes.findIndex((p) => p.blocks.some((b) => b.id === zone)));
    const view = { yaw: 0.35, pitch: window.innerWidth < 640 ? 1.02 : 0.68, // 直式螢幕用較俯視的角度，標籤才不會擠在一起
      zoom: 1, focus: planeOf(d.here), pick: null, spin: 0, zoomMin: 0.55, zoomMax: 1.9, pitchMin: 0.12, pitchMax: 1.4 };
    const card = el('div', { class: 'atlas-card', 'aria-live': 'polite' });
    const labels = el('div', { class: 'atlas-labels' });
    const tabs = el('div', { class: 'atlas-planes', role: 'group', 'aria-label': '選擇位面' });
    let nodes = [];
    const pick = (b) => {
      view.pick = b?.id || null;
      nodes.forEach(([n, x]) => n.classList.toggle('on', x.id === view.pick));
      const go = (cmd) => () => { v.dlg.close(); act(cmd); };
      const see = () => { v.dlg.close(); client.openTab('map'); client.send(`ui map ${b.id}`); };
      card.replaceChildren(...(b ? [
        el('strong', {}, b.name), el('span', {}, `${b.levels}・${b.roomCount} 處${b.id === d.here ? '・你在這裡' : ''}`),
        el('div', { class: 'btns' }, ...[['前往', go(`travel ${b.entry}`)], ['查看該區地圖', see]].map(([t, fn]) => { const x = el('button', { type: 'button', class: 'mini-btn' }, t); x.addEventListener('click', fn); return x; })),
      ] : [el('span', {}, '點選一塊浮島，查看它的位置與等級。')]));
    };
    const fill = () => {
      const P = d.planes[view.focus];
      nodes = P.blocks.map((b) => { const n = el('button', { type: 'button', class: `atlas-node${b.id === d.here ? ' here' : ''}` }, shortName(b)); n.addEventListener('click', () => pick(b)); return [n, b]; });
      labels.replaceChildren(...nodes.map(([n]) => n));
      [...tabs.children].forEach((x, i) => x.setAttribute('aria-pressed', String(i === view.focus)));
      pick(P.blocks.find((b) => b.id === d.here) || null);
    };
    d.planes.forEach((p, i) => { const b = el('button', { type: 'button', 'aria-pressed': 'false' }, PLANE[p.plane]); b.addEventListener('click', () => { view.focus = i; fill(); }); tabs.append(b); });
    const v = viewer({
      cls: 'atlas', title: '三界星圖', settings, view,
      make: (G) => atlasView(G, d),
      onFail: () => labels.classList.add('list'),
      onFrame(G, scene, stage) {
        const L = scene.layers[view.focus], [w, hh] = [stage.clientWidth, stage.clientHeight];
        const used = [];
        // 由近到遠放標籤；重疊時往下錯開
        const spots = nodes.map(([n, b]) => { const at = L.isles.find((x) => x.id === b.id).at; const [x, y, z] = G.project([at[0], L.y - 0.32, at[2]]); return { n, x: x * w, y: y * hh, z }; }).sort((a, b) => a.z - b.z);
        for (const s of spots) {
          s.n.style.visibility = s.z < 1 ? '' : 'hidden';
          const hw = (s.n._w ||= s.n.offsetWidth / 2 + 2);
          const x = clamp(s.x, hw, w - hw);
          let y = clamp(s.y, 2, hh - 24);
          for (let k = 0; k < 16; k++) { const o = used.find((u) => Math.abs(u.x - x) < u.hw + hw && Math.abs(u.y - y) < 21); if (!o) break; y = o.y + 21; }
          used.push({ x, y, hw });
          s.n.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`;
        }
      },
    });
    api.view = v;
    v.stage.append(labels);
    v.dlg.append(tabs, card);
    fill();
  }

  client.addTab({
    id: 'atlas', label: '星圖',
    render(d) {
      if (!d) return h('p', { class: 'empty' }, '尚未取得星圖資料。');
      const here = d.planes.flatMap((p) => p.blocks.map((b) => ({ ...b, plane: p.plane }))).find((b) => b.id === d.here);
      return [
        h('button', { type: 'button', class: 'wide primary', 'data-fk': 'atlas:open', onclick: () => openAtlas(d) }, '展開三界星圖'),
        h('p', { class: 'note' }, here ? `你在${PLANE[here.plane]}・${here.name}（${here.levels}）。` : '你不在三界板塊之中。'),
        ...d.planes.map((p) => h('div', { class: 'card' }, h('div', { class: 'row-main' }, h('span', { class: 'name' }, PLANE[p.plane]), h('span', { class: 'lv' }, `${p.blocks.length} 大板塊・${p.blocks.reduce((s, b) => s + b.roomCount, 0)} 處`)))),
      ];
    },
  });
  return api;
}
