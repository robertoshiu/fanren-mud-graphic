"""洞府素材：每間房一張（牆面＋牆的浮雕深度＋地面）、陳設合圖（顏色＋深度）、月洞門與大門、岩石、三界遠景。
用法：python cave.py <原圖資料夾> <輸出資料夾> <輸出.gen.js> <esrgan.pth> <birefnet.onnx> <depth.onnx>　（ONLY=rooms,props,rest 可只做一部分；ROOM=名稱 可只做一間）"""
import json, os, sys, time
import numpy as np, torch
from PIL import Image
from scipy import ndimage as nd
from matte import cut
from sprite import run
SRC, OUT, GEN, SR, SEG, DEP = sys.argv[1:7]; os.makedirs(OUT, exist_ok=True); ONLY = set(filter(None, os.environ.get('ONLY', 'rooms,props,rest').split(','))); PICK = os.environ.get('ROOM', ''); book = '.work/cave.json'; D = json.load(open(book)) if os.path.exists(book) else {}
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
def depth(im, w): z = run(DEP, im.convert('RGB'), (w, max(14, round(w * im.height / im.width / 14) * 14))); lo, hi = np.percentile(z, [2, 98]); return np.clip((z - lo) / (hi - lo + 1e-6), 0, 1)
def trim(im, q): return im.crop((q, q, im.width - q, im.height - q))          # 畫紙邊緣常有白框
def paper(im, most=.35, foot=0):                                                      # 毛邊畫紙：從四邊往內收，直到邊線上幾乎沒有連到外圍的白紙
    a = np.asarray(im, np.float32); w = (a.min(2) > 226) & (a.max(2) - a.min(2) < 22); lab, _ = nd.label(nd.binary_opening(w, iterations=1)); H, W = w.shape; edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}; bg = np.isin(lab, list(edge)); x0, y0, x1, y1 = 0, 0, W, H
    while True:
        s = [bg[y0:y1, x0].mean(), bg[y0, x0:x1].mean(), bg[y0:y1, x1 - 1].mean(), bg[y1 - 1, x0:x1].mean()]; i = int(np.argmax(s))
        if s[i] < .012 or (x1 - x0) < W * (1 - most) or (y1 - y0) < H * (1 - most): break
        x0, y0, x1, y1 = x0 + 3 * (i == 0), y0 + 3 * (i == 1), x1 - 3 * (i == 2), y1 - 3 * (i == 3)
    return im.crop((x0 + 4, y0 + 4, x1 - 4, y1 - 4 - round((y1 - y0) * foot)))
NEED = {'moongate', 'sphere', 'rack', 'tea', 'puppets', 'core', 'bamboo', 'peach', 'scrolls', 'bench', 'orchid', 'censer', 'dummy'}      # 本來就有鏤空的才挖洞，其餘（石獅、水缸）灰色部分會被誤挖
CAST = {'furnace', 'core', 'bench', 'jar', 'firestone', 'censer'}                                                                       # 原圖帶著地上的影子，改由遊戲裡畫
def unshadow(t, im):                                                        # 影子＝底色等比例變暗、彩度沒變的區塊
    a = np.asarray(t).copy(); bg = np.median(np.asarray(im, np.float32)[:10].reshape(-1, 3), 0); r = a[..., :3].astype(np.float32) / bg; m = r.mean(2); s = (r.max(2) - r.min(2) < .055) & (m > .42) & (m < 1.04); H = a.shape[0]; s[:int(H * .45)] = False; g = nd.uniform_filter(np.abs(nd.gaussian_gradient_magnitude(m, 1.0)), 5); s &= g < .030; s = nd.binary_opening(s, iterations=2); lab, n = nd.label(s); out = np.zeros_like(s); open_ = nd.binary_dilation(a[..., 3] < 60, iterations=3)
    for k in range(1, n + 1):
        q = lab == k
        if q.sum() > 60 and (q & open_).sum() > 12: out |= q
    a[..., 3] = np.where(nd.binary_dilation(out, iterations=3) & (r.max(2) - r.min(2) < .09), 0, a[..., 3]); lab, n = nd.label(a[..., 3] > 90); z = nd.sum(a[..., 3] > 90, lab, range(1, n + 1)); keep = np.isin(lab, [k + 1 for k in range(n) if z[k] > max(z) * .012]); a[..., 3] = np.where(nd.binary_dilation(keep, iterations=2), a[..., 3], 0); o = Image.fromarray(a, 'RGBA'); return o.crop(o.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
def take(im, n):
    t = cut(im, True, gaps=45) if n in NEED else cut(im, True)
    if n == 'puppets':                                                        # 白色臉譜比底色還亮，別當成鏤空
        t, (x, y) = cut(im, True, where=True, gaps=45); a = np.asarray(t).copy(); c = np.asarray(im)[y:y + a.shape[0], x:x + a.shape[1]]; w = nd.binary_closing(nd.binary_opening(c.min(2) > 226, iterations=1), iterations=3); a[..., 3] = np.where(w, 255, a[..., 3]); a[..., :3] = np.where(w[..., None], c, a[..., :3]); t = Image.fromarray(a, 'RGBA')
    return unshadow(t, im) if n in CAST else t
def bleed(rgb, a): core = nd.binary_erosion(a > .96, iterations=2); idx = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); w = np.clip((a - .5) * 2, 0, 1)[..., None]; return rgb * w + rgb[tuple(idx)] * (1 - w)
def solid(t, H):                                                             # 去背物件：放大、收邊、算出鼓起的浮雕深度
    k = H / t.height; c = big(Image.merge('RGB', t.split()[:3]), min(4, k)).resize((max(2, round(t.width * k)), H), Image.LANCZOS); a = np.clip((np.asarray(t.getchannel('A').resize(c.size, Image.BICUBIC), np.float32) / 255 - .5) * 1.8 + .5, 0, 1); rgb = bleed(np.asarray(c, np.float32), a); s = a > .5
    z = depth(Image.fromarray(np.uint8(np.where(s[..., None], rgb, 205))), 392); z = np.asarray(Image.fromarray(z.astype(np.float32)).resize(c.size, Image.BICUBIC)); lo, hi = np.percentile(z[s], [3, 97]); z = np.clip((z - lo) / (hi - lo + 1e-6), 0, 1); ii = nd.distance_transform_edt(~nd.binary_erosion(s, iterations=3), return_distances=False, return_indices=True); z = z[tuple(ii)]
    r = nd.distance_transform_edt(s) / (min(c.size) * .30); puff = np.sqrt(np.clip(1 - (1 - np.clip(r, 0, 1)) ** 2, 0, 1)); h = nd.gaussian_filter(z * .55 + puff * .45, H * .010) * np.clip(nd.gaussian_filter(s.astype(np.float32), H * .012) * 1.6, 0, 1)
    return Image.fromarray(np.dstack([np.uint8(rgb.clip(0, 255)), np.uint8(a * 255)]), 'RGBA'), Image.fromarray(np.uint8(h.clip(0, 1) * 255))
