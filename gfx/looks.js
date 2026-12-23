// 要角專屬剪影。鍵為引擎送來的 look（core/content/looks.js），簽名與 figures.js 的 human 相同：(ctx, C, pose, o)。
// 沒有登錄的要角會用一般體型畫，不會空白。
import { hanli, mojuren, quhun, lihuayuan, xiangzhili, maliang } from './looks-a.js';
import { nangongwan, yuancha, yinyue, ziling, dayan, baohua } from './looks-b.js';

// 各畫法會改動座標與透明度，這裡統一還原
const own = (draw) => (ctx, C, pose, o) => { ctx.save(); draw(ctx, C, pose, o); ctx.restore(); };
export const LOOK = Object.fromEntries(Object.entries({ hanli, nangongwan, mojuren, quhun, lihuayuan, xiangzhili, yuancha, yinyue, ziling, dayan, baohua, maliang }).map(([k, f]) => [k, own(f)]));
// 要角的主色（取代依名稱雜湊的預設色）；沒有列出的用預設
export const LOOK_WASH = {
  hanli: '#5fae78', nangongwan: '#7fb4e0', mojuren: '#a8874f', quhun: '#8f86ad', lihuayuan: '#4f8fc4', xiangzhili: '#c98d48',
  yuancha: '#c0485c', yinyue: '#8b9fe0', ziling: '#a46cd0', dayan: '#5cc4b4', baohua: '#dc7396', maliang: '#d06e48',
};
// 待機時的相對高度（一般人形為 1），讓名牌避開頭冠與飾物
export const LOOK_HEIGHT = { hanli: 1.23, nangongwan: 1.22, mojuren: 1.06, quhun: 1.2, lihuayuan: 1.12, xiangzhili: 0.95, yuancha: 1.23, yinyue: 1.12, ziling: 1.06, dayan: 1.06, baohua: 1.17, maliang: 1.07 };
