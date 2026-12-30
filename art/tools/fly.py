"""御劍雲海素材：浮空島放大成高解析並算出浮雕深度、御劍背影去劍、雲團與點綴合圖、三界天幕。
用法：python fly.py <原圖資料夾> <map-order.json> <輸出資料夾> <輸出.gen.js> <esrgan.pth> <birefnet.onnx> <depth.onnx>　（ONLY=isles|sprites 可只做一部分）"""
import json, os, sys, time
import numpy as np, torch
from PIL import Image
from scipy import ndimage as nd
from matte import cut
from sprite import run
SRC, ORDER, OUT, GEN, SR, SEG, DEP = sys.argv[1:8]; os.makedirs(OUT, exist_ok=True); ONLY = os.environ.get('ONLY', ''); book = os.path.join('.work', 'fly.json'); D = json.load(open(book)) if os.path.exists(book) else {}
torch.set_grad_enabled(False); NET = None
def big(im, k):                                                              # ESRGAN 放大後縮到 k 倍
    global NET
    if NET is None: from spandrel import ModelLoader; NET = ModelLoader('cpu').load_from_file(SR).model.eval().to(torch.bfloat16).to(memory_format=torch.channels_last)
    a = torch.from_numpy(np.asarray(im.convert('RGB'), np.float32) / 255).permute(2, 0, 1)[None]; _, _, H, W = a.shape; T, P = 256, 14; o = torch.zeros(1, 3, H * 4, W * 4)
    for y in range(0, H, T):
        for x in range(0, W, T):
            y0, x0, y1, x1 = max(y - P, 0), max(x - P, 0), min(y + T + P, H), min(x + T + P, W); h, w = min(T, H - y), min(T, W - x); r = NET(a[:, :, y0:y1, x0:x1].to(torch.bfloat16).contiguous(memory_format=torch.channels_last)).float()
            o[:, :, y * 4:(y + h) * 4, x * 4:(x + w) * 4] = r[:, :, (y - y0) * 4:(y - y0 + h) * 4, (x - x0) * 4:(x - x0 + w) * 4]
    return Image.fromarray(np.uint8(o[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255 + .5)).resize((round(W * k), round(H * k)), Image.LANCZOS)
def own(im, box, more):                                                      # 只留主要落在這一格的部分（同 map.py）
    x0, y0, x1, y1 = box; X0, Y0, X1, Y1 = max(0, x0 - more), max(0, y0 - more), min(im.width, x1 + more), min(im.height, y1 + more); t, (bx, by) = cut(im.crop((X0, Y0, X1, Y1)), True, where=True, gaps=45); a = np.asarray(t).copy()
    lab, n = nd.label(nd.binary_dilation(a[..., 3] > 60, iterations=2)); oy, ox = np.mgrid[0:a.shape[0], 0:a.shape[1]]; ins = (ox + X0 + bx >= x0) & (ox + X0 + bx < x1) & (oy + Y0 + by >= y0) & (oy + Y0 + by < y1); keep = [k for k in range(1, n + 1) if ins[lab == k].mean() > .6]
    a[..., 3] = np.where(np.isin(lab, keep), a[..., 3], 0); al = Image.fromarray(a[..., 3]); b = al.point(lambda v: 255 if v > 14 else 0).getbbox(); return al.crop(b), (X0 + bx + b[0], Y0 + by + b[1], X0 + bx + b[2], Y0 + by + b[3])
if ONLY in ('', 'isles'):
    for sheet, o in json.load(open(ORDER)).items():
        if o['kind'] != 'isle': continue
        im = Image.open(f'{SRC}/{sheet}.png').convert('RGB'); cw, ch = im.width / o['cols'], im.height / o['rows']
        for i, n in enumerate(o['names']):
            tag = f'{sheet}:{n}'
            if D.get(n, {}).get('from') == tag and os.path.exists(f'{OUT}/{n}.webp'): continue
            t0 = time.time(); x, y = i % o['cols'], i // o['cols']; al, b = own(im, (round(x * cw), round(y * ch), round(x * cw + cw), round((y + (.955 if n == 'renjie-dajin' else 1)) * ch)), 0 if n == 'renjie-dajin' else 70); k = min(4, 880 / al.width, 640 / al.height); c = big(im.crop(b), k); W, H = c.width // 2 * 2, c.height // 2 * 2; c = c.resize((W, H))
            a = np.clip((np.asarray(al.resize((W, H), Image.BICUBIC), np.float32) / 255 - .5) * 1.9 + .5, 0, 1); rgb = np.asarray(c, np.float32); solid = a > .5; core = nd.binary_erosion(a > .96, iterations=2); idx = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); w = np.clip((a - .5) * 2, 0, 1)[..., None]; rgb = rgb * w + rgb[tuple(idx)] * (1 - w)     # 邊緣用主體顏色，不帶灰底
            z = run(DEP, Image.fromarray(np.uint8(np.where(solid[..., None], rgb, 205))), (W * 9 // 14 // 14 * 14 + 14, H * 9 // 14 // 14 * 14 + 14)); z = np.asarray(Image.fromarray(z.astype(np.float32)).resize((W, H), Image.BICUBIC)); lo, hi = np.percentile(z[solid], [3, 98]); z = np.clip((z - lo) / (hi - lo + 1e-6), 0, 1)
            ii = nd.distance_transform_edt(~nd.binary_erosion(solid, iterations=4), return_distances=False, return_indices=True); z = z[tuple(ii)]; r = nd.distance_transform_edt(solid) / (H * .16); puff = np.sqrt(np.clip(1 - (1 - np.clip(r, 0, 1)) ** 2, 0, 1)); h = nd.gaussian_filter(z * .62 + puff * .38, H * .008); h = h * np.clip(nd.gaussian_filter(solid.astype(np.float32), H * .012) * 1.6, 0, 1)  # 浮雕：深淺＋輪廓鼓起，邊緣往後收
            Z = H // 2; o2 = Image.new('RGBA', (W, H + Z)); o2.paste(Image.fromarray(np.dstack([np.uint8(rgb.clip(0, 255)), np.uint8(a * 255)]), 'RGBA'), (0, 0)); g = Image.fromarray(np.uint8(h.clip(0, 1) * 255)).resize((W // 2, Z), Image.LANCZOS); o2.paste(Image.merge('RGBA', (g, g, g, Image.new('L', g.size, 255))), (0, H)); o2.save(f'{OUT}/{n}.webp', quality=84, method=5, exact=True)
            D[n] = {'from': tag, 'at': [W, H, Z]}; json.dump(D, open(book, 'w')); print(n, o2.size, os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB', f'{time.time() - t0:.0f} 秒', flush=True)
def sheet(ims, W, pad=4):                                                    # 排成一張，回傳 [u, v, 寬, 高, 寬高比]（v 由下往上）
    at, x, y, row = [], pad, pad, 0
    for im in ims:
        if x + im.width + pad > W: x, y, row = pad, y + row + pad, 0
        at.append((x, y)); x += im.width + pad; row = max(row, im.height)
    H = -(-(y + row + pad) // 32) * 32; A = Image.new('RGBA', (W, H)); [A.paste(im, p) for im, p in zip(ims, at)]
    return A, [[round(x / W, 5), round(1 - (y + im.height) / H, 5), round(im.width / W, 5), round(im.height / H, 5), round(im.width / im.height, 4)] for im, (x, y) in zip(ims, at)]
def bleed(a): al = a[..., 3]; core = al > 200; idx = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); a[..., :3] = np.where((al > 120)[..., None], a[..., :3], a[..., :3][tuple(idx)]); return a
if ONLY in ('', 'sprites'):
    R = {}
    for k in ('hero_go', 'hero_turn', 'hera_go', 'hera_turn'):                 # 背影：去背後拿掉原本畫的劍（綠刃與金鍔），腳留著
        im = Image.open(f'{SRC}/fly_{k}.png').convert('RGB'); W, H = im.size; m = run(SEG, im, (1024, 1024)); m = 1 / (1 + np.exp(-m)) if m.min() < -.01 or m.max() > 1.01 else m; m = np.asarray(Image.fromarray(m.astype(np.float32)).resize((W, H), Image.BICUBIC)); c = np.asarray(im, np.float32); yy = np.mgrid[0:H, 0:W][0] / H
        r, g, b = c[..., 0], c[..., 1], c[..., 2]; low = yy > .545; green = (g > r + 14) & (g > b + 4); gold = (r > b + 46) & (r > 92) & (g > b + 14); foot = np.where((m > .5) & ~green & ~gold & (c.max(2) < 96) & low)[0]
        sword = nd.binary_dilation(nd.binary_opening((green | gold) & low, iterations=1), iterations=3); a = np.where(sword, 0, m); lab, n = nd.label(a > .5); s = nd.sum(a > .5, lab, range(1, n + 1)); a = np.where(nd.binary_dilation(lab == 1 + int(np.argmax(s)), iterations=2), a, 0); a = np.where(yy > np.percentile(foot, 99.2) / H + .012, 0, a)
        a = nd.gaussian_filter(a, .8); o = bleed(np.dstack([c, np.clip((a - .15) / .7, 0, 1) * 255]).astype(np.uint8)); t = Image.fromarray(o, 'RGBA'); t = t.crop(t.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()); R[k] = t.resize((round(t.width * 620 / t.height), 620), Image.LANCZOS)
    A, at = sheet(list(R.values()), 2048); A.save(f'{OUT}/rider.webp', quality=88, method=6, exact=True); D['rider'] = dict(zip(R, at)); C = []
    for f in ('fly_cloud1', 'fly_cloud2'):                                     # 雲：深藍底，亮度就是濃度
        a = np.asarray(Image.open(f'{SRC}/{f}.png').convert('RGB'), np.float32); bg = np.median(a[:8].reshape(-1, 3), 0); d = a - bg; al = np.clip((d.max(2) - 10) / 120, 0, 1); lab, n = nd.label(nd.binary_dilation(al > .12, iterations=5)); s = nd.sum(al, lab, range(1, n + 1))
        for k in range(n):
            if s[k] < s.max() * .3: continue
            m = al * (lab == k + 1); ys, xs = np.where(m > .03); b = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)); soft = nd.gaussian_filter(m, 1.2)[b]; fill = nd.binary_fill_holes(soft > .5); soft = np.maximum(soft, nd.gaussian_filter(fill.astype(np.float32), 1.5) * .97); h = soft.shape[0]; soft = soft * np.clip(np.linspace(3.2, 0, h), 0, 1)[:, None] ** .8     # 底部化開
            C.append(Image.fromarray(np.dstack([a[b], soft * 255]).astype(np.uint8), 'RGBA'))
    A, at = sheet(C, 1024); A.save(f'{OUT}/cloud.webp', quality=82, method=6, exact=True); D['cloud'] = at; im = Image.open(f'{SRC}/fly_deco.png').convert('RGB'); c = im.width // 3; T = [cut(im.crop((i % 3 * c, i // 3 * c, i % 3 * c + c, i // 3 * c + c)), True, gaps=45) for i in range(9)]
    cr = Image.open(f'{SRC}/fly_crane.png').convert('RGB'); K = [cut(cr.crop((i % 2 * 480, i // 2 * 320, i % 2 * 480 + 480, i // 2 * 320 + 320)), True, gaps=45) for i in range(4)]; k = 150 / max(max(t.size) for t in K); strip = Image.new('RGBA', (640, 160))
    for i, t in enumerate(K): t = t.resize((round(t.width * k), round(t.height * k)), Image.LANCZOS); strip.paste(t, (i * 160 + (160 - t.width) // 2, (160 - t.height) // 2))
    A, at = sheet([*T, strip], 1024); A.save(f'{OUT}/deco.webp', quality=86, method=6, exact=True); D['deco'] = at[:9]; q = at[9]; D['crane'] = [[q[0], q[1], round(q[2] / 4, 5), q[3], 1.0]]
    g = np.asarray(Image.open(f'{SRC}/fly_sea2.png').convert('L'), np.float32); g = g[16:-16, 16:-16]; low = nd.gaussian_filter(g, 90, mode='mirror'); g = np.clip((g - low) * 1.15 + 205, 0, 255); Image.fromarray(np.uint8(g)).resize((768, 768), Image.LANCZOS).convert('RGB').save(f'{OUT}/sea.webp', quality=80, method=6)     # 雲面的筆觸：去掉大塊明暗，只留筆墨
    for w in ('renjie', 'lingjie', 'xianjie'):
        im = Image.open(f'{SRC}/fly_sky_{w}.png').convert('RGB'); c = np.asarray(im, np.float32).copy(); top = int(im.height * .40); u = c[:top]; md = np.dstack([nd.median_filter(u[..., i], 13) for i in range(3)]); c[:top] = np.where(((md - u).max(2) > 9)[..., None] & (w != 'lingjie'), md, u); im = Image.fromarray(np.uint8(c)); q = 14; big(im.crop((q, q, im.width - q, im.height - q)), 2).save(f'{OUT}/sky-{w}.webp', quality=80, method=6)
    json.dump(D, open(book, 'w'))
flat = {k: (v['at'] if isinstance(v, dict) and 'at' in v else v) for k, v in D.items()}; open(GEN, 'w', encoding='utf-8').write('// 由 art/tools/fly.py 產生，請勿手改。島：[圖寬, 圖高, 深度圖高]；其餘：[u, v, 寬, 高, 寬高比]\nexport const FLY = {\n' + ''.join(f'  {json.dumps(k)}: {json.dumps(v)},\n' for k, v in sorted(flat.items())) + '};\n'); print(len(flat), sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB')
