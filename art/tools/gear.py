"""主角配件：把冠、靴、護心鏡、玉帶、玉珮、面具去背、量出對位點，連同浮在身邊的法寶（取自物品圖示）排成一張圖集。
用法：python gear.py <繪製資料夾> <物品圖集 items.webp> <items.gen.js> <輸出 gear.webp> <輸出 gear.gen.js>
單位同兵器：1 單位＝站姿圖（高 768）的 1 像素，圖集以 1.5 倍存放。at：對位點（冠底中央、鏡心、帶中央、珮的掛點、臉中心）；靴另有 pts：腳跟、腳尖、腳踝。"""
import json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from matte import cut
SRC, ITEMS, IGEN, OUT, GEN = sys.argv[1:6]; Z = 1.5
SIZE = {'cr': 74, 'bo': 118, 'mi': 60, 'be': 150, 'pe': 118, 'ma': 104, 'ho': 74}     # 冠寬、靴的腳長、鏡徑、帶長、珮長、面具高、法寶
SPEC = {'cr_scarf': 52}
FLOAT = 'mountain banner_soul cauldron feather_gold pearl_water cauldron_blue talisman feather_peacock chart bottle_jade lamp wheel_six scroll pearl_dark flame_blue umbrella mirror furnace seal_jade disc pearl_white bowl armillary umbrella_jade shield_scale mountain_jade'.split()
TUNE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gear.tune.json'))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gear.tune.json')) else {}
trim = lambda t: t.crop(t.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
def clean(im, gaps=0):                                                          # gaps：環中間露出的底色，超過這個面積就挖空
    a = np.asarray(cut(im.convert('RGB'), True, gaps=gaps)).copy(); m = a[..., 3] > 110; m = m if gaps else nd.binary_fill_holes(nd.binary_closing(np.pad(m, 20), iterations=6))[20:-20, 20:-20] | m; a[..., 3] = np.maximum(a[..., 3], np.uint8(nd.gaussian_filter(m.astype(np.float32), .8) * 255)); lab, n = nd.label(a[..., 3] > 60); s = nd.sum(a[..., 3] > 60, lab, range(1, n + 1)); a[..., 3] = np.where(np.isin(lab, [i + 1 for i in range(n) if s[i] > max(s) * .03]), a[..., 3], 0); return trim(Image.fromarray(a, 'RGBA'))
def slab(t):                                                                   # 朝靴是一整片平底：鞋跟與鞋掌之間的缺口補成白底
    a = np.asarray(t).copy(); H, W = a.shape[:2]; m = a[..., 3] > 100; band = np.zeros((H, W), bool); band[int(H * .88):] = True; left = np.maximum.accumulate(m, 1); right = np.maximum.accumulate(m[:, ::-1], 1)[:, ::-1]; gap = band & ~m & left & right & np.maximum.accumulate(m, 0); low = m & band; light = low & (a[..., :3].min(2) > 170); c = np.median(a[light][:, :3], 0) if light.sum() > 60 else np.array([224, 220, 210])
    if gap.sum() < 12: return t
    grow = nd.binary_dilation(gap, iterations=2); a[grow, :3] = c; a[..., 3] = np.maximum(a[..., 3], np.uint8(grow) * 255); foot = np.array([np.where(a[:, x, 3] > 100)[0].max() if (a[:, x, 3] > 100).any() else -1 for x in range(W)])
    for x in np.where(grow.any(0))[0]: y = foot[x]; a[max(0, y - 2):y + 1, x, :3] = (38, 36, 36)                                       # 底邊的墨線接起來
    return Image.fromarray(a, 'RGBA')
info = {}
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('ge_') and f.endswith('.png')): continue
    k = f[3:-4]; o = TUNE.get(k, {}); t = clean(Image.open(os.path.join(SRC, f)), o.get('gaps', 0)); t = trim(t.transpose(Image.FLIP_LEFT_RIGHT)) if o.get('flip') else t; t = trim(t.rotate(o['turn'], Image.BICUBIC, expand=True)) if o.get('turn') else t; c = k[:2]; t = slab(t) if c == 'bo' and k != 'bo_straw' else t; size = o.get('size', SPEC.get(k, SIZE[c])); a = np.asarray(t.getchannel('A')) > 100; H, W = a.shape; e = {}
    if c == 'bo':                                                              # 鞋底：最下面一成的左右兩端
        sole = np.where(a[int(H * .88):].any(0))[0]; h, q = float(sole.min()), float(np.where(a[int(H * .78):].any(0))[0].max()); L = q - h; ya = H - L * .55; row = np.where(a[int(max(0, ya))])[0]; s = size * Z / L; e['pts'] = [round(v * s, 1) for v in (h, H - 2, q, H - 2, float(row.mean()) if len(row) else W * .3, ya)]; at = (0, 0)
    else: s = size * Z / (H if c in ('pe', 'ma') else W); at = {'cr': (o.get('x', .5) * W, H * o.get('y', .93)), 'mi': (W / 2, H / 2), 'be': (W / 2, H / 2), 'pe': (W / 2, H * .02), 'ma': (W / 2, H / 2)}[c]
    if c == 'cr' and 'x' not in o: row = np.where(a[int(H * .93)])[0]; at = (float(row.mean()), H * .93)
    q = t.resize((max(2, round(W * s)), max(2, round(H * s))), Image.LANCZOS); info[k] = dict(im=q, at=[round(v * s, 1) for v in at], **e)
g = open(IGEN, encoding='utf-8').read(); CELL = int(re.search(r'CELL = (\d+)', g)[1]); COLS = int(re.search(r'COLS = (\d+)', g)[1]); names = json.loads(re.search(r'ICONS = (\[.*?\])', g, re.S)[1]); sheet = Image.open(ITEMS).convert('RGBA')
for n in FLOAT: i = names.index(n); t = trim(sheet.crop((i % COLS * CELL, i // COLS * CELL, i % COLS * CELL + CELL, i // COLS * CELL + CELL))); s = SIZE['ho'] * Z / max(t.size); q = t.resize((round(t.width * s), round(t.height * s)), Image.LANCZOS); info[f'ho_{n}'] = dict(im=q, at=[q.width / 2, q.height / 2])
W, x, y, row = 1024, 2, 2, 0
for k in sorted(info, key=lambda k: -info[k]['im'].height):
    q = info[k]['im']
    if x + q.width + 2 > W: x, y, row = 2, y + row + 2, 0
    info[k]['box'] = [x, y, q.width, q.height]; x += q.width + 2; row = max(row, q.height)
A = Image.new('RGBA', (W, y + row + 2)); [A.paste(v['im'], tuple(v['box'][:2])) for v in info.values()]
a = np.asarray(A).copy(); core = a[..., 3] > 200; i = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); a[..., :3] = np.where((a[..., 3] > 120)[..., None], a[..., :3], a[..., :3][tuple(i)]); Image.fromarray(a, 'RGBA').save(OUT, quality=90, method=6, exact=True)
open(GEN, 'w', encoding='utf-8').write('// 由 art/tools/gear.py 產生，請勿手改。每件：圖集位置 [x, y, 寬, 高]、對位點；靴另有腳跟、腳尖、腳踝。圖集以 1.5 倍存放\nexport const GEAR = {\n%s\n};\n' % ',\n'.join(f"  {k}: {{ box: {json.dumps(v['box'])}, at: {json.dumps(v['at'])}{', pts: ' + json.dumps(v['pts']) if 'pts' in v else ''} }}" for k, v in sorted(info.items())))
print(len(info), A.size, os.path.getsize(OUT) // 1024, 'KB')
