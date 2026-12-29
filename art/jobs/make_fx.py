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
  # 近戰：劍弧、刀弧、踢、橫掃；刺、槍、鞭、棍；拳罡、爪、獠牙、命中、架擋、揚塵
  'x_arc': (2, 2, ['slash', 'cleave', 'kick', 'sweep'], 960, 960, 'Every effect is the painted trail left in the air by one fast weapon swing, with no weapon and no person visible. Top left: one slim elegant crescent of pale silver-jade sword light bulging to the right, crisp bright outer edge, torn dry-brush ink inner edge. '
            'Top right: one thick heavy crescent of amber and dark red blade force bulging to the right, ragged splintered inner edge with ink splashes. Bottom left: one rising curved crescent of tan and white wind force sweeping from the lower left up to the upper right with flecks of dust. Bottom right: one wide flat sweeping crescent of golden brown force curving like a smile, with streaks of ink.'),
  'x_line': (1, 4, ['stab', 'lunge', 'whip', 'club'], 960, 960, 'Four very wide horizontal effects stacked one above another, each one striking to the right, with no weapon and no person visible. First row: one long thin needle-sharp thrust of pale silver-jade light tapering to a bright point at the right, a small shock ring near the point. '
             'Second row: one long spear thrust of pale steel-blue light with two ink ribbons spiralling around it, bright point at the right. Third row: one long flowing wavy whip crack of rose-red force, thin at the left, ending in a small bright snapping burst at the right. Fourth row: one thick blunt battering stroke of golden brown force like a huge brush stroke, rounded heavy head at the right, frayed dry-brush tail at the left.'),
  'x_hit': (2, 3, ['fist', 'claw', 'fangs', 'impact', 'clash', 'puff'], 960, 960, 'Top left: one huge clenched fist made of orange-gold energy and ink, punching to the right, short speed streaks behind it at the left. Top right: three parallel ragged diagonal claw slashes in crimson with black ink edges, running from the upper left to the lower right. '
            'Middle left: an upper row and a lower row of big sharp ivory beast fangs facing each other like open jaws, with a wide empty gap between the rows, dark red gums. Middle right: a sharp impact burst with a white-yellow centre, short ink spikes and flying black ink droplets. '
            'Bottom left: a bright shower of golden metal sparks flying out from one crossing point. Bottom right: a low cloud of tan dust puffing sideways along the ground with a few pebbles, flat at the bottom.'),
  # 單獨重畫（後面的同名圖樣取代前面的）
  'x_lunge': (1, 1, ['lunge'], 960, 288, 'One long violent spear thrust striking to the right: a single tapering dry-brush stroke of pale steel-blue and white force, narrow and frayed at the left, swelling and then sharpening to a brilliant point at the right, torn air and curling ink wisps peeling back along both sides, small ink droplets. No weapon, no tube, no rope and no pattern.'),
  'x_claw': (1, 1, ['claw'], 512, 512, 'Three parallel savage claw rips tearing diagonally from the upper left to the lower right: each rip is a thick curved gash widest in the middle, glowing hot crimson and orange inside with ragged black ink edges, torn dry-brush ends and flying ink splatter.'),
  'x_fangs': (1, 1, ['fangs'], 640, 512, 'Two separate horizontal rows of large sharp curved ivory beast fangs and nothing else: the upper row of five fangs points straight down, the lower row of five fangs points straight up, with a wide empty gap of plain background between the rows; dark ink outlines, warm highlights, faint crimson glow at the roots. No mouth, no lips, no gums, no tongue, no face.'),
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
def crescent(d, cx, cy, R, thick, a0, a1, fill, hi, squash=1.0, w=5):      # 月牙：外弧固定、內弧往圓心收，兩端收尖
    A = [a0 + (a1 - a0) * i / 40 for i in range(41)]; out = [(cx + math.cos(a) * R, cy + math.sin(a) * R * squash) for a in A]; inn = [(cx + math.cos(a) * (R - thick * math.sin(math.pi * i / 40) * (1 + .12 * (i % 2))), cy + math.sin(a) * (R - thick * math.sin(math.pi * i / 40) * (1 + .12 * (i % 2))) * squash) for i, a in enumerate(A)]
    lump(d, out + inn[::-1], fill, w); d.line([(cx + math.cos(a) * (R - 9), cy + math.sin(a) * (R - 9) * squash) for a in A[5:36]], fill=hi, width=8, joint='curve')
