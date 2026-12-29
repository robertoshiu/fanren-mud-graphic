"""放大原畫：Real-ESRGAN x4（BSD-3）放大四倍後縮到目標寬度，補回筆觸與石紋邊緣。
用法：python upscale.py <模型.pth> <輸出寬> <輸入.png> <輸出.webp> [輸入 輸出 …]
"""
import os, sys, time
import numpy as np, torch
from PIL import Image
from spandrel import ModelLoader
torch.set_grad_enabled(False)
net = ModelLoader('cpu').load_from_file(sys.argv[1]).model.eval().to(torch.bfloat16).to(memory_format=torch.channels_last)
CX, CY = map(int, os.environ.get('CROP', '0,0').split(','))                # 先裁掉四周的紙邊：左右、上下各幾像素
W = int(sys.argv[2]); files = sys.argv[3:]
for src, out in zip(files[::2], files[1::2]):
    t = time.time(); im = Image.open(src).convert('RGB'); im = im.crop((CX, CY, im.width - CX, im.height - CY)); a = torch.from_numpy(np.asarray(im, np.float32) / 255).permute(2, 0, 1)[None]
    _, _, H0, W0 = a.shape; T, P = 256, 16; res = torch.zeros(1, 3, H0 * 4, W0 * 4)
    for y in range(0, H0, T):
        for x in range(0, W0, T):                                    # 分塊並留重疊，避免記憶體爆掉與接縫
            y0, x0, y1, x1 = max(y - P, 0), max(x - P, 0), min(y + T + P, H0), min(x + T + P, W0); h, w = min(T, H0 - y), min(T, W0 - x)
            o = net(a[:, :, y0:y1, x0:x1].to(torch.bfloat16).contiguous(memory_format=torch.channels_last)).float()
            res[:, :, y * 4:(y + h) * 4, x * 4:(x + w) * 4] = o[:, :, (y - y0) * 4:(y - y0 + h) * 4, (x - x0) * 4:(x - x0 + w) * 4]
    r = Image.fromarray(np.uint8(res[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255 + .5)).resize((W, round(H0 * W / W0)), Image.LANCZOS)
    r.save(out, quality=88, method=6) if out.endswith('.webp') else r.save(out); print(f'放大 {out} {r.size} {time.time() - t:.0f} 秒', flush=True)
