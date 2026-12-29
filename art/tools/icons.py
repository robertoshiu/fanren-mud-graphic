"""物品圖集 → 切格、去背、合成一張大圖。用法：python icons.py <原圖資料夾> <items-order.json> <輸出.webp> <輸出.gen.js>
底色是純淺灰，所以用「與底色差多少」去背：墨線圍起來的是實體，外面的光暈與煙依濃淡半透明，環中央挖空。
有不合用的格子，在 SKIP 列出，程式會改用替代圖。"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC, ORDER, OUT, GEN = sys.argv[1:5]; N, COLS = 112, 14; SKIP = set(filter(None, os.environ.get('SKIP', '').split(',')))
def cut(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32); H, W = a.shape[:2]; e = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)]); bg = np.median(e, 0)
    smooth = np.dstack([nd.gaussian_filter(a[..., i], .8) for i in range(3)]); d = np.abs(smooth - bg).max(2)
    ink = nd.binary_fill_holes(nd.binary_closing(np.pad(d > 42, 4), iterations=2))[4:-4, 4:-4]                       # 墨線圍起來的就是實體
    lab, n = nd.label(ink & (d < 6)); size = nd.sum(ink, lab, range(1, n + 1)) if n else []; hole = np.isin(lab, [k + 1 for k in range(n) if size[k] > H * W * .0022])   # 環中央露出的底色要挖空
    ink &= ~nd.binary_dilation(hole, iterations=2); al = np.where(ink, 1.0, np.clip((d - 5) / 78, 0, 1))                  # 墨線以外是光暈與煙：依濃淡半透明，不帶灰底
    solid = al > .3; lab, n = nd.label(nd.binary_dilation(solid, iterations=3)); 
    if n > 1:                                                              # 只留主體與靠近它的部分，去掉鄰格伸進來的邊角
        s = nd.sum(solid, lab, range(1, n + 1)); keep = [k + 1 for k in range(n) if s[k] > s.max() * .02 and not touches(lab == k + 1, s[k], s.max())]; al = al * np.isin(lab, keep)
    al = nd.gaussian_filter(al, .7); rgb = np.where(ink[..., None], a, bg + (a - bg) / np.maximum(al, .10)[..., None]); rgb = np.where(al[..., None] > .02, np.clip(rgb, 0, 255), 0); ys, xs = np.where(al > .08); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8)[y0:y1, x0:x1], 'RGBA')
def touches(m, s, top): return s < top * .25 and (m[0].any() or m[-1].any() or m[:, 0].any() or m[:, -1].any())
L = []; order = json.load(open(ORDER))
for sheet, names in order.items():
    f = f'{SRC}/{sheet}.png'
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGB'); c = im.width // 3
    for i, n in enumerate(names):
        if n in SKIP: continue
        t = cut(im.crop((i % 3 * c, i // 3 * c, i % 3 * c + c, i // 3 * c + c))); k = (N - 6) / max(t.size); t = t.resize((max(1, round(t.width * k)), max(1, round(t.height * k))), Image.LANCZOS); o = Image.new('RGBA', (N, N)); o.paste(t, ((N - t.width) // 2, (N - t.height) // 2)); L.append((n, o))
L = list(dict(L).items())                                                    # 同名的以後面（重畫）為準
A = Image.new('RGBA', (N * COLS, N * -(-len(L) // COLS)))
for i, (n, o) in enumerate(L): A.paste(o, (i % COLS * N, i // COLS * N))
A.save(OUT, quality=86, method=6, exact=False); open(GEN, 'w', encoding='utf-8').write(f"// 由 art/tools/icons.py 產生，請勿手改\nexport const CELL = {N}, COLS = {COLS}, ICONS = {json.dumps([n for n, _ in L])};\n"); print(len(L), '件', A.size, os.path.getsize(OUT) // 1024, 'KB')
