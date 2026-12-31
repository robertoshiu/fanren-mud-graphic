"""把主角動作圖上的劍拿掉，記下握點與方向，遊戲裡才能換上任何兵器。
用法：SEG=<birefnet.onnx> python disarm.py <切圖 art/cast> <布衣定稿資料夾> <衣裝原圖資料夾> <輸出資料夾> <輸出.gen.js> [代號 …]
做法：找出翠玉色的劍身，連同護手、握把一起抹掉；被遮住的衣服，有「沒有劍的版本」（jobs/make_bare.py 畫的 n_*）就取那一塊，沒有就以周圍的顏色補、剪影以收合推估；手指記在法線圖的透明度裡（254＝手），兵器才會被手指蓋住。"""
import json, os, re, sys
import cv2, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from align import crop_of, place; from grip import BACK, EXTRA, FIST, G, GUARD, PALM, TIP, WIPE, ZONE
SRC, BASE, SUIT, OUT, GEN = sys.argv[1:6]; ONLY = set(sys.argv[6:]); os.makedirs(OUT, exist_ok=True); data = json.load(open(f'{SRC}/cast.json')); box = json.load(open(f'{SRC}/dress.json')); book = os.environ.get('BOOK') or f'{OUT}/grip.json'; done = json.load(open(book)) if os.path.exists(book) else {}
FLIP = {'hero_hurt', 'hera_hurt'}; unit = lambda v: np.array(v, float) / np.hypot(*v)
def green(a): r, g, b = (a[..., i].astype(int) for i in range(3)); return (a[..., 3] > 110) & (g > r + 14) & (g > b + 3)
def line(m, near=None):                                                      # 最像劍身的一塊：細長、夠大；near 給預期位置時只看附近
    lab, n = nd.label(nd.binary_closing(m, iterations=3)); best = None
    for k in range(1, n + 1):
        ys, xs = np.where(lab == k)
        if len(ys) < 60: continue
        p = np.c_[xs, ys].astype(float); c = p.mean(0); v = np.linalg.svd(p - c, full_matrices=False)[2][0]; t = (p - c) @ v; w = np.abs((p - c) @ np.array([-v[1], v[0]])); L = np.percentile(t, 99.5) - np.percentile(t, .5); q = L * min(1, L / (np.percentile(w, 95) * 2 + 1) / 5)
        if best is None or q > best[0]: best = (q, c + v * np.percentile(t, .5), c + v * np.percentile(t, 99.5), lab == k)
    return best
def patch(c, keep, hole, back):                                                # 補布料：取附近明暗最常見的顏色，由近到遠平均，不吃到墨線與反光
    c = c.astype(np.float32); lum = c.mean(2); near = keep & (lum > 26) & nd.binary_dilation(hole, iterations=34); mid = np.median(lum[near]) if near.sum() > 80 else 120; w = keep * (np.exp(-((lum - mid) / 38) ** 2) + .004); out = np.zeros_like(c); have = np.zeros(hole.shape, np.float32)
    for sg in (5, 11, 24, 50):
        g = nd.gaussian_filter(w, sg); q = np.stack([nd.gaussian_filter(c[..., i] * w, sg) for i in range(3)], -1) / np.maximum(g, 1e-6)[..., None]; k = np.clip(g / .02, 0, 1) * (1 - have); out += q * k[..., None]; have += k
    out = np.where(have[..., None] > .05, out / np.maximum(have, .05)[..., None], back); f = nd.gaussian_filter(hole.astype(np.float32), 1.2)[..., None] * hole[..., None]; return np.where(hole[..., None], out * np.maximum(f, .6) + back * (1 - np.maximum(f, .6)), back).clip(0, 255).astype(np.uint8)
