"""頭像圖集：每套人物的頭肩（獸與巨物取全身），透明底，合成一張。用法：python faces.py art/cast online/assets/faces.webp online/faces.order.json"""
import json, sys
from PIL import Image
SRC, OUT, ORDER = sys.argv[1:4]; N, C = 96, 12; face = json.load(open(f'{SRC}/cast.json')); ids = sorted(k for k in face if 'idle' in face[k].get('poses', face[k]))
o = Image.new('RGBA', (N * C, N * -(-len(ids) // C)))
for i, k in enumerate(ids):
    im = Image.open(f'{SRC}/{k}.idle.webp').convert('RGBA'); W, H = im.size
    if W > H * .85: s = min((N - 6) / W, (N - 6) / H); t = im.resize((round(W * s), round(H * s)), Image.LANCZOS); p = ((N - t.width) // 2, N - t.height - 3)
    else: fx = face[k]['face'][0] * H; q = H * .27; t = im.crop((round(fx - q / 2), round(-H * .008), round(fx + q / 2), round(q - H * .008))).resize((N, N), Image.LANCZOS); p = (0, 0)
    o.paste(t, (i % C * N + p[0], i // C * N + p[1]))
o.save(OUT, quality=86, method=6); json.dump(ids, open(ORDER, 'w')); print(len(ids), o.size)
