# 凡人修仙傳・三界篇（fanren-mud-graphic）

《凡人修仙傳》純血三界修仙 MUD 的 **2.5D 等角圖形版**：引擎取自 `robertoshiu/fanren-mud`，由 `tools/sync-core.mjs` 同步，來源提交記在 `core/SOURCE.json`。於純文字引擎 `core/` 之上以非侵入式外殼 `gfx/` 疊加 HTML5 Canvas 等角畫面，零第三方 runtime 相依（Node.js ≥ 18 ESM＋原生 Canvas/SVG），可離線單檔遊玩或跑本地多人伺服器（WebSocket＋Telnet）。

## 快速開始

```bash
npm test            # 全套測試
node tests/browser/play.cjs   # 瀏覽器實測單檔版（需 playwright）
npm run check-world # 三界 43 板塊 1115 房（人界 13/287・靈界 14/369・仙界 16/459）靜態檢核
npm run build       # 產出單檔 dist/fanren-three-realms-graphic.html（離線直接開）
npm start           # 本地多人伺服器：HTTP http://127.0.0.1:8088/ ／ Telnet 127.0.0.1:4010
```

- 單檔離線版：直接用瀏覽器開啟 `dist/fanren-three-realms-graphic.html`（不需伺服器；存檔在瀏覽器 `fanren-gfx:` 命名空間）。
- 本地多人版：`npm start` 後開 `http://127.0.0.1:8088/`（WS／`web` ESM 直載），或 `telnet 127.0.0.1 4010` 以純文字模式進入同一個世界。
- GitHub Pages：`.github/workflows/pages.yml` 於 push 時跑檢核／測試／打包並部署 `dist/fanren-three-realms-graphic.html`（複製為 `index.html`）。

## 引擎同步

`core/`、`web/save-guard.js`、`web/save-ui.js`、`tools/pure-text.mjs` 一律由文字版複製，**不要在這裡修改**：

```bash
node tools/sync-core.mjs ../fanren-mud           # 同步（來源須已提交）
node tools/sync-core.mjs --check                 # 檢查 core/ 沒有被改過（CI 會跑）
```

圖形版自己的玩法（洞府、煉寶爐）放在 `ext/`，由 `ext/index.js` 掛到引擎上。`gfx/` 只接收 `ext/packets.js` 產生的資料，不匯入引擎。

## 目錄結構

```
core/                   文字版引擎（同步而來，勿改）
  fanren-realms.js      14 階統一境界表 UNIFIED_THREE_REALMS
  daemons/              引擎 daemon
  commands/             指令
  content/              人／靈／仙三界內容（板塊、勢力、藝術、法寶、靈草、劇情、無常盟…）
ext/                    圖形版擴充：洞府、煉寶爐、圖形封包（packets.js）
gfx/                    圖形層（不匯入引擎）
  index.js              入口：接收資料、錯誤退回純文字、自動畫質、設定視窗
  stage.js              場景橫幅與戰鬥舞台；battle.js 戰鬥時間軸；fightlog.js 戰鬥文字合併
  landscape.js ink.js   多層山水與筆法；biomes.js 地標與地貌登錄；biomes-*.js 各地貌
  figures.js            七種體型剪影與姿態；looks*.js 十二位要角；effects.js 招式與靈根特效；particles.js 天氣、靈氣、火花
  map-skin.js           斜角地圖與浮空島總覽（SVG）
  map-motifs.js         地圖的地貌配色與小景物
  map-isles.js          43 座浮空島各自的島形與地標
  palette.js            十二時辰、靈根配色；icons.js 64 個圖示；theme.css 樣式
  panels.js             洞府、煉寶爐分頁
  ceremony.js           破境與飛昇的播放、跳過與退路；rite-flat.js 2D 版
  showcase.js           法寶閣、三界星圖
  gl/                   WebGL 2 薄層、程序化模型、儀式場面、法寶、星圖（用時才建立）
web/
  local-graphic.js       單機入口（命名空間 fanren-gfx:）
  save-transfer.js       文字版與舊圖形版存檔轉換
  其餘檔案               由文字版同步的介面、登入與存檔
server/                  http.js（靜態＋WS）、ws.js、telnet.js、storage-fs.js、main.js
tools/
  bundle.mjs             ESM→IIFE 單檔打包器（引擎＋外殼＋CSS 全內嵌）
  check-world.mjs        三界世界拓撲與內容靜態檢核
tests/                   單元測試；tests/browser/play.cjs 為瀏覽器實測
dist/                    建置輸出 dist/fanren-three-realms-graphic.html
```