NB = {}                                                                        # 布衣上護手、握把的範圍：其他衣裝照著換算，不受衣服顏色影響
k_down = lambda me, pose: pose == 'down'
def long_thin(q): ys, xs = np.where(q); p = np.c_[xs, ys].astype(float); p -= p.mean(0); sv = np.linalg.svd(p, compute_uv=False) if len(p) > 80 else [0, 1]; return sv[0] > sv[1] * 5
def bare(me, pose, a, x0, y0, k, flip):                                       # 沒有劍的版本：裁到同一範圍，回傳顏色與剪影
    f = f'{SUIT}/n_{me}_{pose}.png'; seg = os.environ.get('SEG')
    if not os.path.exists(f) or not seg: return None
    from sprite import run
    im = Image.open(f).convert('RGB'); im = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im; mask = f'.work/masks/{me}.{pose}.npy'; os.makedirs('.work/masks', exist_ok=True)
    if seg == 'wait':                                                           # 去背由另一個程序負責（masks），這裡等它
        import time
        while not os.path.exists(mask): time.sleep(1)
    elif not os.path.exists(mask) or os.path.getmtime(mask) < os.path.getmtime(f): m = run(seg, im, (1024, 1024)); m = 1 / (1 + np.exp(-m)) if m.min() < -.01 or m.max() > 1.01 else m; np.save(mask + '.tmp.npy', m.astype(np.float16)); os.replace(mask + '.tmp.npy', mask)
    m = np.asarray(Image.fromarray(np.load(mask).astype(np.float32)).resize(im.size, Image.BICUBIC)); H, W = a.shape[:2]; w, h = round(W * k), round(H * k); s = cv2.copyMakeBorder(np.asarray(im), 40, 40, 40, 40, cv2.BORDER_REPLICATE)[round(y0) + 40:round(y0) + 40 + h, round(x0) + 40:round(x0) + 40 + w]; m = cv2.copyMakeBorder(m, 40, 40, 40, 40, cv2.BORDER_CONSTANT)[round(y0) + 40:round(y0) + 40 + h, round(x0) + 40:round(x0) + 40 + w]
    return np.asarray(Image.fromarray(s).resize((W, H), Image.LANCZOS)), np.asarray(Image.fromarray(m).resize((W, H), Image.BICUBIC)).clip(0, 1)
flesh = lambda c: (c[..., 0] > 118) & (c[..., 0] > c[..., 1] + 12) & (c[..., 1] > c[..., 2] + 4) & (c[..., 0] - c[..., 2] < 105) & (c[..., 2] > 72)                       # 膚色
def graft(rgb, new, kill, hand, got, keep, swap):                                    # 把沒有劍的版本嵌進被抹掉的地方：顏色依周圍校正，邊緣漸層接合
    src, al = got; ring = keep & nd.binary_dilation(kill, iterations=26) & ~hand & (al > .9); s = src.astype(np.float32)
    mine = rgb.astype(np.float32); palm = nd.binary_dilation(hand, iterations=30) & flesh(s) & (al > .5)
    old = hand & keep & flesh(mine)   # 手指用原本手的膚色校正，不跟著衣服變暗
    tone = np.clip((np.median(mine[old], 0) + 6) / (np.median(s[palm], 0) + 6), .8, 1.2) if old.sum() > 120 and palm.sum() > 120 else np.ones(3); mix = nd.gaussian_filter(nd.binary_closing(palm, iterations=2).astype(np.float32), 1.2)[..., None]
    if ring.sum() > 400: gain = np.clip((mine[ring].mean(0) + 6) / (s[ring].mean(0) + 6), .45, 1.6); s = s * (gain * (1 - mix) + tone * mix)
    if swap.any():                                                               # 整隻換掉的手：以下方前臂的膚色校正
        low = np.where(swap.any(1))[0].max(); yy = np.arange(len(swap))[:, None]; arm = nd.binary_dilation(swap, iterations=40) & (yy > low - 22) & (yy < low + 34) & keep & ~hand; p, q = arm & flesh(mine), arm & flesh(src.astype(np.float32)) & (al > .9); w = nd.gaussian_filter(swap.astype(np.float32), 1.2)[..., None]
        if min(p.sum(), q.sum()) > 80: s = s * (1 - w) + src * np.clip((np.median(mine[p], 0) + 6) / (np.median(src[q], 0) + 6), .6, 1.25) ** .5 * w
    core = al > .97; near = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); s = np.where((al > .5)[..., None] & ~core[..., None], s[tuple(near)], s)                  # 邊緣不帶底色
    kill = kill | swap; area = nd.binary_dilation(kill, iterations=3) & ~hand; f = nd.gaussian_filter(area.astype(np.float32), 1.6); f = np.where(kill & ~hand, 1, f) * ~hand; f = np.where(nd.binary_dilation(swap, iterations=9) & keep, f * np.clip((np.where(swap.any(1))[0].max() - 2 - np.arange(len(swap))[:, None]) / 40, 0, 1), f) if swap.any() else f; a2 = np.clip((al - .06) / .88, 0, 1) * 255
    return (rgb * (1 - f[..., None]) + s * f[..., None]).clip(0, 255).astype(np.uint8), np.where(kill & ~hand, a2, new)
