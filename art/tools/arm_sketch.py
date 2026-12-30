"""劍與刀的輪廓草圖：只畫形，讓繪製時的護手、刀形維持中式。用法：python arm_sketch.py <輸出資料夾>"""
import sys
import numpy as np
from PIL import Image, ImageDraw
OUT = sys.argv[1]; K = 3
def base(h): im = Image.new('RGB', (1152 * K, h * K), (206, 206, 206)); return im, ImageDraw.Draw(im)
def poly(d, pts, fill): d.polygon([(x * K, y * K) for x, y in pts], fill=fill, outline=(20, 20, 20)); d.line([(x * K, y * K) for x, y in pts + pts[:1]], fill=(20, 20, 20), width=3 * K, joint='curve')
def smooth(pts, n=16):
    p = np.array(pts, float); o = []
    for i in range(len(p) - 1):
        a, b, c, e = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        for t in np.linspace(0, 1, n, endpoint=False): o.append(tuple(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3)))
    return o + [tuple(p[-1])]
# 劍：扁圓劍首、細握把、向劍身收攏的小雲形護手、等寬直刃
im, d = base(320); y = 160
poly(d, [(236, y - 19), (1010, y - 17), (1082, y), (1010, y + 17), (236, y + 19)], (226, 232, 236)); d.line([(240 * K, y * K), (1060 * K, y * K)], fill=(120, 130, 140), width=3 * K)
poly(d, [(82, y - 12), (140, y - 15), (200, y - 12), (200, y + 12), (140, y + 15), (82, y + 12)], (120, 84, 60))
poly(d, smooth([(196, y - 14), (206, y - 34), (232, y - 40), (252, y - 30), (244, y - 18), (254, y), (244, y + 18), (252, y + 30), (232, y + 40), (206, y + 34), (196, y + 14)]), (190, 150, 74))
poly(d, smooth([(84, y - 14), (66, y - 24), (48, y - 18), (42, y), (48, y + 18), (66, y + 24), (84, y + 14)]), (190, 150, 74)); im.resize((1152, 320), Image.LANCZOS).save(f'{OUT}/sk_jian.png')
# 刀：環首、微彎握把、橢圓小護手、越往前越寬的牛尾刀身，刀背在上、刀尖上翹
im, d = base(384); y = 200
top = smooth([(236, y - 24), (460, y - 26), (700, y - 34), (860, y - 50), (960, y - 44), (1088, y - 78)]); bot = smooth([(1088, y - 78), (1040, y - 4), (960, y + 44), (840, y + 58), (640, y + 42), (440, y + 26), (236, y + 20)])
poly(d, top + bot, (222, 228, 232)); d.line([(x * K, yy * K) for x, yy in smooth([(240, y - 12), (460, y - 12), (700, y - 18), (850, y - 30)])], fill=(120, 130, 140), width=3 * K)
poly(d, smooth([(96, y + 2), (150, y - 14), (210, y - 14)]) + smooth([(210, y + 14), (150, y + 14), (96, y + 28)]), (110, 70, 50))
d.ellipse([(200) * K, (y - 40) * K, (240) * K, (y + 38) * K], fill=(190, 150, 74), outline=(20, 20, 20), width=3 * K); d.ellipse([36 * K, (y - 14) * K, 100 * K, (y + 50) * K], outline=(20, 20, 20), width=16 * K); d.ellipse([39 * K, (y - 11) * K, 97 * K, (y + 47) * K], outline=(190, 150, 74), width=10 * K); im.resize((1152, 384), Image.LANCZOS).save(f'{OUT}/sk_dao.png')
# 棍：兩頭對稱的箍、一樣粗；戟：槍尖加月牙；索：一節一節的 S 形
GOLD, WOOD, STEEL = (190, 150, 74), (120, 84, 60), (222, 228, 232)
y = 128
im = Image.new('RGB', (1408 * K, 256 * K), (206, 206, 206)); d = ImageDraw.Draw(im); poly(d, [(52, y - 18), (1356, y - 18), (1356, y + 18), (52, y + 18)], WOOD)
for a, b in ((44, 190), (1218, 1364)): poly(d, [(a, y - 22), (b, y - 22), (b, y + 22), (a, y + 22)], GOLD)
for a in (214, 1178, 690): poly(d, [(a, y - 21), (a + 16, y - 21), (a + 16, y + 21), (a, y + 21)], GOLD)
im.resize((1408, 256), Image.LANCZOS).save(f'{OUT}/sk_staff.png')
im = Image.new('RGB', (1408 * K, 384 * K), (206, 206, 206)); d = ImageDraw.Draw(im); y = 192; poly(d, [(44, y - 15), (1130, y - 15), (1130, y + 15), (44, y + 15)], WOOD); poly(d, [(40, y - 19), (90, y - 19), (90, y + 19), (40, y + 19)], GOLD)
poly(d, smooth([(1130, y - 16), (1180, y - 34), (1250, y - 30), (1364, y)]) + smooth([(1364, y), (1250, y + 30), (1180, y + 34), (1130, y + 16)]), STEEL)
arc = smooth([(1040, y + 118), (1110, y + 130), (1176, y + 104), (1200, y + 60), (1182, y + 30)]) + smooth([(1150, y + 30), (1150, y + 66), (1112, y + 94), (1040, y + 118)]); poly(d, arc, STEEL); poly(d, [(1100, y - 21), (1146, y - 21), (1146, y + 21), (1100, y + 21)], GOLD); im.resize((1408, 384), Image.LANCZOS).save(f'{OUT}/sk_ji.png')
im = Image.new('RGB', (1152 * K, 512 * K), (206, 206, 206)); d = ImageDraw.Draw(im); y = 256; xs = np.linspace(232, 1100, 22)
for i, x in enumerate(xs): r = 24 - 17 * i / 21; yy = y + 52 * np.sin((x - 232) / 868 * 2 * np.pi); a = np.arctan2(52 * np.cos((x - 232) / 868 * 2 * np.pi) * 2 * np.pi / 868, 1); c, s = np.cos(a), np.sin(a); poly(d, [(x + c * u - s * v, yy + s * u + c * v) for u, v in ((-19, 0), (0, -r * .75), (19, 0), (0, r * .75))], (176, 214, 236))
poly(d, [(60, y - 17), (216, y - 14), (216, y + 14), (60, y + 17)], STEEL); im.resize((1152, 512), Image.LANCZOS).save(f'{OUT}/sk_suo.png')
