// 單檔離線打包器：把引擎（web/local-graphic.js 起點）、文字版介面與 gfx 圖形層
// 全部內嵌成 dist/fanren-three-realms-graphic.html（GitHub Pages 直接開玩、離線可用，零外部相依）。
// 支援的 ESM 語法：import {a, b as c} / import X / import * as N；export default / export function|class|const|let / export {a, b as c} / export * from。
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { sanitizePureArtifact } from './pure-text.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

// 追蹤 backtick 樣板字串狀態（避免破壞 GLSL shader 與多行 SVG 模板）
function leanMinifyJS(code) {
  const lines = code.split('\n');
  const out = [];
  let inTpl = false;
  for (const line of lines) {
    if (!inTpl) {
      if (/^[ \t]*\/\/.*$/.test(line) || /^[ \t]*$/.test(line)) continue;
      out.push(line.replace(/^[ \t]+/, ''));
    } else {
      out.push(line);
    }
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '\\') { i++; continue; }
      if (inTpl) {
        if (ch === '`') inTpl = false;
      } else if (quote) {
        if (ch === quote) quote = null;
      } else {
        if (ch === '/' && line[i + 1] === '/') break;
        if (ch === "'" || ch === '"') quote = ch;
        else if (ch === '`') inTpl = true;
      }
    }
  }
  return out.join('\n');
}

function minifyCss(css) {
  const strings = [];
  let s = css.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (m) => `\x00${strings.push(m) - 1}\x00`);
  s = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,>+~])\s*/g, '$1').trim();
  return s.replace(/\x00(\d+)\x00/g, (_, i) => strings[Number(i)]);
}

function parseClause(clause) {
  clause = clause.trim();
  const out = { def: null, ns: null, named: [] };
  const ns = clause.match(/^\*\s+as\s+(\w+)$/);
  if (ns) { out.ns = ns[1]; return out; }
  const brace = clause.match(/\{([\s\S]*)\}/);
  const before = clause.replace(/\{[\s\S]*\}/, '').replace(/,\s*$/, '').trim();
  if (before) out.def = before.replace(/,$/, '').trim();
  if (brace) {
    for (const part of brace[1].split(',').map((s) => s.trim()).filter(Boolean)) {
      const m = part.match(/^(\w+)(?:\s+as\s+(\w+))?$/);
      if (!m) throw new Error(`看不懂的 import：${part}`);
      out.named.push([m[1], m[2] || m[1]]);
    }
  }
  return out;
}

export function transform(src, file, resolve, { compact = false } = {}) {
  const deps = [];
  const exportsList = [];
  let code = src.replace(/^import\s+([\s\S]*?)\s+from\s+'([^']+)';?[ \t]*$/gm, (_, clause, spec) => {
    const target = resolve(spec);
    deps.push(target);
    const c = parseClause(clause);
    const lines = [];
    const req = `__require(${JSON.stringify(target)})`;
    if (c.ns) lines.push(`const ${c.ns} = ${req};`);
    if (c.def) lines.push(`const ${c.def} = ${req}.default;`);
    if (c.named.length) lines.push(`const { ${c.named.map(([a, b]) => (a === b ? a : `${a}: ${b}`)).join(', ')} } = ${req};`);
    return lines.join(' ');
  });
  code = code.replace(/^export\s+\*\s+from\s+'([^']+)';?[ \t]*$/gm, (_, spec) => {
    const target = resolve(spec);
    deps.push(target);
    return `(function(){const __m=${`__require(${JSON.stringify(target)})`};for(const k of Object.keys(__m)){if(k==='default'||k==='__esModule')continue;if(!Object.prototype.hasOwnProperty.call(__exports,k))Object.defineProperty(__exports,k,{enumerable:true,get:()=>__m[k]});}})();`;
  });
  if (/^import\s/m.test(code)) throw new Error(`${file} 有打包器看不懂的 import`);
  code = code.replace(/^export\s+default\s+/gm, '__exports.default = ');
  code = code.replace(/^export\s+((?:async\s+)?function\*?|class|const|let)\s+(\w+)/gm, (_, kw, name) => { exportsList.push([name, name]); return `${kw} ${name}`; });
  code = code.replace(/^export\s*\{([^}]*)\};?[ \t]*$/gm, (_, list) => {
    for (const part of list.split(',').map((s) => s.trim()).filter(Boolean)) {
      const m = part.match(/^(\w+)(?:\s+as\s+(\w+))?$/);
      if (!m) throw new Error(`${file} 看不懂的 export { ${part} }`);
      exportsList.push([m[1], m[2] || m[1]]);
    }
    return '';
  });
  if (/^export\s/m.test(code)) throw new Error(`${file} 有打包器看不懂的 export`);
  const getters = compact
    ? exportsList.map(([local, name]) => `__d(__exports,${JSON.stringify(name)},()=>${local});`).join('\n')
    : exportsList.map(([local, name]) => `Object.defineProperty(__exports, ${JSON.stringify(name)}, { enumerable: true, get: () => ${local} });`).join('\n');
  return { code: `${code}\n${getters}`, deps };
}

