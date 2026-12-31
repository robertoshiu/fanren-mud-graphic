"""配件要穿在哪：把 wear.py 的標記換算到每一套衣裝，並在法線的透明度裡標出鞋與手。
用法：python gearmap.py <切圖 art/cast> <布衣定稿> <衣裝原圖> <去劍切圖 art/bare> <輸出 gearmap.gen.js> [代號 …]
透明度：254 握著兵器的手指（disarm.py）、252 手的其餘部分、250 鞋襪；255 其他。要在 disarm.py 之後跑。"""
import json, os, re, sys
import cv2, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from align import place; from wear import BARRED, TWEAK, W
SRC, BASE, SUIT, BARE, GEN = sys.argv[1:6]; ONLY = set(sys.argv[6:]); FLIP = {'hero_hurt', 'hera_hurt'}; PART = os.environ.get('PART', '.work/gearmap'); os.makedirs(PART, exist_ok=True)
data = json.load(open(f'{SRC}/cast.json')); box = json.load(open(f'{SRC}/dress.json')); GRIP = json.load(open(f'{BARE}/grip.json')); unit = lambda v: np.array(v, float) / (np.hypot(*v) or 1)
flesh = lambda c: (c[..., 0] > 118) & (c[..., 0] > c[..., 1] + 12) & (c[..., 1] > c[..., 2] + 4) & (c[..., 0] - c[..., 2] < 118) & (c[..., 2] > 62)
opened = {}
def art(me, pose):
    if (me, pose) not in opened: opened[me, pose] = np.asarray(Image.open(f'{BARE}/{me}.{pose}.webp').convert('RGBA'))
    return opened[me, pose]
def cutout(a, x, y, r): p = np.zeros((2 * r, 2 * r, 4), np.uint8); x, y = int(round(x)) - r, int(round(y)) - r; H, W0 = a.shape[:2]; x0, y0, x1, y1 = max(0, x), max(0, y), min(W0, x + 2 * r), min(H, y + 2 * r); p[y0 - y:y1 - y, x0 - x:x1 - x] = a[y0:y1, x0:x1]; return p
def nudge(ba, p0, a, p1, r, s, alpha=False):                                       # 小範圍再對準：衣裝之間頭與腳會差幾像素
    t, q = cutout(ba, *p0, r), cutout(a, *p1, r + s); f = lambda c: c[..., 3].astype(np.float32) if alpha else np.where(c[..., 3] > 90, cv2.cvtColor(c[..., :3], cv2.COLOR_RGB2GRAY), 128).astype(np.float32)
    m = cv2.matchTemplate(f(q), f(t), cv2.TM_SQDIFF); yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]; m = m / (m.max() + 1) + .0006 * ((xx - s) ** 2 + (yy - s) ** 2) ** .5; y, x = np.unravel_index(np.argmin(m), m.shape); return np.array([x - s, y - s], float)
