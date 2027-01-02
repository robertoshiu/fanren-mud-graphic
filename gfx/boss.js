// 首領登場：舞台轉暗，巨大的身影逼近，題上頭銜與名號，然後切回戰鬥。
// 演出期間只是把動畫佇列按住，引擎照跑；任意鍵或點擊立即結束。同一名首領這次開頁只完整演一次。
import { clamp, ease, mix, rgba } from './util.js';
import { drawFigure, figureColors, POSES } from './figures.js';
import { attireOf } from './attire.js';
import { isHuman } from './moves.js';
import { topOf } from './battle.js';
import { glowSprite } from './lights.js';
import { getPortraitAsset } from './assets.js';

export const INTRO_MS = 2400;
const FONT = '"Noto Serif TC","Songti TC","PMingLiU",serif';

// 首領的氣焰顏色：看名號與頭銜，看不出來就用深紫
const AURA = [[/血|赤|燃|紅|炎|火/, '#ff5a48'], [/冰|寒|雪|晶|霜/, '#8fdcff'], [/雷|電/, '#b79cf2'], [/冥|屍|鬼|煞|陰|泉|影|蠱|毒/, '#5fe0b0'], [/道祖|天尊|天庭|聖|仙|靈王|盟主|掌門/, '#ffd27a'], [/蛟|海|水|龍/, '#5fb4ff'], [/魔|妖|獸/, '#d06bff']];
export const auraOf = (a) => AURA.find(([re]) => re.test(a.name || ''))?.[1] || AURA.find(([re]) => re.test(a.title || ''))?.[1] || '#b47bff';

