"""由一張正面原畫長出可以三百六十度旋轉的立體模型（自製，不用生成式 3D 模型）。
圓身的部分（瓶、鼎、葫蘆）逐列以輪廓為直徑旋成圓截面；扁平的部分（劍、扇、翅）依離邊的距離鼓成厚薄；兩者合成同一個距離場，再取面、減面。
原畫投影回模型：正面與背面用同一張，圓身的側面以同一列的圓周位置取色，所以轉到哪一面都有筆觸。
用法：python carve.py <原圖資料夾> <輸出資料夾> <輸出.gen.js> <esrgan.pth> <depth.onnx> [名稱 …]"""
import base64, json, os, sys, time
import numpy as np, torch
from PIL import Image
from scipy import ndimage as nd
from skimage import measure
import fast_simplification
from matte import cut
from sprite import run
SRC, OUT, GEN, SR, DEP = sys.argv[1:6]; PICK = sys.argv[6:]; os.makedirs(OUT, exist_ok=True); torch.set_grad_enabled(False); NET = None
def big(im, k):                                                              # ESRGAN 放大後縮到 k 倍
    global NET
    if NET is None: from spandrel import ModelLoader; NET = ModelLoader('cpu').load_from_file(SR).model.eval().to(torch.bfloat16).to(memory_format=torch.channels_last)
    a = torch.from_numpy(np.asarray(im.convert('RGB'), np.float32) / 255).permute(2, 0, 1)[None]; _, _, H, W = a.shape; T, P = 256, 14; o = torch.zeros(1, 3, H * 4, W * 4)
    for y in range(0, H, T):
        for x in range(0, W, T):
            y0, x0, y1, x1 = max(y - P, 0), max(x - P, 0), min(y + T + P, H), min(x + T + P, W); h, w = min(T, H - y), min(T, W - x); r = NET(a[:, :, y0:y1, x0:x1].to(torch.bfloat16).contiguous(memory_format=torch.channels_last)).float()
            o[:, :, y * 4:(y + h) * 4, x * 4:(x + w) * 4] = r[:, :, (y - y0) * 4:(y - y0 + h) * 4, (x - x0) * 4:(x - x0 + w) * 4]
    return Image.fromarray(np.uint8(o[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255 + .5)).resize((round(W * k), round(H * k)), Image.LANCZOS)
# 每件的作法：zones 由上往下 [起, 迄, 作法, 參數]，起迄是高度比例。
# body：[[高度, 半寬], …]（比例）指定主體的輪廓，超出的部分（耳、足、爪）各自成管；zs、zc 是兩側與中間那些管的前後位置，quad 把它們再轉九十度複製一份。
# round：每段以自己的中線旋圓；slab：厚 t（以物件高為 1）、edge 多寬以內開始變薄；mid：只有靠中線的那段旋圓，其餘照 slab。z：這一段前後挪多少；gaps：要不要挖空透出底色的洞
R = lambda a=0, b=1, **k: (a, b, 'round', k)
S = lambda a=0, b=1, **k: (a, b, 'slab', k)
M = lambda a=0, b=1, **k: (a, b, 'mid', k)
PLAN = {
    'zhangtian-ping': [R()], 'qingzhu-sword': [S(0, .70, t=.020, edge=.030), M(.70, .80, t=.036, edge=.02), R(.80, 1)], 'xutian-ding': [R(0, .24), (.24, 1, 'body', dict(body=[[.24, .295], [.30, .37], [.335, .405], [.38, .40], [.42, .425], [.54, .45], [.66, .435], [.74, .395], [.78, .365], [.82, .325], [.86, .25], [.90, .13], [.925, 0]], zs=.09, zc=-.24, fat=.07))], 'fenglei-chi': [S(t=.050, edge=.05)],
    'yuanci-shenshan': [R(squash=.80)], 'ganlan-bingyan': [R(0, .605), (.605, 1, 'star', dict(n=3, t=.034, edge=.035))], 'shanhe-zhu': [R(0, .70), (.70, 1, 'body', dict(body=[[.70, .37], [.76, .345], [.90, .34], [.915, .30], [.93, 0]], quad=1, fat=.07))], 'pingtian-chi': [S(t=.040, edge=.018)], 'baling-chi': [S(t=.046, edge=.018)], 'suiyue-shendeng': [(0, .455, 'body', dict(body=[[.19, .02], [.22, .035], [.26, .055], [.30, .085], [.34, .12], [.42, .145], [.455, .15]], c=.505, fat=.020, zs=-.02, zc=-.02)), R(.455, 1)],
    'xuantian-hulu': [(0, .21, 'body', dict(body=[[.095, .08], [.10, .085], [.21, .115]], c=.475, fat=.028)), R(.21, 1)], 'zhanling-jian': [S(0, .70, t=.034, edge=.05), M(.70, .82, t=.05, edge=.03), R(.82, 1)], 'qiyan-shan': [S(0, .72, t=.030, edge=.03), R(.72, 1)], 'zhenlei-gu': [S(0, .82, t=.20, edge=.045), S(.82, 1, t=.22, edge=.02)],
    'liudao-lunhui-pan': [S(t=.060, edge=.03)], 'miejianzhu': [R(0, .56), (.56, 1, 'body', dict(body=[[.56, .455], [.62, .43], [.68, .38], [.74, .31], [.79, .22], [.80, .16], [.84, .20], [.88, .30], [.97, .30], [1, .22]], quad=1, fat=.06))], 'zhongshui-zhenlun': [S(t=.085, edge=.06)], 'tianpeng-spear': [S(0, .29, t=.024, edge=.04), (.29, .50, 'body', dict(body=[[.29, .075], [.36, .07], [.46, .055], [.50, .05]], fat=.035)), M(.50, 1, t=.02, edge=.02)], 'potian-chui': [R(0, .42, squash=.62), R(.42, 1)],
    'zhuque-huan': [S(t=.075, edge=.05)], 'zhenmo-suo': [(0, .25, 'body', dict(body=[[0, 0]], fat=.045)), S(.25, 1, t=.30, edge=.17, thin=.15)], 'liuji-banner': [S(t=.022, edge=.012, thin=.13)], 'jinfuzi-mu-ren': [S(t=.040, edge=.05)], 'jiugong-tiangan-tu': [S(t=.020, edge=.01, rolls=.135)],
}
GAPS = {'xutian-ding', 'suiyue-shendeng', 'zhongshui-zhenlun', 'zhuque-huan', 'zhenmo-suo', 'liuji-banner', 'jinfuzi-mu-ren', 'fenglei-chi', 'miejianzhu', 'shanhe-zhu', 'xuantian-hulu', 'tianpeng-spear', 'zhenlei-gu', 'liudao-lunhui-pan'}
SWARM = {'qingzhu-sword'}                                                       # 身邊還有成群分身的，另存一份精簡模型
FACES = int(os.environ.get('FACES', 10000)); N = int(os.environ.get('GRID', 230))
def spans(row):                                                               # 這一列有哪幾段實心
    d = np.diff(np.r_[0, row.astype(np.int8), 0]); return list(zip(np.where(d == 1)[0], np.where(d == -1)[0]))
def field(m, plan, h):                                                        # 距離場：負的在裡面。x、y 與圖同向，z 向前；單位是格
    H, W = m.shape; D = max(W, H) // 2 + 6; z = np.arange(-D, D + 1, dtype=np.float32); X = np.arange(W, dtype=np.float32); F = np.full((H, W, len(z)), 9., np.float32); side = np.zeros((H, W), np.float32); cen = np.tile(X, (H, 1)); off = np.zeros((H, W), np.float32)
    inner = nd.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1]; zone = lambda y: next(p for p in plan if p[0] * H <= y < p[1] * H or p is plan[-1]); rows = [spans(m[y]) for y in range(H)]
    C = [[((a + b - 1) / 2, (b - a) / 2) for a, b in r] for r in rows]
    def calm(y, i, k=3):                                                      # 半徑與中線上下平均，邊緣的小鋸齒才不會變成一圈圈的稜
        c, r = C[y][i]; got = [(c, r)]
        for d in range(1, k + 1):
            for yy in (y - d, y + d):
                if 0 <= yy < H and C[yy]:
                    q = min(C[yy], key=lambda p: abs(p[0] - c));
                    if abs(q[0] - c) < 3 and abs(q[1] - r) < max(3, r * .25): got.append(q)
        return np.mean([g[0] for g in got]), np.mean([g[1] for g in got])
    extra = np.full_like(F, 9.); star = None
    for y in range(H):
        a0, b0, mode, o = zone(y);
        if mode == 'star':                                                    # 蓮座：同一片花瓣剪影繞中軸轉幾個方向交疊
            mid = (W - 1) / 2; ang = [k * np.pi / o.get('n', 3) for k in range(o.get('n', 3))]; t = o.get('t', .05) * H; T = t / 2 * np.sqrt(np.clip(1 - (1 - np.clip(inner[y] / (o.get('edge', .03) * H), 0, 1)) ** 2, 0, 1)); T = np.where(m[y], T + .4, -1.5); star = star or dict(y0=a0 * H, y1=b0 * H, ang=ang, mid=mid, T={}); star['T'][y] = T
            for th in ang: q = (X[:, None] - mid) * np.cos(th) + z[None] * np.sin(th) + mid; e = np.abs(-(X[:, None] - mid) * np.sin(th) + z[None] * np.cos(th)); F[y] = np.minimum(F[y], e - np.interp(q.ravel(), X, T, left=-1.5, right=-1.5).reshape(q.shape))
            if o.get('core'): F[y] = np.minimum(F[y], np.sqrt((X[:, None] - mid) ** 2 + z[None] ** 2) - o['core'] * W)
            continue
        if mode == 'body':
            P0 = np.array(o['body']); rb = float(np.interp(y / H, P0[:, 0], P0[:, 1], left=0, right=0)) * W; mid = o.get('c', .5) * (W - 1); lim = [s for s in rows[y]]
            if rb > .6: d = np.sqrt((X[:, None] - mid) ** 2 + z[None] ** 2) - rb; F[y] = np.minimum(F[y], d); near_ = np.abs(X - mid) <= rb + 1; side[y, near_] = 1; cen[y, near_] = mid
            for a, b in lim:
                for p, q in ([(a, min(b, mid - rb))] if a < mid - rb else []) + ([(max(a, mid + rb), b)] if b > mid + rb else []) if rb > .6 else [(a, b)]:
                    if q - p < 1.6: continue
                    c, r = (p + q - 1) / 2, (q - p) / 2 + (.8 if rb > .6 else 0); dz = (o.get('zc', 0) if abs(c - mid) < W * .14 else o.get('zs', 0)) * H; r = min(r, o.get('fat', .10) * W); d = np.sqrt(np.maximum(np.abs(X[:, None] - c) - max(0, (q - p) / 2 - r), 0) ** 2 + (z - dz)[None] ** 2) - r; (extra if o.get('quad') else F)[y] = np.minimum((extra if o.get('quad') else F)[y], d); hit_ = np.abs(X - c) <= (q - p) / 2; side[y, hit_] = 1; cen[y, hit_] = mid if o.get('quad') else c; off[y, hit_] = 0 if o.get('quad') else dz
            continue
        dz = o.get('z', 0) * H; n = len(rows[y])
        for i, (a, b) in enumerate(rows[y]):
            c, r = calm(y, i); xs = slice(max(0, a - 1), min(W, b + 1)); way = mode
            if mode == 'mid': way = 'round' if abs(c - W / 2) < W * .06 and (b - a) < W * o.get('only', .9) else 'slab'
            if mode == 'legs': way = 'round'; dz = (H * .20 if abs(c - W / 2) < W * .12 else -H * .10) * min(1, (y / H - a0) / .06)
            if o.get('rolls') and (b - a) < W * .2 or (b - a) < W * o.get('thin', 0): way = 'round'
            if way == 'round': k = o.get('squash', 1); d = np.sqrt((X[xs, None] - c) ** 2 + ((z - dz)[None] / k) ** 2) - r; side[y, xs] = 1; cen[y, xs] = c
            else:
                t, e = o.get('t', .04) * H, o.get('edge', .04) * H; q = np.clip(inner[y, xs] / e, 0, 1); T = t / 2 * np.sqrt(np.clip(1 - (1 - q) ** 2, 0, 1)) + (h[y, xs] - .5) * t * .35 * q
                if o.get('rolls') and True: x = X[xs]; lim = o['rolls'] * W; near = np.minimum(x - a, b - 1 - x); rr = lim * .42; roll = np.sqrt(np.clip(rr ** 2 - (near - rr) ** 2, 0, None)); T = np.maximum(T, roll)
                d = np.abs(z - dz)[None] - T[:, None]; d = np.maximum(d, .9 - inner[y, xs][:, None])
            F[y, xs] = np.minimum(F[y, xs], d); off[y, xs] = dz
    if (extra < 9).any():                                                      # 四面都有的爪與足
        c = (W - 1) // 2; zi = len(z) // 2; F = np.minimum(F, extra); xs = np.arange(W); zs = np.arange(len(z)); sx = np.clip(zs - zi + c, 0, W - 1); sz = np.clip(xs - c + zi, 0, len(z) - 1); F = np.minimum(F, extra[:, sx][:, :, sz].transpose(0, 2, 1)); side[:] = 1; cen[:] = c
    return F, z, side, cen, off, star
