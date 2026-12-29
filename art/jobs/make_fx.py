"""法術特效的繪製清單。每張圖是一個格子表，切法寫在 fx-order.json：{圖: {cols, rows, names}}。用法：python make_fx.py（在 art/jobs 執行）"""
import json, math, os
from PIL import Image, ImageDraw
STYLE = ('on one flat plain pale warm grey background with no frames, no lines, no ground, no shadows and no lettering. Painted in Chinese ink and thick opaque gouache with expressive dark ink brush outlines, dry-brush edges, '
         'rich mineral colours, bold readable silhouettes and bright highlights; spell effects for an ancient Chinese xianxia fantasy game, nothing Japanese and nothing European, no people.')
def grid(n, how): return f'A game spell effect sheet: exactly {n} separate painted effects arranged in {how} with wide empty gaps between them, each one whole, centred in its own cell and filling most of it, '
S = {
  'x_swords': (1, 5, ['sword_jade', 'sword_gold', 'sword_ice', 'sword_fire', 'sword_storm'], 1120, 704, None),
  'x_charm': (2, 2, ['talisman', 'seal', 'bell', 'fan'], 960, 960, 'Top left: one upright narrow rectangular yellow paper talisman strip with abstract cinnabar red swirls and circles, its edge glowing. Top right: one huge square imperial seal of pale green jade seen from the front, a crouching dragon knob on top, gold bands around it. '
              'Bottom left: one ancient bronze temple bell with cloud relief, seen from the front. Bottom right: one open fan made of white and blue feathers with a jade handle at the bottom.'),
  'x_hands': (2, 2, ['palm', 'claw_ghost', 'orb', 'crescent'], 960, 960, 'Top left: one giant open palm of golden energy facing the viewer, five fingers pointing up, flames of light at its wrist. Top right: one huge ghostly black claw hand made of ink smoke with five sharp nails reaching down. '
              'Bottom left: one glowing round pearl of white spirit energy wrapped in two swirling ribbons of ink. Bottom right: one single crescent moon-shaped blade of white sword energy curving like the letter C opening to the left, with ink dry-brush streaks.'),
  'x_shot1': (2, 3, ['shot_fire', 'shot_ice', 'shot_thunder', 'shot_water', 'shot_wind', 'shot_wood'], 960, 960, 'Every effect is a comet-like projectile flying to the right, head at the right end and a long tapering tail to the left. Top left: a fireball with orange flame tail. Top right: a sharp blue ice shard with frost tail. Middle left: a violet ball of lightning with crackling arcs. '
              'Middle right: a blue jet of water with white foam at its head. Bottom left: a pale teal gust of wind made of long curling brush lines streaming back. Bottom right: a rushing stream of green leaves around a vine.'),
  'x_shot2': (2, 2, ['shot_earth', 'shot_metal', 'shot_dark', 'shot_spirit'], 960, 960, 'Every effect is a comet-like projectile flying to the right, head at the right end and a long tapering tail to the left. Top left: a cracked brown boulder with dust tail. Top right: a cluster of golden needles and blades of light. '
              'Bottom left: a ball of black ink smoke with a violet core and wispy tail. Bottom right: a round pearl of pale blue spirit light with a flowing silky tail.'),
  'x_burst1': (2, 2, ['burst_fire', 'burst_ice', 'burst_thunder', 'burst_water'], 960, 960, 'Every effect is an explosion bursting outward from its centre. Top left: an explosion of orange and red fire with curling flame tongues and black smoke. Top right: a cluster of sharp blue ice crystals bursting outward. '
              'Bottom left: a violet lightning burst with jagged branching bolts from a white centre. Bottom right: a crown splash of blue water with foam and flying drops.'),
  'x_burst2': (2, 2, ['burst_wood', 'burst_earth', 'burst_wind', 'burst_metal'], 960, 960, 'Every effect bursts outward from its centre. Top left: twisting green vines and leaves bursting outward. Top right: brown rocks and dust erupting upward. '
              'Bottom left: a pale teal whirlwind spiral of curling brush lines with torn leaves. Bottom right: radiating golden blades of light like a sharp starburst.'),
  'x_burst3': (2, 2, ['burst_dark', 'burst_spirit', 'burst_ink', 'burst_sound'], 960, 960, 'Every effect bursts outward from its centre. Top left: a swirling explosion of black ink smoke with violet light inside. Top right: a blossom of pale blue spirit light with petals of energy. '
              'Bottom left: a wild splash of pure black ink with flying droplets. Bottom right: three concentric rings of golden sound waves drawn with dry brush.'),
  'x_sky': (4, 1, ['bolt', 'meteor', 'icicle', 'pillar'], 960, 960, 'Four very tall vertical effects side by side, each reaching from the top to the bottom of the picture. First: a jagged violet and white lightning bolt striking down with branches. Second: a flaming meteor falling straight down with a long tail of fire above it. '
              'Third: a giant sharp blue icicle spear pointing straight down. Fourth: a straight vertical pillar of pale golden light with ink swirls around it.'),
  'x_wave': (1, 3, ['wave_fire', 'wave_wind', 'wave_water'], 960, 960, 'Three very wide horizontal effects stacked one above another, each rushing to the right. Top: a rolling wave of orange fire with curling flame tongues, crest at the right. Middle: a rushing gust of pale teal wind and cloud made of long curling brush strokes. Bottom: a rushing blue tidal wave with white foam, crest at the right.'),
  'x_bind': (2, 2, ['bind_vine', 'bind_rope', 'bind_chain', 'arcs'], 960, 960, 'Top left: a thorny green vine coiled three times into a wide horizontal ring, empty in the middle. Top right: a glowing golden rope coiled three times into a wide horizontal ring, empty in the middle. '
              'Bottom left: a dark iron chain coiled three times into a wide horizontal ring, empty in the middle. Bottom right: four nested curved arcs of sound waves like closing brackets growing larger to the right, dry brush ink and gold.'),
}
def swords(f):                                                             # 飛劍要筆直、水平、劍尖向右：先畫草圖
    im = Image.new('RGB', (1120, 704), '#d9d4c8'); d = ImageDraw.Draw(im)
    for i, (blade, hilt, glow) in enumerate([('#5fae86', '#d8e6df', '#a9e3c4'), ('#e2b84a', '#8a5a1c', '#ffe6a0'), ('#8fc8ee', '#4c7fae', '#d9f1ff'), ('#d8432a', '#3a1a14', '#ffae5c'), ('#8a62d8', '#2c2350', '#d5c0ff')]):
        y = 70 + i * 141; d.polygon([(330, y - 17), (980, y - 14), (1050, y), (980, y + 14), (330, y + 17)], fill=blade, outline='#1a1a22', width=4); d.line([(340, y), (1030, y)], fill=glow, width=5)
        d.polygon([(330, y - 20), (290, y - 42), (306, y), (290, y + 42), (330, y + 20)], fill=hilt, outline='#1a1a22', width=4); d.rectangle([150, y - 11, 300, y + 11], fill='#2c2a33', outline='#1a1a22', width=3); d.ellipse([112, y - 20, 156, y + 20], fill=hilt, outline='#1a1a22', width=4)
    im.save(f)
