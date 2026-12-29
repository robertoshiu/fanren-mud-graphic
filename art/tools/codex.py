"""首領圖鑑縮圖：人取頭肩、獸取全身，排成一張大圖。用法：python codex.py art/cast online/codex.gen.js online/assets/codex.webp"""
import json, re, sys
from PIL import Image
SRC, JS, OUT = sys.argv[1:4]; N, C = 176, 7
ids = [json.loads(l.strip().rstrip(','))['id'] for l in open(JS, encoding='utf-8') if l.strip().startswith('{')]; face = json.load(open(f'{SRC}/cast.json'))
o = Image.new('RGB', (N * C, N * -(-len(ids) // C)), (214, 211, 200))
for i, k in enumerate(ids):
    im = Image.open(f'{SRC}/{k}.idle.webp').convert('RGBA'); W, H = im.size; x, y = i % C * N, i // C * N
    if W > H * .85: s = min((N - 10) / W, (N - 14) / H); t = im.resize((round(W * s), round(H * s)), Image.LANCZOS); pos = ((N - t.width) // 2, N - t.height - 5)
    else:
        fx = face[k]['face'][0] * H; q = H * .30; t = im.crop((round(fx - q / 2), round(-H * .012), round(fx + q / 2), round(q - H * .012))).resize((N, N), Image.LANCZOS); pos = (0, 0)
    cell = Image.new('RGB', (N, N), (222, 219, 208)); cell.paste(t, pos, t); o.paste(cell, (x, y))
o.save(OUT, quality=86, method=6); print(len(ids), o.size)
