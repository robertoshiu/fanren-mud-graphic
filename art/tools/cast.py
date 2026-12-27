"""把一批人物原畫轉成線上版素材，並量出腳底位置與姿勢比例，寫成 cast.json。
用法：python cast.py <繪製資料夾> <輸出資料夾> <birefnet.onnx> <depth.onnx> [只處理的代號…]
比例：同一人物各姿勢以頭部大小對齊，不以圖高對齊，弓步才不會突然變高。
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
SRC, OUT, SEG, DEP = sys.argv[1:5]; ONLY = set(sys.argv[5:]); HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(OUT, exist_ok=True)
book = os.path.join(OUT, 'cast.json'); data = json.load(open(book)) if os.path.exists(book) else {}
NATIVE = {}
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('i_') and f.endswith('.png')): continue
    who, pose = f[2:-4].rsplit('_', 1)
    if ONLY and who not in ONLY: continue
    dst = os.path.join(OUT, f'{who}.{pose}')
    if os.path.exists(dst + '.webp') and not ONLY: continue
    subprocess.run([sys.executable, os.path.join(HERE, 'sprite.py'), os.path.join(SRC, f), dst, SEG, DEP, '768'], check=True, capture_output=True)
    os.replace(dst + '.color.webp', dst + '.webp'); os.replace(dst + '.normal.webp', dst + '.n.webp')
    a = np.asarray(Image.open(dst + '.webp').convert('RGBA'))[..., 3] > 110; H, W = a.shape
    low = np.where(a[int(H * .93):].any(0))[0]; rows = np.where(a.any(1))[0]; raw = Image.open(os.path.join(SRC, f))
    # 原圖上主體高度（像素）：同一批提示詞下，人物在原圖的大小可互相換算
    full = np.asarray(raw.convert('L'), np.float32); data.setdefault(who, {})[pose] = {'foot': round(float((low.min() + low.max()) / 2 / W), 3), 'wide': round(W / H, 3), 'span': round(float((low.max() - low.min()) / H), 3)}
    print(who, pose, (W, H), data[who][pose], flush=True)
json.dump(data, open(book, 'w'), indent=1, ensure_ascii=False)
