# 凡人修仙傳・三界篇（fanren-mud-graphic）

《凡人修仙傳》純血三界修仙 MUD 的 **2.5D 等角圖形版**：引擎取自 `robertoshiu/fanren-mud`，由 `tools/sync-core.mjs` 同步，來源提交記在 `core/SOURCE.json`。於純文字引擎 `core/` 之上以非侵入式外殼 `gfx/` 疊加 HTML5 Canvas 等角畫面，零第三方 runtime 相依（Node.js ≥ 18 ESM＋原生 Canvas/SVG），可離線單檔遊玩或跑本地多人伺服器（WebSocket＋Telnet）。

## 快速開始

```bash
npm test            # 全套測試
node tests/browser/play.cjs   # 瀏覽器實測單檔版（需 playwright）
npm run check-world # 三界 43 板塊 1372 房（人界 13/345・靈界 14/459・仙界 16/568）靜態檢核
npm run build       # 產出單檔 dist/fanren-three-realms-graphic.html（離線直接開）
npm start           # 本地多人伺服器：HTTP http://127.0.0.1:8088/ ／ Telnet 127.0.0.1:4010
```

- 單檔離線版：直接用瀏覽器開啟 `dist/fanren-three-realms-graphic.html`（不需伺服器；存檔在瀏覽器 `fanren-gfx:` 命名空間）。
- 本地多人版：`npm start` 後開 `http://127.0.0.1:8088/`（WS／`web` ESM 直載），或 `telnet 127.0.0.1 4010` 以純文字模式進入同一個世界。
- GitHub Pages：`.github/workflows/pages.yml` 於 push 時跑檢核／測試／打包並部署 `dist/fanren-three-realms-graphic.html`（複製為 `index.html`）。

## 線上版（水墨原畫，製作中）

在同一個遊戲上加掛原畫繪圖層（`online/`），所有房間依地貌使用八張原畫場景，人物與生物依身分使用 26 套原畫（各有受擊、倒地等姿勢）；不支援 WebGL 2 的裝置沿用原本畫面。離線單檔不含這一層。

```bash
cd online && npm install && cd ..
node tools/build-online.mjs        # 輸出 .work/online/，需用網頁伺服器開啟
node tests/browser/online.cjs      # 實際開局、走路、戰鬥、手機與退路檢查
```

素材製作流程見 `art/README.md`，來源與授權見 `art/assets-license.md`。

## 引擎同步

`core/`、`web/save-guard.js`、`web/save-ui.js`、`tools/pure-text.mjs` 一律由文字版複製，**不要在這裡修改**：

```bash
node tools/sync-core.mjs ../fanren-mud           # 同步（來源須已提交）
node tools/sync-core.mjs --check                 # 檢查 core/ 沒有被改過（CI 會跑）
```

圖形版自己的玩法（煉寶爐、展示分頁）放在 `ext/`；洞府已併入引擎，由 `ext/index.js` 掛到引擎上。`gfx/` 只接收 `ext/packets.js` 產生的資料，不匯入引擎。

## 目錄結構

