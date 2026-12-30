"""地圖圖集：房間地磚一張、浮空島每界一張、三界底圖。用法：python map.py <原圖資料夾> <map-order.json> <輸出資料夾> <輸出.gen.js>
地磚量出浮石的左右邊與中心，遊戲裡才能和連線對齊。"""
import json, os, sys
import numpy as np
from PIL import Image, ImageEnhance
from matte import cut
from scipy import ndimage as nd
SRC, ORDER, OUT, GEN = sys.argv[1:5]; os.makedirs(OUT, exist_ok=True); SKIP = set(filter(None, os.environ.get('SKIP', '').split(',')))
def pack(S, W, pad=6):
    at, x, y, row = {}, pad, pad, 0
    for n, t in sorted(S.items(), key=lambda q: -q[1].height):
        if x + t.width + pad > W: x, y, row = pad, y + row + pad, 0
        at[n] = (x, y, t.width, t.height); x += t.width + pad; row = max(row, t.height)
    H = -(-(y + row + pad) // 32) * 32; A = Image.new('RGBA', (W, H))
    for n, (px, py, _, _) in at.items(): A.paste(S[n], (px, py))
    return A, at
def own(im, box, more=70):                                                # 島的岩根常跨出格線：往外多看一圈，只留主要落在這一格的部分
    x0, y0, x1, y1 = box; X0, Y0, X1, Y1 = max(0, x0 - more), max(0, y0 - more), min(im.width, x1 + more), min(im.height, y1 + more); t, (bx, by) = cut(im.crop((X0, Y0, X1, Y1)), True, where=True, gaps=45); a = np.asarray(t).copy()
    lab, n = nd.label(nd.binary_dilation(a[..., 3] > 60, iterations=2)); oy, ox = np.mgrid[0:a.shape[0], 0:a.shape[1]]; inside = (ox + X0 + bx >= x0) & (ox + X0 + bx < x1) & (oy + Y0 + by >= y0) & (oy + Y0 + by < y1)
    keep = [k for k in range(1, n + 1) if inside[lab == k].mean() > .6]; a[..., 3] = np.where(np.isin(lab, keep), a[..., 3], 0); return Image.fromarray(a).crop(Image.fromarray(a[..., 3]).point(lambda v: 255 if v > 14 else 0).getbbox())
tiles, isles, info = {}, {'renjie': {}, 'lingjie': {}, 'xianjie': {}}, {}
for sheet, o in json.load(open(ORDER)).items():
    f = f'{SRC}/{sheet}.png'
    if not os.path.exists(f): print('缺', sheet); continue
    im = Image.open(f).convert('RGB'); cw, ch = im.width / o['cols'], im.height / o['rows']
    for i, n in enumerate(o['names']):
        if n in SKIP: continue
        x, y = i % o['cols'], i // o['cols']; box = (round(x * cw), round(y * ch), round(x * cw + cw), round(y * ch + ch))
        if o['kind'] == 'tile':
            t, (bx, by) = cut(im.crop(box), True, where=True, gaps=45)
            a = np.asarray(t)[..., 3] > 128; mid = round(ch * .62) - by; band = a[max(0, mid - 14):mid + 26]; xs = np.where(band.any(0))[0]; l, r = xs[0], xs[-1] + 1; k = min(1, 104 / ((r - l) / 2))      # 浮石最寬處 = 菱形左右角
            tiles[n] = t.resize((round(t.width * k), round(t.height * k)), Image.LANCZOS); info[n] = [round((r - l) / 2 * k, 1), round((l + r) / 2 * k, 1), round(mid * k, 1)]
        else:
            if n == 'renjie-dajin': box = (*box[:3], round(box[1] + (box[3] - box[1]) * .955))      # 這格下緣帶到鄰格的底色
            t = own(im, box, 0 if n == 'renjie-dajin' else 70); k = min(1, 470 / t.width, 330 / t.height); isles[n.split('-')[0]][n] = t.resize((round(t.width * k), round(t.height * k)), Image.LANCZOS)
page, T, I = {}, {}, {}
A, at = pack(tiles, 2048); A.save(f'{OUT}/tiles.webp', quality=84, method=6, exact=True); page['tiles'] = A.size; T = {n: [*at[n], *info[n]] for n in sorted(at)}
for w, S in isles.items():
    if not S: continue
    A, at = pack(S, 1920); A.save(f'{OUT}/{w}.webp', quality=82, method=6, exact=True); page[w] = A.size
    for n in sorted(at): I[n] = [w, *at[n]]
for w in isles:
    f = f'{SRC}/m_sky_{w}.png'
    if os.path.exists(f): im = Image.open(f).convert('RGB'); q = round(im.width * .025); im.crop((q, q, im.width - q, im.height - q)).save(f'{OUT}/sky-{w}.webp', quality=78, method=6)  # 四邊有畫紙的白點，裁掉
open(GEN, 'w', encoding='utf-8').write('// 由 art/tools/map.py 產生，請勿手改\n// PAGE：大圖尺寸；TILE：[x, y, 寬, 高, 浮石半寬, 中心 x, 中心 y]；ISLE：[大圖, x, y, 寬, 高]\nexport const PAGE = ' + json.dumps(page) + ';\nexport const TILE = {\n' + ''.join(f'  {json.dumps(n)}: {json.dumps(v)},\n' for n, v in T.items()) + '};\nexport const ISLE = {\n' + ''.join(f'  {json.dumps(n)}: {json.dumps(v)},\n' for n, v in I.items()) + '};\n')
print(len(T), '地磚', len(I), '島', {f: os.path.getsize(f'{OUT}/{f}') // 1024 for f in sorted(os.listdir(OUT))}, 'KB')
