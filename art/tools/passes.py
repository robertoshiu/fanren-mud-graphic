"""把 Blender 的 pass.exr 轉成遊戲用的法線（攝影機空間）與深度（1 近、0 遠）。
用法：python passes.py <pass.exr> <輸出前綴> <寬> <高> [攝影機俯仰角度]
"""
import math, sys
import numpy as np, OpenEXR
from PIL import Image, ImageFilter
src, out, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); pitch = math.radians(float(sys.argv[5]) if len(sys.argv) > 5 else 93.5)
P = {}
for p in OpenEXR.File(src, separate_channels=True).parts:
    for k, c in p.channels.items(): P[k] = c.pixels
get = lambda s: next(v for k, v in P.items() if k.endswith(s))
nx, ny, nz = (get(f'Normal.{a}') for a in 'XYZ'); z = get('Depth.Z')
c, s = math.cos(-pitch), math.sin(-pitch)                       # 世界 → 攝影機（只有俯仰）
n = np.dstack([nx, c * ny - s * nz, s * ny + c * nz]); sky = z > 1e4; n[sky] = (0, 0, 1)
n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-6)
near = float(z[~sky].min()); d = np.where(sky, 0, np.clip((near / np.maximum(z, near)) ** .55, .02, 1))
rs = lambda a: np.asarray(Image.fromarray(a.astype(np.float32)).resize((W, H), Image.LANCZOS))
n = np.dstack([rs(n[..., i]) for i in range(3)]); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-6)
Image.fromarray(np.uint8(np.clip(n * .5 + .5, 0, 1) * 255 + .5)).save(out + '.normal.webp', quality=92, method=6)
# 近物往外擴幾個像素：視差位移時背景跟著拉伸，不會在輪廓旁露出白邊
raw = np.uint8(np.clip(rs(d), 0, 1) * 255 + .5)
dm = Image.fromarray(raw).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.6))
land = Image.fromarray(np.uint8(np.clip(rs(~sky), 0, 1) * 255 + .5))
# R＝視差用深度（已擴張）、G＝景物遮罩（天空為 0）、B＝原始深度（算霧用）
Image.merge('RGB', (dm, land, Image.fromarray(raw))).save(out + '.depth.webp', lossless=True, method=6)