def work(me, pose):
    who, _, look = me.partition('_'); im = Image.open(f'{SRC}/{me}.{pose}.webp').convert('RGBA'); nm = Image.open(f'{SRC}/{me}.{pose}.n.webp').convert('RGB'); a = np.asarray(im).copy(); n = np.asarray(nm).copy(); H, W = a.shape[:2]; g0 = G[who][pose]; bi = Image.open(f'{SRC}/{who}.{pose}.webp').convert('RGBA'); ba = np.asarray(bi); bl = line(green(ba)); tip = unit(TIP[who][pose]); P0, P1 = (np.array(p, float) for p in g0[4]) if len(g0) > 4 else (bl[1], bl[2]) if (bl[2] - bl[1]) @ tip > 0 else (bl[2], bl[1]); v = unit(g0[3]) if len(g0) > 3 else unit(P1 - P0); grip = np.array(g0[0], float); q = data[me][pose]; fist = [np.array(f[:2], float) for f in FIST[who][pose]]
    if look:                                                                    # 換算到這一套的切圖座標
        bx = box[f'{who}_{pose}']; kb = (bx[3] - bx[1]) / ba.shape[0]; x0, y0, k, raw = place(im, q['px'], f'{SUIT}/i_{me}_{pose}.png', f'{who}_{pose}' in FLIP); to = lambda p: (np.asarray(p) * kb + np.array([bx[0], bx[1]]) - np.array([x0, y0])) / k; grip, P0, P1 = to(grip), to(P0), to(P1); fist = [to(f) for f in fist]
        core = nd.binary_erosion(a[..., 3] > 250, iterations=2)                      # 切圖時補過玉色，葫蘆旁也被染到：劍反正要拿掉，顏色改回原畫
    yy, xx = np.mgrid[0:H, 0:W]; rel = np.stack([xx - P0[0], yy - P0[1]], -1); d = unit(P1 - P0); s = rel @ d; w = rel @ np.array([-d[1], d[0]]); L = np.hypot(*(P1 - P0)); u = H / 768 / (q.get('rel', q.get('h', 1)) if pose == 'down' else 1) if pose == 'down' else 1.
    move = np.zeros(2); near = (s > -46) & (s < L + 46) & (np.abs(w) < (44 if look else 30)); m = green(a) & near; got = line(m); blade = got[3] if got is not None and got[0] > L * .3 else m
    if len(g0) > 4: blade = near & (a[..., 3] > 60) & (np.abs(w) < 28); got = None
    if k_down(me, pose): lab, k3 = nd.label(nd.binary_closing(green(a), iterations=2)); blade |= np.isin(lab, [i + 1 for i in range(k3) if long_thin(lab == i + 1)])      # 倒地時腰間還有一把
    if look and got is not None and got[0] > L * .4:                            # 這一套的劍有幾像素的偏移：握點跟著走
        e = [got[1], got[2]]; e0 = min(e, key=lambda p: np.hypot(*(p - P0))); e1 = e[0] if e0 is e[1] else e[1]; same = abs(np.hypot(*(e1 - e0)) / L - 1) < .22; move = e0 - P0; dd = unit(e1 - e0); move = move if same else move - dd * (move @ dd); move = np.clip(move, -40, 40); grip = grip + move; fist[0] = fist[0] + move
    if look: a[..., :3] = np.where(core[..., None], raw, a[..., :3])
    r, g, b = (a[..., i].astype(int) for i in range(3)); op = a[..., 3] > 110; skin = op & (r > 138) & (r - g > 20) & (g > 82) & (r - b > 34) & (r - g < 95) & (g - b < 62); skin = nd.binary_opening(skin, iterations=1)
    reach = 100 if pose == 'chop' else 78 if g0[2] == 'float' else 50; hand = skin & (np.hypot(xx - grip[0], yy - grip[1]) < reach); lab, k2 = nd.label(nd.binary_closing(hand, iterations=1 if pose == 'chop' else 3)); sz = nd.sum(hand, lab, range(1, k2 + 1)) if k2 else []; hand = np.isin(lab, [i + 1 for i in range(k2) if sz[i] > 90]); hand = nd.binary_fill_holes(nd.binary_dilation(hand, iterations=2))
    gs = (grip - P0) @ d; zone = (s > gs - BACK[who][pose]) & (s < 26) & (np.abs(w) < (17 if pose == 'chop' else 13)); guard = (s > min(-22, gs + 10)) & (s < 30) & (np.abs(w) < 54); metal = op & ~skin & (r > b + 8) & (np.abs(r - g) < 34); guard = nd.binary_dilation(nd.binary_opening(guard & metal, iterations=1), iterations=4) & guard; cloth_dark = op & (a[..., :3].max(2) < 96) & (b >= r)
    fat = nd.binary_dilation(skin, iterations=2); stuff = op & ~fat & ~(b > r + 6) & ~(green(a) & ~blade)                        # 布衣是藏青色，不是皮膚也不是藏青的就是護手與握把
    guard = stuff & (s > -28) & (s < 30) & (np.abs(w) < {('hera', 'guard'): 106, ('hera', 'ready'): 84}.get((who, pose), 58)) if pose in GUARD[who] else np.zeros((H, W), bool); zone = stuff & (s > gs - BACK[who][pose]) & (s < 4) & (np.abs(w) < (27 if (who, pose) == ('hero', 'walk') else 18)); guard, zone = (nd.binary_dilation(nd.binary_opening(m, iterations=1), iterations=3) & ~nd.binary_dilation(skin, iterations=1) for m in (guard, zone))
    kill = nd.binary_dilation(blade, iterations=6) | guard | zone if not look else blade
    if me.startswith('hera') and pose == 'ready':                               # 這張原畫的握把往上翹，另外抹掉
        kill |= (np.hypot(xx - grip[0] + 6, yy - grip[1] + 44) < 44) & op & ~skin & (yy < grip[1] - 8) & ((a[..., :3].max(2) < 90) | metal) & (xx < grip[0] + 46)
    if who == 'hero' and pose == 'strike':                                        # 左拳裡多畫的一截短棒
        fx, fy = fist[1]; kill |= nd.binary_dilation((xx > fx - 95) & (xx < fx - 12) & (np.abs(yy - fy - 8) < 34) & op & ~skin & (metal | ((r > b + 3) & (a[..., :3].max(2) < 130))), iterations=3) & ~nd.binary_dilation(skin, iterations=1)
    if (who, pose) in EXTRA: poly = np.zeros((H, W), np.uint8); cv2.fillPoly(poly, [np.array(EXTRA[who, pose], np.int32)], 1); kill |= nd.binary_dilation((poly > 0) & op & ~skin & (r >= b - 1) & (a[..., :3].max(2) < (190 if who == 'hero' else 246)), iterations=3) & (poly > 0)
    if look:
        M = np.array([[kb / k, 0, (bx[0] - x0) / k + move[0]], [0, kb / k, (bx[1] - y0) / k + move[1]]]); part, palm = (cv2.warpAffine(q2, M, (W, H), flags=cv2.INTER_NEAREST) > 0 for q2 in NB[f'{who}_{pose}']); kill = nd.binary_dilation(blade, iterations=6) | nd.binary_dilation(part, iterations=10 if (who, pose) == ('hera', 'cast') else 3); hand = palm | (hand & nd.binary_dilation(palm, iterations=5))
    else: NB[f'{who}_{pose}'] = ((kill & ~nd.binary_dilation(blade, iterations=6)).astype(np.uint8), hand.astype(np.uint8))
    x9, y9, k9 = (x0, y0, k) if look else (box[f'{who}_{pose}'][0], box[f'{who}_{pose}'][1], (box[f'{who}_{pose}'][3] - box[f'{who}_{pose}'][1]) / H); got9 = bare(me, pose, a, x9, y9, k9, f'{who}_{pose}' in FLIP)
    if got9 and pose == 'idle': kill |= nd.binary_dilation(nd.binary_opening(op & (got9[1] < .12), iterations=4), iterations=6) & ~hand & op                                                     # 背後露出來的劍柄
    kill &= ~(hand & ~nd.binary_dilation(blade, iterations=2)); keep = op & ~kill; R = {'guard': 60, 'idle': 60, 'walk': 44, 'down': 30, 'chop': 40}.get(pose, 27); solid = keep & ~nd.binary_dilation(hand, iterations=16); solid = nd.binary_opening(solid, iterations=3);   # 手不算，才不會把手和裙子之間的空隙也填滿
    shut = cv2.morphologyEx(np.pad(solid, 140).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (R * 2 + 1, R * 2 + 1)))[140:-140, 140:-140] > 0; shut |= cv2.morphologyEx(np.pad(keep, 40).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))[40:-40, 40:-40] > 0; new = np.where(kill, np.where(shut, 255, 0), a[..., 3]).astype(np.float32); soft = nd.gaussian_filter(new, .9); new = np.where(nd.binary_dilation(kill, iterations=2), np.minimum(soft, 255), a[..., 3])
    lab, k4 = nd.label(new > 60); sz = nd.sum(new > 60, lab, range(1, k4 + 1)); new = np.where(np.isin(lab, [i + 1 for i in range(k4) if sz[i] < max(sz) * .02]), 0, new)                       # 劍尖、火花的碎屑
    mk = (kill * 255).astype(np.uint8); fill = nd.distance_transform_edt(~keep, return_distances=False, return_indices=True); rgb = a[..., :3][tuple(fill)]; rgb = np.where(keep[..., None] | ~op[..., None], a[..., :3], rgb).astype(np.uint8); rgb = np.where((nd.binary_erosion(cv2.morphologyEx((hand & keep).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)) > 0, iterations=1) & kill)[..., None], patch(a[..., :3], keep & hand, kill, rgb), patch(a[..., :3], keep & ~nd.binary_dilation(hand | skin, iterations=5), kill, rgb))   # 手心的洞用手的顏色補，其餘用衣服的
    swap = np.zeros((H, W), bool); nearz = np.zeros((H, W), bool)
    if (who, pose) in ZONE:
        for cx, cy, rx, ry in ZONE[who, pose]: c9 = to((cx, cy)) if look else (cx, cy); nearz |= np.hypot((xx - c9[0]) / rx, (yy - c9[1]) / ry) < 1.1
    if got9 and (who, pose) == ('hero', 'guard'):                                # 新畫的手形不同：手腕以上整隻換
        fx, fy = fist[1]; zone9 = (xx > fx - 74) & (xx < fx + 125) & (yy < fy + 30) & (yy > fy - 150)
        for c, o in ((got9[0], got9[1] > .5), (a[..., :3], op)):
            lab, m = nd.label(nd.binary_opening(zone9 & o & flesh(c.astype(np.float32)))); swap |= np.isin(lab, [i + 1 for i in range(m) if (lab == i + 1).sum() > 40 and np.where(lab == i + 1)[1].mean() > fx - 36])
        swap = nd.binary_dilation(nd.binary_closing(np.pad(swap, 12), iterations=6)[12:-12, 12:-12], iterations=7) & zone9; swap &= ~((yy > fy + 2) & op & ~nd.binary_dilation(flesh(a[..., :3].astype(np.float32)), iterations=3))      # 袖口留原本的
    nn = cv2.inpaint(n, np.maximum(mk, (((swap | nearz) & ~op) * 255).astype(np.uint8)), 5, cv2.INPAINT_TELEA)
    whole = pose in ('idle', 'guard', 'chop'); z9 = np.zeros((H, W), np.float32)                                    # 這三個動作整張重畫過，其餘只重畫了一小塊
    if got9 and whole: rgb, new = graft(rgb, new, kill, hand, got9, keep, swap)
    if got9 and (who, pose) in ZONE:
        to9 = to if look else (lambda p: np.asarray(p, float)); K9 = kb / k if look else 1
        for cx, cy, rx, ry in ZONE[who, pose]: c9 = to9((cx, cy)); r9 = np.hypot((xx - c9[0]) / (rx * K9), (yy - c9[1]) / (ry * K9)); z9 = np.maximum(z9, np.clip((1 - r9) * min(rx, ry) * K9 / 11, 0, 1).astype(np.float32))
        z9 = z9 * z9 * (3 - 2 * z9); src9, al9 = got9; s9 = src9.astype(np.float32); ring = (z9 > 0) & (z9 < .9) & op & ~kill & (al9 > .9); g9 = np.clip((rgb[ring].astype(np.float32).mean(0) + 6) / (s9[ring].mean(0) + 6), .82, 1.22) if ring.sum() > 200 else np.ones(3); core9 = al9 > .97
        i9 = nd.distance_transform_edt(~core9, return_distances=False, return_indices=True); g9 = np.where(flesh(s9)[..., None], np.clip(g9.mean(), .94, 1.06), g9); s9 = np.where((al9 > .5)[..., None] & ~core9[..., None], s9[tuple(i9)], s9) * g9; f9 = z9[..., None]; rgb = (rgb * (1 - f9) + s9 * f9).clip(0, 255).astype(np.uint8); new = new * (1 - z9) + np.clip((al9 - .06) / .88, 0, 1) * 255 * z9
        fresh = flesh(rgb.astype(np.float32)) & (new > 128) & (np.hypot(xx - grip[0], yy - grip[1]) < reach); lab, m9 = nd.label(nd.binary_closing(nd.binary_opening(fresh), iterations=3)); sz = nd.sum(fresh, lab, range(1, m9 + 1)) if m9 else []; fresh = nd.binary_fill_holes(nd.binary_dilation(np.isin(lab, [i + 1 for i in range(m9) if sz[i] > 90]), iterations=2)); hand = np.where(z9 > .5, fresh & (new > 90), hand)   # 手指換過了，遮罩重算
    if (who, pose) in WIPE: area9 = np.zeros((H, W), np.uint8); cv2.fillPoly(area9, [np.round([to(p) if look else p for p in WIPE[who, pose]]).astype(np.int32)], 1); new = np.where((area9 > 0) & ~nd.binary_dilation(skin, iterations=3), 0, new)
    lab, k5 = nd.label(new > 6); sz = nd.sum(new > 6, lab, range(1, k5 + 1)); new = np.where(np.isin(lab, [i + 1 for i in range(k5) if sz[i] < max(sz) * .006]), 0, new)                       # 劍尖留下的淡點
    Image.fromarray(np.dstack([rgb, new.clip(0, 255).astype(np.uint8)]), 'RGBA').save(f'{OUT}/{me}.{pose}.webp', quality=92, method=5, exact=True); Image.fromarray(np.dstack([nn, np.where(hand & (new > 60) & (g0[2] != 'float'), 254, 255).astype(np.uint8)]), 'RGBA').save(f'{OUT}/{me}.{pose}.n.webp', quality=92, method=5, exact=True)
    h = q.get('rel', q.get('h', 1)); R1, R3 = (lambda p: [round(float(x), 1) for x in p]), (lambda p: [round(float(x), 3) for x in p]); done.setdefault(me, {})[pose] = {'at': R1(grip), 'to': R3(v), 'in': g0[2], 'u': round(H / 768 / h, 3), 'fist': [[*R1(f), *R3(unit(o[2:]))] for f, o in zip(fist, FIST[who][pose])]}
    if got9 and pose == 'guard' and me in PALM: dx, dy, *to = PALM[me]; done[me][pose]['fist'][1] = [*R1(fist[1] + [dx, dy]), *R3(unit(to))]
if __name__ == '__main__':
    for me in sorted(k for k in data if re.fullmatch(r'her[oa](_[a-z]+)?', k)):
        if ONLY and me not in ONLY and not any(o.startswith(me + '_') for o in ONLY): continue
        for pose in G['hero']: work(me, pose)
        json.dump(done, open(book, 'w')); print(me, flush=True)
    open(GEN, 'w', encoding='utf-8').write('// 由 art/tools/disarm.py 產生，請勿手改。每個姿勢：at 握點、to 兵器方向、in 圖層、u 每單位幾像素（1 單位＝站姿圖的 1 像素）、fist 兩隻拳頭的位置與方向；座標是該姿勢圖的像素\nexport const GRIP = ' + json.dumps(done, ensure_ascii=False) + ';\n')