// lean：去掉整行註解、樣板外縮排與空行，並精簡匯出包裝（原始碼仍保留）
export async function bundle(entry, { expose = null, lean = false } = {}) {
  const mods = new Map();
  async function visit(abs) {
    const key = rel(abs);
    if (mods.has(key)) return key;
    mods.set(key, null);
    const src = (await fs.readFile(abs, 'utf8')).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    const resolve = (spec) => {
      if (!spec.startsWith('.')) throw new Error(`${key} 引用了外部模組 ${spec}（單檔版不支援）`);
      return rel(path.resolve(path.dirname(abs), spec));
    };
    const { code, deps } = transform(src, key, resolve, { compact: true });
    mods.set(key, lean ? leanMinifyJS(code) : code);
    for (const d of deps) await visit(path.join(ROOT, d));
    return key;
  }
  const entryKey = await visit(path.join(ROOT, entry));
  let out = '(function () {\n"use strict";\nconst __defs = {}, __cache = {};\n';
  out += 'const __d = (e, k, g) => Object.defineProperty(e, k, { enumerable: true, get: g });\n';
  out += 'function __require(id) { if (__cache[id]) return __cache[id]; const e = (__cache[id] = {}); __defs[id](e, __require); return e; }\n';
  for (const [key, code] of mods) out += `__defs[${JSON.stringify(key)}] = function (__exports, __require) {\n${code}\n};\n`;
  out += `const __entry = __require(${JSON.stringify(entryKey)});\n`;
  if (expose) out += `globalThis[${JSON.stringify(expose)}] = __entry;\n`;
  out += '})();\n';
  return out;
}

// 三道預算紅線：圖形層原碼＋CSS、真實 gzip 傳輸體積、外掛高清資產包
export const GFX_BUDGET = 900 * 1024;
export const GFX_GZIP_BUDGET = 280 * 1024;
export const ASSET_BUDGET = Object.freeze({
  portraitBytes: 80 * 1024,
  sceneBytes: 140 * 1024,
  totalBytes: 12 * 1024 * 1024,
});

// 頁面＝文字版外殼（web/fanren.html、client、登入舞台）＋圖形層。local：內嵌引擎的單機版；否則連伺服器。
export async function build({ local = true } = {}) {
  const read = async (f) => (await fs.readFile(path.join(ROOT, f), 'utf8')).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const [html, css, theme, loginCss, client, loginJs, caveJs, titleJs, iconSvg, gfx, engine] = await Promise.all([
    read('web/fanren.html'), read('web/client.css'), read('gfx/theme.css'), read('web/fanren-login.css'), read('web/client.js'), read('web/fanren-login.js'), read('web/cave-panel.js'), read('web/title-rite.js'), read('web/icon.svg'),
    bundle('gfx/index.js', { lean: true }), local ? bundle('web/local-graphic.js') : '',
  ]);
  const themeOut = minifyCss(theme);
  const size = Buffer.byteLength(gfx) + Buffer.byteLength(themeOut);
  const gfxGzipBytes = zlib.gzipSync(Buffer.from(`${gfx}\n${themeOut}`)).length;
  if (size > GFX_BUDGET) throw new Error(`圖形層 ${(size / 1024).toFixed(0)} KB，超過上限 ${GFX_BUDGET / 1024} KB`);
  if (gfxGzipBytes > GFX_GZIP_BUDGET) throw new Error(`圖形層 gzip ${(gfxGzipBytes / 1024).toFixed(0)} KB，超過上限 ${GFX_GZIP_BUDGET / 1024} KB`);
  const script = (s) => `<script>\n${s.replace(/<\/script/gi, '<\\/script')}\n</script>`;
  const swap = (page, from, to) => {
    if (!page.includes(from)) throw new Error(`內嵌失敗：fanren.html 找不到 ${from}`);
    return page.replace(from, () => to);
  };
  let page = html;
  page = swap(page, '<link rel="stylesheet" href="client.css">', `<style>\n${css}\n${themeOut}\n</style>`);
  page = swap(page, '<link rel="stylesheet" href="fanren-login.css">', `<style>\n${loginCss}\n</style>`);
  page = swap(page, '<link rel="icon" href="icon.svg" type="image/svg+xml">', `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(iconSvg.trim())}" type="image/svg+xml">`);
  page = swap(page, '<script src="client.js"></script>', `${local ? script(engine) : ''}\n${script(client)}`);
  page = swap(page, '<script src="cave-panel.js"></script>', script(caveJs));
  page = swap(page, '<script src="title-rite.js"></script>', `${script(titleJs)}\n${script(gfx)}`);
  // 連線版由伺服器負責登入，不使用單機登入舞台
  page = swap(page, '<script src="fanren-login.js"></script>', local ? script(loginJs) : script("document.getElementById('login-stage')?.remove();"));
  page = page.replace(/<title>[^<]*<\/title>/, '<title>凡人修仙傳・三界篇｜圖形版</title>').replace(/(<span class="sub">)fanren-mud/, '$1圖形版');
  return { page: sanitizePureArtifact(page), gfxBytes: size, gfxGzipBytes };
}

async function main() {
  const { page, gfxBytes, gfxGzipBytes } = await build();
  const dist = path.join(ROOT, 'dist');
  await fs.mkdir(dist, { recursive: true });
  await fs.writeFile(path.join(dist, 'fanren-three-realms-graphic.html'), page.replace(/\r\n/g, '\n'), 'utf8');
  console.log(`已產出單檔 dist/fanren-three-realms-graphic.html（${(Buffer.byteLength(page) / 1024 / 1024).toFixed(2)} MB，離線可用；圖形層 ${(gfxBytes / 1024).toFixed(0)} KB，gzip ${(gfxGzipBytes / 1024).toFixed(0)} KB）`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
