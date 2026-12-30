// 法寶展示清單：名稱與說明取自引擎，供登入頁的樣品展示。用法：node tools/relic.mjs
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { createWorld } from '../ext/index.js'; import { GALLERY } from '../ext/daemons/showcase.js';
const w = createWorld({ logger() {} }), plane = (id) => (/^(xian|w-xianjie)/.test(id) ? '仙界' : /^w-lingjie/.test(id) ? '靈界' : '人界');
export const list = () => GALLERY.map((g) => ({ id: g.id, name: g.name, realm: ['人界', '靈界', '仙界'].find((r) => g.items.some((id) => plane(id) === r)), desc: g.items.map((id) => w.protos.get(id)?.desc).find(Boolean) || '' }));
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(new URL('../online/relic/list.gen.js', import.meta.url), `// 由 tools/relic.mjs 產生，請勿手改\nexport const LIST = ${JSON.stringify(list(), null, 1)};\n`); console.log(list().length); }
