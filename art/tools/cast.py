"""把一批人物原畫轉成線上版素材，並量出腳底位置與姿勢比例，寫成 cast.json。
用法：python cast.py <繪製資料夾> <輸出資料夾> <birefnet.onnx> <depth.onnx> [只處理的代號…]
比例：同一人物各姿勢以頭部大小對齊，不以圖高對齊，弓步才不會突然變高。
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
SRC, OUT, SEG, DEP = sys.argv[1:5]; ONLY = set(sys.argv[5:]); HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(OUT, exist_ok=True)
book = os.path.join(OUT, 'cast.json'); data = json.load(open(book)) if os.path.exists(book) else {}
FLIP = {'hero_hurt', 'elder_hurt', 'daoist_hurt', 'child_hurt', 'lady_hurt', 'demon_hurt', 'lizard_down', 'hera_hurt', 'youth_hurt', 'maid_hurt'}       # 原畫方向畫反的，鏡射成朝右受擊
SKIP = {'wang_ready', 'youth_ready', 'maid_ready'}  # 多畫了一把劍，改以格擋姿勢起手
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('i_') and f.endswith('.png')): continue
    who, pose = f[2:-4].rsplit('_', 1)
    if ONLY and who not in ONLY: continue
    if f'{who}_{pose}' in SKIP: continue
    dst = os.path.join(OUT, f'{who}.{pose}'); src = os.path.join(SRC, f)
    fresh = ONLY or not os.path.exists(dst + '.webp')
    if not fresh and pose != 'down' and 'area' in data.get(who, {}).get(pose, {}) and (pose != 'idle' or 'face' in data[who]): continue
    if fresh and f'{who}_{pose}' in FLIP: src = os.path.join(OUT, '.flip.png'); Image.open(os.path.join(SRC, f)).transpose(Image.FLIP_LEFT_RIGHT).save(src)
    if fresh: subprocess.run([sys.executable, os.path.join(HERE, 'sprite.py'), src, dst, SEG, DEP, '768'], check=True, capture_output=True)
    if fresh: os.replace(dst + '.color.webp', dst + '.webp'); os.replace(dst + '.normal.webp', dst + '.n.webp')
    for e in ('.webp', '.n.webp'):                                     # 橫躺的圖很寬：限制像素，省下載與顯示記憶體
        q = Image.open(dst + e)
        if q.width > 1100: q.resize((1100, round(q.height * 1100 / q.width)), Image.LANCZOS).save(dst + e, quality=92, method=6, exact=True)
    a = np.asarray(Image.open(dst + '.webp').convert('RGBA'))[..., 3] > 110; H, W = a.shape
    low = np.where(a[int(H * .93):].any(0))[0]; rows = np.where(a.any(1))[0]; raw = Image.open(os.path.join(SRC, f))
    # 同一人物不論什麼姿勢，剪影面積大致相同：用面積換算比例，弓步、倒地就不會忽大忽小
    data.setdefault(who, {})[pose] = {'foot': .5 if pose == 'down' else round(float((low.min() + low.max()) / 2 / W), 3), 'wide': round(W / H, 3), 'span': round(float((low.max() - low.min()) / H), 3), 'area': round(float(a.sum()) / H / H, 4)}
    if pose == 'idle':                                                # 頭像位置：人取頂端，獸取最前端（圖朝右）
        ys, xs = np.nonzero(a); human = W < H * .85
        if human: m = (ys > H * .035) & (ys < H * .125); data[who]['face'] = [round(float(np.median(xs[m]) / H), 3), .090, .175]
        else: m = xs > W * .70; data[who]['face'] = [round(W * .80 / H, 3), round(float(np.median(ys[m]) / H), 3), .56]
    print(who, pose, (W, H), data[who][pose], flush=True)
for who, ps in data.items():
    for p, q in ps.items():
        if p != 'face' and 'area' in q and 'area' in ps.get('idle', {}):
            q['h'] = round((ps['idle']['area'] / q['area']) ** .5, 3)
            if p == 'down': q['h'] = round(min(q['h'], 1.25 * max(1, ps['idle']['wide']) / q['wide']), 3)      # 躺平後的長度有上限
if os.path.exists(os.path.join(OUT, '.flip.png')): os.remove(os.path.join(OUT, '.flip.png'))
json.dump(data, open(book, 'w'), indent=1, ensure_ascii=False)
js = ',\n'.join('  %s: { face: %s, poses: { %s } }' % (w, json.dumps(ps.get('face')), ', '.join('%s: [%s, %s, %s]' % (p, q.get('h', 1), q['foot'], q['span']) for p, q in ps.items() if p != 'face')) for w, ps in sorted(data.items()))
open(os.path.join(OUT, '..', '..', 'cast.gen.js'), 'w', encoding='utf-8').write('// 由 art/tools/cast.py 產生，請勿手改。每個姿勢：[相對站姿的高度, 腳底中心在圖寬的位置, 腳距]\nexport const MEASURED = {\n' + js + '\n};\n')
