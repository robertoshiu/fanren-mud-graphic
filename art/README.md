# 美術產線（無 GPU）

產物放 `.work/`（不進版控），定案後才輸出到 `lab/` 或 `assets/`。需要 Python 3.13、`bpy`、`OpenEXR`、`torch`（CPU）、`diffusers`、`transformers`、`onnxruntime`、`scipy`、`pillow`。

| 步驟 | 指令 |
| --- | --- |
| 1 場景草模 | `python art/blender/luori_cliff.py .work/luori_cliff 1024 640 16` |
| 2 依草模繪製 | `python art/tools/paint.py <模型資料夾> art/jobs/phase0.json .work/paint` |
| 3 場景法線、深度 | `python art/tools/passes.py .work/luori_cliff/pass.exr lab/phase0/assets/cliff 1280 800` |
| 4 人物去背、法線 | `python art/tools/sprite.py .work/paint/hero_c.png lab/phase0/assets/hero <birefnet.onnx> <depth.onnx>` |
| 放大 | `python art/tools/upscale.py <RealESRGAN_x4plus.pth> 2048 輸入.png 輸出.webp` |
| 5 特效 | `python art/effekseer/slash.py <資料夾>`，再用 Linux 版 Effekseer：`Effekseer -cui -in slash.efkproj -e slash.efk`（需系統套件 `libopengl0`） |
| 6 檢查 | `cd lab && npm install`，再 `node phase0/check.cjs`、`node phase1/build.mjs && node phase1/check.cjs [截圖資料夾] [desk｜phone｜webgpu]` |

線上版（階段二起）：

| 步驟 | 指令 |
| --- | --- |
| 地貌草模 | `python art/blender/zone_sets.py <town｜grove｜cave｜steppe｜water｜altar> .work/z_town 1024 640 6` |
| 批次繪製（可中斷，重跑會略過已完成的） | `python art/tools/paint.py <模型資料夾> art/jobs/zones.json .work/paint` |
| 人物切圖、量測比例 | 定案原圖放 `.work/ready/i_<誰>_<姿勢>.png`，執行 `YUNET=<yunet.onnx> python art/tools/cast.py .work/ready art/cast <birefnet.onnx> <depth.onnx>`，自動更新 `online/cast.gen.js` |
| 合併成遊戲用檔 | `python art/tools/pack.py art/cast online/assets/cast online/cast.pack.js`（每人兩檔：站姿、其他動作） |
| 命中特效 | `python art/effekseer/strikes.py online/assets/fx <Effekseer>` |
| 檢查動作是否連貫 | `node tests/browser/film.cjs 輸出.jpg <duel｜kill｜guard> 起始毫秒 間隔毫秒 格數` |

姿勢名稱：`idle` 站立、`ready` 起手、`strike` 出招、`chop` 躍劈、`cast` 施法、`guard` 格擋、`hurt` 受擊、`down` 倒地、`walk` 行走。缺的姿勢會自動用最接近的代替，不必每人畫滿。

規則：底圖用均勻天光，不烘日照；提示詞寫明不要文字；人物提示詞寫明不要描邊線。
