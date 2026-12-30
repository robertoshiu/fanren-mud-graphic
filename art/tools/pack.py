"""把每個人物的切圖合成兩個檔：站姿一檔（先載入，人很快出現）、其餘動作一檔。
每檔上半是顏色、下半是法線；執行期再切開成貼圖。用法：python pack.py art/cast online/assets/cast online/cast.pack.js [名稱…]
"""
import glob, json, os, re, sys
from PIL import Image
SRC, OUT, JS = sys.argv[1:4]; ONLY = set(sys.argv[4:]); os.makedirs(OUT, exist_ok=True); GAP = 4
who = {}
for f in sorted(glob.glob(os.path.join(SRC, '*.n.webp'))): a, p = os.path.basename(f)[:-7].split('.'); who.setdefault(a, []).append(p)
layout = {}
for a, ps in who.items():
    layout[a] = {}
    for part, group in (('idle', ['idle']), ('moves', [p for p in ps if p != 'idle'])):
        if not group: continue
        ims = [(p, Image.open(os.path.join(SRC, f'{a}.{p}.webp')).convert('RGBA'), Image.open(os.path.join(SRC, f'{a}.{p}.n.webp')).convert('RGBA')) for p in group]
        W, H = sum(c.width + GAP for _, c, _ in ims) - GAP, max(c.height for _, c, _ in ims) + GAP; x = 0
        for p, c, n in ims: layout[a][p] = [x, H, c.width, c.height]; x += c.width + GAP
        dst = os.path.join(OUT, f'{a}.{part}.webp'); new = max(os.path.getmtime(os.path.join(SRC, f'{a}.{p}{e}')) for p in group for e in ('.webp', '.n.webp'))
        if (ONLY and a not in ONLY) or (not ONLY and os.path.exists(dst) and os.path.getmtime(dst) > new): continue
        o = Image.new('RGBA', (W, H * 2 - GAP), (0, 0, 0, 0)); o.paste(Image.new('RGBA', (W, H - GAP), (128, 128, 255, 255)), (0, H))
        for p, c, n in ims: X = layout[a][p][0]; o.paste(c, (X, 0)); o.paste(n, (X, H))                           # 法線的透明度 254 是手（disarm.py）
        o.save(dst, quality=90, method=5, exact=True); print(a, part, o.size, os.path.getsize(dst) // 1024, 'KB')
open(JS, 'w', encoding='utf-8').write('// 由 art/tools/pack.py 產生。每個姿勢在合併檔裡的位置：[左, 法線列的起點, 寬, 高]\nexport const PACK = {\n' + ',\n'.join(f'  {a}: {{ ' + ', '.join(f'{p}: {json.dumps(v)}' for p, v in q.items()) + ' }' for a, q in layout.items()) + '\n};\n')
