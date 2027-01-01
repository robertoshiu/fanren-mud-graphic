# 素材來源與授權

用途：不營利、個人研究。**部分美術由 AI 生成**，公開前皆經人工檢視。

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| `lab/phase0/assets/cliff.color.webp` | 自製 Blender 草模，經模型重繪，放大到 1280×800 | FLUX.2 [klein] 4B（Apache 2.0，版本 `e7b7dc27f91d`） | `art/jobs/phase0.json` 的 `cliff_v3` |
| `cliff.normal.webp`、`cliff.depth.webp` | 由同一草模算出 | Blender 5.3.1 | — |
| `hero.color.webp` | 文字產圖後去背 | FLUX.2 [klein] 4B；BiRefNet lite（MIT） | 同上，`hero_c` |
| `hero.normal.webp` | 由深度推算 | Depth Anything V2 Small（Apache 2.0） | — |
| `fx/slash.*`、`fx/spark.png` | 程式自製 | Effekseer 1.80.8（MIT） | `art/effekseer/slash.py` |

## 階段一（`lab/phase1/assets/`）

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| `A.cliff.webp`、`B.cliff.webp`、`C.cliff.webp` | 同一草模重繪成三種畫風，再放大到 2048×1280 | FLUX.2 [klein] 4B（Apache 2.0）；Real-ESRGAN x4plus（BSD-3） | `art/jobs/phase1.json` 的 `A2_cliff`、`B_cliff`、`C_cliff` |
| `A.hero.*` | 沿用階段零 `hero_c` | 同階段零 | `art/jobs/phase0.json` |
| `B.hero.*`、`C.hero.*` | 以 `hero_c` 為參考圖重繪 | 同階段零人物 | `B_hero`、`C_hero` |
| `cliff.normal.webp`、`cliff.depth.webp`、`fx/*` | 同階段零 | 同階段零 | — |

## 階段二（`online/assets/`）

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| `scenes/cliff.webp`、`scenes/yard.webp` | 自製 Blender 草模（`luori_wide.py`、`qixuan_yard.py`）重繪後放大 | FLUX.2 [klein] 4B（Apache 2.0）；Real-ESRGAN（BSD-3） | `art/jobs/phase2-final.json` 的 `s_cliff2`、`s_yard2` |
| `scenes/*.normal.webp`、`*.depth.webp` | 由同一草模算出 | Blender 5.3.1 | — |
| `cast/*` 待機 | 文字產圖；男主角以階段一人物為參考 | FLUX.2 [klein] 4B；BiRefNet lite（MIT） | `phase2-cast.json`；`youth`、`maid` 用 `phase2-final.json` |
| `cast/*` 動作 | 以各自待機圖為參考重繪 | 同上 | 劍招用 `phase2-final.json`，獸類與曲魂用 `phase2-cast.json` |
| `cast/*.n.webp` | 由深度推算 | Depth Anything V2 Small（Apache 2.0） | — |
| `fx/*.json` | 程式自製 | Effekseer 1.80.8（MIT） | `art/effekseer/strikes.py` |

## 階段二修訂（`online/assets/`）

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| `scenes/{town,grove,cave,steppe,water,altar}.*` | 自製 Blender 草模（`zone_sets.py`）重繪後放大；渡口、陣台各手修一處瑕疵 | FLUX.2 [klein] 4B（Apache 2.0）；Real-ESRGAN（BSD-3） | `art/jobs/zones.json`；竹林、洞窟用 `z_grove2`、`z_cave2` |
| `cast/*` 受擊、格擋、倒地、起手、躍劈、施法、行走 | 以各自待機圖為參考重繪；`hero.hurt` 用 `i_hero_hurt2` 並去除多餘劍刃 | FLUX.2 [klein] 4B；BiRefNet lite（MIT） | `art/jobs/motion.json`、`zones.json` |
| 其餘人物與生物 | 文字產圖，動作以各自待機圖為參考 | 同上 | `art/jobs/zones.json` |
| `fx/{stab,hit,parry,dust}.json` | 程式自製 | Effekseer 1.80.8（MIT） | `art/effekseer/strikes.py` |

## 階段三第一批

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| `title/*.webp` | 以主角站姿為參考繪製後放大；仙界一張另做頭飾修正 | FLUX.2 [klein] 4B（Apache 2.0）；Real-ESRGAN（BSD-3） | `art/jobs/wave1.json` 的 `t_renjie`、`t_lingjie`、`t_xianjie3` |
| `title/*.depth.webp` | 由原畫推算 | Depth Anything V2 Small（Apache 2.0） | — |
| `scenes/{ice,volcano,demon,void,hall,sea,steppe,water}.*` | 自製 Blender 草模重繪後放大 | 同階段二 | `wave1.json`；大殿、草原、渡口、星海用編號 2 的版本 |
| 新增人物與生物、重畫姿勢 | 人物動作以站姿為參考；獸類出招只用文字 | FLUX.2 [klein] 4B；BiRefNet lite（MIT） | `wave1.json`、`review.json` |