```
core/                   文字版引擎（同步而來，勿改）
  fanren-realms.js      14 階統一境界表 UNIFIED_THREE_REALMS
  daemons/              引擎 daemon
  commands/             指令
  content/              人／靈／仙三界內容（板塊、勢力、藝術、法寶、靈草、劇情、無常盟…）
ext/                    圖形版擴充：煉寶爐、圖形封包（packets.js）
gfx/                    圖形層（不匯入引擎）
  index.js              入口：接收資料、錯誤退回純文字、自動畫質、設定視窗
  stage.js              場景橫幅與戰鬥舞台；battle.js 戰鬥時間軸；fightlog.js 戰鬥文字合併
  landscape.js ink.js   多層山水與筆法；biomes.js 地標與地貌登錄；biomes-*.js 各地貌
  moves.js              招式編排：依武功類別與招名決定兵器、架式與分段動作
  figures.js            姿態與體型分派；figures-xian.js、anatomy.js、face.js 人物；beasts.js、creatures.js 生物；effects.js 招式與靈根特效；particles.js 天氣、靈氣、火花
  map-skin.js           斜角地圖與浮空島總覽（SVG）
  map-motifs.js         地圖的地貌配色與小景物
  map-isles.js          43 座浮空島各自的島形與地標
  palette.js            十二時辰、靈根配色；icons.js 64 個圖示；theme.css 樣式
  panels.js             煉寶爐分頁（洞府分頁與稱號敕封由文字版同步：web/cave-panel.js、web/title-rite.js）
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

- **定點野外大洞府（`cave`，引擎 `core/daemons/cave-abode.js`）**：取代舊的 16×16 格網洞府。築基（L230）起於野外 `cave open` 開闢，隨機從該格上／下方向掛接秘徑；人界 4 房、靈界 7 房、仙界 10 房。等級不足的外人看不到入口，闖入須破護洞禁制與護府大陣；護衛（預設靈傀、後備道侶、已部署傀儡）見侵入者主動開戰，伏誅者戰利品自動進洞府倉庫。洞內打坐與渡劫有加成；另有三界 47 座原著人物／奇人／妖獸專屬洞府（`cave npcs`）與 9 座每 20 分鐘在野外移轉的無主古修遺跡（`cave ruins`）。洞府分頁有平面圖（點兩下直達房間）、防務、倉庫、護衛駐守、擴建、賓客、遷洞，以及三界洞府與遺跡情報。舊格網洞府存檔載入時退回一半設施造價與儲備靈石。
- **天火煉寶爐（`furnace`／`ext/daemons/furnace.js`）**：結丹（L459）可開爐，整合 `flame.js` 異火（凡火→乾藍冰焰→五色寒焰→紫羅極火→太陽精火）。爐火階數決定詞綴池（破魔、神識增幅、法體共鳴、雷抗、劍陣威力、靈動、噬靈）；失敗僅耗靈石與法力，**絕不碎寶**，連續淬鍊 10 次必成。

## 稱號敕封

獲得稱號時依稱號意象播放敕封動畫，並附一句專屬題詞；點右側名字開「稱號匣」可重看。開關沿用「畫面設定」的動畫選項：關閉或純文字畫質時只顯示一行提示。

## 無常盟與模擬修士

- 仙界真仙取得無常盟面具（青級／紅級代號如貉九、貉十一），「無常」分頁提供面具切換、神念懸賞、匿名拍賣出價與以物易物，並以警戒值（alert）提示風險。
- `core/daemons/sim.js` 驅動 111 門派 624 位模擬修士，依玩家所在位面分片心跳（其他位面每 5 tick 輪詢一次），移動、擺攤、交流與參與無常盟暗拍。

## 戰鬥演出

- 每類武功有自己的兵器、架式與動作，分蓄勢、出手、收勢三段：劍（刺、削、撩、旋身、御劍）、刀（劈、橫斬、拖刀）、鞭（甩、纏）、棍（掃、砸）與槍（平刺）、拳腳（拳、掌、指、爪、腿）、術法（靈球、符、印、鐘、天降、光矢、飛刃、扇、纏縛）；妖獸依體型撲、咬、甩尾、俯衝、盤擊、螫刺、重砸。
- 打法由招名判斷（例如「掌」推出掌印、「符」飛出黃符），看不出來的普攻輪替使用。顏色只代表靈根屬性，沒有屬性時用各類兵器的本色。
- 戰鬥時舞台加高（桌機約 35%、手機約 26% 視窗高），結束 7 秒後收回；人物分前後兩排，頂端只留主角與目前對手的血條，其他敵人的血量在腳下。
- 新增招式：在 `gfx/moves.js` 加影格與招名對應，在 `gfx/effects.js` 的 `CUTS` 加軌跡；用 `node tools/effect-sheet.cjs <資料夾>` 產出總表檢查。
- 人物：`gfx/figures-xian.js`（姿態、裙襬、飄髮與疊放順序）、`gfx/anatomy.js`（頸、胸、肩、袖、手：皮膚與衣袖都是整片，共用一個光源與一套勾線，衣襟一律右衽）、`gfx/visage.js`（骨相：每個人的臉型、眼、眉、鼻、口、鬚、髮際；要角各有專屬，魔、鬼、夜叉、妖、屍另有頭骨與五官，普通人由名字抽取重組）、`gfx/face.js`（依骨相畫臉、髮、冠）、`gfx/cloth.js`（布片、髮束、金屬等共用筆法）。造型規格在 `gfx/attire.js`（依身分與境界）與 `gfx/attire-looks.js`（十二位要角）；改規格就能換裝，不必動畫法。神情（`mood`，見 `face.js` 的 `MOODS`）與站姿（`gesture`，見 `figures-xian.js` 的 `GESTURES`）也在規格裡；飄動的頻率一律用 3.2 秒週期的整數倍，待機才能首尾相接。
- 生物：`gfx/creatures.js` 的 `RULES` 決定物種，四足獸與飛禽畫在 `gfx/beasts.js`，其餘在 `DRAW`。物品圖示在 `gfx/items.js`。用 `node tools/cast-sheet.cjs <資料夾>`、`node tools/look-sheet.cjs <資料夾>` 檢查。
- 效能：人物細節多，`gfx/finish.js` 把畫好的影格存起來重複使用，補畫交給背景執行緒（`gfx/atelier.js`）；瀏覽器不支援時自動改在主畫面作畫。
- 天空、雲海、浮空仙山在 `gfx/scenery.js`；立繪卡在 `gfx/card.js`。
- 活景（流雲、飛鳥、落花、光束等）在 `gfx/ambience.js`；頭像在 `gfx/portrait.js`。
- 光源：畫風景時用 `ink.js` 的 `halo()` 畫的光會自動登記，`gfx/lights.js` 讓它們閃動並替附近的人物染色，不必另外標位置。
- 首領登場在 `gfx/boss.js`（氣焰顏色依名號，見 `AURA`）；登入頁的開場畫在 `gfx/opening.js`。
- 聲音全部現場合成，在 `gfx/sound.js`，預設關閉；改完跑 `node tools/sound-check.cjs` 確認每個音效有聲、不爆音。

## 測試

- `npm test`：單元測試。`npm run test:browser`：瀏覽器實測（需要 playwright），可只跑一項，例如 `node tests/browser/play.cjs phone`。
- `npm run check-core`：確認引擎檔案與文字版同步來源一致。引擎本身的測試在文字版 repo。
