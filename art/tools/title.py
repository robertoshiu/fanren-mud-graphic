"""登入頁主視覺：放大到 2048 寬，並推算深度圖（白近黑遠，給視差與流霧用）。
用法：python title.py <RealESRGAN.pth> <depth.onnx> <輸出資料夾> 名稱=原畫.png …
"""
import os, subprocess, sys
import numpy as np, onnxruntime as ort
from PIL import Image, ImageFilter
esr, dep, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); s = ort.InferenceSession(dep, providers=['CPUExecutionProvider']); i = s.get_inputs()[0]
M, D = np.array([.485, .456, .406], np.float32), np.array([.229, .224, .225], np.float32)
for a in sys.argv[4:]:
    n, src = a.split('='); im = Image.open(src).convert('RGB'); x = (np.asarray(im.resize((14 * 62, 14 * 37), Image.BICUBIC), np.float32) / 255 - M) / D
    z = s.run(None, {i.name: x.transpose(2, 0, 1)[None]})[0].squeeze(); lo, hi = np.percentile(z, [1, 99.5]); z = np.clip((z - lo) / (hi - lo), 0, 1)
    Image.fromarray(np.uint8(z * 255)).resize((640, 384), Image.LANCZOS).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2)).save(f'{out}/{n}.depth.webp', quality=90, method=6)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), 'upscale.py'), esr, '2048', src, f'{out}/{n}.webp'], check=True)