export function createBossIntro({ settings = null } = {}) {
  const seen = new Set();
  let cur = null;
  return {
    get on() { return !!cur; },
    // 完全蓋住舞台的那一段：底下的戰鬥不必畫
    get covers() { return !!cur && cur.t > 270 && cur.t < INTRO_MS - 330; },
    // 回傳要按住戰鬥多久；0 表示不演
    begin(a, wash) {
      if (seen.has(a.name)) return 0;
      seen.add(a.name);
      cur = { a, wash, t: 0 };
      return INTRO_MS - 200;
    },
    skip() { const was = !!cur; cur = null; return was; },
    step(dt) { if (cur && (cur.t += dt) > INTRO_MS) cur = null; },
    draw(ctx, w, h, P) {
      if (!cur) return;
      const { a, wash, t } = cur, slim = w < 560;
      const show = clamp(t / 260, 0, 1), out = clamp((t - INTRO_MS + 320) / 320, 0, 1), reveal = ease(clamp((t - 620) / 420, 0, 1));
      ctx.save();
      ctx.globalAlpha = show * (1 - out);
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, w, h);
      // 身後的光：先是一線，名號落下時綻開
      const cx = w * (slim ? 0.76 : 0.71), gr = h * (0.7 + 0.75 * reveal);
      ctx.globalAlpha *= 0.3 + 0.55 * reveal; ctx.drawImage(glowSprite(wash), cx - gr, h * 0.5 - gr, gr * 2, gr * 2);
      ctx.globalAlpha = show * (1 - out);
      // 斜掃的墨痕
      ctx.fillStyle = rgba(mix(wash, '#05070c', 0.55), 0.5);
      for (let i = 0; i < 9; i++) { const y = ((i * 0.137 + 0.06) % 1) * h, x = w * (1.15 - ease(clamp((t - i * 26) / 900, 0, 1)) * (0.7 + (i % 4) * 0.2)), L = w * (0.16 + (i % 3) * 0.12); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + L * 0.4, y - h * 0.014, x + L, y - h * 0.03); ctx.quadraticCurveTo(x + L * 0.4, y + h * 0.012, x, y); ctx.fill(); }
      // 身影：優先使用高清立繪，否則用程序化剪影
      const push = 1 + t / INTRO_MS * 0.07, x = cx + (1 - ease(clamp(t / 700, 0, 1))) * w * 0.16;
      const hd = getPortraitAsset(a, null, settings);
      if (hd?.img) {
        const im = hd.img, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
        const dh = h * 1.18 * push, dw = dh * (iw / ih), dx = x - dw * 0.5, dy = -h * 0.06;
        ctx.save(); ctx.beginPath(); ctx.rect(w * 0.35, 0, w * 0.65, h); ctx.clip();
        ctx.drawImage(im, dx, dy, dw, dh);
        const fadeL = ctx.createLinearGradient(dx, 0, dx + dw * 0.45, 0);
        fadeL.addColorStop(0, '#05070c'); fadeL.addColorStop(1, 'rgba(5,7,12,0)');
        ctx.fillStyle = fadeL; ctx.fillRect(dx - 8, 0, dw * 0.5, h);
        ctx.restore();
      } else {
        const human = isHuman(a.shape) || a.look, tall = topOf({ ...a, rank: null });
        const size = (human ? h * 2 : Math.min(h * 0.98 / Math.max(0.62, tall), w * (slim ? 0.42 : 0.3))) * push;
        const y = human ? h * 0.42 + size * 0.88 : h * 0.55 + size * tall * 0.5;
        drawFigure(ctx, { ...a, rank: null, weapon: null }, { x, y, size, dir: -1, shadow: false, t, max: 14, view: human ? { x: -46, y: -126, w: 92, h: 84 } : null, gesture: human ? attireOf(a).gesture : null, pose: human ? POSES.idle : { ...POSES.idle, arm: 0.2 + 0.7 * reveal, lean: 0.12 * reveal }, colors: figureColors({ ...P, night: true }, wash, { hostile: true, lit: { color: wash, k: 0.5 } }), alpha: show * (1 - out) });
      }
      // 名號出現前只看得到輪廓
      if (reveal < 1) { ctx.fillStyle = rgba('#05070c', 0.72 * (1 - reveal)); ctx.fillRect(w * 0.42, 0, w * 0.58, h); }
      // 題字：頭銜、名號（自左向右寫出）、等級
      const name = String(a.name || ''), left = w * (slim ? 0.05 : 0.09), room = w * (slim ? 0.56 : 0.44);
      const fs = Math.min(h * 0.29, room / Math.max(2, name.length) / 1.08), base = h * 0.6;
      const g = ctx.createLinearGradient(0, 0, w * 0.62, 0); g.addColorStop(0, 'rgba(5,7,12,.8)'); g.addColorStop(1, 'rgba(5,7,12,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w * 0.62, h);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      const title = String(a.title || '').replace(/（.*?）/g, '');
      ctx.globalAlpha = show * (1 - out) * clamp((t - 380) / 260, 0, 1);
      ctx.font = `500 ${Math.max(12, Math.min(h * 0.082, room / Math.max(6, title.length) / 1.1))}px ${FONT}`; ctx.fillStyle = mix(wash, '#fff3d6', 0.45);
      if (title) ctx.fillText(title, left, base - fs * 1.12);
      ctx.globalAlpha = show * (1 - out);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, left + (name.length * fs * 1.1 + 30) * ease(clamp((t - 560) / 460, 0, 1)), h); ctx.clip();
      ctx.font = `700 ${fs}px ${FONT}`; ctx.lineJoin = 'round'; ctx.lineWidth = fs * 0.1; ctx.strokeStyle = 'rgba(5,7,12,.9)';
      ctx.shadowColor = rgba(wash, 0.9); ctx.shadowBlur = fs * 0.3; ctx.strokeText(name, left, base); { const q = ctx.createLinearGradient(0, base - fs, 0, base + fs * 0.1); q.addColorStop(0, '#fffdf0'); q.addColorStop(0.45, '#ffe3a0'); q.addColorStop(0.62, '#c98f3a'); q.addColorStop(1, '#fff2c8'); ctx.fillStyle = q; } ctx.fillText(name, left, base);
      ctx.restore();
      ctx.globalAlpha = show * (1 - out) * clamp((t - 960) / 240, 0, 1);
      ctx.fillStyle = wash; ctx.fillRect(left, base + h * 0.075, Math.min(room, name.length * fs) * ease(clamp((t - 960) / 420, 0, 1)), 2);
      ctx.font = `500 ${Math.max(12, h * 0.07)}px ${FONT}`; ctx.fillStyle = '#d8d2c2'; if (a.level) ctx.fillText(`Lv ${a.level}`, left, base + h * 0.185);
      // 上下黑邊
      ctx.globalAlpha = 1 - out; ctx.fillStyle = '#000'; const bar = h * 0.07 * ease(show); ctx.fillRect(0, 0, w, bar); ctx.fillRect(0, h - bar, w, bar);
      ctx.restore();
    },
  };
}

// 戰鬥中首領身後升騰的氣焰；血量低於三成時更盛
export function drawAura(ctx, x, y, size, wash, t, rage) {
  const n = rage ? 9 : 6, img = glowSprite(wash);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const k = (t * (rage ? 0.00062 : 0.00042) + i / n) % 1, s = size * (0.42 - 0.24 * k), px = x + Math.sin(i * 2.4 + t * 0.0011) * size * 0.3 * (1 - k * 0.4), py = y - size * (0.06 + k * 1.05);
    ctx.globalAlpha = (rage ? 0.34 : 0.2) * Math.sin(k * Math.PI);
    ctx.drawImage(img, px - s * 0.6, py - s, s * 1.2, s * 2);
  }
  ctx.restore();
}
