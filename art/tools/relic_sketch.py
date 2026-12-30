"""數量與輪廓有要求的法寶，先畫一張平塗草圖當構圖參考。python relic_sketch.py <輸出資料夾>"""
import math, sys
from PIL import Image, ImageDraw
OUT = sys.argv[1]; BG = (214, 207, 196); GO = (205, 160, 70); K = (30, 28, 30)
def page(w=768, h=768): im = Image.new('RGB', (w * 2, h * 2), BG); return im, ImageDraw.Draw(im)
def save(im, n): im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{OUT}/sk_{n}.png')
GEM = [(120, 60, 180), (240, 140, 40), (200, 50, 120), (220, 40, 40), (60, 150, 220), (60, 180, 90), (240, 220, 90), (235, 240, 245)]
im, d = page(768, 896); d.rounded_rectangle((640, 220, 896, 1600), 30, fill=(176, 212, 178), outline=K, width=12); d.rectangle((610, 180, 926, 270), fill=GO, outline=K, width=12); d.rectangle((610, 1550, 926, 1640), fill=GO, outline=K, width=12)
for i, c in enumerate(GEM): y = 370 + i * 153; d.ellipse((768 - 62, y - 62, 768 + 62, y + 62), fill=GO, outline=K, width=10); d.ellipse((768 - 42, y - 42, 768 + 42, y + 42), fill=c)
save(im, 'baling-chi')
im, d = page(); cx, cy = 768, 1130
for i in (0, 6, 1, 5, 2, 4, 3):                                                # 七片火羽，中間那片最高
    a = math.radians(-90 + (i - 3) * 25); L = 860 - abs(i - 3) * 40; p = lambda r, s: (cx + math.cos(a) * r - math.sin(a) * s, cy + math.sin(a) * r + math.cos(a) * s); d.polygon([p(90, 14), p(300, 62), p(560, 92), p(740, 62), p(L, 0), p(740, -62), p(560, -92), p(300, -62), p(90, -14)], fill=[(170, 40, 30), (205, 70, 35), (228, 120, 45), (242, 170, 70), (228, 120, 45), (205, 70, 35), (170, 40, 30)][i], outline=K)
    d.line([p(90, 0), p(L - 60, 0)], fill=(255, 220, 130), width=10)
d.ellipse((cx - 70, cy - 70, cx + 70, cy + 70), fill=(200, 30, 40), outline=GO, width=16); d.polygon([(cx - 28, cy + 70), (cx + 28, cy + 70), (cx + 20, cy + 230), (cx - 20, cy + 230)], fill=GO, outline=K); d.polygon([(cx - 16, cy + 230), (cx + 16, cy + 230), (cx + 34, cy + 360), (cx - 34, cy + 360)], fill=(170, 30, 35)); save(im, 'qiyan-shan')
im, d = page(); c = 768; ring = lambda r, f, w=10: d.ellipse((c - r, c - r, c + r, c + r), fill=f, outline=K, width=w)
for i in range(36): a = i / 36 * math.tau; d.regular_polygon((c + math.cos(a) * 640, c + math.sin(a) * 640, 44), 4, rotation=-math.degrees(a), fill=GO, outline=K)
ring(630, GO); ring(550, (44, 54, 52))
for i in range(6):
    a = i / 6 * math.tau - math.pi / 2; pts = [(c + math.cos(a + q * .22) * (190 + q * 360), c + math.sin(a + q * .22) * (190 + q * 360)) for q in [k / 12 for k in range(13)]]; d.line(pts, fill=GO, width=40, joint='curve'); b = a + math.pi / 6 + .12; x, y = c + math.cos(b) * 385, c + math.sin(b) * 385; d.ellipse((x - 74, y - 74, x + 74, y + 74), fill=GO, outline=K, width=8); d.ellipse((x - 54, y - 54, x + 54, y + 54), fill=GEM[i])
