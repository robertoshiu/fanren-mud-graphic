// 分頁裡會出現的人名 → 原畫造型：師父、道侶、傀儡、靈寵。寫成 online/faces.gen.js。node tools/faces.mjs <頭像順序.json>
import fs from 'node:fs/promises';
import { createWorld } from '../ext/index.js';
import { shapeOf } from '../core/content/shapes.js';
import { lookOf } from '../core/content/looks.js';
import { castOf } from '../online/catalog.js';
const order = JSON.parse(await fs.readFile(process.argv[2], 'utf8')), w = createWorld({ logger() {} }), by = {}, seen = new Set();
const rank = (p) => ((p.flags || []).includes('boss') ? 'boss' : (p.flags || []).includes('elite') ? 'elite' : null);
for (const p of [...w.protos.values()].filter((x) => !x.type && x.name).sort((a, b) => (b.master ? 1 : 0) - (a.master ? 1 : 0))) {
  if (seen.has(p.name)) continue; seen.add(p.name); const id = castOf({ name: p.name, shape: shapeOf(p), look: lookOf(p), female: p.gender === 'female', rank: rank(p) }, '@1'); if (order.includes(id) && (p.master || p.gender === 'female' || lookOf(p) || rank(p) === 'boss')) (by[id] ??= []).push(p.name);
}
await fs.writeFile(new URL('../online/faces.gen.js', import.meta.url), `// 由 tools/faces.mjs 產生，請勿手改\nexport const FACE_CELL = 96, FACE_COLS = 12, FACES = ${JSON.stringify(order)};\nexport const WHO = {\n${Object.entries(by).map(([k, l]) => `  ${k}: ${JSON.stringify(l.join('|'))},`).join('\n')}\n};\n`);
console.log(Object.values(by).flat().length, '人');
