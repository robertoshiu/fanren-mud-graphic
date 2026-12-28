"""人物原畫 → 去背、裁切、推算法線。
用法：python sprite.py <原畫.png> <輸出前綴> <去背模型.onnx> <深度模型.onnx> [輸出高度]
去背：BiRefNet lite（MIT）；深度：Depth Anything V2 Small（Apache 2.0）。
法線＝深度起伏（衣褶、五官）＋輪廓鼓起（整體圓柱感）；為攝影機空間。
"""
import sys
import numpy as np, onnxruntime as ort
from PIL import Image
from scipy import ndimage as ndi
src, out, seg, dep = sys.argv[1:5]; HT = int(sys.argv[5]) if len(sys.argv) > 5 else 1024
MEAN, STD = np.array([.485, .456, .406], np.float32), np.array([.229, .224, .225], np.float32)

def run(model, im, size):
    s = ort.InferenceSession(model, providers=['CPUExecutionProvider']); i = s.get_inputs()[0]
    x = (np.asarray(im.resize(size, Image.BICUBIC), np.float32) / 255 - MEAN) / STD
    return s.run(None, {i.name: x.transpose(2, 0, 1)[None]})[0].squeeze()
fit = lambda a, wh: np.asarray(Image.fromarray(a.astype(np.float32)).resize(wh, Image.BICUBIC))

im = Image.open(src).convert('RGB'); W, H = im.size
a = run(seg, im, (1024, 1024)); a = 1 / (1 + np.exp(-a)) if a.min() < -.01 or a.max() > 1.01 else a
a = np.clip((np.clip(fit(a, (W, H)), 0, 1) - .06) / .88, 0, 1)
lab, n = ndi.label(a > .4)                                            # 只留主體，去掉零星碎塊
if n > 1: size = ndi.sum(a > .4, lab, range(1, n + 1)); keep = ndi.binary_dilation(np.isin(lab, 1 + np.flatnonzero(size > size.max() * .01)), iterations=6); a = a * keep
q = 26; ramp = np.linspace(0, 1, q) ** 1.3                             # 貼到畫框而被切斷的地方，淡出成筆觸收尾，不留直線切口
if (a[:, :3] > .5).sum() > 6: a[:, :q] *= ramp
if (a[:, -3:] > .5).sum() > 6: a[:, -q:] *= ramp[::-1]
if (a[:3] > .5).sum() > 6: a[:q] *= ramp[:, None]
k = 14; dw, dh = round(W * .8 / k) * k, round(H * .8 / k) * k
z = fit(run(dep, im, (dw, dh)), (W, H)); solid = a > .5
lo, hi = np.percentile(z[solid], [2, 98]); z = np.clip((z - lo) / (hi - lo + 1e-6), 0, 1.2)
idx = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True); z = z[tuple(idx)]     # 邊界外延伸，避免輪廓假陡坡
z = ndi.gaussian_filter(z, 1.2); lum = ndi.gaussian_filter(np.asarray(im.convert('L'), np.float32) / 255, 1.0)
detail = lum - ndi.gaussian_filter(lum, 7)
dist = ndi.distance_transform_edt(solid); R = H * .055; puff = np.sqrt(np.clip(1 - (1 - np.clip(dist / R, 0, 1)) ** 2, 0, 1)); puff = ndi.gaussian_filter(puff, H * .006)
hgt = z * H * .16 + puff * R * .75 + detail * H * .010
gy, gx = np.gradient(hgt); nrm = np.dstack([-gx, gy, np.ones_like(hgt) * 1.15]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
w = np.clip(1 - ndi.distance_transform_edt(~solid) / 6, 0, 1)[..., None]; nrm = nrm * w + np.array([0, 0, 1.]) * (1 - w); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)   # 輪廓外歸零
rgb = np.asarray(im, np.float32); core = a > .97; idx = ndi.distance_transform_edt(~core, return_distances=False, return_indices=True); w = np.clip((a - .5) * 2, 0, 1)[..., None]
rgb = rgb * w + rgb[tuple(idx)] * (1 - w)                              # 邊緣改用主體顏色，不帶灰底
ys, xs = np.where(a > .05); p = 8; x0, x1, y0, y1 = max(xs.min() - p, 0), min(xs.max() + p, W), max(ys.min() - p, 0), min(ys.max() + 2, H)
S = (max(4, round((x1 - x0) * HT / (y1 - y0))), HT)
Image.fromarray(np.dstack([np.uint8(np.clip(rgb, 0, 255)), np.uint8(a * 255)])[y0:y1, x0:x1], 'RGBA').resize(S, Image.LANCZOS).save(out + '.color.webp', quality=92, method=6, exact=True)
Image.fromarray(np.uint8(np.clip(nrm * .5 + .5, 0, 1) * 255 + .5)[y0:y1, x0:x1]).resize(S, Image.LANCZOS).save(out + '.normal.webp', quality=92, method=6)
print('完成', out, S, '覆蓋', f'{(a > .5).mean():.0%}')