def lump(d, pts, fill, w=4): d.polygon(pts, fill=fill, outline='#1a1a22', width=w)
def comet(d, cx, cy, L, R, col, hi, kind, seed):                            # 頭在右、尾巴向左收尖的飛彈
    rnd = lambda i: (math.sin(seed * 12.9 + i * 78.2) * 43758.5) % 1; head = cx + L / 2 - R; up, lo = [], []
    for i in range(13):
        u = i / 12; x = head - u * (L - R * 1.2); w = R * (1 - u) ** .8 * (1 + (.34 if i % 2 else -.12) * (kind != 'ice') * rnd(i)); up.append((x - (14 if i % 2 else 0), cy - w)); lo.append((x - (0 if i % 2 else 14), cy + w))
    lump(d, up + lo[::-1], col); 
    if kind in ('ice', 'metal'): lump(d, [(head - R, cy - R * .95), (head + R * 1.3, cy), (head - R, cy + R * .95), (head - R * .4, cy)], hi)
    elif kind == 'earth': lump(d, [(head + math.cos(q / 7 * math.tau) * R * (1 + .2 * rnd(q)), cy + math.sin(q / 7 * math.tau) * R * (1 + .2 * rnd(q + 9))) for q in range(7)], hi)
    else: d.ellipse([head - R * .95, cy - R * .95, head + R * .95, cy + R * .95], fill=col, outline='#1a1a22', width=4); d.ellipse([head - R * .45, cy - R * .5, head + R * .65, cy + R * .5], fill=hi)
    for j in (-.45, 0, .45): d.line([(head - R * .3, cy + j * R), (head - L * (.45 + .2 * rnd(j + 5)), cy + j * R * .5)], fill=hi, width=5)
