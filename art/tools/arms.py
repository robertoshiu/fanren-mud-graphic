"""主角兵器：把橫擺的原畫去背、扶正、量出握點，排成一張圖集。
用法：python arms.py <繪製資料夾> <輸出 arms.webp> <輸出 arms.gen.js>
單位：1 單位＝站姿圖（高 768）的 1 像素。圖集以 1.5 倍存放。way：hold 握在手中順著劍的方向；up 直立握著；hover 懸在手邊；fist 套在兩隻拳頭上。"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from matte import cut
SRC, OUT, GEN = sys.argv[1:4]; Z = 1.5
# 類別預設：(拿法, 全長, 握點在全長的幾成；None＝找護手)
KIND = {'sw': ('hold', 240, None), 'bl': ('hold', 236, None), 'st': ('hold', 430, .38), 'wh': ('hold', 330, .055), 'wa': ('hold', 285, .30), 'ga': ('fist', 74, .62)}
# 沿用法寶原畫：檔名, 轉幾度（逆時針）讓握把在左, 拿法, 全長, 握點
RELIC = {'x_wanjian': ('wanjian-tu', 0, 'hover', 128, .5), 'x_zhanling': ('zhanling-jian', -90, 'hold', 246, None), 'x_hammer': ('potian-chui', -90, 'hold', 230, .22), 'x_pingtian': ('pingtian-chi', -90, 'hold', 226, .12), 'x_baling': ('baling-chi2', -90, 'hold', 226, .13), 'x_spear': ('tianpeng-spear', -90, 'hold', 430, .36),
         'x_fan': ('qiyan-shan2', -90, 'hold', 170, .16), 'x_banner': ('liuji-banner', 0, 'up', 390, .15), 'x_drum': ('zhenlei-gu', 0, 'hover', 118, .5), 'x_gourd': ('xuantian-hulu2', 0, 'hover', 112, .5), 'x_wheel': ('zhongshui-zhenlun', 0, 'hover', 118, .5), 'x_wheel2': ('liudao-lunhui-pan2', 0, 'hover', 118, .5), 'x_orb': ('miejianzhu', 0, 'hover', 92, .5), 'x_ring': ('zhuque-huan', 0, 'hover', 104, .5)}
FAT = {'sw': 1.3, 'wh': 1.35, 'wa': 1.15}                                       # 遠看太細的類別，粗細放寬一些
SPEC = {'st_halberd': dict(size=440, at=.36), 'st_root': dict(size=400, at=.40), 'bl_dagger': dict(size=150), 'ga_ring': dict(size=60, at=.5)}
TUNE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'arms.tune.json'))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'arms.tune.json')) else {}
def clean(im, solid=False, low=.02):                                                    # solid：實心的兵器，銀刃與底色相近，被去背吃掉的缺口補回來
    t = cut(im.convert('RGB'), True, gaps=0 if solid else 45); a = np.asarray(t).copy()
    if solid: m = a[..., 3] > 110; m = nd.binary_fill_holes(nd.binary_closing(np.pad(m, 30), iterations=12))[30:-30, 30:-30] | m; m = nd.binary_opening(m, iterations=1); a[..., 3] = np.maximum(a[..., 3], np.uint8(nd.gaussian_filter(m.astype(np.float32), .8) * 255)); src = np.asarray(im.convert('RGB')); a[..., :3] = a[..., :3]
    lab, n = nd.label(a[..., 3] > 60); s = nd.sum(a[..., 3] > 60, lab, range(1, n + 1)); a[..., 3] = np.where(np.isin(lab, [i + 1 for i in range(n) if s[i] > max(s) * low]), a[..., 3], 0); return Image.fromarray(a, 'RGBA')
def level(t):                                                                  # 微調到水平
    a = np.asarray(t.getchannel('A')) > 128; ys, xs = np.where(a); p = np.c_[xs, ys] - np.array([xs.mean(), ys.mean()]); v = np.linalg.svd(p[::max(1, len(p) // 20000)], full_matrices=False)[2][0]; d = np.degrees(np.arctan2(v[1], v[0])); d = (d + 90) % 180 - 90; return t.rotate(d, Image.BICUBIC, expand=True) if .3 < abs(d) < 20 else t
trim = lambda t: t.crop(t.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
def guard(t):                                                                  # 護手：左邊四成裡最高的一段的左緣
    a = np.asarray(t.getchannel('A')) > 128; h = nd.uniform_filter1d(a.sum(0).astype(float), 5); w = len(h); seg = h[int(w * .06):int(w * .42)]; k = int(np.argmax(seg)) + int(w * .06); left = k
    while left > 0 and h[left] > h[k] * .62: left -= 1
    return left / w
items, info = [], {}
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('ar_') and f.endswith('.png')): continue
    k = f[3:-4]; way, size, at = KIND[k[:2]]; o = {**SPEC.get(k, {}), **TUNE.get(k, {})}; t = clean(Image.open(os.path.join(SRC, f)), k[:2] in ('sw', 'bl', 'st', 'wa', 'ga') and k != 'ga_ring', .001 if k[:2] == 'wh' else .02); t = t.transpose(Image.FLIP_LEFT_RIGHT) if o.get('flip') else t; t = trim(level(t) if k[:2] in ('sw', 'bl', 'st', 'wa') else t); items.append((k, t, o.get('way', way), o.get('size', size), o.get('at', at)))
for k, (n, rot, way, size, at) in RELIC.items(): t = clean(Image.open(os.path.join(SRC, f'tr_{n}.png')), k == 'x_wanjian'); t = trim(level(trim(t.rotate(rot, Image.BICUBIC, expand=True))) if way == 'hold' and rot else t); o = TUNE.get(k, {}); items.append((k, t, way, o.get('size', size), o.get('at', at)))
for k, t, way, size, at in items:
    long = t.height if way == 'up' else max(t.size) if way == 'hover' else t.width; s = size * Z / long; q = t.resize((max(2, round(t.width * s)), max(2, round(t.height * s * FAT.get(k[:2], 1)))), Image.LANCZOS)
    if at is None: at = max(.05, guard(t) - 22 / size)
    a = np.asarray(q.getchannel('A')) > 100
    if way == 'up': gx, gy = q.width / 2, q.height * (1 - at); row = np.where(a[int(min(q.height - 1, gy))])[0]; gx = float(row.mean()) if len(row) else gx
    elif way == 'hover': gx, gy = q.width / 2, q.height / 2
    else: gx = q.width * at; col = np.where(a[:, int(gx)])[0]; gy = float(col.mean()) if len(col) else q.height / 2
    info[k] = dict(way=way, at=[round(gx, 1), round(gy, 1)], im=q)
W, x, y, row = 1408, 2, 2, 0
for k in sorted(info, key=lambda k: -info[k]['im'].height):
    q = info[k]['im']
    if x + q.width + 2 > W: x, y, row = 2, y + row + 2, 0
    info[k]['box'] = [x, y, q.width, q.height]; x += q.width + 2; row = max(row, q.height)
A = Image.new('RGBA', (W, y + row + 2)); [A.paste(v['im'], tuple(v['box'][:2])) for v in info.values()]
a = np.asarray(A).copy(); core = a[..., 3] > 200; i = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); a[..., :3] = np.where((a[..., 3] > 120)[..., None], a[..., :3], a[..., :3][tuple(i)]); Image.fromarray(a, 'RGBA').save(OUT, quality=90, method=6, exact=True)
open(GEN, 'w', encoding='utf-8').write('// 由 art/tools/arms.py 產生，請勿手改。每件：圖集位置 [x, y, 寬, 高]、握點、拿法；圖集以 ZOOM 倍存放\nexport const ZOOM = %s, ARMS = {\n%s\n};\n' % (Z, ',\n'.join(f"  {k}: {{ box: {json.dumps(v['box'])}, at: {json.dumps(v['at'])}, way: '{v['way']}' }}" for k, v in sorted(info.items()))))
print(len(info), A.size, os.path.getsize(OUT) // 1024, 'KB')
