// 儀式的原畫版接在 gfx/ceremony.js 上：素材在登入後趁空檔先備好，沒備好就回傳 null，照原本的方式播。
import * as THREE from 'three/webgpu';
import { dressOf } from '../catalog.js';
import { RITE } from './rite.gen.js';
import { picture } from '../pack.js';
import { createRiteWorld, NEED } from './world.js';

const FILES = new Proxy({ storm: 'rite/sky-storm', dawn: 'rite/sky-dawn', altar: 'rite/altar', wheel: 'rite/wheel', lotus: 'rite/lotus', gate: 'rite/gate', hero_sit: 'rite/hero_sit', hera_sit: 'rite/hera_sit', hero_rise: 'rite/hero_rise', hera_rise: 'rite/hera_rise', cloud: 'fly/cloud', 'sky-lingjie': 'fly/sky-lingjie', 'sky-xianjie': 'fly/sky-xianjie', ...Object.fromEntries(['xianjie-zhongtu', 'xianjie-beihan', 'xianjie-manhuang', 'lingjie-tianyuan', 'lingjie-lingzu', 'lingjie-feiling'].map((k) => [k, `fly/${k}`])) }, { get: (o, k) => o[k] || `rite/${String(k)}` }); // 各套衣裝的人物直接以代號為檔名
const PANO = /^(storm|dawn|sky-)/;
export function createRites({ painter, gfx, base, borrow, giveBack, clear }) {
  const loader = new THREE.TextureLoader(), got = {}, asked = new Map(); let cur = null, heavy = false;
  const fetchOne = (k) => { if (!asked.has(k)) asked.set(k, picture(`${base}assets/`, FILES[k]).then((u) => loader.loadAsync(u)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; if (PANO.test(k)) { t.wrapS = THREE.MirroredRepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } else { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; } got[k] = t; return t; }).catch((e) => { asked.delete(k); throw e; })); return asked.get(k); };
  // 穿著的那一套有打坐與飛昇的原畫就用，沒有就是布衣
  const dress = () => { const d = dressOf(gfx.stage.view.me); return RITE[`${d.id}_sit`] && RITE[`${d.id}_rise`] ? d : { id: d.id.split('_')[0], dye: null }; }, looks = () => dress().id;
  const need = (d, look = looks()) => { const up = d.kind === 'ascend', p = d.plane === 'lingjie' ? 'lingjie' : 'xianjie'; return [...NEED[up ? 'ascend' : 'breakthrough'], `${look}_${up ? 'rise' : 'sit'}`, ...(up ? [`sky-${p}`, ...Object.keys(FILES).filter((k) => k.startsWith(`${p}-`))] : [])]; };
  const warm = (d) => Promise.all(need(d).map(fetchOne));
  // root：儀式的覆蓋層。回傳 null 時由原本的畫面接手
  function make(d, root, prefs) {
    if (heavy || gfx.settings.level === 'text') return null; const look = looks(), list = need(d, look); if (!list.every((k) => got[k])) { warm(d).catch(() => {}); return null; } clear(); cur?.dispose();
    const lent = painter.lend(), canvas = borrow(), old = canvas.className; canvas.classList.add('rite-paint'); root.prepend(canvas); const lite = !!gfx.settings.lite || matchMedia('(max-width: 720px), (pointer: coarse)').matches, tex = Object.fromEntries(list.map((k) => [k, got[k]])); tex.far = got[`sky-${d.plane === 'lingjie' ? 'lingjie' : 'xianjie'}`]; let w = null, gone = false;
    const free = () => { if (gone) return; gone = true; cur = null; try { w?.dispose(); } finally { canvas.className = old; lent.giveBack(); giveBack(); } };
    try { w = createRiteWorld({ renderer: lent.renderer, noise: lent.noise, tex, d, look, dye: dress().dye, lite, prefs }); const W = Math.max(2, root.clientWidth || innerWidth), H = Math.max(2, root.clientHeight || innerHeight); w.size(W, H, Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.6, Math.sqrt(2.8e6 / (W * H)))); w.draw(0.01); w.draw(0.03); } catch (e) { free(); heavy = true; throw e; } // 先畫兩格，把著色器編好才開始計時
    cur = { length: w.length, result: w.result, stat: w.stat, draw: (t) => w.draw(t), dispose: free }; return cur;
  }
  return { make, warm, need, get on() { return !!cur; }, get state() { return { on: !!cur, ready: Object.keys(got).length, ...(cur?.stat || {}) }; } };
}