def board(w, h): im = Image.new('RGB', (w, h), '#d9d4c8'); return im, ImageDraw.Draw(im)
def shots1(f):
    im, d = board(960, 960)
    for i, (c, hi, k) in enumerate([('#e2622a', '#ffe08a', 'fire'), ('#6fb4e8', '#dff3ff', 'ice'), ('#7a52cf', '#f0e6ff', 'thunder'), ('#3f7fd0', '#e6f4ff', 'water'), ('#8ccfc2', '#f2fffb', 'wind'), ('#4f9a55', '#c9eab0', 'wood')]): comet(d, 240 + i % 2 * 480, 160 + i // 2 * 320, 400, 78, c, hi, k, i + 1)
    im.save(f)
def shots2(f):
    im, d = board(960, 960)
    for i, (c, hi, k) in enumerate([('#9a7442', '#c9a06a', 'earth'), ('#d6a63c', '#fff0b8', 'metal'), ('#1d1626', '#8a4fd0', 'dark'), ('#8fa8f0', '#ffffff', 'spirit')]): comet(d, 240 + i % 2 * 480, 240 + i // 2 * 480, 410, 96, c, hi, k, i + 1)
    im.save(f)
def skies(f):
    im, d = board(960, 960); p = [(120, 30), (165, 230), (110, 330), (175, 540), (105, 640), (130, 930)]; d.line(p, fill='#1a1a22', width=44); d.line(p, fill='#7a52cf', width=34); d.line(p, fill='#ffffff', width=14)
    for a, b in (((165, 230), (215, 380)), ((110, 330), (40, 470)), ((175, 540), (222, 690))): d.line([a, b], fill='#1a1a22', width=20); d.line([a, b], fill='#a98af0', width=12)
    lump(d, [(360, 30), (300, 420), (285, 780), (435, 780), (420, 420)], '#e2622a'); lump(d, [(360, 220), (325, 560), (330, 800), (390, 800), (395, 560)], '#ffd070', 1); d.ellipse([275, 740, 445, 925], fill='#6a3a26', outline='#1a1a22', width=5); d.ellipse([310, 800, 410, 900], fill='#ff9a3c')
    lump(d, [(530, 40), (660, 60), (690, 180), (640, 620), (598, 930), (555, 600), (512, 170)], '#6fb4e8', 5); lump(d, [(590, 60), (640, 180), (600, 880), (575, 200)], '#e6f7ff', 2)
    d.rectangle([785, 20, 900, 940], fill='#f0d68a', outline='#1a1a22', width=4); d.rectangle([815, 20, 870, 940], fill='#fffbe6')
    for y in range(120, 900, 190): d.arc([760, y, 925, y + 90], 0, 200, fill='#1a1a22', width=7)
    im.save(f)
def waves(f):
    im, d = board(960, 960)
    for i, (c, hi) in enumerate([('#e2622a', '#ffd070'), ('#8ccfc2', '#f2fffb'), ('#3f7fd0', '#eaf6ff')]):
        y = 160 + i * 320; top = [(40 + u * 8.0, y + 90 - (u / 100) ** 1.3 * 190 - (18 if u % 20 else 0)) for u in range(0, 101, 10)]; lump(d, top + [(925, y - 60), (900, y + 10), (850, y - 10), (860, y + 100), (40, y + 118)], c, 5)
        for k in range(3): d.line([(120 + k * 60, y + 88 - k * 22), (480, y + 60 - k * 44), (800, y - 20 - k * 28)], fill=hi, width=12, joint='curve')
    im.save(f)
SKETCH = {'x_shot1': shots1, 'x_shot2': shots2, 'x_sky': skies, 'x_wave': waves}
here = os.path.dirname(os.path.abspath(__file__)); lay = os.path.join(here, '../../.work/lay'); os.makedirs(lay, exist_ok=True); swords(f'{lay}/x_swords.png'); [fn(f'{lay}/{k}.png') for k, fn in SKETCH.items()]; jobs = []
for i, (k, (c, r, names, w, h, text)) in enumerate(S.items()):
    if text is None:
        p = ('Repaint this rough layout as finished artwork; keep every sword perfectly horizontal, straight, whole and in the same place with its tip pointing right. Five separate double-edged straight Chinese jian flying swords stacked in five rows, ' + STYLE +
             ' From top to bottom: a jade green blade with silver guard; an ornate golden blade; a translucent ice crystal blade with frost; a red-hot blade wrapped in small flames; a violet blade wrapped in small lightning.')
        jobs.append(dict(id=k, w=w, h=h, seed=7100 + i, ref=[f'../../.work/lay/{k}.png'], refmax=704, prompt=p))
    else: jobs.append(dict(id=k, w=w, h=h, seed=7100 + i, **(dict(ref=[f'../../.work/lay/{k}.png'], refmax=640) if k in SKETCH else {}), prompt=('Repaint this rough layout as finished artwork, keeping the position, direction and overall silhouette of every shape. ' if k in SKETCH else '') + grid(len(names), {(2, 2): 'a neat 2 by 2 grid', (2, 3): 'a neat grid of 2 columns and 3 rows', (4, 1): 'one row of four tall columns', (1, 3): 'one column of three wide rows'}[(c, r)]) + STYLE + ' ' + text))
json.dump(jobs, open(f'{here}/fx.json', 'w'), ensure_ascii=False, indent=1); json.dump({k: dict(cols=v[0], rows=v[1], names=v[2]) for k, v in S.items()}, open(f'{here}/fx-order.json', 'w'), indent=1); print(len(jobs), sum(len(v[2]) for v in S.values()))