def arcs(f):
    im, d = board(960, 960); crescent(d, 150, 240, 215, 62, -1.25, 1.25, '#a9d8cb', '#ffffff'); crescent(d, 610, 240, 225, 120, -1.2, 1.2, '#d98a3c', '#ffe2a0'); crescent(d, 150, 640, 235, 84, -.35, 1.75, '#d8c39a', '#fffaf0'); crescent(d, 720, 610, 215, 110, .1, 3.04, '#b98a46', '#ffe6b0', squash=.72); im.save(f)
def lines(f):
    im, d = board(960, 960); lump(d, [(50, 120), (560, 100), (860, 108), (930, 120), (860, 132), (560, 140)], '#a9d8cb'); d.line([(160, 120), (900, 120)], fill='#ffffff', width=8); d.ellipse([740, 70, 790, 170], outline='#1a1a22', width=5)
    lump(d, [(50, 360), (520, 334), (820, 338), (935, 360), (820, 382), (520, 386)], '#9db9d6'); d.line([(160, 360), (900, 360)], fill='#ffffff', width=9)
    for s in (1, -1): d.line([(120 + i * 6.6, 360 + s * math.sin(i / 9) * (12 + i * .26)) for i in range(118)], fill='#1a1a22', width=7, joint='curve')
    P = [(50 + i * 7.6, 600 + math.sin(i / 13) * (54 - i * .30)) for i in range(110)]; d.line(P, fill='#1a1a22', width=26, joint='curve'); d.line(P, fill='#d8607a', width=17, joint='curve'); d.line(P, fill='#ffd8e0', width=5, joint='curve')
    for i in range(10): a = i * .628; d.line([(886 + math.cos(a) * 14, P[-1][1] + math.sin(a) * 14), (886 + math.cos(a) * 52, P[-1][1] + math.sin(a) * 52)], fill='#ffe0a0', width=8)
    lump(d, [(50, 846), (150, 800), (640, 776), (840, 772), (905, 800), (925, 842), (905, 884), (840, 912), (640, 908), (170, 884), (90, 872)], '#b98a46', 5); d.line([(200, 842), (880, 842)], fill='#ffe6b0', width=16); im.save(f)
def hits(f):
    im, d = board(960, 960); lump(d, [(230, 90), (380, 78), (424, 110), (430, 210), (392, 246), (240, 244), (205, 200), (205, 120)], '#e29a3c', 5)
    for y in (118, 158, 198): d.line([(330, y), (424, y)], fill='#1a1a22', width=5)
    lump(d, [(260, 150), (350, 140), (368, 172), (270, 190)], '#ffd98a', 4); [d.line([(40, y), (190, y)], fill='#e2b56a', width=9) for y in (110, 150, 190, 226)]
    for i in (-1, 0, 1): lump(d, [(600 + i * 78, 40), (660 + i * 78, 100), (760 + i * 78, 286), (690 + i * 78, 190)], '#b8202c', 5)
    for i in range(5):
        x = 100 + i * 68; h = 92 if i in (1, 3) else 62; lump(d, [(x - 28, 350), (x + 28, 350), (x, 350 + h)], '#f2ead2', 4); lump(d, [(x - 28, 610), (x + 28, 610), (x, 610 - h)], '#f2ead2', 4)
    d.line([(60, 348), (412, 348)], fill='#7a2230', width=18); d.line([(60, 612), (412, 612)], fill='#7a2230', width=18)
    lump(d, [(720 + math.cos(i * math.tau / 24) * (140 if i % 2 == 0 else 58) * (1.1 if i % 4 == 0 else .85), 480 + math.sin(i * math.tau / 24) * (140 if i % 2 == 0 else 58) * (1.0 if i % 4 == 0 else .8)) for i in range(24)], '#1a1a22'); lump(d, [(720 + math.cos(i * math.tau / 20) * (86 if i % 2 == 0 else 36), 480 + math.sin(i * math.tau / 20) * (86 if i % 2 == 0 else 36)) for i in range(20)], '#ffe28a', 1); d.ellipse([692, 452, 748, 508], fill='#ffffff')
    for i in range(18): a = i * math.tau / 18; q = 60 + 74 * ((i * 7) % 5) / 4; d.line([(240 + math.cos(a) * 18, 800 + math.sin(a) * 18), (240 + math.cos(a) * q, 800 + math.sin(a) * q)], fill='#f0b838', width=8)
    d.ellipse([216, 776, 264, 824], fill='#fffbe0'); [d.ellipse([x - q, 872 - q * 1.3, x + q, 900], fill='#cdb48a', outline='#1a1a22', width=4) for x, q in ((560, 40), (620, 62), (720, 78), (820, 60), (884, 38))]; im.save(f)