def shoe(a, H, T, A):                                                          # 一隻腳的鞋襪：布料與鞋的顏色分兩群，由輪廓線決定交界
    L = np.hypot(*(T - H)); c = (H + T + A) / 3; pts = np.array([H, T, A]); r = int(max(np.abs(pts - c).max() + 46, 70)); q = cutout(a, *c, r); o = np.round(c).astype(int) - r; loc = lambda p: np.asarray(p) - o; h, w = q.shape[:2]; op = q[..., 3] > 90
    up = unit(A - (H + T) / 2); hull = np.zeros((h, w), np.uint8); half = max(17, L * .19); side = np.array([-up[1], up[0]]); top = A + up * 5
    go = (T - H) / L * 9; poly = np.array([loc(H - go - up * 5), loc(T + go - up * 5), loc(T + go + up * 26), loc(top + side * half), loc(top - side * half), loc(H - go + up * 24)], np.float32); cv2.fillConvexPoly(hull, cv2.convexHull(poly.astype(np.int32)), 1); near = nd.binary_dilation(hull, iterations=13)
    core = np.zeros((h, w), np.uint8); cc = (H + T) / 2 + up * 14; cv2.line(core, tuple(int(v) for v in loc(cc + (H - cc) * .55)), tuple(int(v) for v in loc(cc + (T - cc) * .6)), 1, 13); cv2.line(core, tuple(int(v) for v in loc(cc)), tuple(int(v) for v in loc(cc + (A - cc) * .72)), 1, 9)
    im = q[..., :3].copy(); im[~op] = (255, 0, 255); m = np.full((h, w), cv2.GC_BGD, np.uint8); m[near & op] = cv2.GC_PR_BGD; m[(hull > 0) & op] = cv2.GC_PR_FGD; m[(core > 0) & op] = cv2.GC_FGD
    if (m == cv2.GC_FGD).sum() < 60: return None
    cv2.grabCut(cv2.cvtColor(im, cv2.COLOR_RGB2BGR), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK); g = ((m == 1) | (m == 3)) & op
    g = nd.binary_opening(g, iterations=2) | ((core > 0) & op); lab, n = nd.label(g); g = np.isin(lab, np.unique(lab[(core > 0) & op])) & (lab > 0); g = nd.binary_fill_holes(nd.binary_closing(np.pad(g, 6), iterations=4)[6:-6, 6:-6]) & op & near
    full = np.zeros(a.shape[:2], bool); x, y = o; H0, W0 = full.shape; x0, y0, x1, y1 = max(0, x), max(0, y), min(W0, x + w), min(H0, y + h); full[y0:y1, x0:x1] = g[y0 - y:y1 - y, x0 - x:x1 - x]; return full
PALMS = {f'hero_{k}' for k in ('xuan', 'bing', 'jin', 'xian', 'ming', 'ziwei')}       # 格擋時手形和布衣不同的幾套
def warp(m, to, shape):                                                        # 布衣的手形搬到這一套的座標
    o, x, y = (to(p) for p in ((0, 0), (1, 0), (0, 1))); return cv2.warpAffine(m.astype(np.uint8), np.array([[x[0] - o[0], y[0] - o[0], o[0]], [x[1] - o[1], y[1] - o[1], o[1]]], np.float64), shape[::-1], flags=cv2.INTER_NEAREST) > 0
def hands(a, fists, u, region=None):
    c = a[..., :3].astype(np.float32); op = a[..., 3] > 90; sk = nd.binary_opening(flesh(c) & op, iterations=1); H, W0 = op.shape; yy, xx = np.mgrid[0:H, 0:W0]; out = np.zeros((H, W0), bool)
    if region is not None: m = nd.binary_closing(np.pad(sk & nd.binary_dilation(region, iterations=9), 4), iterations=3)[4:-4, 4:-4]; lab, n = nd.label(m); m = np.isin(lab, [i + 1 for i in range(n) if (lab == i + 1).sum() > 40]); return nd.binary_fill_holes(nd.binary_dilation(m, iterations=2)) & op & nd.binary_dilation(region, iterations=11)
    for x, y, ux, uy in fists:
        s = (xx - x) * ux + (yy - y) * uy; d = np.hypot(xx - x, yy - y); z = sk & (d < 78 * u) & (s > -40 * u); lab, n = nd.label(nd.binary_closing(z, iterations=2))
        if not n: continue
        ds = [d[lab == i + 1].min() for i in range(n)]; keep = [i + 1 for i in range(n) if ds[i] < 22 * u and (lab == i + 1).sum() > 50]; m = np.isin(lab, keep); out |= nd.binary_fill_holes(nd.binary_dilation(m, iterations=2)) & op & (d < 80 * u)
    return out
