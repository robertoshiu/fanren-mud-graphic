// 併包：線上頁一個版本最多 512 個檔案，所以建置時把一起用到的小檔合成一包（哪些檔在哪一包見 pack.gen.js）
import { PACK } from './pack.gen.js';
const open = new Map();
const bag = (root, name) => {
  if (!open.has(name)) {
    open.set(name, fetch(`${root}${name}.json`).then((r) => { if (!r.ok) throw new Error(`${name} ${r.status}`); return r.json(); }).catch((e) => { open.delete(name); throw e; }));
    if (open.size > 4) open.delete(open.keys().next().value); // 用過的包不久留，省記憶體
  }
  return open.get(name);
};
// 素材實際放在哪個檔
export const where = (root, key) => (PACK[key] ? `${root}${PACK[key]}.json` : `${root}${key}.webp`);
// 圖片網址：併進包裡的回傳內嵌資料，其餘照原路徑
export const picture = async (root, key) => (PACK[key] ? `data:image/webp;base64,${(await bag(root, PACK[key]))[key]}` : `${root}${key}.webp`);
// 立體模型資料
export const shape = async (root, key) => {
  if (PACK[`${key}.json`]) return (await bag(root, PACK[`${key}.json`]))[`${key}.json`];
  const r = await fetch(`${root}${key}.json`); if (!r.ok) throw new Error(`${key} ${r.status}`); return r.json();
};
