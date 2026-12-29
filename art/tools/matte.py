"""去背共用工具：淺灰純色底的原畫 → 透明底。墨線圍起來的是實體，外面的光暈依濃淡半透明。"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd

def unframe(im):                                                           # 圖外面多畫的卡片框：找出邊緣附近貫穿整格的細線，裁到線以內
    a = np.asarray(im.convert('RGB')).astype(np.float32); H, w = a.shape[:2]
    g = a.mean(2); gx = np.abs(g - nd.uniform_filter1d(g, 13, axis=1)) > 5; gy = np.abs(g - nd.uniform_filter1d(g, 13, axis=0)) > 5; vx, vy = gx.mean(0), gy.mean(1); box = [0, 0, w, H]
    for v, n, i0, i1 in ((vx, w, 0, 2), (vy, H, 1, 3)):
        m = int(n * .16); lo = [k for k in range(m) if v[k] > .55]; hi = [k for k in range(n - m, n) if v[k] > .55]
        if lo: box[i0] = max(lo) + 6
        if hi: box[i1] = min(hi) - 6
    return im.crop(box), box != [0, 0, w, H]
def feather(t):                                                            # 被框切斷的爆發：以帶毛邊的圓形淡出
    a = np.asarray(t).astype(np.float32).copy(); H, w = a.shape[:2]; al = a[..., 3]; e = np.concatenate([al[0], al[-1], al[:, 0], al[:, -1]])
    if (e > 90).mean() < .05: return t
    y, x = np.mgrid[0:H, 0:w]; r = (np.abs(x / w * 2 - 1) ** 2.4 + np.abs(y / H * 2 - 1) ** 2.4) ** (1 / 2.4); n = nd.gaussian_filter(np.random.default_rng(3).random((H, w)), 9); n = (n - n.min()) / np.ptp(n); r += (n - .5) * .34
    s = np.clip((1.0 - r) / .24, 0, 1); a[..., 3] = al * s * s * (3 - 2 * s); return Image.fromarray(a.astype(np.uint8), 'RGBA')
def cut(im, solid, hard=False, where=False, gaps=0):                     # gaps：枝條、肋骨之間露出的底色，超過這個面積就挖空
    #                             # where：另外回傳裁切的左上角
    a = np.asarray(im.convert('RGB')).astype(np.float32); H, w = a.shape[:2]; e = np.concatenate([a[:5].reshape(-1, 3), a[-5:].reshape(-1, 3), a[:, :5].reshape(-1, 3), a[:, -5:].reshape(-1, 3)]); bg = np.median(e, 0)
    sm = np.dstack([nd.gaussian_filter(a[..., i], .7) for i in range(3)]); d = np.abs(sm - bg).max(2); ink = d > 46
    if solid: ink = nd.binary_fill_holes(nd.binary_closing(np.pad(ink, 4), iterations=2))[4:-4, 4:-4]
    else:                                                                  # 氣與焰：只補小洞，大片留空的底色要透出來
        full = nd.binary_fill_holes(nd.binary_closing(np.pad(ink, 4), iterations=1))[4:-4, 4:-4]; lab, n = nd.label(full & ~ink & (d < 9)); s = nd.sum(full, lab, range(1, n + 1)) if n else []; ink = full & ~np.isin(lab, [k + 1 for k in range(n) if s[k] > H * w * .0006])
    if gaps: lab, n = nd.label(ink & (d < 8)); s = nd.sum(ink, lab, range(1, n + 1)) if n else []; ink &= ~nd.binary_dilation(np.isin(lab, [k + 1 for k in range(n) if s[k] > gaps]), iterations=1)
    if hard: ink &= ~nd.binary_opening(a.min(2) > 160, iterations=2)                                          # 繩圈中央的淡光不要
    al = np.where(ink, 1.0, 0 if hard else np.clip((d - 8) / 58, 0, 1)); al = nd.gaussian_filter(al, .6); m = al > .25; lab, n = nd.label(nd.binary_dilation(m, iterations=5))
    if n: s = nd.sum(m, lab, range(1, n + 1)); edge = lambda q: q[0].any() or q[-1].any() or q[:, 0].any() or q[:, -1].any(); al = al * np.isin(lab, [k + 1 for k in range(n) if s[k] > s.max() * .0012 and not (s[k] < s.max() * .2 and edge(lab == k + 1))])
    rgb = np.where(ink[..., None], a, bg + (a - bg) / np.maximum(al, .12)[..., None]).clip(0, 255); keep = al > .35; idx = nd.distance_transform_edt(~keep, return_distances=False, return_indices=True) if keep.any() else None
    if idx is not None: rgb = np.where((al > .10)[..., None], rgb, rgb[idx[0], idx[1]])                 # 透明處填鄰近顏色，縮放時才不會有灰邊
    ys, xs = np.where(al > .06); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); out = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA').crop(b); return (out, (int(b[0]), int(b[1]))) if where else out
