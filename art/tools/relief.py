"""由場景原畫反推立體：深度（1 近、0 遠）、天空遮罩、攝影機空間法線。不必先搭草模。
用法：python relief.py <深度模型.onnx> <場景資料夾> 名稱[:in] …　（:in 表示室內，沒有天空）
深度：Depth Anything V2 Small（Apache 2.0），輸出近似 1/距離、天空為 0。與 14 張草模場景比對，排序相關 0.96～0.997。
"""
import os, sys
import numpy as np, onnxruntime as ort
from PIL import Image, ImageFilter
from scipy import ndimage as nd
W, H, K, FOCAL = 1280, 800, 14, float(os.environ.get('FOCAL', .61))    # FOCAL：焦距÷畫寬，與草模鏡頭相同
so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get('THREADS', 0)); net = ort.InferenceSession(sys.argv[1], so, providers=['CPUExecutionProvider']); D = sys.argv[2]
box = lambda a, r: nd.uniform_filter(a, 2 * r + 1)
def guided(g, p, r, eps):                                               # 以畫面明暗為準修邊：輪廓跟著墨線走
    mg, mp = box(g, r), box(p, r); a = (box(g * p, r) - mg * mp) / (box(g * g, r) - mg * mg + eps); b = mp - a * mg; return box(a, r) * g + box(b, r)
for arg in sys.argv[3:]:
    n, _, inside = arg.partition(':'); im = Image.open(f'{D}/{n}.webp').convert('RGB'); w, h = 73 * K, 46 * K
    x = (np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255 - [.485, .456, .406]) / [.229, .224, .225]
    d = np.squeeze(net.run(None, {net.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0]); d = np.asarray(Image.fromarray(d).resize((W, H), Image.BICUBIC)).clip(0)
    lum = np.asarray(im.convert('L').resize((W, H), Image.LANCZOS), np.float32) / 255; top = np.percentile(d, 99.5); e = np.clip(guided(lum, d / top, 5, .002), 0, 1)
    land = np.ones_like(e) if inside else np.clip((e - .008) / .012, 0, 1); b = np.where(land > 0, np.clip(e, .012, 1) ** .5, 0)
    raw = np.uint8(b * 255 + .5); dm = Image.fromarray(raw).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.6))   # 近物外擴：視差位移時輪廓旁不露白
    Image.merge('RGB', (dm, Image.fromarray(np.uint8(land * 255 + .5)), Image.fromarray(raw))).save(f'{D}/{n}.depth.webp', lossless=True, method=6)
    s = nd.gaussian_filter(np.maximum(e, .012), 2.2); z = 1 / s; u, v = (np.arange(W) - W / 2) / (FOCAL * W), (H / 2 - np.arange(H)) / (FOCAL * W)
    P = np.dstack([u[None] * z, v[:, None] * z, -z]); a, c = np.gradient(P, axis=1), -np.gradient(P, axis=0); q = np.cross(a, c); q /= np.maximum(np.linalg.norm(q, axis=2, keepdims=True), 1e-9)
    wall = np.clip((.86 - q[..., 1]) / .3, 0, 1)[..., None]; q = q + np.array([0, 0, .55]) * wall                                      # 直立面稍微朝向鏡頭，光影才柔和
    t = nd.gaussian_filter(lum, .8) - nd.gaussian_filter(lum, 5); gy, gx = np.gradient(t); q = q + np.dstack([-gx, gy, np.zeros_like(gx)]) * 2.2          # 筆觸的細微起伏
    q = q * land[..., None] + np.array([0, 0, 1.]) * (1 - land[..., None]); q /= np.maximum(np.linalg.norm(q, axis=2, keepdims=True), 1e-9)
    Image.fromarray(np.uint8(np.clip(q * .5 + .5, 0, 1) * 255 + .5)).save(f'{D}/{n}.normal.webp', quality=90, method=6)
    print(f'{n} 天空 {1 - land.mean():.0%}　地面法線 {np.round(q[int(H * .8):].mean((0, 1)), 2)}　牆面法線 {np.round(q[int(H * .25):int(H * .45)].mean((0, 1)), 2)}', flush=True)
