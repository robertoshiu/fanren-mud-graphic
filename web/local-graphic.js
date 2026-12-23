// 圖形版單機入口：先套用版本設定，再載入與文字版共用的單機程式（存檔、備份、分頁鎖）。順序不可對調。
import { adaptImport } from './edition-graphic.js';
import { connect } from './local-fanren.js';

export { adaptImport, connect };