def carve(n):
    t0 = time.time(); p = next(q for q in (f'{SRC}/tr_{n}3.png', f'{SRC}/tr_{n}2.png', f'{SRC}/tr_{n}.png') if os.path.exists(q)); im = Image.open(p).convert('RGB'); t = cut(im, True, gaps=45) if n in GAPS else cut(im, True); k = min(4, 960 / max(t.size)); c = big(Image.merge('RGB', t.split()[:3]), k); W, H = c.width // 2 * 2, c.height // 2 * 2; c = c.resize((W, H)); al = np.clip((np.asarray(t.getchannel('A').resize((W, H), Image.BICUBIC), np.float32) / 255 - .5) * 1.9 + .5, 0, 1)
    rgb = np.asarray(c, np.float32); core = nd.binary_erosion(al > .96, iterations=4); ii = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); rgb = np.where((al > .97)[..., None] & nd.binary_erosion(al > .5, iterations=4)[..., None], rgb, rgb[tuple(ii)])  # 輪廓外填主體顏色，側面才不會拉出底色
    dep = run(DEP, Image.fromarray(np.uint8(np.where((al > .5)[..., None], rgb, 205))), (W * 9 // 14 // 14 * 14 + 14, H * 9 // 14 // 14 * 14 + 14)); dep = np.asarray(Image.fromarray(dep.astype(np.float32)).resize((W, H), Image.BICUBIC)); lo, hi = np.percentile(dep[al > .5], [3, 97]); dep = np.clip((dep - lo) / (hi - lo + 1e-6), 0, 1)
    low = nd.gaussian_filter(dep, H * .05); lum = rgb.mean(2) / 255; fine = np.clip(.5 + (dep - low) * 1.5 + (lum - nd.gaussian_filter(lum, H * .012)) * .55, 0, 1)                                  # 細部起伏：深度的高頻加上筆觸明暗
    s = N / max(W, H); w, h = max(8, round(W * s)), max(8, round(H * s)); P = 3; sm = lambda a: np.pad(np.asarray(Image.fromarray(a.astype(np.float32)).resize((w, h), Image.BOX)), P); m = sm(al) > .5; F, z, side, cen, off, star = field(m, PLAN[n], np.pad(np.asarray(Image.fromarray(dep.astype(np.float32)).resize((w, h), Image.BOX)), P, constant_values=.5)); F = nd.gaussian_filter(F, .75)
    use = np.where((F < 0).any((0, 1)))[0]; z0, z1 = max(0, use[0] - 3), min(len(z), use[-1] + 4); F = F[..., z0:z1]; V, T, _, _ = measure.marching_cubes(F, 0); occ = nd.gaussian_filter((F < 0).astype(np.float32), 5)
    def mesh(name, faces):                                                    # 減面、法線、遮蔽、貼圖座標，寫成一個檔
        f0 = len(T); v, f = fast_simplification.simplify(V.astype(np.float32), T.astype(np.int32), target_reduction=max(0, 1 - faces / len(T)), agg=7) if len(T) > faces else (V, T); a, b, cc = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; fn = np.cross(b - a, cc - a); keep = np.linalg.norm(fn, axis=1) > 1e-7; f = f[keep]; fn = fn[keep]
        G = np.stack(np.gradient(nd.gaussian_filter(F, 1.2)), -1); at = np.clip(v, 0, np.array(F.shape) - 1); nrm = np.stack([nd.map_coordinates(G[..., i], at.T, order=1) for i in range(3)], -1); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-9                # 法線取自高精度的場，減面後仍平滑
        ao = 1 - np.clip(nd.map_coordinates(occ, (at + nrm * 4).T, order=1) * 1.7, 0, .75); if_ = (np.einsum('ij,ij->i', fn, nrm[f[:, 0]]) < 0).mean() > .5; f = f[:, ::-1] if if_ else f
        yi, xi = np.clip(np.round(v[:, 0]).astype(int), 0, m.shape[0] - 1), np.clip(np.round(v[:, 1]).astype(int), 0, m.shape[1] - 1); sd, ce, oz = [nd.map_coordinates(q, [v[:, 0], v[:, 1]], order=0, mode='nearest') for q in (side, cen, off)]; zz = v[:, 2] + z[z0]
        u, vv = (v[:, 1] - P + .5) / w, 1 - (v[:, 0] - P + .5) / h; su = np.where(sd > .5, (ce + (zz - oz) - P + .5) / w, u); S0 = max(w, h) / 2; sdv = (sd > .5).astype(np.float32)
        if star:                                                               # 每個頂點認自己是哪一片，貼圖沿那一片的方向取
            q = np.where((v[:, 0] >= star['y0']) & (v[:, 0] < star['y1']))[0]; xx, zq = v[q, 1] - star['mid'], zz[q]; E = np.stack([np.abs(-xx * np.sin(t) + zq * np.cos(t)) for t in star['ang']], 1); k = E.argmin(1); th = np.array(star['ang'])[k]; ao[q] = np.maximum(ao[q], .82); px = star['mid'] + xx * np.cos(th) + zq * np.sin(th); sdv[q] = 2
            deep = nd.distance_transform_edt(m); near = np.zeros(m.shape, np.float32)          # 花瓣側面取到邊緣墨線會變黑：同一列往內挪到離輪廓夠遠的地方取色
            for r in range(m.shape[0]): good = np.where(deep[r] > .020 * h)[0]; good = good if len(good) else np.array([deep[r].argmax()]); near[r] = good[np.abs(good[None] - np.arange(m.shape[1])[:, None]).argmin(1)]
            yy = np.clip(np.round(v[q, 0]).astype(int), 0, m.shape[0] - 1); su[q] = (near[yy, np.clip(np.round(px).astype(int), 0, m.shape[1] - 1)] - P + .5) / w
        pos = np.stack([(v[:, 1] - P - (w - 1) / 2) / S0, -(v[:, 0] - P - (h - 1) / 2) / S0, zz / S0], 1); no = np.stack([nrm[:, 1], -nrm[:, 0], nrm[:, 2]], 1)
        q16 = lambda a, s: np.clip(np.round(a * s), -32767, 32767).astype('<i2').tobytes(); q8 = lambda a: np.clip(np.round(a * 127), -127, 127).astype('i1'); b64 = lambda b: base64.b64encode(b).decode(); assert len(v) < 65536
        json.dump({'n': len(v), 'k': 24000, 'p': b64(q16(pos, 24000)), 'uv': b64(np.clip(np.round(np.stack([u, vv, su], 1) * 60000), 0, 65535).astype('<u2').tobytes()), 'nr': b64(np.concatenate([q8(no), q8(ao[:, None])], 1).tobytes()), 'sd': b64(sdv.astype('u1').tobytes()), 'i': b64(f.astype('<u2').tobytes())}, open(f'{OUT}/{name}.json', 'w')); return f0, len(f), len(v), pos
    f0, nf, nv, pos = mesh(n, FACES)
    if n in SWARM: mesh(f'{n}-lo', 1300)
    Z = H // 2; o = Image.new('RGB', (W, H + Z)); o.paste(Image.fromarray(np.uint8(rgb.clip(0, 255))), (0, 0)); o.paste(Image.fromarray(np.uint8(nd.gaussian_filter(fine, .7) * 255)).resize((W // 2, Z), Image.LANCZOS).convert('RGB'), (0, H)); o.save(f'{OUT}/{n}.webp', quality=84, method=6); print(n, (W, H), f'{f0}→{nf} 面 {nv} 點', os.path.getsize(f'{OUT}/{n}.json') // 1024, '＋', os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB', f'{time.time() - t0:.0f} 秒', flush=True); return [W, H, Z, round(float(np.abs(pos[:, 2]).max()), 3)]
book = '.work/relic.json'; D = json.load(open(book)) if os.path.exists(book) else {}
for n in PICK or PLAN:
    if os.path.exists(f'{SRC}/tr_{n}.png'): D[n] = carve(n); json.dump(D, open(book, 'w'))
    else: print('缺', n)
open(GEN, 'w', encoding='utf-8').write('// 由 art/tools/carve.py 產生，請勿手改。法寶：[圖寬, 圖高, 起伏圖高, 半厚]\nexport const RELIC = {\n' + ''.join(f'  {json.dumps(k)}: {json.dumps(v)},\n' for k, v in sorted(D.items())) + '};\n')
