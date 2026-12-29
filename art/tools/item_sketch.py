"""兵器圖集的輪廓草圖：鎖定中式形制（直劍、環首刀、戟），避免畫成日本刀或西洋劍。用法：python item_sketch.py <輸出資料夾>"""
import math, os, sys
from PIL import Image, ImageDraw
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); C, Z = 320, 3; BG = (214, 206, 192)
def cell(fn, ang=45):
    im = Image.new('RGBA', (C * Z, C * Z), BG + (0,)); d = ImageDraw.Draw(im); m = C * Z / 2; k = Z
    P = lambda pts: [(m + x * k, m + y * k) for x, y in pts]
    fn(lambda c, pts: d.polygon(P(pts), fill=c, outline=(20, 18, 18), width=3 * k // 2), lambda c, w, pts: d.line(P(pts), fill=c, width=int(w * k), joint='curve'), lambda c, x, y, r: d.ellipse([m + (x - r) * k, m + (y - r) * k, m + (x + r) * k, m + (y + r) * k], fill=c, outline=(20, 18, 18), width=3 * k // 2), lambda c, x, y, r, w: d.ellipse([m + (x - r) * k, m + (y - r) * k, m + (x + r) * k, m + (y + r) * k], outline=c, width=int(w * k)))
    return im.rotate(-ang, Image.BICUBIC).resize((C, C), Image.LANCZOS)
def jian(blade, edge, guard, grip, tassel=None, glow=None, w=11):
    def f(poly, line, dot, circ):
        if glow: poly(glow, [(-w - 9, 60), (-w - 7, -100), (0, -146), (w + 7, -100), (w + 9, 60)])
        poly(blade, [(-w, 62), (-w + 1, -106), (0, -134), (w - 1, -106), (w, 62)]); poly(edge, [(0, 62), (0, -132), (w - 1, -106), (w, 62)])
        poly(guard, [(-24, 58), (-15, 66), (15, 66), (24, 58), (20, 78), (-20, 78)]); poly(grip, [(-7, 78), (7, 78), (7, 120), (-7, 120)]); [line((20, 18, 18), 1.4, [(-7, y), (7, y - 4)]) for y in range(86, 120, 7)]; dot(guard, 0, 127, 10)
        if tassel: line(tassel, 4, [(0, 136), (10, 146)]); poly(tassel, [(5, 140), (17, 136), (28, 160), (12, 164)])
    return f
def dao(blade, edge, guard, ring=1, curve=0, w=17):
    def f(poly, line, dot, circ):
        c = curve; poly(blade, [(-w + 4, 62), (-w + 2 - c * .3, -40), (-w + 6 - c, -112), (w + 6 - c, -132), (w + 3 - c * .5, -60), (w - 3, 62)]); poly(edge, [(w - 9, 62), (w - 4 - c * .4, -50), (w + 2 - c, -118), (w + 6 - c, -132), (w + 3 - c * .5, -60), (w - 3, 62)])
        poly(guard, [(-22, 62), (22, 62), (20, 73), (-20, 73)]); poly((70, 44, 30), [(-7, 73), (7, 73), (7, 114), (-7, 114)]); circ(guard, 0, 126, 13, 5) if ring else dot(guard, 0, 120, 8)
    return f
def ji(poly, line, dot, circ):
    line((96, 40, 28), 8, [(0, 140), (0, -84)]); poly((190, 196, 200), [(-9, -84), (0, -142), (9, -84)]); poly((170, 178, 184), [(8, -96), (32, -108), (52, -86), (52, -46), (32, -26), (40, -66), (8, -76)]); poly((196, 150, 60), [(-9, -84), (9, -84), (8, -70), (-8, -70)]); poly((170, 30, 24), [(-9, -70), (9, -70), (16, -44), (-16, -44)])
def spear(poly, line, dot, circ):
    line((228, 232, 224), 8, [(0, 140), (0, -72)]); poly((206, 226, 220), [(-13, -80), (0, -144), (13, -80), (0, -68)]); poly((184, 28, 22), [(-8, -70), (8, -70), (20, -34), (0, -40), (-20, -34)]); poly((200, 160, 70), [(-7, 120), (7, 120), (0, 146)])
def dagger(poly, line, dot, circ):
    poly((110, 60, 170), [(-24, 28), (-16, -70), (0, -100), (16, -70), (24, 28)]); poly((34, 32, 40), [(-15, 28), (-11, -56), (0, -86), (11, -56), (15, 28)]); poly((62, 58, 74), [(0, 28), (0, -84), (11, -56), (15, 28)]); poly((150, 130, 90), [(-26, 24), (26, 24), (18, 40), (-18, 40)]); poly((40, 26, 34), [(-7, 40), (7, 40), (7, 84), (-7, 84)]); dot((150, 130, 90), 0, 92, 10)
def moon(poly, line, dot, circ):
    a = [math.radians(q) for q in range(-125, 126, 10)]; poly((196, 206, 216), [(100 * math.cos(q), 100 * math.sin(q)) for q in a] + [(28 + 78 * math.cos(q), 78 * math.sin(q)) for q in reversed(a) if abs(q) < 2.1]); [dot((120, 170, 240), 88 * math.cos(q) , 88 * math.sin(q), 5) for q in [math.radians(v) for v in (-90, -60, -30, 0, 30, 60, 90)]]
def fan7(poly, line, dot, circ):
    for i in range(7):
        t = math.radians(-48 + i * 16); c, s = math.cos(t), math.sin(t); R = lambda x, y: (.82 * (x * c - (y - 110) * s), .82 * (110 + x * s + (y - 110) * c)); poly((74, 168, 96), [R(*q) for q in ((-7, 60), (-6, -108), (0, -128), (6, -108), (7, 60))]); poly((40, 104, 62), [R(*q) for q in ((-13, 60), (13, 60), (9, 70), (-9, 70))]); poly((180, 150, 80), [R(*q) for q in ((-4, 70), (4, 70), (4, 96), (-4, 96))])
SHEETS = {
 'swords': [(jian((156, 98, 58), (178, 118, 72), (120, 70, 40), (110, 66, 40)), 45), (jian((196, 202, 206), (160, 168, 176), (120, 116, 110), (70, 46, 34)), 45), (jian((80, 176, 124), (52, 140, 98), (206, 212, 212), (40, 70, 56), (40, 140, 80)), 45),
            (jian((176, 220, 240), (138, 194, 226), (206, 230, 242), (90, 130, 170), None, (206, 226, 236)), 45), (jian((120, 74, 180), (154, 112, 214), (196, 180, 230), (60, 40, 90), None, (184, 160, 226)), 45), (jian((206, 60, 26), (240, 140, 40), (150, 50, 30), (70, 24, 20), None, (240, 150, 70)), 45),
            (jian((230, 184, 66), (200, 146, 40), (240, 200, 90), (130, 30, 26), (190, 30, 26), None, 13), 45), (jian((38, 32, 38), (74, 20, 24), (90, 20, 24), (28, 20, 24), None, (150, 40, 40), 13), 45), (jian((24, 34, 84), (44, 62, 130), (170, 180, 210), (30, 34, 60), None, (110, 130, 200), 13), 45)],
 'blades': [(dao((120, 120, 118), (170, 170, 166), (90, 86, 80), 0, 0, 20), 45), (dao((48, 50, 56), (96, 100, 108), (110, 96, 70)), 45), (dao((60, 20, 24), (214, 40, 34), (120, 30, 28), 1, 14), 45), (moon, 20), (dao((226, 178, 62), (246, 214, 120), (200, 150, 40), 1, 6), 45), (dagger, 45), (ji, 45), (spear, 45), (fan7, 0)],
}
for n, L in SHEETS.items():
    o = Image.new('RGB', (C * 3, C * 3), BG)
    for i, (f, a) in enumerate(L): im = cell(f, a); o.paste(im, (i % 3 * C, i // 3 * C), im)
    o.save(f'{OUT}/i_{n}.png')
