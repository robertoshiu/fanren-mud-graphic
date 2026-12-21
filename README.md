# 凡人修仙傳・三界篇（fanren-mud-graphic）

《凡人修仙傳》純血三界修仙 MUD 的 **2.5D 等角圖形版**：由 `robertoshiu/fanren-mud` v122（commit `0172461`）核心無損遷移，於純文字引擎 `core/` 之上以非侵入式外殼 `gfx/` 疊加 HTML5 Canvas 等角畫面，零第三方 runtime 相依（Node.js ≥ 18 ESM＋原生 Canvas/SVG），可離線單檔遊玩或跑本地多人伺服器（WebSocket＋Telnet）。

## 快速開始

```bash
npm test            # 全套 20 項測試（純度／拓撲／存檔遷移／洞府煉寶／圖形外殼／單檔打包）
npm run check-world # 三界 32 板塊、規格 672 房主幹（實掛 709 房）、14 階境界靜態檢核
npm run build       # 產出單檔 dist/fanren-three-realms-graphic.html（離線直接開）
npm start           # 本地多人伺服器：HTTP http://127.0.0.1:8088/ ／ Telnet 127.0.0.1:4010
```

- 單檔離線版：直接用瀏覽器開啟 `dist/fanren-three-realms-graphic.html`（不需伺服器；存檔在瀏覽器 `fanren-gfx:` 命名空間）。
- 本地多人版：`npm start` 後開 `http://127.0.0.1:8088/`（WS／`web` ESM 直載），或 `telnet 127.0.0.1 4010` 以純文字模式進入同一個世界。
- GitHub Pages：`.github/workflows/pages.yml` 於 push 時跑檢核／測試／打包並部署 `dist/fanren-three-realms-graphic.html`（複製為 `index.html`）。

## 三界世界規模

| 位面 | 境界區間 | 板塊 | 規格主幹房數 | 實掛房數 |
|---|---|---|---|---|
| 人界（renjie） | L1–L1110 | 9 | 168 | 168 |
| 靈界（lingjie） | L1–L2026 | 8 | 168 | 205（168 主幹＋37 地淵等縱向擴充） |
| 仙界（xianjie） | L2027–L4599 | 15 | 336 | 336 |
| 合計 | L1–L4599 | 32 | 672 | 709 |

> 規格書主幹配額為 672 房（168＋168＋336）；`fanren-mud` v122 實際多出 37 間靈界縱向擴充房（地淵等），全數保留無損遷移。`tools/check-world.mjs` 同時驗證「規格主幹配額 672」與「實掛 709」、32 板塊、62 座雙向傳送陣、最長單軸走廊 ≤ 5、無孤立房／重複座標、`world.validate()` 零問題。

單一境界真相表：`core/fanren-realms.js` 的 `UNIFIED_THREE_REALMS`（14 階：凡人 L1 → 道祖 L4599，威壓係數 1.00× → 5.20×），驅動 UI 顯示、突破檢核、裝備門檻與戰鬥威壓。

## 目錄結構

```
core/                   純血三界引擎（文字 MUD，零外來作品殘留）
  three-realms-index.js 三界統一入口 createWorld()／restoreState()
  fanren-realms.js      14 階統一境界表 UNIFIED_THREE_REALMS
  daemons/              36+ 純血 daemon；新增 cave-abode.js（洞府）、furnace.js（天火煉寶爐）
  commands/             std, usr, skill, world, nav, fanren, lingjie, body, sect, leveling, cave, furnace…
  content/              人／靈／仙三界內容（板塊、勢力、藝術、法寶、靈草、劇情、無常盟…）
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

- **洞府（`cave`／`core/daemons/cave-abode.js`）**：築基初期（L230）可於靈脈開闢 16×16 格網洞府，鋪設玉磚靈路、聚靈大陣、靈藥園、丹房、傀儡室、護洞禁制。聚靈大陣每分鐘凝聚靈石並提升效率；儲備不足僅進入「陣法休眠凍結」，補充後立即恢復，**絕不毀損建築**。靈藥園可種植三界靈草，歷百年→千年→萬年收成；丹房與傀儡室離線結算上限 8 小時；護洞禁制抵禦魔劫餘孽／仇家尋仇（失敗僅損部分儲備，建築無損）；單機可招募模擬散修任護洞弟子。
- **天火煉寶爐（`furnace`／`core/daemons/furnace.js`）**：結丹（L459）可開爐，整合 `flame.js` 異火（凡火→乾藍冰焰→五色寒焰→紫羅極火→太陽精火）。爐火階數決定詞綴池（破魔、神識增幅、法體共鳴、雷抗、劍陣威力、靈動、噬靈）；失敗僅耗靈石與法力，**絕不碎寶**，連續淬鍊 10 次必成。

## 無常盟與 99 位模擬修士

- 仙界真仙取得無常盟面具（青級／紅級代號如貉九、貉十一），`wuchang-panel.js` 提供面具切換、神念懸賞、匿名拍賣出價與以物易物，並以警戒值（alert）提示風險。
- `core/daemons/sim.js` 驅動 99 位模擬修士分佈三界板塊與勢力，於等角地圖移動、擺攤、交流與參與無常盟暗拍。

## 純血邊界

`tests/fanren-gfx-purity.test.js` 掃描 `core/`、`gfx/`、`web/`、`server/`、`tools/` 與打包單檔，確保零 fss-mud／星團／法提瑪／機甲／西方奇幻等外來作品字樣；並驗證靈界藝術 `LINGJIE_ART_OWNERS`（青元劍訣／大庚劍陣／辟邪神雷僅屬青元宮一脈、元磁神光僅限 `special:yuanci` 機緣）與五子同心魔等 deploy 實體（1–3 槽）不列為法術技能。