## 階段三第二批（首領）

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| 23 套首領、9 位要角的出招 | 站姿以文字產圖；人形動作以站姿為參考；巨獸出招只用文字。造型依遊戲內文字描述原創設計 | FLUX.2 [klein] 4B（Apache 2.0）；BiRefNet lite（MIT）；Depth Anything V2 Small（Apache 2.0） | `art/jobs/boss.json`（由 `make_boss.py` 產生） |

## 階段三第三批（場景）

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| 60 張場景（含重製最早的 14 張） | 自製彩色草圖定構圖，再作畫、放大，由畫反推深度與法線 | 草圖：Blender（GPL，僅工具）；FLUX.2 [klein] 4B（Apache 2.0）；Real-ESRGAN（BSD-3）；Depth Anything V2 Small（Apache 2.0） | `art/jobs/scenes.json`（由 `make_scenes.py` 產生）、`art/blender/scene_sets.py` |

## 首領與道侶・第三批

| 素材 | 來源 | 模型與授權 | 重建 |
| --- | --- | --- | --- |
| 35 套人物、巨獸與巨傀 | 只用文字描述，動作以自己的站姿為參考（三首魔蛟另有自製草圖） | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_boss2.py` → `boss2.json`、`art/tools/paint.py`、`art/tools/cast.py`、`art/tools/pack.py` |

## 地圖

| 素材 | 來源 | 模型與授權 | 重建 |
| --- | --- | --- | --- |
| 54 種地磚、43 座浮空島 | 以本專案既有的向量地圖為構圖參考。切格去背為自製程式 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_map.mjs` → `map.json`、`art/tools/paint.py`、`art/tools/map.py` |
| 三界底圖 | 只用文字描述 | 同上 | 同上 |

## 法術、飛劍與近戰

| 素材 | 來源 | 模型與授權 | 重建 |
| --- | --- | --- | --- |
| 58 個法術、兵器與拳腳圖樣 | 飛劍、飛彈、浪、天降與全部近戰圖樣以自製輪廓草圖為參考，其餘只用文字描述。切格去背為自製程式 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_fx.py` → `fx.json`、`art/tools/paint.py`、`art/tools/fx.py` |
| 八卦法陣、閃電、光柱 | 自製程式繪製 | 無 | `art/tools/fx.py` |

## 物品圖示

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| 166 件物品圖示 | 每張圖集九件；兵器、衣冠、書籍、器皿以自製輪廓草圖為參考。切格去背為自製程式 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/items.json`（由 `make_items.py` 產生）、`art/tools/item_sketch.py` |

## 御劍雲海

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| 三界天幕、雲團、雲面筆觸、漂浮小景、仙鶴 | 只用文字描述。切格去背為自製程式 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_fly.py` → `fly.json`、`art/tools/paint.py`、`art/tools/fly.py` |
| 主角御劍背影四張 | 以本專案的主角站姿為參考；原圖中的劍以程式去除 | FLUX.2 [klein] 4B（Apache 2.0）、BiRefNet（MIT） | 同上 |
| 43 座島的立體浮雕 | 本專案的地圖原畫，放大後估計深度 | Real-ESRGAN（BSD-3）、Depth Anything V2 Small（Apache 2.0） | `art/tools/fly.py` |
| 飛劍、光橋、光柱、雲面起伏 | 自製程式即時繪製 | 無 | `online/flight/world.js` |

## 洞府

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| 十間房的地面與牆面、三界洞天遠景、岩石與石板 | 只用文字描述。裁邊、去大塊明暗為自製程式 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_cave.py` → `cave.json`、`art/tools/paint.py`、`art/tools/cave.py` |
| 36 件陳設（丹爐、玉台、寶箱、陣旗、石獅等）與月洞門、石門 | 只用文字描述。去背、去影子、收邊為自製程式 | FLUX.2 [klein] 4B（Apache 2.0）、BiRefNet（MIT） | 同上 |
| 牆面與陳設的立體浮雕 | 由上述原畫放大後估計深度 | Real-ESRGAN（BSD-3）、Depth Anything V2 Small（Apache 2.0） | `art/tools/cave.py` |
| 山體、走道、地脈流光、雲霧、微粒 | 自製程式即時產生 | 無 | `online/cave/world.js` |

