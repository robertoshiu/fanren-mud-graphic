"""儀式素材：人物、孤峰、天門做成浮雕（上半顏色、左下深度），法輪與金蓮是黑底發光圖，兩幅天幕，另有藏寶閣背景。
用法：python rite.py <原圖資料夾> <輸出資料夾> <relic 資料夾> <輸出.gen.js> <esrgan.pth> <birefnet.onnx> <depth.onnx> [名稱 …]"""
import json, os, re, sys, time
import numpy as np, torch
from PIL import Image
from scipy import ndimage as nd
from matte import cut
from sprite import run
SRC, OUT, REL, GEN, SR, SEG, DEP = sys.argv[1:8]; PICK = set(sys.argv[8:]); os.makedirs(OUT, exist_ok=True); torch.set_grad_enabled(False); NET = None; want = lambda n: not PICK or n in PICK
def big(im, k):                                                              # ESRGAN 放大後縮到 k 倍
    global NET
    if NET is None: from spandrel import ModelLoader; NET = ModelLoader('cpu').load_from_file(SR).model.eval().to(torch.bfloat16).to(memory_format=torch.channels_last)
    a = torch.from_numpy(np.asarray(im.convert('RGB'), np.float32) / 255).permute(2, 0, 1)[None]; _, _, H, W = a.shape; T, P = 256, 14; o = torch.zeros(1, 3, H * 4, W * 4)
    for y in range(0, H, T):
        for x in range(0, W, T):
            y0, x0, y1, x1 = max(y - P, 0), max(x - P, 0), min(y + T + P, H), min(x + T + P, W); h, w = min(T, H - y), min(T, W - x); r = NET(a[:, :, y0:y1, x0:x1].to(torch.bfloat16).contiguous(memory_format=torch.channels_last)).float()
            o[:, :, y * 4:(y + h) * 4, x * 4:(x + w) * 4] = r[:, :, (y - y0) * 4:(y - y0 + h) * 4, (x - x0) * 4:(x - x0 + w) * 4]
    return Image.fromarray(np.uint8(o[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255 + .5)).resize((round(W * k), round(H * k)), Image.LANCZOS)
def cover(im):                                                               # 女角打坐圖的衣襬縫隙露出膚色，以四周的布料補上
    import cv2; a = np.asarray(im)[..., ::-1].copy(); H, W = a.shape[:2]; x0, y0, x1, y1 = int(W * .36), int(H * .70), int(W * .66), int(H * .96); c = a[y0:y1, x0:x1].astype(int); b, g, r = c[..., 0], c[..., 1], c[..., 2]; lab, n = nd.label(nd.binary_dilation((r > 150) & (r >= g) & (g > 105) & (r - b > 8), iterations=2)); m = np.zeros((H, W), np.uint8); m[y0:y1, x0:x1] = cv2.dilate((lab > 0).astype(np.uint8), np.ones((9, 9), np.uint8)); return Image.fromarray(cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA)[..., ::-1])
pic = lambda n: next(p for p in (f'{SRC}/{n}3.png', f'{SRC}/{n}2.png', f'{SRC}/{n}.png') if os.path.exists(p) or p.endswith(f'{n}.png')); book = '.work/rite.json'; D = json.load(open(book)) if os.path.exists(book) else {}
# 各套衣裝：x_<誰>_<衣>_sit 打坐；x_<誰>_<衣>_go 是御劍背影，去掉腳下的劍當飛昇用
WEAR = [(m[1] + ('_sit' if m[2] == 'sit' else '_rise'), 900 if m[2] == 'sit' else 960, 2 if m[2] == 'go' else 1, .55) for m in (re.fullmatch(r'x_(her[oa]_[a-z]+)_(sit|go)\.png', f) for f in sorted(os.listdir(SRC))) if m]
def unsword(im, m, who):                                                     # 構圖與布衣那張相同，所以拿布衣的劍的位置當依據，盔甲上的金色才不會被誤刪
    c = np.asarray(Image.open(f'{SRC}/fly_{who}_go.png').convert('RGB').resize(im.size), np.float32); r, g, b = c[..., 0], c[..., 1], c[..., 2]; yy = np.mgrid[0:im.height, 0:im.width][0] / im.height; low = yy > .545; hit = ((g > r + 14) & (g > b + 4) | (r > b + 46) & (r > 92) & (g > b + 14)) & low
    lab, k = nd.label(nd.binary_opening(hit, iterations=1)); s = nd.sum(hit, lab, range(1, k + 1)); sword = nd.binary_dilation(np.isin(lab, 1 + np.flatnonzero(s > s.max() * .05)), iterations=7); q = np.asarray(im, np.float32); r, g, b = q[..., 0], q[..., 1], q[..., 2]; top = np.where(sword)[0].min()
    dark = (q.max(2) < 105) & (np.mgrid[0:im.height, 0:im.width][0] < top + im.height * .035); a = np.where(sword & ~dark | (np.mgrid[0:im.height, 0:im.width][0] > top + im.height * .035), 0, m); lab, k = nd.label(a > .5); s = nd.sum(a > .5, lab, range(1, k + 1)); return nd.gaussian_filter(np.where(nd.binary_dilation(lab == 1 + int(np.argmax(s)), iterations=2), a, 0), .7)
