// 圖形層入口：接上文字版客戶端的擴充介面，把資料分派給舞台、戰鬥紀錄與分頁。
// 任何圖形錯誤都在這裡攔下：記錄一次、切到純文字，遊戲繼續。
import { el } from './util.js';
import { icon, iconPath, installIcons } from './icons.js';
import { createSettings } from './settings.js';
import { createStage } from './stage.js';
import { createFightLog } from './fightlog.js';
import { spriteStats } from './finish.js';
import { installPanels } from './panels.js';
import { installItems } from './items.js';
import { createOpening } from './opening.js';
import { openAtelier, serve } from './atelier.js';
import { createSound } from './sound.js';
import { installShowcase } from './showcase.js';
import { createCeremony } from './ceremony.js';
import { installMap } from './map-skin.js';
import { initAssets, assetStats } from './assets.js';

function start(client) {
  const settings = createSettings();
  installIcons();
  const sound = createSound(settings);
  const stage = createStage({ client, settings, sound });
  const log = createFightLog({ client, settings });
  let failed = false;
  const safe = (fn) => (...a) => {
    if (failed) return undefined;
    try { return fn(...a); } catch (e) {
      failed = true;
      console.error('[gfx] 圖形發生錯誤，改用純文字', e);
      stage.root.remove();
      document.body.classList.add('gfx-off');
      client.print('\n{YEL}（畫面效果發生錯誤，已改用純文字；遊戲與存檔不受影響。）{NOR}\n');
      return undefined;
    }
  };
  // 舞台的逐格錯誤也要攔
  window.addEventListener('error', (e) => { if (/gfx/.test(`${e.error?.stack || ''}`) && !failed) safe(() => { throw e.error; })(); });

  installPanels(client);
  safe(() => installItems(client))();
  const showcase = installShowcase(client, settings);
  safe(() => installMap(client, settings))();
  const ceremony = createCeremony({ settings, onTrial: (d) => stage.trial(d) });
  // 稱號敕封沿用「破境與飛昇動畫」與畫質設定
  if (window.FANREN_TITLE) window.FANREN_TITLE.mode = () => (settings.get('rite') === 'off' || settings.level === 'text' ? 'off' : settings.still ? 'still' : 'full');
  decorate(client);
  const dialog = settingsDialog(settings);
  const more = document.getElementById('tools-menu');
  const open = el('button', { type: 'button', id: 'gfx-settings', title: '畫質、動態與戰鬥文字' }, '畫面設定');
  open.addEventListener('click', () => dialog.showModal());
  more?.insertBefore(open, document.getElementById('save-export'));
  // 工具列上的聲音開關
  const mute = el('button', { type: 'button', id: 'gfx-sound' });
  const paintMute = () => { const on = settings.get('sound'); mute.textContent = on ? '聲音：開' : '聲音：關'; mute.setAttribute('aria-pressed', String(on)); };
  mute.addEventListener('click', () => settings.set('sound', !settings.get('sound')));
  settings.onChange(paintMute); paintMute();
  more?.insertBefore(mute, open);

  client.mount(stage.root);
  initAssets({ settings, onReady: () => stage.refreshAssets?.() });
  safe(stage.applyOpen)();
  detectQuality(stage, settings, client);

  // 戰鬥敘述必須印得出來：圖形失敗時直接輸出原文
  const routes = {
    room: safe((d) => { stage.setRoom(d); if (d.scene?.me) stage.setMe(d.scene.me); }),
    actors: safe((d) => stage.setActors(d)),
    sky: safe((d) => stage.setSky(d)),
    vitals: safe((d) => stage.setVitals(d)),
    combat: safe((d) => { log.combat(d); stage.combat(d); }),
    fightText: (d) => (failed ? client.print(d.text) : log.text(d)),
    ceremony: safe((d) => { if (d.kind !== 'trial' && d.result !== 'fail') sound.play('rise'); ceremony.play(d); }),
  };
  client.onData((t, d) => { if (d != null) routes[t]?.(d); });
  settings.onChange((k) => { if (k === 'merge' || k === 'quality') log.flush(); });
  // 開場畫出錯時退回原本的星空，不影響登入
  let opening = null;
  const open1 = () => { try { opening = createOpening({ settings }); } catch (e) { console.error('[gfx] 開場畫無法顯示', e); document.querySelector('.gfx-opening')?.remove(); window.FANREN_LOGIN?.sky.start(); } };
  if (window.FANREN_LOGIN) open1(); else document.addEventListener('DOMContentLoaded', open1, { once: true });
  // 測試與除錯用
  window.FANREN_GFX = { sprites: spriteStats, assets: assetStats, settings, stage, sound, get opening() { return opening; }, ceremony, showcase, get failed() { return failed; } };
}