ring(200, GO); ring(150, (240, 238, 230)); d.pieslice((c - 150, c - 150, c + 150, c + 150), 90, 270, fill=(28, 28, 32)); d.ellipse((c - 75, c - 150, c + 75, c), fill=(28, 28, 32)); d.ellipse((c - 75, c, c + 75, c + 150), fill=(240, 238, 230)); save(im, 'liudao-lunhui-pan')
im, d = page(); d.ellipse((448, 760, 1088, 1380), fill=(86, 140, 60), outline=K, width=14); d.ellipse((568, 380, 968, 780), fill=(110, 165, 70), outline=K, width=14); d.rectangle((640, 720, 896, 830), fill=(98, 152, 65)); d.rectangle((655, 735, 881, 800), fill=(190, 40, 40)); d.polygon([(710, 270), (826, 270), (806, 400), (730, 400)], fill=(120, 80, 45), outline=K); d.line([(768, 280), (860, 210), (980, 240)], fill=(60, 110, 45), width=18); d.polygon([(980, 240), (1080, 170), (1130, 270), (1040, 310)], fill=(80, 150, 60), outline=K); save(im, 'xuantian-hulu')
im, d = page(768, 896); d.ellipse((768 - 330, 150, 768 + 330, 810), outline=GO, width=34); d.ellipse((768 - 262, 218, 768 + 262, 742), outline=GO, width=10)
for i in range(24): a = i / 24 * math.tau; d.line([(768 + math.cos(a) * 270, 480 + math.sin(a) * 270), (768 + math.cos(a) * 316, 480 + math.sin(a) * 316)], fill=GO, width=14)
d.polygon([(768, 420), (840, 620), (850, 760), (768, 830), (686, 760), (696, 620)], fill=(250, 160, 50)); d.polygon([(768, 560), (805, 680), (800, 770), (768, 800), (736, 770), (731, 680)], fill=(255, 235, 170)); d.chord((478, 640, 1058, 1000), 0, 180, fill=(120, 88, 48), outline=K, width=12); d.rectangle((470, 805, 1066, 850), fill=GO, outline=K, width=10); d.polygon([(728, 990), (808, 990), (796, 1380), (740, 1380)], fill=(120, 88, 48), outline=K); d.ellipse((700, 1130, 836, 1220), fill=GO, outline=K, width=10); d.polygon([(600, 1500), (936, 1500), (840, 1370), (696, 1370)], fill=(120, 88, 48), outline=K); d.rectangle((580, 1490, 956, 1550), fill=GO, outline=K, width=10); save(im, 'suiyue-shendeng')
im, d = page(); IR = (74, 74, 82); d.rounded_rectangle((330, 620, 1206, 1010), 60, fill=IR, outline=K, width=14)                       # 古式橫鎖：橫筒鎖身、直梁、中央獸面，兩側垂鍊
for x in (330, 1086): d.rounded_rectangle((x, 590, x + 120, 1040), 24, fill=GO, outline=K, width=12)
d.rounded_rectangle((400, 380, 1136, 470), 40, fill=IR, outline=K, width=14)
for x in (400, 1066): d.rectangle((x, 420, x + 70, 620), fill=IR, outline=K, width=12)
d.polygon([(620, 640), (560, 540), (680, 600)], fill=(200, 185, 140), outline=K); d.polygon([(916, 640), (976, 540), (856, 600)], fill=(200, 185, 140), outline=K); d.ellipse((618, 610, 918, 960), fill=GO, outline=K, width=12); d.ellipse((680, 720, 740, 775), fill=(190, 130, 255)); d.ellipse((796, 720, 856, 775), fill=(190, 130, 255)); d.rectangle((690, 850, 846, 890), fill=(40, 20, 30))
for s in (-1, 1):
    for i in range(4): x, y = 768 + s * (500 + i * 14), 900 + i * 120; d.ellipse((x - 48, y - 72, x + 48, y + 72), outline=IR, width=26)
save(im, 'zhenmo-suo')
im, d = page(); d.rectangle((300, 380, 1236, 1156), fill=(226, 206, 150), outline=K, width=10); BL = (50, 120, 200)
for x in (236, 1190): d.rounded_rectangle((x, 300, x + 110, 1236), 30, fill=(96, 56, 36), outline=K, width=12); [d.ellipse((x + 5, y - 50, x + 105, y + 50), fill=GO, outline=K, width=10) for y in (290, 1246)]
P = [(768 + (i % 3 - 1) * 236, 768 + (i // 3 - 1) * 236) for i in range(9)]; [d.line([P[a], P[b]], fill=BL, width=12) for a, b in ((0, 1), (1, 2), (3, 4), (4, 5), (6, 7), (7, 8), (0, 3), (3, 6), (1, 4), (4, 7), (2, 5), (5, 8))]
for i, (x, y) in enumerate(P): r = 84 if i == 4 else 66; d.ellipse((x - r, y - r, x + r, y + r), fill=(226, 206, 150), outline=BL, width=14); d.ellipse((x - 18, y - 18, x + 18, y + 18), fill=BL)
save(im, 'jiugong-tiangan-tu')