pic = lambda n: next(p for p in (f'{SRC}/{n}3.png', f'{SRC}/{n}2.png', f'{SRC}/{n}.png') if os.path.exists(p) or p.endswith(f'{n}.png'))   # 有重畫的就用重畫的
ROOMS = ['gate', 'hall', 'vault', 'yard', 'alchemy', 'chamber', 'array_core', 'time_tower', 'puppet_hall', 'immortal_spring']
if 'rooms' in ONLY:                                                           # 1152×1280：上牆面 1152×512；左下地面 768×768；右下 384×171 牆的深度
    for r in ROOMS:
        if (PICK and r not in PICK.split(',')) or not all(os.path.exists(pic(f'cv_{k}_{r}')) for k in 'fw'): continue
        t0 = time.time(); w, f = paper(Image.open(pic(f'cv_w_{r}')).convert('RGB'), foot=.045), paper(trim(Image.open(pic(f'cv_f_{r}')).convert('RGB'), 10)); W = big(w, 1.6).resize((1152, 512), Image.LANCZOS); F = big(f, 1.4).resize((768, 768), Image.LANCZOS)
        z = nd.gaussian_filter(depth(W, 616), 1.2); low = nd.gaussian_filter(z, z.shape[0] * .45, mode='nearest'); z = np.clip((z - low) * 1.2 + .5, 0, 1); A = Image.new('RGB', (1152, 1280)); A.paste(W, (0, 0)); A.paste(F, (0, 512)); A.paste(Image.fromarray(np.uint8(z * 255)).resize((384, 171), Image.LANCZOS).convert('RGB'), (768, 512)); A.save(f'{OUT}/room-{r}.webp', quality=82, method=6); print(r, os.path.getsize(f'{OUT}/room-{r}.webp') // 1024, 'KB', f'{time.time() - t0:.0f} 秒', flush=True)
CELLS = dict(cv_s_gate=['pillar', 'lion', 'lantern', 'stele'], cv_s_yard=['rack', 'dummy', 'den', 'jar'], cv_s_herb=['orchid', 'lingzhi', 'bamboo', 'peach'], cv_s_alch=['cabinet', 'bench', 'firestone', 'jug'], cv_s_rock=['stalagmite', 'crystal', 'boulder', 'violet'], cv_s_array=['flag_jade', 'flag_gold', 'censer', 'ingots'], cv_s_vault=['chest', 'chest_open', 'scrolls', ''],
    cv_x1=['pillar', 'lion', 'dummy', 'lingzhi'], cv_x2=['flag_jade', 'flag_gold', 'censer', 'bench'], cv_x3=['chest', 'chest_open', '', 'rack'])                  # 重畫的蓋過前面同名的
SOLO = dict(cv_furnace='furnace', cv_jadebed='jadebed', cv_core='core', cv_sphere='sphere', cv_spring='spring', cv_puppets='puppets', cv_tea='tea', cv_moongate='moongate', cv_doors='doors'); TALL = dict(furnace=560, core=560, sphere=560, spring=480, puppets=520, tea=420, jadebed=440, moongate=560, doors=560)
if 'props' in ONLY:
    T = {}
    for f, names in CELLS.items():
        if not os.path.exists(pic(f)): print('缺', f); continue
        im = Image.open(pic(f)).convert('RGB'); c, d = im.width // 2, im.height // 2
        for i, n in enumerate(names):
            if not n: continue
            T[n] = (take(im.crop((i % 2 * c, i // 2 * d, i % 2 * c + c, i // 2 * d + d)), n), 340)
    for f, n in SOLO.items():
        if not os.path.exists(pic(f)): print('缺', f); continue
        T[n] = (take(Image.open(pic(f)).convert('RGB'), n), TALL[n])
    S = {n: solid(t, h) for n, (t, h) in T.items()}
    if 'moongate' in S:                                                       # 量出月洞的圓心與半徑（以整件高度為 1，圓心離底）
        a = np.asarray(S['moongate'][0])[..., 3] > 90; lab, n = nd.label(~a); inner = [k for k in range(1, n + 1) if not (np.isin(k, lab[0]) or np.isin(k, lab[:, 0]))]; k = max(inner, key=lambda k: (lab == k).sum()); ys, xs = np.where(lab == k); D['moon'] = [round((xs.min() + xs.max()) / 2 / a.shape[1], 4), round(1 - (ys.min() + ys.max()) / 2 / a.shape[0], 4), round((ys.max() - ys.min() + xs.max() - xs.min()) / 4 / a.shape[0], 4)]
    at, W, pad = {}, 2048, 6; x = y = pad; row = 0
    for n in sorted(S, key=lambda n: -S[n][0].height):
        w, h = S[n][0].size
        if x + w + pad > W: x, y, row = pad, y + row + pad, 0
        at[n] = (x, y, w, h); x += w + pad; row = max(row, h)
    H = -(-(y + row + pad) // 32) * 32; A, Z = Image.new('RGBA', (W, H)), Image.new('L', (W, H))
    for n, (px, py, w, h) in at.items(): A.paste(S[n][0], (px, py)); Z.paste(S[n][1], (px, py))
    A.save(f'{OUT}/props.webp', quality=86, method=6, exact=True); Z.resize((W // 2, H // 2), Image.LANCZOS).convert('RGB').save(f'{OUT}/props-z.webp', quality=80, method=6); D['props'] = {n: [round(px / W, 5), round(1 - (py + h) / H, 5), round(w / W, 5), round(h / H, 5), round(w / h, 4)] for n, (px, py, w, h) in at.items()}; print('陳設', len(at), (W, H), os.path.getsize(f'{OUT}/props.webp') // 1024, 'KB')
if 'rest' in ONLY:
    for f, o, n in (('cv_t_rock', 'rock', 768), ('cv_t_ground', 'ground', 768), ('cv_t_path', 'path', 512)):
        if os.path.exists(f'{SRC}/{f}.png'):
            im = trim(paper(Image.open(f'{SRC}/{f}.png').convert('RGB')), 8)
            if o == 'rock': im = im.rotate(38, Image.BICUBIC); a, b = im.width, im.height; im = im.crop((round(a * .16), round(b * .16), round(a * .84), round(b * .84)))      # 斧劈皴原本是斜的，轉正成直紋，鏡射接續才不會變菱形
            g = np.asarray(im, np.float32); low = np.dstack([nd.gaussian_filter(g[..., i], 110, mode='mirror') for i in range(3)]); g = np.clip(g - low * .75 + low.mean((0, 1)) * .75, 0, 255); Image.fromarray(np.uint8(g)).resize((n, n), Image.LANCZOS).save(f'{OUT}/{o}.webp', quality=80, method=6)     # 去掉大塊明暗，重複鋪才不露痕跡
    for w in ('renjie', 'lingjie', 'xianjie'):
        if not os.path.exists(f'{SRC}/cv_sky_{w}.png'): continue
        im = Image.open(f'{SRC}/cv_sky_{w}.png').convert('RGB'); a, b = round(im.width * .035), round(im.height * .06); big(im.crop((a, b, im.width - a, im.height - b)), 1.6).save(f'{OUT}/sky-{w}.webp', quality=78, method=6)
json.dump(D, open(book, 'w')); open(GEN, 'w', encoding='utf-8').write('// 由 art/tools/cave.py 產生，請勿手改。陳設合圖：[u, v, 寬, 高, 寬高比]（v 由下往上）\nexport const PROPS = {\n' + ''.join(f'  {json.dumps(k)}: {json.dumps(v)},\n' for k, v in sorted(D.get('props', {}).items())) + '};\n// 月洞門的圓心與半徑：[橫向位置, 離底高度, 半徑]，以門高為 1（橫向以門寬為 1）\nexport const MOON = ' + json.dumps(D.get('moon', [.5, .55, .32])) + ';\n'); print(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB')