## 圖形資料

由引擎的 `view` 模組送出：`room.scene`、`actors`、`sky`、`combat`、`fightText`、`ceremony`。欄位見文字版 `docs/client-protocol.md` 的「圖形版資料」。產生這些資料不影響遊戲結果。

## 畫質

「⋯」或頂欄的「畫面設定」可選純文字、標準、華麗。圖形出錯時自動改用純文字，遊戲與存檔不受影響。

## 開局出身與存檔遷移

1. 人界凡人正傳：L1 越國七玄門外院。
2. 靈界化神飛昇：L987 灵界飛昇台（可加靈根參數）。
3. 靈界本土凡人：L1 風元邊陲。
4. 仙界真仙直通：L2027（直接持有無常盟面具）。
5. `import`：貼上 `fanren-mud` 舊存檔或 `ascend export` 飛昇玉簡 JSON。

存檔使用獨立命名空間 `fanren-gfx:`，不覆寫文字版的 `fanren-mud:`。「匯入存檔」可讀文字版封包、單一角色存檔與舊圖形版封包，匯入時保留其他既有角色；內容損毀或被竄改會拒絕，不改動現有存檔。`reset` 可在保留帳號、角色名與偏好的情況下回到起點，洞府與煉寶爐會一併清空。

## 修仙洞府與天火煉寶爐

- **洞府（`cave`／`ext/daemons/cave-abode.js`）**：築基初期（L230）可於靈脈開闢 16×16 格網洞府，鋪設玉磚靈路、聚靈大陣、靈藥園、丹房、傀儡室、護洞禁制。聚靈大陣每分鐘凝聚靈石並提升效率；儲備不足僅進入「陣法休眠凍結」，補充後立即恢復，**絕不毀損建築**。靈藥園可種植三界靈草，歷百年→千年→萬年收成；丹房與傀儡室離線結算上限 8 小時；護洞禁制抵禦魔劫餘孽／仇家尋仇（失敗僅損部分儲備，建築無損）；單機可招募模擬散修任護洞弟子。
- **洞府預設格局**：不必逐格 `cave build`，開闢時即可在洞府分頁點選（或 `cave open <格局>`），開闢後也能 `cave preset <格局>` 一鍵易型。四種以洞府中心對稱的格局：`array` 靈脈聚靈府（八座聚靈大陣、四角禁制，主打靈石與修煉）、`garden` 百草丹廬（八塊靈藥園＋雙丹房，主打靈草與離線煉丹）、`puppet` 大衍傀儡府（四間傀儡室＋六道禁制，主打傀儡溫養與守衛）、`balanced` 四象均衡府（玉磚十字分四象，各設施均衡）。只對變動的格位收建造費、被換掉的設施退回一半（與 `cave remove` 相同），格位不變的靈藥園靈草保留；會拆換既有設施時需 `yes`（面板上點兩下）確認。仍共用同一份格網，不改存檔格式。
- **天火煉寶爐（`furnace`／`ext/daemons/furnace.js`）**：結丹（L459）可開爐，整合 `flame.js` 異火（凡火→乾藍冰焰→五色寒焰→紫羅極火→太陽精火）。爐火階數決定詞綴池（破魔、神識增幅、法體共鳴、雷抗、劍陣威力、靈動、噬靈）；失敗僅耗靈石與法力，**絕不碎寶**，連續淬鍊 10 次必成。

## 無常盟與模擬修士

- 仙界真仙取得無常盟面具（青級／紅級代號如貉九、貉十一），「無常」分頁提供面具切換、神念懸賞、匿名拍賣出價與以物易物，並以警戒值（alert）提示風險。
- `core/daemons/sim.js` 驅動 111 門派 624 位模擬修士，依玩家所在位面分片心跳（其他位面每 5 tick 輪詢一次），移動、擺攤、交流與參與無常盟暗拍。

## 測試

- `npm test`：單元測試。`npm run test:browser`：瀏覽器實測（需要 playwright），可只跑一項，例如 `node tests/browser/play.cjs phone`。
- `npm run check-core`：確認引擎檔案與文字版同步來源一致。引擎本身的測試在文字版 repo。