def lunge(f):
    im, d = board(960, 288); lump(d, [(40, 150), (260, 128), (560, 104), (780, 112), (930, 144), (780, 176), (560, 186), (260, 164)], '#9db9d6'); lump(d, [(200, 148), (600, 130), (900, 144), (600, 158)], '#ffffff', 1)
    for x, s in ((300, -1), (470, 1), (620, -1), (740, 1)): d.arc([x - 90, 144 + (s * 62 if s > 0 else s * 62 - 10) - 34, x + 60, 144 + (s * 62 if s > 0 else s * 62 - 10) + 34], *((180, 330) if s < 0 else (30, 180)), fill='#1a1a22', width=9)
    im.save(f)
def rips(f):
    im, d = board(512, 512)
    for i in (-1, 0, 1): q = i * 112; lump(d, [(110 + q, 60), (215 + q, 130), (330 + q, 270), (400 + q, 452), (262 + q, 340), (165 + q, 200)], '#c8281e', 6); lump(d, [(170 + q, 125), (262 + q, 235), (330 + q, 360), (240 + q, 270)], '#ff9a4a', 1)
    im.save(f)
def fangs(f):
    im, d = board(640, 512)
    for i in range(5):
        x = 120 + i * 100; h = 150 if i in (0, 4) else 118 if i in (1, 3) else 92; lump(d, [(x - 42, 40), (x + 42, 40), (x + 26, 40 + h * .5), (x + 6, 40 + h), (x - 16, 40 + h * .55)], '#f2ead2', 6); lump(d, [(x - 42, 472), (x + 42, 472), (x + 26, 472 - h * .5), (x + 6, 472 - h), (x - 16, 472 - h * .55)], '#f2ead2', 6)
    im.save(f)
SKETCH = {'x_lunge': lunge, 'x_claw': rips, 'x_fangs': fangs, 'x_arc': arcs, 'x_line': lines, 'x_hit': hits, 'x_shot1': shots1, 'x_shot2': shots2, 'x_sky': skies, 'x_wave': waves}
here = os.path.dirname(os.path.abspath(__file__)); lay = os.path.join(here, '../../.work/lay'); os.makedirs(lay, exist_ok=True); swords(f'{lay}/x_swords.png'); [fn(f'{lay}/{k}.png') for k, fn in SKETCH.items()]; jobs = []
for i, (k, (c, r, names, w, h, text)) in enumerate(S.items()):
    if text is None:
        p = ('Repaint this rough layout as finished artwork; keep every sword perfectly horizontal, straight, whole and in the same place with its tip pointing right. Five separate double-edged straight Chinese jian flying swords stacked in five rows, ' + STYLE +
             ' From top to bottom: a jade green blade with silver guard; an ornate golden blade; a translucent ice crystal blade with frost; a red-hot blade wrapped in small flames; a violet blade wrapped in small lightning.')
        jobs.append(dict(id=k, w=w, h=h, seed=7100 + i, ref=[f'../../.work/lay/{k}.png'], refmax=704, prompt=p))
    else: jobs.append(dict(id=k, w=w, h=h, seed=7100 + i, **(dict(ref=[f'../../.work/lay/{k}.png'], refmax=640) if k in SKETCH else {}), prompt=('Repaint this rough layout as finished artwork, keeping the position, direction and overall silhouette of every shape. ' if k in SKETCH else '') + (f'A game spell effect picture: exactly one painted effect, whole and centred with empty space around it, ' if len(names) == 1 else grid(len(names), {(2, 2): 'a neat 2 by 2 grid', (2, 3): 'a neat grid of 2 columns and 3 rows', (4, 1): 'one row of four tall columns', (1, 4): 'one column of four wide rows', (1, 3): 'one column of three wide rows'}[(c, r)])) + STYLE + ' ' + text))
json.dump(jobs, open(f'{here}/fx.json', 'w'), ensure_ascii=False, indent=1); json.dump({k: dict(cols=v[0], rows=v[1], names=v[2]) for k, v in S.items()}, open(f'{here}/fx-order.json', 'w'), indent=1); print(len(jobs), sum(len(v[2]) for v in S.values()))