for n, long, seg, deep in [('hero_sit', 900, 1, .55), ('hera_sit', 900, 1, .55), ('hero_rise', 960, 1, .55), ('hera_rise', 960, 1, .55), ('altar', 1200, 0, .7), ('gate', 1100, 0, .6), *WEAR]:
    own = f'{SRC}/x_{n}.png' if n.count('_') == 2 and n.endswith('_sit') else f'{SRC}/x_{n[:-5]}_go.png' if n.count('_') == 2 else pic(f'rt_{n}')
    if not want(n) or not os.path.exists(own) or (n.count('_') == 2 and not PICK and n in D and os.path.exists(f'{OUT}/{n}.webp') and os.path.getmtime(f'{OUT}/{n}.webp') > os.path.getmtime(own)): continue
    t0 = time.time(); im = Image.open(own).convert('RGB'); im = cover(im) if n == 'hera_sit' else im
    if seg:                                                                    # 人物用分割模型，衣緣與髮絲才乾淨
        m = run(SEG, im, (1024, 1024)); m = 1 / (1 + np.exp(-m)) if m.min() < -.01 or m.max() > 1.01 else m; m = np.asarray(Image.fromarray(m.astype(np.float32)).resize(im.size, Image.BICUBIC)).clip(0, 1); lab, k = nd.label(m > .4); s = nd.sum(m > .4, lab, range(1, k + 1)); m = np.where(nd.binary_dilation(lab == 1 + int(np.argmax(s)), iterations=3), m, 0); m = unsword(im, m, n[:4]) if seg == 2 else m; t = Image.fromarray(np.dstack([np.asarray(im), np.uint8(m.clip(0, 1) * 255)]), 'RGBA'); t = t.crop(t.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
    else: t = cut(im, True, gaps=60 if n == 'gate' else 0)
    k = min(4, long / max(t.size)); c = big(Image.merge('RGB', t.split()[:3]), k); W, H = c.width // 2 * 2, c.height // 2 * 2; c = c.resize((W, H)); a = np.clip((np.asarray(t.getchannel('A').resize((W, H), Image.BICUBIC), np.float32) / 255 - .5) * 1.7 + .5, 0, 1); rgb = np.asarray(c, np.float32); solid = a > .5; core = nd.binary_erosion(a > .96, iterations=2); ii = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); w = np.clip((a - .5) * 2, 0, 1)[..., None]; rgb = rgb * w + rgb[tuple(ii)] * (1 - w)
    z = run(DEP, Image.fromarray(np.uint8(np.where(solid[..., None], rgb, 205))), (W * 9 // 14 // 14 * 14 + 14, H * 9 // 14 // 14 * 14 + 14)); z = np.asarray(Image.fromarray(z.astype(np.float32)).resize((W, H), Image.BICUBIC)); lo, hi = np.percentile(z[solid], [3, 97]); z = np.clip((z - lo) / (hi - lo + 1e-6), 0, 1); jj = nd.distance_transform_edt(~nd.binary_erosion(solid, iterations=4), return_distances=False, return_indices=True); z = z[tuple(jj)]
    r = nd.distance_transform_edt(solid) / (min(W, H) * .20); puff = np.sqrt(np.clip(1 - (1 - np.clip(r, 0, 1)) ** 2, 0, 1)); h = nd.gaussian_filter(z * deep + puff * (1 - deep), H * .008) * np.clip(nd.gaussian_filter(solid.astype(np.float32), H * .010) * 1.6, 0, 1); Z = H // 2; o = Image.new('RGBA', (W, H + Z)); o.paste(Image.fromarray(np.dstack([np.uint8(rgb.clip(0, 255)), np.uint8(a * 255)]), 'RGBA'), (0, 0)); g = Image.fromarray(np.uint8(h.clip(0, 1) * 255)).resize((W // 2, Z), Image.LANCZOS); o.paste(Image.merge('RGBA', (g, g, g, Image.new('L', g.size, 255))), (0, H)); o.save(f'{OUT}/{n}.webp', quality=86, method=5, exact=True); D[n] = [W, H, Z]; json.dump(D, open(book, 'w')); print(n, o.size, os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB', f'{time.time() - t0:.0f} 秒', flush=True)
for n, w in (('wheel', 896), ('lotus', 1024)):                                 # 黑底發光：壓掉底色的雜訊，四周淡出
    if want(n) and os.path.exists(f'{SRC}/rt_{n}.png'):
        a = np.asarray(Image.open(pic(f'rt_{n}')).convert('RGB'), np.float32); bg = np.median(np.r_[a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3)], 0); a = np.clip((a - bg - 10) * 255 / (245 - bg.max()), 0, 255); H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W]; r = np.hypot(x / W * 2 - 1, y / H * 2 - 1) if n == 'wheel' else np.maximum(abs(x / W * 2 - 1), abs(y / H * 2 - 1)); a *= np.clip((1.0 - r) / .10, 0, 1)[..., None]; Image.fromarray(np.uint8(a)).resize((w, round(H * w / W)), Image.LANCZOS).save(f'{OUT}/{n}.webp', quality=84, method=6)
for n, o in (('sky_storm', f'{OUT}/sky-storm'), ('sky_dawn', f'{OUT}/sky-dawn'), ('hall', f'{REL}/hall')):
    if want(n) and os.path.exists(f'{SRC}/rt_{n}.png'): im = Image.open(pic(f'rt_{n}')).convert('RGB'); a, b = round(im.width * .02), round(im.height * .05); big(im.crop((a, b, im.width - a, im.height - b)), 1.6).save(f'{o}.webp', quality=78, method=6)
json.dump(D, open(book, 'w')); open(GEN, 'w', encoding='utf-8').write('// 由 art/tools/rite.py 產生，請勿手改。浮雕：[圖寬, 圖高, 深度圖高]\nexport const RITE = ' + json.dumps(D) + ';\n'); print(sorted(D))
