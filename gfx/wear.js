// 衣甲 → 造型。七套造型各有原畫，青袍（qing）是布衣染色；同一套的不同衣甲再以染色區分。沒列到的（布衣、沒穿）就是原本的樣子。
// [造型, 染色]；染色是紅綠藍的倍率，皮膚不受影響
const R = 'w-lingjie-gear/lj-gear-';
export const WEAR = {
  'renjie/sj-rj-t1-body': ['qing', [0.72, 1.90, 1.55]], [`${R}lianqi-robe`]: ['qing', [0.80, 1.55, 2.05]],
  'renjie/sj-rj-t2-body': ['can'], [`${R}lianqi_zhuji-robe`]: ['can', [0.93, 1.02, 0.97]], 'w-lingjie-tianyuan/huashen-robe': ['can', [1.03, 0.98, 0.92]],
  'renjie/sj-rj-t3-body': ['xuan'], [`${R}jiedan-robe`]: ['xuan', [0.94, 1, 1.14]], 'xian/sj-x4-body': ['xuan', [1.24, 0.94, 0.90]],
  'renjie/sj-rj-t4-body': ['bing'], [`${R}yuanying-robe`]: ['bing', [0.94, 1.03, 0.98]], 'xian/sj-x2-body': ['bing', [1.08, 1.05, 1.03]],
  'renjie/sj-rj-t5-body': ['jin'], [`${R}huashen-robe`]: ['jin', [1.05, 0.96, 0.96]], [`${R}lianxu-robe`]: ['jin', [0.93, 1.03, 1.05]], [`${R}heti-robe`]: ['jin', [0.96, 0.98, 1.18]], [`${R}daxing-robe`]: ['jin', [1.10, 1.06, 1.02]],
  'renjie/huanglin-jia': ['jin', [1.18, 0.98, 0.76]], 'w-lingjie-canon/tianwai-mojia': ['ming', [1.22, 0.78, 0.96]],
  'xian/sj-x1-body': ['xian'],
  'xian/sj-x3-body': ['ming'], 'xian/taisui-xuanming-jia': ['ming', [1.05, 1, 0.95]],
  'xian/sj-x5-body': ['ziwei'], 'w-xianjie-gear/linghuang-shengjia': ['ziwei', [1.12, 1.06, 0.92]],
};
export const LOOKS = { qing: '青布道袍', can: '靈蠶法衣', xuan: '玄金法袍', bing: '天蠶冰甲', jin: '化神金縷衣', xian: '靈寰仙袍', ming: '太歲玄冥仙甲', ziwei: '天庭紫微神甲' };
export const wearOf = (id) => WEAR[id] || null;
export const PLAIN = '麻布道袍';
