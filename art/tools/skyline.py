"""修天際線：原畫的山常比草模小一圈，留白的紙會被當成山而發白。
從天空往內找，連著天空、又像白紙的部分改判為天空。用法：python skyline.py <場景資料夾> 名稱…
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
D = sys.argv[1]
for n in sys.argv[2:]:
    dm = Image.open(f'{D}/{n}.depth.webp').convert('RGB'); r, g, b = (np.asarray(c) for c in dm.split()); H, W = g.shape
    p = np.asarray(Image.open(f'{D}/{n}.webp').convert('RGB').resize((W, H), Image.LANCZOS)).astype(float) / 255
    sky = g < 90; paper = np.median(p[sky], 0) if sky.sum() > 500 else np.ones(3); like = (np.abs(p - paper).max(2) < .055) & (b < 110)      # 只動遠景
    near = nd.distance_transform_edt(~sky) < W * .045
    grown = nd.binary_propagation(sky, mask=sky | (like & near)); land = nd.binary_opening(~grown, iterations=2)
    out = np.asarray(Image.fromarray(np.uint8(land * 255)).filter(ImageFilter.GaussianBlur(1.3))); out = np.minimum(out, np.maximum(g, 0))
    Image.merge('RGB', [Image.fromarray(c) for c in (r, out, b)]).save(f'{D}/{n}.depth.webp', lossless=True, method=6); print(n, '改判', round(float(((g > 128) & (out < 128)).mean() * 100), 2), '%')
