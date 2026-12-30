"""主角衣裝切圖：衣裝圖與布衣圖的構圖相同，比例、落腳點直接沿用布衣的量測，換衣時人不會忽大忽小。
用法：python dress.py <衣裝原圖資料夾> <布衣定稿資料夾> <切圖資料夾 art/cast> <birefnet.onnx> <depth.onnx> [代號 …]　之後照常執行 pack.py"""
import json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sprite import cut
SRC, BASE, OUT, SEG, DEP = sys.argv[1:6]; ONLY = set(sys.argv[6:]); book, mem = os.path.join(OUT, 'cast.json'), os.path.join(OUT, 'dress.json'); data = json.load(open(book)); boxes = json.load(open(mem)) if os.path.exists(mem) else {}
FLIP = {'hero_hurt', 'hera_hurt'}                                              # 與 cast.py 相同：布衣原畫方向畫反的，衣裝也跟著反
def jade(src, base):                                                           # 劍有時被畫成鐵灰：布衣同一位置是翠玉色的地方，把灰色補回翠玉
    a, b = (np.asarray(Image.open(p).convert('RGB'), np.float32) for p in (src, base))
    if a.shape != b.shape: return src
    m = (b[..., 1] > b[..., 0] + 14) & (b[..., 1] > b[..., 2] + 4); lab, n = nd.label(nd.binary_opening(m, iterations=1)); s = nd.sum(m, lab, range(1, n + 1)) if n else []
    if not n: return src
    blade = nd.binary_dilation(np.isin(lab, [i + 1 for i in range(n) if s[i] > max(s) * .25]), iterations=11); lum = a.mean(2); gray = np.clip(1 - (a.max(2) - a.min(2) - 8) / 26, 0, 1); far = np.clip((np.abs(a - np.median(a[:30].reshape(-1, 3), 0)).max(2) - 10) / 20, 0, 1)
    k = nd.gaussian_filter(blade * gray * far, .8)[..., None]; o = a * (1 - k) + np.stack([lum * .66, lum * 1.08 + 10, lum * .84], -1) * k; t = os.path.join(OUT, '.jade.png'); Image.fromarray(np.uint8(o.clip(0, 255))).save(t); return t
def slice1(src, dst, flip):
    if flip: t = os.path.join(OUT, '.flip.png'); Image.open(src).transpose(Image.FLIP_LEFT_RIGHT).save(t); src = t
    info = cut(src, dst, SEG, DEP, 768); os.replace(dst + '.color.webp', dst + '.webp'); os.replace(dst + '.normal.webp', dst + '.n.webp'); return info['box']
for f in sorted(os.listdir(SRC)):
    m = re.fullmatch(r'i_(hero|hera)_([a-z]+)_([a-z]+)\.png', f)
    if not m: continue
    who, look, pose = m.groups(); me = f'{who}_{look}'; k = f'{who}_{pose}'
    if ONLY and me not in ONLY: continue
    dst = os.path.join(OUT, f'{me}.{pose}'); src = os.path.join(SRC, f)
    if pose in data.get(me, {}) and os.path.exists(dst + '.webp') and os.path.getmtime(dst + '.webp') > os.path.getmtime(src): continue
    if k not in boxes: boxes[k] = slice1(os.path.join(BASE, f'i_{k}.png'), os.path.join(OUT, '.base'), k in FLIP); json.dump(boxes, open(mem, 'w'))
    if f'{who}_idle' not in boxes: boxes[f'{who}_idle'] = slice1(os.path.join(BASE, f'i_{who}_idle.png'), os.path.join(OUT, '.base'), False); json.dump(boxes, open(mem, 'w'))
    x0, y0, x1, y1 = slice1(jade(src, os.path.join(BASE, f'i_{k}.png')), dst, k in FLIP); bx0, by0, bx1, by1 = boxes[k]; b = data[who][pose]
    for e in ('.webp', '.n.webp'):
        q = Image.open(dst + e)
        if q.width > 1100: q.resize((1100, round(q.height * 1100 / q.width)), Image.LANCZOS).save(dst + e, quality=92, method=6, exact=True)
    foot = .5 if pose == 'down' else (bx0 + b['foot'] * (bx1 - bx0) - x0) / (x1 - x0); d = data.setdefault(me, {}); H = y1 - y0
    d[pose] = {'foot': round(min(.95, max(.05, foot)), 3), 'wide': round((x1 - x0) / H, 3), 'span': round(b['span'] * (by1 - by0) / H, 3), 'px': H, 'h': round(b.get('h', 1) * H / (by1 - by0), 3)}
    if pose == 'idle': fx, fy, s = data[who]['face']; B = by1 - by0; d['face'] = [round((bx0 + fx * B - x0) / H, 3), round((by0 + fy * B - y0) / H, 3), round(s * B / H, 3)]
    json.dump(data, open(book, 'w'), indent=1, ensure_ascii=False); print(me, pose, d[pose], flush=True)
for me, d in data.items():                                                     # 高度是相對於自己的站姿；冠、披風讓站姿圖變高時一併校正
    if re.fullmatch(r'(hero|hera)_[a-z]+', me) and 'idle' in d:
        k = d['idle']['h']
        for p, q in d.items():
            if p not in ('face', 'moved', 'grow'): q['rel'] = round(q['h'] / k, 3)
        d['grow'] = k                                                          # 站姿圖比布衣高多少，身高要乘回去
json.dump(data, open(book, 'w'), indent=1, ensure_ascii=False)
for t in ('.base.webp', '.base.n.webp', '.flip.png', '.jade.png'):
    if os.path.exists(os.path.join(OUT, t)): os.remove(os.path.join(OUT, t))
