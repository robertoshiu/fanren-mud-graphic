// 要角的主色與高度。造型規格在 attire-looks.js；沒有登錄的要角會用一般人形，不會空白。
import { LOOK_ATTIRE } from './attire-looks.js';

export const LOOK = LOOK_ATTIRE;
export const LOOK_WASH = {
  hanli: '#5fae78', nangongwan: '#7fb4e0', mojuren: '#a8874f', quhun: '#8f86ad', lihuayuan: '#4f8fc4', xiangzhili: '#c98d48',
  yuancha: '#c0485c', yinyue: '#8b9fe0', ziling: '#a46cd0', dayan: '#5cc4b4', baohua: '#f2b8cc', maliang: '#d84a4a',
  guhuojin: '#f0ca6c', yudianzhu: '#b88aff', yuanyao: '#7fd4c8', bingfeng: '#a8d8ff', lingyuling: '#8ab8ea', xiedaoren: '#d8a842',
};
// 待機時的相對高度（一般人形為 1），讓名牌避開頭冠與飾物
export const LOOK_HEIGHT = {
  hanli: 1.1, nangongwan: 1.22, mojuren: 1.04, quhun: 1.12, lihuayuan: 1.1, xiangzhili: 1.06,
  yuancha: 1.24, yinyue: 1.12, ziling: 1.08, dayan: 1.12, baohua: 1.12, maliang: 1.14,
  guhuojin: 1.18, yudianzhu: 1.18, yuanyao: 1.08, bingfeng: 1.12, lingyuling: 1.1, xiedaoren: 1.14,
};