def work(me, out):
    who, _, look = me.partition('_')
    for pose, w in W[who].items():
        a = art(me, pose); ba = art(who, pose); q = data[me][pose]; H, W0 = a.shape[:2]; g = GRIP[me][pose]; u = g['u']
        if look: b = box[f'{who}_{pose}']; kb = (b[3] - b[1]) / ba.shape[0]; x0, y0, k, _ = place(Image.open(f'{SRC}/{me}.{pose}.webp').convert('RGBA'), q['px'], f'{SUIT}/i_{me}_{pose}.png', f'{who}_{pose}' in FLIP); K = kb / k; to = lambda p: (np.asarray(p, float) * kb + b[:2] - np.array([x0, y0])) / k
        else: K = 1; to = lambda p: np.asarray(p, float)
        hp = to(w['head'][:2]); hd = nudge(ba, w['head'][:2], a, hp, 54, 14) if look else np.zeros(2); R = lambda *v: [round(float(x), 1) for x in v]; N = lambda *v: [round(float(x), 3) for x in v]; o = {'k': round(K * u, 3)}; cloth = to
        o['head'] = R(*(hp + hd)) + N(*unit(w['head'][2:4])); f = w['face']; o['face'] = R(*(to(f[:2]) + hd)) + N(*unit(f[2:4])) + R(f[4] * K); c = w['chest']; o['chest'] = c and R(*to(c[:2])) + N(*unit(c[2:4])) + R(c[4] * K) + N(c[5]); e = w['belt']; o['belt'] = R(*to(e[:2]), *to(e[2:4]), e[4] * K); h = w['hang']; o['hang'] = h and R(*to(h[:2])) + N(*unit(h[2:4])); o['foot'] = []
        for part, (dx, dy) in TWEAK.get((me, pose), {}).items(): v = o[part]; v[0], v[1] = round(v[0] + dx, 1), round(v[1] + dy, 1); (part == 'belt') and v.__setitem__(slice(2, 4), [round(v[2] + dx, 1), round(v[3] + dy, 1)])
        mask = np.zeros((H, W0), bool)
        for f in w['foot']:
            P = [to(f[i:i + 2]) for i in (0, 2, 4)]; d = nudge(ba, (np.array(f[:2]) + f[2:4]) / 2, a, (P[0] + P[1]) / 2, 40, 12, True) if look else np.zeros(2); P = [p + d for p in P]; m = shoe(a, *P); o['foot'].append(R(*P[0], *P[1], *P[2]))
            if m is not None: mask |= m
        op9 = a[..., 3] > 60; lab, m9 = nd.label(op9 & ~mask); close = nd.binary_dilation(mask, iterations=16) if mask.any() else mask; sizes = np.bincount(lab.ravel(), minlength=m9 + 1)      # 鞋底、鞋尖剩下的碎片也算鞋；大塊的是衣服或地上的影子
        for i in np.unique(lab[close & (lab > 0)]): mask |= (lab == i) if sizes[i] < 900 else False
        if mask.any(): mask |= nd.binary_dilation(mask, iterations=3) & (a[..., 3] <= 110)                                      # 半透明的外緣
        n = np.asarray(Image.open(f'{BARE}/{me}.{pose}.n.webp').convert('RGBA')).copy(); al = n[..., 3]; grip = al == 254; key = f'{PART}/{who}.{pose}.hand.npy'; hand = hands(a, g['fist'], u, warp(np.load(key), to, (H, W0)) if look and not (me in PALMS and pose == 'guard') else None)
        if (who, pose) in BARRED: bar = np.zeros((H, W0), np.uint8); cv2.fillPoly(bar, [np.round([to(p) for p in BARRED[who, pose]]).astype(np.int32)], 1); hand &= bar == 0
        if not look: np.save(key, hand | grip)
        hand = hand & ~grip & ~mask
        al = np.full_like(al, 255); al[mask] = 250; al[hand] = 252; al[grip] = 254; n[..., 3] = al; Image.fromarray(n, 'RGBA').save(f'{BARE}/{me}.{pose}.n.webp', quality=92, method=5, exact=True); out[pose] = o
if __name__ == '__main__':
    ids = [k for k in sorted(data) if re.fullmatch(r'her[oa](_[a-z]+)?', k)]
    for me in ids:
        if ONLY and me not in ONLY: continue
        o = {}; work(me, o); json.dump(o, open(f'{PART}/{me}.json', 'w')); print(me, flush=True)
    if all(os.path.exists(f'{PART}/{m}.json') for m in ids): open(GEN, 'w', encoding='utf-8').write('// 由 art/tools/gearmap.py 產生，請勿手改。每套衣裝、每個姿勢：k 大小、head 髮髻、face 臉、chest 胸、belt 腰帶、hang 玉珮、foot 兩隻腳（腳跟、腳尖、腳踝）；座標是該姿勢圖的像素\nexport const SPOTS = ' + json.dumps({m: json.load(open(f'{PART}/{m}.json')) for m in ids}, ensure_ascii=False) + ';\n')
