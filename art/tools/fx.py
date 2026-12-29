"""法術圖集：切格、去背、緊密排版，並以程式畫一張八卦法陣。
用法：python fx.py <原圖資料夾> <fx-order.json> <輸出.webp> <輸出.gen.js>"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
SRC, ORDER, OUT, GEN = sys.argv[1:5]; W, PAD = 2048, 6
LONG = {'sword': 560, 'shot': 440, 'burst': 400, 'wave': 760, 'bind': 420, 'pillar': 560, 'bolt': 600, 'meteor': 520, 'icicle': 480, 'talisman': 260, 'seal': 420, 'palm': 400, 'claw': 380, 'orb': 220, 'crescent': 300, 'arcs': 320, 'bell': 300, 'fan': 320}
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
def cut(im, solid, hard=False):
    a = np.asarray(im.convert('RGB')).astype(np.float32); H, w = a.shape[:2]; e = np.concatenate([a[:5].reshape(-1, 3), a[-5:].reshape(-1, 3), a[:, :5].reshape(-1, 3), a[:, -5:].reshape(-1, 3)]); bg = np.median(e, 0)
    sm = np.dstack([nd.gaussian_filter(a[..., i], .7) for i in range(3)]); d = np.abs(sm - bg).max(2); ink = d > 46
    if solid: ink = nd.binary_fill_holes(nd.binary_closing(np.pad(ink, 4), iterations=2))[4:-4, 4:-4]
    else:                                                                  # 氣與焰：只補小洞，大片留空的底色要透出來
        full = nd.binary_fill_holes(nd.binary_closing(np.pad(ink, 4), iterations=1))[4:-4, 4:-4]; lab, n = nd.label(full & ~ink & (d < 9)); s = nd.sum(full, lab, range(1, n + 1)) if n else []; ink = full & ~np.isin(lab, [k + 1 for k in range(n) if s[k] > H * w * .0006])
    if hard: ink &= ~nd.binary_opening(a.min(2) > 160, iterations=2)                                          # 繩圈中央的淡光不要
    al = np.where(ink, 1.0, 0 if hard else np.clip((d - 8) / 58, 0, 1)); al = nd.gaussian_filter(al, .6); m = al > .25; lab, n = nd.label(nd.binary_dilation(m, iterations=5))
    if n: s = nd.sum(m, lab, range(1, n + 1)); edge = lambda q: q[0].any() or q[-1].any() or q[:, 0].any() or q[:, -1].any(); al = al * np.isin(lab, [k + 1 for k in range(n) if s[k] > s.max() * .0012 and not (s[k] < s.max() * .2 and edge(lab == k + 1))])
    rgb = np.where(ink[..., None], a, bg + (a - bg) / np.maximum(al, .12)[..., None]).clip(0, 255); keep = al > .35; idx = nd.distance_transform_edt(~keep, return_distances=False, return_indices=True) if keep.any() else None
    if idx is not None: rgb = np.where((al > .10)[..., None], rgb, rgb[idx[0], idx[1]])                 # 透明處填鄰近顏色，縮放時才不會有灰邊
    ys, xs = np.where(al > .06); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); return Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA').crop(b)
def circle(n=460):
    q = 4; N = n * q; c = N / 2; m = Image.new('L', (N, N)); d = ImageDraw.Draw(m); ring = lambda r, w: d.ellipse([c - r * c, c - r * c, c + r * c, c + r * c], outline=255, width=int(w * q))
    for r, w in ((.97, 5), (.90, 2), (.62, 3), (.56, 2), (.24, 3)): ring(r, w)
    for i in range(48): t = i / 48 * math.tau; r0 = .90 if i % 2 else .86; d.line([c + math.cos(t) * r0 * c, c + math.sin(t) * r0 * c, c + math.cos(t) * .965 * c, c + math.sin(t) * .965 * c], fill=255, width=2 * q)
    KUA = [(1, 0, 1), (0, 0, 0), (1, 1, 0), (1, 1, 1), (0, 1, 0), (0, 0, 1), (1, 0, 0), (0, 1, 1)]                    # 離坤兌乾坎艮震巽，自上方順時針（後天八卦），由內而外三爻
    for i, k in enumerate(KUA):
        t = -math.pi / 2 + i * math.pi / 4; u, v = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t))
        for j, y in enumerate(k):
            r = (.67 + j * .065) * c; L = .115 * c
            for a, b in ([(-L, L)] if y else [(-L, -L * .22), (L * .22, L)]): d.line([c + u[0] * r + v[0] * a, c + u[1] * r + v[1] * a, c + u[0] * r + v[0] * b, c + u[1] * r + v[1] * b], fill=255, width=8 * q)
        p = [(c + math.cos(t + s) * r * c, c + math.sin(t + s) * r * c) for s, r in ((0, .54), (.28, .34), (0, .27), (-.28, .34))]; d.line(p + [p[0]], fill=255, width=2 * q)
    r = .22 * c; d.pieslice([c - r, c - r, c + r, c + r], -90, 90, fill=255); d.ellipse([c - r / 2, c - r, c + r / 2, c], fill=255); d.ellipse([c - r / 2, c, c + r / 2, c + r], fill=0); d.ellipse([c - r / 6, c - r * .66, c + r / 6, c - r * .34], fill=0); d.ellipse([c - r / 6, c + r * .34, c + r / 6, c + r * .66], fill=255)
    m = np.asarray(m.resize((n, n), Image.LANCZOS)).astype(np.float32) / 255; g = np.random.default_rng(7); dry = nd.gaussian_filter(g.random((n, n)), 1.3); dry = (dry - dry.min()) / np.ptp(dry); body = m * np.clip(.55 + dry * .9, 0, 1); rim = nd.gaussian_filter(nd.maximum_filter(m, 5), .8)
    al = np.clip(np.maximum(body, rim * .75), 0, 1); k = np.clip(m * 1.2, 0, 1)[..., None]; return Image.fromarray(np.dstack([np.array([246, 226, 170]) * k + np.array([30, 26, 24]) * (1 - k), al * 255]).astype(np.uint8), 'RGBA')
def bolt(W=260, H=600):                                                    # 閃電：逐次折斷的主幹與分枝，紫芒白心、外緣破墨
    q = 3; g = np.random.default_rng(11); L = {k: Image.new('L', (W * q, H * q)) for k in ('ink', 'hue', 'core')}; D = {k: ImageDraw.Draw(v) for k, v in L.items()}
    def path(a, b, r):
        p = [a, b]
        while len(p) < 34: p = [z for i in range(len(p) - 1) for z in (p[i], ((p[i][0] + p[i + 1][0]) / 2 + g.normal() * r, (p[i][1] + p[i + 1][1]) / 2 + g.normal() * r * .25))] + [p[-1]]; r *= .56
        return p
    def draw(p, w, end=.35):
        n = len(p) - 1
        for i in range(n):
            u = 1 - (1 - end) * i / n
            for k, m in (('ink', 2.5), ('hue', 1.55), ('core', .62)): s = w * m * u * q * (1 + .22 * g.normal() * (k == 'ink')); D[k].line([p[i][0] * q, p[i][1] * q, p[i + 1][0] * q, p[i + 1][1] * q], fill=255, width=max(1, int(s))); r = s / 2; D[k].ellipse([p[i][0] * q - r, p[i][1] * q - r, p[i][0] * q + r, p[i][1] * q + r], fill=255)
    main = path((W * .56, 6), (W * .5, H - 8), 46); draw(main, 9, .75)
    for i, s in ((6, -1), (11, 1), (16, -1), (21, 1), (25, -1)): a = main[i]; b = (min(W - 8, max(8, a[0] + s * g.uniform(60, 105))), a[1] + g.uniform(90, 165)); t = path(a, b, 20); draw(t, 4.2, .15); c = t[len(t) // 2]; draw(path(c, (min(W - 8, max(8, c[0] + s * 34)), c[1] + 62), 9), 2, .15)
    m = {k: np.asarray(v.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255 for k, v in L.items()}; halo = nd.gaussian_filter(m['hue'], 9) * .75; c = np.array([22, 16, 34.])[None, None] * np.ones((H, W, 1)); c = c * (1 - m['hue'][..., None]) + np.array([150, 104, 240]) * m['hue'][..., None]; c = c * (1 - m['core'][..., None]) + 255 * m['core'][..., None]
    out = np.clip(halo * 1.3, 0, 1)[..., None] * (1 - m['ink'][..., None]); c = c * (1 - out) + np.array([176, 140, 250]) * out; return Image.fromarray(np.dstack([c, np.clip(np.maximum(m['ink'], halo), 0, 1) * 255]).astype(np.uint8), 'RGBA')
def pillar(W=170, H=560):                                                  # 光柱：一筆直落的乾筆，兩端收尖、邊上飛白
    g = np.random.default_rng(5); y, x = np.mgrid[0:H, 0:W]; u, v = x / W * 2 - 1, y / H; wob = nd.gaussian_filter1d(g.normal(size=H), 26); wob = wob / np.abs(wob).max() * .06; u = u - wob[:, None]
    streak = nd.gaussian_filter(g.random((H, W)), (46, 1.1)); streak = (streak - streak.min()) / np.ptp(streak); half = .62 * np.clip(np.sin(np.clip(v * 1.02, 0, 1) * np.pi) * 3.2, 0, 1) ** .6 * (.86 + .28 * streak); d = np.abs(u) / np.maximum(half, 1e-3)
    al = np.clip((1.16 - d) / .16, 0, 1) * np.clip(.42 + streak * 1.3 + (1 - d) * .7, 0, 1); core = np.clip((.52 - d) / .42, 0, 1)[..., None]; rim = np.clip((d - .74) / .18, 0, 1)[..., None] * .88
    c = np.array([238, 206, 122]) * (1 - core) + np.array([255, 252, 238]) * core; c = c * (.86 + .22 * streak[..., None]); c = c * (1 - rim) + np.array([52, 40, 28]) * rim; return Image.fromarray(np.dstack([c.clip(0, 255), al * 255]).astype(np.uint8), 'RGBA')
S = {'circle': circle()}; SOLID = {'x_swords', 'x_charm'}
for sheet, o in json.load(open(ORDER)).items():
    f = f'{SRC}/{sheet}.png'
    if not os.path.exists(f): print('缺', sheet); continue
    im = Image.open(f).convert('RGB'); cw, ch = im.width / o['cols'], im.height / o['rows']
    for i, n in enumerate(o['names']):
        if n in set(filter(None, os.environ.get('SKIP', '').split(','))): continue
        x, y = i % o['cols'], i // o['cols']; low = .775 if n == 'bell' else 1; c = im.crop((round(x * cw), round(y * ch), round(x * cw + cw), round(y * ch + ch * low))); c, framed = unframe(c) if sheet[:7] in ('x_burst', 'x_bind') else (c, False); t = cut(c, sheet in SOLID or n == 'shot_earth', n[:4] == 'bind'); t = t.rotate(-90, expand=True) if n == 'arcs' else t; t = feather(t) if framed else t; k = min(1, LONG.get(n, LONG.get(n.split('_')[0], 400)) / max(t.size)); S[n] = t.resize((max(1, round(t.width * k)), max(1, round(t.height * k))), Image.LANCZOS)
S['bolt'], S['pillar'] = bolt(), pillar()
at, x, y, row = {}, PAD, PAD, 0
for n, t in sorted(S.items(), key=lambda q: -q[1].height):
    if x + t.width + PAD > W: x, y, row = PAD, y + row + PAD, 0
    at[n] = [x, y, t.width, t.height]; x += t.width + PAD; row = max(row, t.height)
H = -(-(y + row + PAD) // 64) * 64; A = Image.new('RGBA', (W, H))
for n, (px, py, w, h) in at.items(): A.paste(S[n], (px, py))
A.save(OUT, quality=80, method=6, exact=True); open(GEN, 'w', encoding='utf-8').write(f"// 由 art/tools/fx.py 產生，請勿手改：法術圖集的位置 [x, y, 寬, 高]\nexport const FX_W = {W}, FX_H = {H};\nexport const FX = {json.dumps(dict(sorted(at.items())))};\n"); print(len(at), A.size, os.path.getsize(OUT) // 1024, 'KB')
