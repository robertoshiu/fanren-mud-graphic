#!/bin/bash
# 場景收尾：裁紙邊、放大到 2048、反推深度與法線。用法：finish_scenes.sh <python> <原圖資料夾> <onnx 資料夾> 名稱[:in] …
set -e; PY=$1; SRC=$2; NET=$3; shift 3; HERE=$(cd "$(dirname "$0")" && pwd); OUT=$HERE/../../online/assets/scenes; L=()
for a in "$@"; do n=${a%%:*}; L+=("$SRC/s_$n.png" "$OUT/$n.webp"); done
CROP=48,32 "$PY" "$HERE/upscale.py" "$NET/esrgan.pth" 2048 "${L[@]}"; "$PY" "$HERE/relief.py" "$NET/depth.onnx" "$OUT" "$@"