## 儀式與法寶

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| 24 件法寶的原畫 | 只用文字描述；數量或輪廓有要求的七件以自製草圖為構圖參考 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_relic.py` → `relic.json`、`art/tools/relic_sketch.py`、`art/tools/paint.py` |
| 24 件法寶的立體模型 | 自製程式由原畫輪廓長出形體並取面，再把原畫投影回去；沒有使用生成式 3D 模型 | 自製；scikit-image（BSD-3）、fast-simplification（MIT）、Real-ESRGAN（BSD-3）、Depth Anything V2 Small（Apache 2.0） | `art/tools/carve.py` |
| 打坐與飛昇的主角（男女） | 以本專案的主角站姿為參考 | FLUX.2 [klein] 4B（Apache 2.0）、BiRefNet（MIT） | 同上、`art/tools/rite.py` |
| 孤峰、天門、法輪、金蓮、劫雲與霞光天幕、藏寶閣 | 只用文字描述。去背與浮雕為自製程式 | FLUX.2 [klein] 4B（Apache 2.0） | 同上 |
| 雷、陣紋、光柱、通道、雲海 | 自製程式即時繪製 | 無 | `online/rite/world.js` |

## 主角衣裝

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| 7 套衣裝，男女各 9 個動作 | 以本專案的主角原畫為參考，只換衣服；動作圖另以抹掉劍的衣服樣張為參考 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_outfit.py` → `outfit-idle.json`、`outfit-pose.json`、`art/tools/unsword.py` |
| 7 套衣裝的打坐與飛昇背影 | 同上，以主角的打坐與飛昇圖為參考 | FLUX.2 [klein] 4B（Apache 2.0） | 同上 |
| 去背、法線、比例 | 去背與深度用模型，其餘為自製程式；比例沿用布衣的量測 | BiRefNet（MIT）、Depth Anything V2 Small（Apache 2.0） | `art/tools/dress.py`、`art/tools/rite.py` |
| 青布道袍與同套不同色的衣甲 | 執行時染色，不另外畫圖 | 無 | `gfx/wear.js` |

## 主角兵器

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| 39 件兵器原畫 | 只用文字描述；劍、刀、棍、戟與冰索以自製輪廓草圖定形 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_arms.py` → `arms.json`、`art/tools/arm_sketch.py` |
| 另外 13 件 | 沿用本專案的法寶原畫 | 同「儀式與法寶」 | `art/tools/arms.py` 的 `RELIC` |
| 站立、格擋、躍劈的「沒有劍」版本 48 張 | 以本專案同一張動作圖為參考改畫，只取用被劍擋住的部分 | FLUX.2 [klein] 4B（Apache 2.0）；去背 BiRefNet（MIT） | `art/jobs/make_bare.py` → `bare.json` |
| 主角動作圖拿掉原本的劍、手指遮罩、握點 | 自製程式；上面三個動作嵌入「沒有劍」版本，其餘六個動作以周圍顏色補 | 自製；OpenCV（Apache 2.0）、SciPy（BSD-3） | `art/tools/disarm.py`、`art/tools/grip.py` |
| 同款不同階的兵器 | 執行時染色，不另外畫圖 | 無 | `online/armory.js` |

## 主角配件

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| 30 件配件原畫（冠 12、靴 10、護心鏡 4、玉帶、玉珮 2、面具） | 只用文字描述 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_gear.py` → `gear.json`；重畫的 15 件種子加 40 |
| 16 件浮在身邊的法寶 | 沿用本專案的物品圖示 | 同「物品圖示」 | `art/tools/gear.py` 的 `FLOAT` |
| 手套、護手、護腕 | 執行時把原畫手上的顏色換成別的材質，不另外畫圖 | 無 | `online/gears.js` 的 `MATS` |
| 頭、胸、腰、腳的位置，鞋與手的遮罩 | 人工在布衣原型上標記，再由程式換算 | 自製；OpenCV（Apache 2.0）、SciPy（BSD-3） | `art/tools/wear.py`、`art/tools/gearmap.py` |
| 其餘動作「沒有劍」的局部 80 張 | 以本專案同一張動作圖的局部為參考改畫，再貼回 | FLUX.2 [klein] 4B（Apache 2.0）；去背 BiRefNet（MIT） | `art/jobs/make_fix.py` → `fix.json` |

## 引擎 v157 的新內容

| 素材 | 製作方式 | 模型或工具與授權 | 種子與提示詞 |
| --- | --- | --- | --- |
| 八位新人物共 29 個姿勢 | 站姿只用文字描述；動作以同一人的站姿為參考（暗獸除外） | FLUX.2 [klein] 4B（Apache 2.0）；去背 BiRefNet（MIT） | `art/jobs/make_boss3.py` → `boss3.json` |
| 九件新物品圖示 | 只用文字描述 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_items.py` 的 `v157` |
| 青竹靈棍、烏龍奪、天狐化血刀、萬劍圖 | 只用文字描述；棍與刀以自製輪廓草圖定形 | FLUX.2 [klein] 4B（Apache 2.0） | `art/jobs/make_arms.py` 的 `LATE`；萬劍圖種子 4320 |
| 其餘新兵器、飾品、衣甲與 30 多位人物 | 沿用本專案既有原畫，部分換色 | 無 | `online/armory.js`、`online/gears.js`、`gfx/wear.js`、`online/catalog.js` |

量測工具：YuNet 人臉偵測（MIT），只用於校準比例，不隨遊戲發行。

程式相依：Three.js 0.188.0（MIT）、esbuild 0.25.0（MIT，僅建置用）。

未使用任何既有動畫、漫畫或遊戲圖像作為參考。