// 自動畫質：入場後量一秒的實際耗時，夠快才開華麗；之後連續 3 秒低於 30 格就降檔
function detectQuality(stage, settings, client) {
  const frames = [];
  let slow = 0;
  let span = 0, drawn = 0;
  let decided = false;
  stage.view.onFrame = (dt, ms) => {
    if (!decided && settings.get('quality') === 'auto') {
      frames.push(ms);
      if (frames.length >= 45) {
        decided = true;
        frames.sort((a, b) => a - b);
        const p95 = frames[Math.floor(frames.length * 0.95)];
        const strong = p95 < 4 && (navigator.hardwareConcurrency || 2) >= 6 && !window.matchMedia('(pointer: coarse)').matches;
        if (strong && !settings.still) { settings.auto = 'rich'; stage.applyOpen(); }
      }
    }
    // 戰鬥中 2 秒平均低於 40 格：切到省電檔（只有標準畫質；平靜時本來就限 30 格，不算）
    if (settings.level === 'standard' && !settings.lite && stage.battle.on) {
      span += dt; drawn++;
      if (span >= 2000) { if (drawn / span < 0.04) { settings.lite = true; stage.applyOpen(); } span = drawn = 0; }
    } else span = drawn = 0;
    slow = ms > 33 ? slow + ms : Math.max(0, slow - dt);
    if (slow > 3000 && settings.level === 'rich') { slow = 0; client.print('\n{YEL}（畫面效果較吃力，已自動改為「標準」畫質；可在「畫面設定」調整。）{NOR}\n'); settings.auto = 'standard'; if (settings.get('quality') === 'rich') settings.set('quality', 'standard'); else stage.applyOpen(); }
  };
}

// 分頁與常用按鈕加上圖示
function decorate() {
  // 背包分類每次更新都會重畫，圖示改用樣式掛上，不必逐次補
  const cats = { all: 'inv', weapon: 'fabao', armor: 'safe', treasure: 'treasure', pill: 'pill', mat: 'herb', book: 'skills', token: 'quest', pet: 'puppet' };
  const css = Object.entries(cats).map(([k, n]) => `.inv-cats [data-cat="${k}"]{--cat:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPath(n)}"/></svg>`)}")}`).join('');
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  for (const b of document.querySelectorAll('#tabs [data-tab]')) if (!b.querySelector('.ico')) b.prepend(icon({ feed: 'news', gallery: 'treasure', atlas: 'scene' }[b.dataset.tab] || b.dataset.tab));
  const cmds = { look: 'look', hp: 'hp', score: 'status', flee: 'flee', defend: 'defend', help: 'help', 'get all': 'take', kill: 'attack', 'eat salve': 'pill', 'exert recover': 'sit' };
  for (const b of document.querySelectorAll('#chips [data-cmd], #combat-chips [data-cmd]')) { const k = cmds[b.dataset.cmd]; if (k && !b.classList.contains('center')) b.prepend(icon(k)); }
  const stat = { hp: 'hp', jing: 'jing', neili: 'neili', food: 'food', water: 'water', body: 'body', cult: 'level' };
  for (const s of document.querySelectorAll('.stat[data-k]')) if (stat[s.dataset.k]) s.querySelector('label')?.prepend(icon(stat[s.dataset.k]));
}

function settingsDialog(settings) {
  const row = (label, note, control) => el('label', { class: 'gfx-row' }, el('span', {}, el('b', {}, label), note ? el('small', {}, note) : ''), control);
  const check = (k) => {
    const c = el('input', { type: 'checkbox' });
    c.checked = settings.get(k);
    c.addEventListener('change', () => settings.set(k, c.checked));
    settings.onChange((key, v) => { if (key === k) c.checked = v; });
    return c;
  };
  const sel = el('select', {}, [['auto', '自動'], ['text', '純文字'], ['standard', '標準'], ['rich', '華麗']].map(([v, t]) => el('option', { value: v }, t)));
  sel.value = settings.get('quality');
  sel.addEventListener('change', () => settings.set('quality', sel.value));
  const rite = el('select', {}, [['auto', '首次完整，之後短版'], ['full', '每次完整'], ['short', '短版'], ['off', '關閉']].map(([v, t]) => el('option', { value: v }, t)));
  rite.value = settings.get('rite');
  rite.addEventListener('change', () => settings.set('rite', rite.value));
  const hdSel = el('select', {}, [['auto', '自動（線上載入）'], ['off', '純水墨程序繪圖']].map(([v, t]) => el('option', { value: v }, t)));
  hdSel.value = settings.get('hdAssets');
  hdSel.addEventListener('change', () => settings.set('hdAssets', hdSel.value));
  const vol = el('input', { type: 'range', min: '0.1', max: '1', step: '0.05', 'aria-label': '音量' });
  vol.value = settings.get('volume');
  vol.addEventListener('input', () => settings.set('volume', Number(vol.value)));
  const close = el('button', { type: 'button', class: 'primary' }, '完成');
  const d = el('dialog', { class: 'gfx-dialog', 'aria-labelledby': 'gfx-dlg-title' },
    el('h2', { id: 'gfx-dlg-title' }, '畫面設定'),
    row('畫質', '純文字會完全關閉場景', sel),
    row('高清立繪與場景', '離線單檔會自動改用純水墨程序繪圖', hdSel),
    row('顯示場景', '也可以用場景右下角的按鈕收合', check('open')),
    row('合併普通攻擊文字', '每回合收成一行，可點開看細節', check('merge')),
    row('破境、飛昇、敕封與首領登場', '隨時可按任意鍵跳過；華麗畫質的破境與飛昇為 3D', rite),
    row('震動', '首領大招與渡劫', check('shake')),
    row('閃光', '命中與雷光', check('flash')),
    row('聲音', '環境聲、琴聲與招式音效；預設關閉', check('sound')),
    row('音量', '', vol),
    el('p', { class: 'note' }, '這些設定只存在這個瀏覽器，不寫入角色存檔。系統若要求減少動態，會自動關閉震動、閃光與持續飄動的效果。'),
    close);
  close.addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.append(d);
  return d;
}

if (window.FANREN_ATELIER) serve();
else if (window.FANREN_CLIENT) { openAtelier(document.currentScript?.textContent); start(window.FANREN_CLIENT); }
