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
gfx/                    2.5D 等角圖形外殼（非侵入）
  index.html / style.css 水墨玄墨＋鎏金靈光主題（#0c1018／#d9b86c／#5cc8b8）
  main.js                WS 多人／Browser Local 單機雙模式啟動器
  bridge.js              6 組三界封包組裝＋文字→VFX 非侵入 hook
  renderer.js / biomes.js / camera.js    等角渲染、程序化三界地磚、鏡頭縮放／點地 A* 尋路
  paperdoll.js / vfx.js  修士紙娃娃（道袍／飛劍輪／靈獸／deploy 傀儡／法相）與修仙粒子
  hud.js / log-dock.js   氣血／精神／法力／體修共鳴、兩層招式熱鍵列、多頻道文字日誌與指令列
  panels/                atlas／realm／companion／cave／furnace／wuchang／inv-skill 七大面板
web/
  local-three-realms.js  單機核心橋接、PrefixedStorage（fanren-gfx: 命名空間）
  save-transfer.js       fanren-mud 舊存檔與飛昇玉簡無損遷移、checksum、原子回滾、原地 reset
server/                  http.js（靜態＋WS）、ws.js、telnet.js、storage-fs.js、main.js
tools/
  bundle.mjs             ESM→IIFE 單檔打包器（引擎＋外殼＋CSS 全內嵌）
  check-world.mjs        三界世界拓撲與內容靜態檢核
tests/                   純度、遷移、打包、圖形核心、洞府煉寶測試
dist/                    建置輸出 dist/fanren-three-realms-graphic.html
```

## 圖形封包協定（延伸既有 out／vitals／room／inv／skills／quest／shop／map／mode）

| 封包 | 欄位 |
|---|---|
| `gfx_scene` | `plane, roomId, biome, aura, gridW, gridH, tiles[], entities[{uid,name,realm,x,y,dir,paperdoll,swords,pet,deploys[],form,hpPct}], vfx[]` |
| `three_realms_map` | `activePlane, planes{renjie,lingjie,xianjie}, boards…, unlockedPortals[], currentRoom` |
| `realm_state` | `realmIndex, realmName, level, cap, bodyLevel, resonancePct, forms[], yuanciUnlocked, tribulationReady, stages[14]` |
| `cave_abode` | `unlocked, plane, tier, frozen, spiritStoneRate, grid[16][16], facilities[], gardenPlots[]` |
| `furnace_ui` | `targetUid, flames[], activeFlame, materials[], manaCost, previewAffixes[], pityCount` |
| `wuchang_ui` | `masks[], activeMask, points, alert, quests[], auction{cycle,items[],myBids}, barterOrders[]` |

## 開局出身與存檔遷移

1. 人界凡人正傳：L1 越國七玄門外院。
2. 靈界化神飛昇：L987 灵界飛昇台（可加靈根參數）。
3. 靈界本土凡人：L1 風元邊陲。
4. 仙界真仙直通：L2027（直接持有無常盟面具）。
5. `import`：貼上 `fanren-mud` 舊存檔或 `ascend export` 飛昇玉簡 JSON。

存檔使用獨立命名空間 `fanren-gfx:`，不覆寫 `fanren-mud:`。匯入時自動偵測舊封裝／角色紀錄／玉簡（HMAC-SHA256 驗證），補齊 14 階統一境界欄位與洞府初始結構；校驗失敗立即原子回滾。`resetCurrent()`／`resetCharacterInPlace()` 原地重置保留帳號 ID、角色名、密碼雜湊、存檔槽與 UI 偏好，可重新選擇三界出身。

## 修仙洞府與天火煉寶爐

- **洞府（`cave`／`ext/daemons/cave-abode.js`）**：築基初期（L230）可於靈脈開闢 16×16 格網洞府，鋪設玉磚靈路、聚靈大陣、靈藥園、丹房、傀儡室、護洞禁制。聚靈大陣每分鐘凝聚靈石並提升效率；儲備不足僅進入「陣法休眠凍結」，補充後立即恢復，**絕不毀損建築**。靈藥園可種植三界靈草，歷百年→千年→萬年收成；丹房與傀儡室離線結算上限 8 小時；護洞禁制抵禦魔劫餘孽／仇家尋仇（失敗僅損部分儲備，建築無損）；單機可招募模擬散修任護洞弟子。
- **天火煉寶爐（`furnace`／`ext/daemons/furnace.js`）**：結丹（L459）可開爐，整合 `flame.js` 異火（凡火→乾藍冰焰→五色寒焰→紫羅極火→太陽精火）。爐火階數決定詞綴池（破魔、神識增幅、法體共鳴、雷抗、劍陣威力、靈動、噬靈）；失敗僅耗靈石與法力，**絕不碎寶**，連續淬鍊 10 次必成。

## 無常盟與模擬修士

- 仙界真仙取得無常盟面具（青級／紅級代號如貉九、貉十一），`wuchang-panel.js` 提供面具切換、神念懸賞、匿名拍賣出價與以物易物，並以警戒值（alert）提示風險。
- `core/daemons/sim.js` 驅動 111 門派 624 位模擬修士，依玩家所在位面分片心跳（其他位面每 5 tick 輪詢一次），於等角地圖移動、擺攤、交流與參與無常盟暗拍。

## 純血邊界

`tests/fanren-gfx-purity.test.js` 掃描 `core/`、`gfx/`、`web/`、`server/`、`tools/` 與打包單檔，確保零 fss-mud／星團／法提瑪／機甲／西方奇幻等外來作品字樣；並驗證靈界藝術 `LINGJIE_ART_OWNERS`（青元劍訣／大庚劍陣／辟邪神雷僅屬青元宮一脈、元磁神光僅限 `special:yuanci` 機緣）與五子同心魔等 deploy 實體（1–3 槽）不列為法術技能。
