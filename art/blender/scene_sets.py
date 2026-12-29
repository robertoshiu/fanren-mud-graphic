"""60 景的彩色草圖：只定鏡位、地面線與大塊配置，細節交給繪圖。立體資訊由完成的畫反推（art/tools/relief.py），所以這裡越簡單越好。
用法：python scene_sets.py <輸出資料夾> [名稱…]；每景輸出 <名稱>.png（704×440）
人物站在畫面 62% 高處：建築與物件一律擺在 y>=9（畫面約 53% 以上），中央 |x|<6、y<9 留空。"""
import sys
from kit import *
OUT, ONLY = sys.argv[1], sys.argv[2:]; R = random.Random(1); V3 = Vector; P2 = math.pi / 2
def col(**k):
    for n, c in k.items(): M[n] = mat(n, *(c if isinstance(c[0], tuple) else (c,)))
def glow(n, c, s=1.0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = s; M[n] = m
# 圓球、圓柱、方塊共用同一份網格，只換位置與大小：上千個小物件也只要幾秒
UNIT = {}
def unit(kind, make, m, loc, scale, rot=(0, 0, 0), smooth=True):
    key = (kind, m)
    if key not in UNIT or UNIT[key][1] != M[m]:
        make(); me = bpy.context.object.data; bpy.data.objects.remove(bpy.context.object); me.materials.clear(); me.materials.append(M[m])
        if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        UNIT[key] = (me, M[m])
    o = bpy.data.objects.new(kind, UNIT[key][0]); o.location = loc; o.scale = scale; o.rotation_euler = rot; bpy.context.scene.collection.objects.link(o); return o
def ball(x, y, z, r, m, sz=1, sx=1, sy=1): return unit('ball', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=1), m, (x, y, z), (r * sx, r * sy, r * sz))
def ring(x, y, z, r, t, m, rot=(0, 0, 0)): return unit(f'ring{t / r:.3f}', lambda: bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=t / r, major_segments=64), m, (x, y, z), (r, r, r), rot)
def disc(x, y, z, r, h, m, rot=(0, 0, 0), n=64): return unit(f'disc{n}', lambda: bpy.ops.mesh.primitive_cylinder_add(radius=1, depth=1, vertices=n), m, (x, y, z), (r, r, h), rot, False)
def cone(x, y, z, r, h, m, r2=0, n=24, rot=(0, 0, 0)): return unit(f'cone{n}-{r2 / r:.2f}', lambda: bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=1, radius2=r2 / r, depth=1), m, (x, y, z + h / 2), (r, r, h), rot, False)
def post(x, y, z, r, h, m, layer=1, n=18): return unit('post', lambda: bpy.ops.mesh.primitive_cylinder_add(radius=1, depth=1, vertices=26), m, (x, y, z + h / 2), (r, r, h))
def box(x, y, z, w, d, h, m, layer=1, bevel=.03, rot=0): return unit('box', lambda: bpy.ops.mesh.primitive_cube_add(size=1), m, (x, y, z + h / 2), (w, d, h), (0, 0, rot), False)
import kit; kit.box = box   # 屋頂的屋脊也用這個
def line(pts, r, m, n=8): pts = [V3(p) for p in pts]; return tube(pts, r if isinstance(r, list) else [r] * len(pts), M[m], 1, n)
def quad(a, b, c, d, m): return obj('q', [a, b, c, d], [(0, 1, 2, 3)], M[m], 1, False)
def ground(m, amp=.06, y1=40, edge=None, f=.5, w=90):
    V, F = [], []; nx, ny = 160, 110
    for j in range(ny + 1):
        for i in range(nx + 1): x, y = (i / nx - .5) * w, -8.4 + (j / ny) ** 1.4 * (y1 + 8.4); z = amp * fbm((x, y, 0), f, 4); V.append((x, y, edge(x, y, z) if edge else z))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    return obj('ground', V, F, M[m], 1)
def tiles(m, s=1.7, y1=15, w=14, gap=.07, rough=0):
    V, F = [], []; r = 0; y = -8.2
    while y < y1:
        for c in range(-int(w / s) - 1, int(w / s) + 2):
            x, h = c * s + (r % 2) * s / 2, .05 + rough * R.random(); a, b = x - s / 2 + gap / 2, x + s / 2 - gap / 2; k = len(V); V += [(a, y, h), (b, y, h), (b, y + s * .72 - gap, h), (a, y + s * .72 - gap, h)]; F.append((k, k + 1, k + 2, k + 3))
        y += s * .72; r += 1
    return obj('tiles', V, F, M[m], 1, False)
def tuft(m, n, x0, x1, y0, y1, h=(.1, .3), keep=0):
    V, F = [], []
    for _ in range(n):
        x, y = R.uniform(x0, x1), R.uniform(y0, y1)
        if abs(x) < keep: continue
        q, a, k = R.uniform(*h), R.uniform(-.1, .1), len(V); V += [(x - .02, y, 0), (x + .02, y, 0), (x + a, y, q)]; F.append((k, k + 1, k + 2))
    return obj('t', V, F, M[m], 1, False)
def room(wall, D=15, W=9.6, H=8.2, top='wood', beams=5):
    box(0, D + .2, 0, W * 2 + .4, .4, H, wall); [box(s * (W + .2), D / 2 - 5, 0, .4, D + 10, H, wall) for s in (-1, 1)]; box(0, D / 2 - 5, H, W * 2 + .6, D + 10, .3, top)
    for k in range(beams): box(0, 1.5 + k * D / beams, H - .75, W * 2, .4, .7, top)
def cols(m, xs, ys, r=.42, H=8.2, base='stone', sq=0):
    for y in ys:
        for x in xs: (box(x, y, 0, r * 2, r * 2, H, m, 1, .05) if sq else post(x, y, 0, r, H, m, 1, 26)); post(x, y, 0, r * 1.5, .35, base, 1, 26)
def dais(y, w, m, n=3, h=.26):
    for q in range(n): box(0, y + q * .55 + 2.5, q * h, w - q * .7, 5, h, m, 1, .03)
    return n * h
def throne(y, z, m, s=1.0, spikes=0):
    box(0, y, z, 2.4 * s, 1.0 * s, .75 * s, m); box(0, y + .45 * s, z, 2.2 * s, .25, 3.0 * s, m, 1, .1); [box(k * 1.2 * s, y - .1, z, .25, 1.0 * s, 1.25 * s, m) for k in (-1, 1)]
    for k in range(spikes): a = (k / (spikes - 1) - .5) * 2.2; line([(a * .9 * s, y + .5, z + 2.7 * s), (a * 1.5 * s, y + .5, z + (4.6 - abs(a) * .8) * s)], [.16 * s, .02], m)
def cavern(m, open_=0, floor=None, H=8.4, tips=34, back=1):
    ground(floor or m, .14, 24, f=.8, w=40); L = [(-13.4, 3, 4.6, 11), (-12.2, 9, 4.2, 12), (-9.4, 15.5, 4, 13), (13.4, 3, 4.6, 14), (12.4, 9, 4.2, 15), (9.8, 15.5, 4, 16)] + ([(0, 22, 7.5, 17)] if back else [])
    for x, y, r, s in L: peak(f'w{s}', x, y, -1, r, 15, M[m], 2, s, 80)
    quad((-22, -4, H + .3), (22, -4, H + .3), (22, 26, H - .5), (-22, 26, H - .5), m)
    for _ in range(tips): x, y, h = R.uniform(-10, 10), R.uniform(4, 17), R.uniform(.8, 2.8); cone(x, y, H - h, R.uniform(.12, .42), h, m, rot=(math.pi, 0, 0), n=12)
def spire(x, y, h, r, m, lean=0, n=6):
    V, F = [], []; K = 4
    for j in range(K + 1): t = j / K; rr = r * (1 - t) ** .6; V += [(x + lean * h * t + math.cos(i / n * math.tau) * rr, y + math.sin(i / n * math.tau) * rr, h * t - .1) for i in range(n)]
    for j in range(K): F += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    return obj('spire', V, F, M[m], 1, False)
def fars(L, m='far2'): [peak(f'far{s}', x, y, z, r, h, M[m], 3, s, 70) for x, y, z, r, h, s in L]
FAR = [(-24, 50, -6, 10, 24, 5), (-2, 66, -6, 10, 27, 7), (22, 54, -6, 10, 25, 6)]
def paifang(y, m, tile, w=3.6, h=5.0, bays=3):
    X = [-w * 1.45, -w / 2, w / 2, w * 1.45] if bays == 3 else [-w / 2, w / 2]
    for x in X: q = h if abs(x) < w else h * .74; box(x, y, 0, .55, .55, q, m); box(x, y, 0, .95, 1.3, .8, m, 1, .06)
    M['tile'] = M[tile]
    for x, z, ww in ([(-w * .98, h * .60, w * .95), (w * .98, h * .60, w * .95)] if bays == 3 else []) + [(0, h * .78, w)]: box(x, y, z, ww, .36, .8, m); roof(x, y, z + .95, ww + 1.3, 1.9, .95, 1, .4, .6)
def pavilion(x, y, z, s, m, tile='tile', deck='stone'):
    [post(x + a * s, y + b * s * .8, z, .09 * s, 2.0 * s, m) for a in (-1, 1) for b in (-1, 1)]; box(x, y, z - .15, 2.8 * s, 2.4 * s, .16, deck); q = M['tile']; M['tile'] = M[tile]; roof(x, y, z + 2.0 * s, 3.6 * s, 3.1 * s, 1.3 * s, 1, .3 * s, .3); M['tile'] = q
def house(x, y, w, d, h, wall, tile, z=0, rot=0, two=0):
    box(x, y, z, w, d, h, wall, 1, .02, rot); q = M['tile']; M['tile'] = M[tile]; roof(x, y, z + h, w + 1.4, d + 1.8, 1.5, 1, .5, .7, rot)
    if two: box(x, y, z + h + .9, w * .7, d * .6, h * .55, wall, 1, .02, rot); roof(x, y, z + h * 1.55 + .9, w * .7 + 1.2, d * .6 + 1.5, 1.4, 1, .5, .6, rot)
    M['tile'] = q
def tree(x, y, h, trunk, leaf, s=1, r=1.0, lean=.2, n=9):
    line([(x + lean * h * (k / 6) ** 1.5, y, h * .7 * k / 6) for k in range(7)], [.05 * h * (1 - .6 * k / 6) for k in range(7)], trunk)
    for _ in range(n): a = R.uniform(-1, 1); ball(x + lean * h * .7 + a * h * .38 * r, y + R.uniform(-.8, .8), h * R.uniform(.62, 1.0) - abs(a) * h * .10, h * R.uniform(.13, .22) * r, leaf, .72)
def bare(x, y, h, m, s=1):
    P = [(x + s * .22 * h * (k / 7) ** 1.6 + .1 * math.sin(k * 1.7 + x), y, h * k / 7) for k in range(8)]; line(P, [.045 * h * (1 - .8 * k / 7) for k in range(8)], m)
    for k in range(3, 8): q, d = V3(P[k]), (-1) ** k; line([q, q + V3((d * .13 * h, .1, .09 * h)), q + V3((d * .26 * h, .1, .20 * h))], [.018 * h, .011 * h, .003 * h], m, 6)
def clouds(m, n, x0, x1, y0, y1, z0, z1, r=(1, 2.4)): [ball(R.uniform(x0, x1), R.uniform(y0, y1), R.uniform(z0, z1), R.uniform(*r), m, .45) for _ in range(n)]
def shelves(s, W, y0, y1, H, m, items, rows=6):
    box(s * (W - .5), (y0 + y1) / 2, 0, .9, y1 - y0, H, m); 
    for r in range(rows):
        z = .35 + r * (H - .5) / rows; box(s * (W - 1.0), (y0 + y1) / 2, z - .12, .3, y1 - y0, .1, m, 1, 0); y = y0 + .3
        while y < y1 - .3: w = R.uniform(.18, .5); box(s * (W - 1.02), y, z, .3, w * .8, (H / rows) * R.uniform(.45, .75), R.choice(items), 1, 0); y += w
def pebbles(m, n=900, y1=8.6, r=(.05, .2), x1=12): [ball(R.uniform(-x1, x1), R.uniform(-5, y1), .02, R.uniform(*r), m, .5) for _ in range(n)]
def flag(x, y, h, m, w=1.3, hh=1.6, pole='wood', lean=0): line([(x, y, 0), (x + lean * h, y, h)], .06, pole); box(x + lean * h * .8 + w / 2, y, h - hh - .1, w, .05, hh, m, 1, 0)
def flame(x, y, z, r, m): ball(x, y, z, r, m, 1.7)
def brazier(x, y, h, m, f, r=.45): post(x, y, 0, .09, h, m); cone(x, y, h, r * .5, r * .8, m, r); flame(x, y, h + r * 1.4, r * .65, f)
def skyisle(x, y, z, s, wall, tile, rock='rock'):
    peak(f'sky{x}', x, y, z - 3.4 * s, 2.6 * s, 3.4 * s, M[rock], 3, abs(x) + 1, 50).scale = (1, 1, 1); cone(x, y, z - 5.2 * s, .3 * s, 3.2 * s, rock, 2.2 * s, 9); house(x, y, 3.0 * s, 2.4 * s, 1.5 * s, wall, tile, z, 0, 1); [ball(x + a * s, y - 1, z, .7 * s, 'leaf', .7) for a in (-1.9, 1.9)]
SKY = {}
def sky(lo, hi, s=1.1, sun=0): SKY.update(lo=lo, hi=hi, s=s, lamps=[], sun=sun)   # sun：暖色日光強度，柔和不留硬影
def lamp(x, y, z, c, e, r=1.5): SKY['lamps'].append((x, y, z, c, e, r))
S = {}
def scene(f): S[f.__name__] = f; return f

# ---------- 宗門 ----------
@scene
def hallin():
    col(wall=(.45, .36, .25), wood=(.10, .055, .035), red=(.36, .04, .03), stone=(.27, .27, .27), cloth=(.62, .56, .42), gold=(.55, .33, .08)); sky((.3, .3, .3), (.3, .3, .3), .5); lamp(0, 3, 6.5, (1, .9, .75), 900); lamp(0, 11, 6, (1, .85, .65), 350)
    room('wall'); tiles('stone'); cols('red', (-5.2, 5.2), (4.5, 9.5, 14), .45); cols('red', (-8.6, 8.6), (7, 13), .4); z = dais(11.2, 9, 'stone'); throne(13.6, z, 'wood', 1.05); box(0, 14.6, z, 5.4, .12, 3.6, 'gold')
    [box(s * 3.4, 14.3, 1.2, 1.3, .15, 5.6, 'cloth') for s in (-1, 1)]; post(-3.0, 11.8, z, .32, .8, 'gold'); post(3.0, 11.8, z, .32, .8, 'gold')
@scene
def jadehall():
    col(wall=(.62, .70, .66), wood=(.70, .58, .34), jade=(.42, .66, .56), stone=(.66, .70, .68), gold=(.65, .42, .10)); glow('win', (1, .95, .8), 1.6); sky((.8, .8, .8), (.8, .85, .9), .8); lamp(0, 3, 6.5, (1, 1, .95), 1100); lamp(0, 11, 6.5, (1, .95, .8), 600)
    room('wall', H=9.2, top='wood'); tiles('stone', 2.0); cols('stone', (-5.4, 5.4), (4.5, 9.5, 14), .5, 9.2, 'gold'); cols('stone', (-8.7, 8.7), (7, 13), .45, 9.2, 'gold'); z = dais(10.8, 9.6, 'jade', 4); throne(13.6, z, 'jade', 1.15); ring(0, 14.6, z + 3.6, 1.9, .12, 'gold', (P2, 0, 0))
    [box(x, 14.95, 1.6, 1.5, .1, 5.2, 'win') for x in (-7, -3.6, 3.6, 7)]
    for s in (-1, 1): post(s * 3.9, 11.0, 0, .3, .5, 'gold'); line([(s * 3.9, 11, .5), (s * 3.9, 11, 1.5)], .05, 'gold'); ball(s * 3.9, 11, 1.8, .42, 'gold', .7, 1.4); line([(s * 3.7, 11, 1.9), (s * 3.5, 11, 2.7), (s * 3.2, 11, 2.9)], [.10, .07, .03], 'gold')
    clouds('stone', 12, -9, 9, 9, 14, 0, .2, (.5, 1.1))
@scene
def ruin():
    col(stone=(.40, .38, .33), earth=(.27, .27, .18), tile=(.13, .15, .15), wood=(.17, .10, .06), leaf=(.12, .22, .09), wall=(.50, .46, .38), far2=(.45, .52, .56)); sky((.80, .82, .80), (.52, .62, .70))
    ground('earth', .08); tiles('stone', 1.9, 12, 10, .16, .05); [post(x, y, 0, .5, h, 'stone') for x, y, h in ((-7.4, 8.5, 5.4), (-4.6, 11, 2.2), (4.8, 10.4, 3.4), (7.6, 8.4, 1.6), (8.8, 12, 6.0), (-10, 12, 3.2))]
    for q in range(5): box(-1.5, 11.5 + q * .5, q * .22, 9, .55, .24, 'stone')
    box(-2.5, 17, 1.1, 8, 4, 3.4, 'wall'); [post(-6 + k * 1.8, 14.6, 1.1, .2, 3.3, 'wood') for k in range(5)]; o = roof(-2.8, 16.6, 4.4, 11, 7.4, 2.2, 1, .8, .65); box(5.4, 16, 0, 3, 3, 1.6, 'wall', 1, .1, .4)
    [box(x, y, 0, a, b, c, 'stone', 1, .06, t) for x, y, a, b, c, t in ((-6.6, 5, 1.4, .9, .7, .5), (6.6, 4.6, 1.8, .9, .6, -.4), (7.6, 6.2, 1.0, 1.0, .9, .2), (-8.8, 6.6, 1.6, 1, 1.0, -.3))]; tree(6.4, 14, 6, 'wood', 'leaf'); tree(-8.6, 15, 6.5, 'wood', 'leaf', lean=-.1); fars(FAR)
@scene
def library():
    col(wall=(.22, .14, .08), wood=(.17, .085, .045), stone=(.20, .11, .06), a=(.45, .35, .20), b=(.14, .22, .25), c=(.35, .12, .08)); glow('win', (1, .85, .58), 1.8); glow('jade', (.3, .8, .55), .8); sky((.3, .25, .2), (.3, .25, .2), .4); lamp(0, 3, 7, (1, .85, .6), 800); lamp(0, 12, 6, (1, .8, .5), 500)
    room('wall', H=9); tiles('stone', 2.6, 15, 12, .03); [shelves(s, 9.6, 2.0, 14.5, 4.0, 'wood', ['a', 'b', 'c', 'a', 'jade']) for s in (-1, 1)]
    for s in (-1, 1): box(s * 8.3, 8, 4.3, 2.8, 14, .22, 'wood'); [post(s * 7.0, 2 + k * 1.3, 4.5, .06, .9, 'wood') for k in range(11)]; box(s * 7.0, 8.4, 5.4, .1, 13.6, .1, 'wood'); shelves(s, 9.6, 2, 14.5, 8.4, 'wood', ['a', 'b', 'c'], 9)
    box(0, 14.9, 1.4, 5.0, .12, 5.6, 'win'); [box(-2.4 + k * .8, 14.8, 1.4, .08, .1, 5.6, 'wood') for k in range(7)]; [box(0, 14.8, 1.4 + k * 1.1, 5, .1, .08, 'wood') for k in range(6)]; box(0, 12.4, .55, 3.2, 1.2, .14, 'wood'); [post(a, 12.4, 0, .08, .6, 'wood') for a in (-1.4, 1.4)]
    [line([(5.9 + k * .7, 9.5, 0), (7.3 + k * .7, 11.5, 4.4)], .05, 'a') for k in (0, 1)]
@scene
def alchemy():
    col(wall=(.26, .25, .22), wood=(.18, .09, .05), stone=(.24, .24, .23), bronze=((.12, .20, .15), .5, .5), a=(.36, .30, .20), b=(.55, .55, .50), c=(.30, .10, .05)); glow('fire', (1, .35, .05), 3); sky((.3, .3, .3), (.3, .3, .3), .4); lamp(0, 3, 7, (1, .9, .75), 750); lamp(0, 10.5, 3.2, (1, .45, .1), 260)
    room('wall'); tiles('stone', 1.9); disc(0, 12, .15, 4.4, .3, 'stone'); ring(0, 12, .32, 3.6, .07, 'bronze'); ball(0, 12.4, 2.5, 1.95, 'bronze', .82); disc(0, 12.4, 4.0, 1.2, .4, 'bronze'); cone(0, 12.4, 4.2, 1.0, 1.0, 'bronze', .15); ball(0, 12.4, 5.4, .28, 'bronze')
    [line([(a * 1.2, 12.4 + b, 1.6), (a * 1.7, 12.4 + b * 1.3, 0)], [.3, .2], 'bronze') for a, b in ((-1, -.6), (1, -.6), (0, 1))]; [ball(x, 10.75, 2.4, .32, 'fire') for x in (-.9, 0, .9)]; [ring(s * 2.05, 12.4, 3.2, .42, .1, 'bronze', (P2, 0, 0)) for s in (-1, 1)]
    [shelves(s, 9.6, 3.0, 14.5, 5.2, 'wood', ['wood', 'a', 'wood'], 9) for s in (-1, 1)]; [box(s * 6.6, 14.6, 0, 4.2, .7, 5, 'wood') for s in (-1, 1)]; [ball(s * (5.2 + k * .8), 14.0, 1.0 + r * 1.2, .26, R.choice(['a', 'b', 'c']), 1.2) for s in (-1, 1) for k in range(4) for r in range(4)]
    [cone(x, 9, 6.0, .3, 1.3, 'a', .05) for x in (-6.5, -5.4, 5.4, 6.5)]
@scene
def temple():
    col(wall=(.28, .23, .17), wood=(.13, .075, .045), stone=(.25, .24, .22), idol=(.38, .36, .32), a=(.32, .12, .08), b=(.14, .22, .20)); sky((.3, .3, .3), (.3, .3, .3), .35); lamp(-5, 6, 7.6, (1, .9, .7), 700); lamp(3, 10, 7, (.8, .9, 1), 300)
    room('wall', H=9.4); tiles('stone', 1.2, 15, 12, .09, .04); cols('wood', (-5.6, 5.6), (4.5, 9.8, 14), .55, 9.4); box(0, 13.2, 0, 7.4, 3.2, 1.3, 'idol'); ball(0, 13.2, 1.9, 2.5, 'idol', .42); ball(0, 13.5, 3.6, 1.6, 'idol', 1.15); ball(0, 13.3, 6.0, .92, 'idol', 1.2); ball(0, 13.3, 7.1, .42, 'idol')
    [line([(s * 1.4, 13.2, 4.6), (s * 2.2, 12.6, 3.2), (s * .5, 12.0, 2.7)], [.5, .42, .3], 'idol') for s in (-1, 1)]; [box(s * 3.4, 12.6, 3.2, .7, .05, 5.2, 'a') for s in (-1, 1)]; [box(s * 7.4, 14.7, 2, 3, .1, 4.6, 'b') for s in (-1, 1)]; [post(x, 11.0, 0, .07, .5 + .25 * (k % 3), 'idol') for k, x in enumerate([-3.6 + q * .45 for q in range(17)])]
@scene
def gate():
    col(stone=(.58, .57, .53), earth=(.22, .29, .13), tile=(.15, .19, .20), rock=(.24, .24, .20), rock2=(.36, .35, .31), far2=(.30, .46, .50), pine=(.05, .16, .08)); sky((.86, .90, .88), (.50, .68, .78))
    ground('earth', .08); tiles('rock2', 1.7, 14, 3.6, .1, .03); paifang(14, 'stone', 'tile', 3.7, 5.6); [box(0, 16 + q * .75, q * .30, 4.6, .8, .3, 'rock2') for q in range(22)]; fars([(-13, 34, -3, 7, 14, 3), (13, 36, -3, 7, 16, 4)], 'rock'); fars(FAR)
    for s in (-1, 1): boulder(s * 8.6, 8.4, 0, 1.6, M['rock'], 1, 3 + s); boulder(s * 10.8, 10, .3, 2.6, M['rock'], 1, 6 + s); pine(s * 9.6, 9.6, .8, 5.4, -s * .4, 1, 12 + s)
@scene
def heavengate():
    col(stone=(.74, .74, .70), gold=((.70, .42, .08), .4, .3), tile=(.75, .47, .10), cloud=(.92, .84, .68), far2=(.86, .76, .58)); glow('sun', (1, .9, .6), 2); sky((1, .88, .62), (.52, .72, .90), 1.2)
    ground('cloud', .1); tiles('stone', 2.2, 11, 7, .06); [box(0, 10.6 + q * .5, q * .2, 13 - q * .3, .55, .2, 'stone') for q in range(7)]; Z = 1.4
    for x in (-6.0, -2.4, 2.4, 6.0): post(x, 15, Z, .5, 5.4 if abs(x) < 3 else 4.0, 'stone', 1, 26); line([(x + .62 * math.cos(k * .8), 15 + .62 * math.sin(k * .8), Z + .3 + k * .26) for k in range(14)], .16, 'gold')
    for x, z, w in ((-4.2, 5.2, 4.2), (4.2, 5.2, 4.2), (0, 6.4, 5.0)): box(x, 15, z, w, 1.0, .9, 'stone'); roof(x, 15, z + 1.0, w + 2.2, 3.4, 1.5, 1, .7, .6)
    clouds('cloud', 26, -20, -7.5, 9, 20, -.4, 1.6); clouds('cloud', 26, 7.5, 20, 9, 20, -.4, 1.6); clouds('cloud', 30, -40, 40, 26, 50, -3, 3, (3, 6)); col(rock=(.45, .42, .38), leaf=(.20, .38, .20)); [skyisle(x, 46, z, 1.5, 'stone', 'gold') for x, z in ((-23, 13), (24, 15))]
# ---------- 陣台與洞窟 ----------
@scene
def warp():
    col(stone=(.24, .29, .34), rock=(.17, .20, .25), far2=(.22, .31, .43), earth=(.18, .22, .26)); glow('cy', (.15, .85, 1), 3); sky((.46, .52, .66), (.10, .15, .33), .9); lamp(0, 12, 2.4, (.3, .85, 1), 500)
    ground('earth', .05); tiles('stone', 1.8, 9, 14, .09, .03); [disc(0, 13, h / 2, r, h, 'stone') for r, h in ((7.0, .3), (6.0, .6))]; [ring(0, 13, .62, r, .07, 'cy') for r in (1.6, 3.4, 5.2)]
    for k in range(8): a = k / 8 * math.tau + .39; x, y = math.cos(a) * 6.5, 13 + math.sin(a) * 5.2; box(x, y, .2, .8, .8, 4.0, 'rock', 1, .08); spire(x, y, 5.6, .3, 'cy'); spire(x, y, 4.3, .45, 'rock')
    [ball(R.uniform(-4, 4), R.uniform(10, 16), R.uniform(1, 6), .05, 'cy') for _ in range(50)]; fars(FAR + [(-13, 30, -4, 5, 13, 3), (14, 32, -4, 5, 14, 4)])
@scene
def swords():
    col(rock=(.24, .27, .30), earth=(.27, .28, .27), steel=((.28, .31, .34), .5, .5), rust=(.26, .13, .07), idol=(.34, .36, .37), far2=(.42, .49, .56), grass=(.36, .33, .20)); sky((.70, .75, .80), (.32, .40, .50))
    ground('earth', .16, edge=lambda x, y, z: z + max(0, y - 9) * .16 + max(0, abs(x) - 6) * .10); tuft('grass', 3500, -16, 16, 1, 14, (.15, .45), 4.5)
    box(0, 17, .8, 1.9, .4, 7.0, 'idol'); box(0, 17, 7.8, 3.0, .7, .55, 'idol'); post(0, 17, 8.3, .32, 2.2, 'rust'); ball(0, 17, 10.8, .55, 'idol')
    for _ in range(95):
        x, y = R.uniform(-14, 14), R.uniform(8, 22)
        if abs(x) < 5.6 and y < 10 or abs(x) < 1.9: continue
        g, h, t = max(0, y - 9) * .16 + max(0, abs(x) - 6) * .10, R.uniform(1.2, 2.3), R.uniform(-.16, .16); line([(x, y, g - .1), (x + t * h, y, g + h)], .065, R.choice(['steel', 'steel', 'rust'])); box(x + t * h * .72, y, g + h * .72, .24, .12, .12, 'rust', 1, 0, 0); ball(x + t * h, y, g + h, .09, 'rust')
    [line([(s * 1.3, 16.7, 7 - k * .4), (s * 4, 15.4, 3.4), (s * 7, 13.5, 1.3)], .09, 'rust') for s in (-1, 1) for k in (0, 5)]; [boulder(s * 8.6, 6.4, 0, 1.3, M['rock'], 1, 5 + s) for s in (-1, 1)]; fars(FAR)
@scene
def jadealtar():
    col(stone=(.72, .75, .72), jade=(.35, .62, .50), gold=((.62, .38, .09), .4, .3), cloud=(.94, .82, .62), far2=(.80, .72, .60), tile=(.25, .48, .42)); sky((1, .86, .62), (.50, .70, .86), 1.2)
    ground('cloud', .1, 60); tiles('stone', 2.2, 10, 12, .06); [disc(0, 15.5, h / 2, r, h, 'stone') for r, h in ((7.4, .9), (5.6, 1.8), (3.8, 2.7))]; [ring(0, 15.5, h, r, .16, 'gold') for r, h in ((7.4, .9), (5.6, 1.8), (3.8, 2.7))]; post(0, 15.5, 2.7, .5, 1.2, 'gold'); post(0, 15.5, 3.9, .85, .4, 'gold')
    [box(0, 8.6 + q * .42, q * .25, 2.8, .45, .26, 'stone') for q in range(11)]; [(post(s * 6.6, 9.4, 0, .5, 1.1, 'gold'), post(s * 6.6, 9.4, 1.1, .7, .35, 'gold'), box(s * 9.4, 12, 0, .9, .9, 5.4, 'jade', 1, .1), spire(s * 9.4, 12, 6.6, .55, 'jade', 0, 4)) for s in (-1, 1)]
    clouds('cloud', 60, -50, 50, 26, 54, -3, 2, (3, 7)); col(rock=(.45, .42, .38), leaf=(.20, .38, .20)); [skyisle(x, 48, z, 1.6, 'stone', 'tile') for x, z in ((-21, 13), (23, 16))]
@scene
def mine():
    col(rock=(.21, .16, .13), wood=(.28, .16, .08), iron=(.12, .12, .13)); glow('cy', (.15, .65, 1), 1.6); glow('jd', (.15, .9, .5), 1.4); glow('oil', (1, .55, .15), 5); sky((.2, .2, .2), (.2, .2, .2), .3); lamp(0, 3, 6, (1, .75, .5), 600); lamp(-6, 9, 3, (.3, .7, 1), 260); lamp(6, 11, 3, (.3, 1, .7), 220)
    cavern('rock', tips=8); [(post(s * 5.4, y, 0, .28, 6.2, 'wood'), box(0, y, 6.1, 12, .55, .5, 'wood'), lamp(s * 4.8, y - .4, 5, (1, .6, .25), 60), ball(s * 4.8, y - .4, 4.9, .2, 'oil')) for y in (8.6, 13.5) for s in (-1, 1)]
    for s in (-1, 1): [spire(s * R.uniform(6.2, 9), R.uniform(6, 16), R.uniform(.8, 3.2), R.uniform(.2, .5), R.choice(['cy', 'cy', 'jd']), s * R.uniform(-.4, .1)) for _ in range(20)]
    box(-6.2, 6.6, .45, 2.3, 1.5, 1.0, 'wood'); [disc(-6.2 + a, 5.8, .4, .4, .15, 'iron', (P2, 0, 0)) for a in (-.7, .7)]; [spire(-6.9 + k * .35, 6.6, 2.0, .22, 'cy', .1) for k in range(5)]; [box(0, y, .02, 3.0, .28, .08, 'wood') for y in [8 + k * 1.1 for k in range(9)]]; [box(x, 13, .1, .1, 11, .08, 'iron') for x in (-1, 1)]
@scene
def grotto():
    col(rock=(.38, .35, .30), stone=(.46, .44, .39), wood=(.25, .14, .07), mat=(.55, .42, .22), leaf=(.12, .30, .14), a=(.40, .30, .18), far2=(.42, .58, .55)); glow('view', (.70, .88, .86), 1.2); glow('pearl', (1, .93, .75), 3); glow('pool', (.25, .75, .62), .5); sky((.5, .5, .5), (.5, .5, .5), .4); lamp(0, 3, 6, (1, .92, .8), 750); lamp(0, 14, 4, (.8, .95, 1), 400)
    cavern('rock', tips=10); disc(0, 15.2, 3.5, 2.9, .1, 'view', (P2, 0, 0)); ring(0, 15.1, 3.5, 3.0, .32, 'stone', (P2, 0, 0)); [cone(x, 15.0, 1.2, r, h, 'far2') for x, r, h in ((-1.2, .8, 2.4), (.9, 1.0, 3.0), (2.0, .6, 1.6))]
    box(-6.6, 9.6, 0, 3.6, 2.2, .9, 'stone', 1, .1); disc(-6.6, 9.4, 1.0, .85, .2, 'mat'); disc(6.4, 9.2, .8, 1.2, .16, 'stone'); post(6.4, 9.2, 0, .4, .8, 'stone'); ball(6.4, 9.2, 1.05, .22, 'a'); disc(3.6, 12.4, .06, 1.5, .1, 'pool'); [boulder(3.6 + 1.6 * math.cos(a), 12.4 + 1.4 * math.sin(a), 0, .35, M['rock'], 1, k) for k, a in enumerate([q / 9 * math.tau for q in range(9)])]; [ball(3.2 + k * .5, 12.2, .25, .2, 'leaf', .3) for k in range(3)]
    [ball(x, y, z, .24, 'pearl') for x, y, z in ((-4.6, 12, 4.4), (4.8, 12, 5.0), (-7.2, 7.6, 4.2), (7.4, 7.4, 4.0))]; [box(-5.4 + k * .3, 13.2, 2.2, .2, .4, .7, 'a') for k in range(6)]; box(-4.7, 13.2, 2.1, 2.2, .6, .1, 'stone')
@scene
def crypt():
    col(wall=(.20, .23, .24), stone=(.27, .30, .30), wood=(.17, .19, .20), bronze=((.12, .24, .20), .5, .5), door=(.30, .33, .32)); glow('gf', (.25, 1, .55), 4); sky((.2, .2, .2), (.2, .2, .2), .35); lamp(0, 3, 7, (.8, .95, 1), 700); [lamp(s * 4, 11, 2.6, (.3, 1, .6), 140) for s in (-1, 1)]
    room('wall', H=9, beams=6); tiles('stone', 2.4, 15, 12, .08, .03); cols('stone', (-5.8, 5.8), (4.5, 9.5, 14), .75, 9, 'stone', 1); box(0, 14.7, 0, 5.6, .7, 6.8, 'stone', 1, .1); [box(s * 1.05, 14.3, 0, 2.0, .3, 5.8, 'door', 1, .04) for s in (-1, 1)]; [ring(s * .5, 14.0, 2.6, .34, .07, 'bronze', (P2, 0, 0)) for s in (-1, 1)]; [ball(s * 1.05 + a, 14.1, 1.2 + b * 1.0, .1, 'bronze') for s in (-1, 1) for a in (-.6, 0, .6) for b in range(5)]
    [brazier(s * 3.9, 12.2, 1.6, 'bronze', 'gf', .4) for s in (-1, 1)]; [(box(s * 8.0, 10.6, 0, 1.8, 1.8, 1.1, 'stone'), boulder(s * 8.0, 10.6, 1.9, 1.0, M['stone'], 1, 4 + s), boulder(s * 7.6, 10.2, 3.0, .6, M['stone'], 1, 7 + s)) for s in (-1, 1)]
@scene
def vault():
    col(wall=(.13, .12, .12), stone=(.17, .16, .16), wood=(.13, .08, .05), gold=((.62, .38, .08), .4, .5), bronze=((.28, .17, .07), .4, .6)); glow('g1', (1, .62, .15), 1.5); glow('g2', (.2, .55, 1), 1.5); glow('g3', (.2, .9, .45), 1.5); sky((.2, .2, .2), (.2, .2, .2), .3); lamp(0, 3, 7, (1, .85, .6), 650); lamp(0, 11, 4, (1, .7, .3), 300)
    room('wall'); tiles('stone', 1.9); disc(0, 14.8, 3.3, 3.1, .5, 'bronze', (P2, 0, 0)); [ring(0, 14.5, 3.3, r, .13, 'gold', (P2, 0, 0)) for r in (.8, 1.9, 2.9)]; [box(1.4 * math.cos(a), 14.45, 3.2 + 1.4 * math.sin(a), .22, .1, .22, 'gold') for a in [k / 8 * math.tau for k in range(8)]]
    for s in (-1, 1):
        for r in range(4):
            for k in range(5): y, z = 5.2 + k * 2.1, .5 + r * 1.75; box(s * 9.4, y, z, .3, 1.5, 1.35, R.choice(['g1', 'g1', 'g2', 'g3'])); box(s * 9.15, y, z, .3, .5, R.uniform(.4, .9), R.choice(['gold', 'bronze', 'wood']))
        for r in range(4):
            for k in range(2): x, z = s * (4.8 + k * 2.1), .5 + r * 1.75; box(x, 14.9, z, 1.5, .2, 1.35, R.choice(['g1', 'g2', 'g3', 'g1'])); box(x, 14.7, z, .5, .3, R.uniform(.4, .9), R.choice(['gold', 'bronze']))
        [ball(s * R.uniform(6.4, 8.6), R.uniform(8, 12), .1, R.uniform(.15, .3), R.choice(['g2', 'g3', 'gold'])) for _ in range(30)]
@scene
def nest():
    col(rock=(.12, .10, .14), silk=(.62, .60, .66), dark=(.01, .01, .015)); glow('egg', (.62, .25, 1), 1.2); sky((.2, .2, .2), (.2, .2, .2), .3); lamp(0, 3, 6, (.85, .8, 1), 650); [lamp(s * 6, 10, 2, (.6, .3, 1), 220) for s in (-1, 1)]
    cavern('rock', tips=16); ball(0, 16, 2.4, 2.6, 'dark', 1.0, 1, .3)
    for s in (-1, 1):
        for k in range(7): a, b = V3((s * 9, 7 + k, 1 + k * .9)), V3((s * R.uniform(3, 5), 12 + k * .4, 8 - k * .4)); line([a, (a + b) / 2 - V3((0, 0, .5)), b], .04, 'silk', 5); c = V3((s * 8.4, 12, 1 + k * .8)); line([c, (c + b) / 2, b], .03, 'silk', 5)
        [ring(s * 6.6, 12.0, 4.4, r, .035, 'silk', (P2, 0, 0)) for r in (.5, 1.1, 1.7, 2.3)]; [line([(s * 6.6, 12, 4.4), (s * 6.6 + 2.6 * math.cos(q), 12, 4.4 + 2.6 * math.sin(q))], .03, 'silk', 5) for q in [k / 9 * math.tau for k in range(9)]]
        [ball(s * x, y, z, .5, 'silk', 1.9) for x, y, z in ((4.8, 11, 6.2), (6.2, 8.6, 5.6), (7.4, 7, 4.8))]; [ball(s * R.uniform(5.8, 8.6), R.uniform(8, 12), .3, R.uniform(.25, .5), 'egg', 1.2) for _ in range(14)]
@scene
def forge():
    col(rock=(.15, .11, .10), stone=(.20, .16, .15), iron=((.13, .13, .14), .5, .6), wood=(.17, .09, .05), steel=((.34, .34, .36), .4, .7)); glow('fire', (1, .32, .04), 4); sky((.2, .2, .2), (.2, .2, .2), .28); lamp(0, 3, 6.5, (1, .8, .65), 550); lamp(0, 11, 2.4, (1, .4, .1), 900)
    cavern('rock', tips=10); disc(0, 14.6, .3, 4.6, .6, 'stone'); ball(0, 14.8, 3.2, 3.3, 'stone', .92); [ring(0, 14.8, z, r, .16, 'iron') for z, r in ((1.9, 3.05), (4.4, 3.0), (5.6, 2.1))]; cone(0, 14.8, 5.9, 1.7, 1.2, 'iron', 1.2); ball(0, 11.75, 2.5, 1.15, 'fire', 1, 1, .35); ring(0, 11.7, 2.5, 1.3, .2, 'iron', (P2, 0, 0)); [ball(s * 2.2, 12.3, 3.6, .35, 'fire') for s in (-1, 1)]; ball(0, 14.8, 7.3, .8, 'fire', 1.4)
    for s in (-1, 1): box(s * 5.4, 9.8, 0, .8, .8, .7, 'wood'); box(s * 5.4, 9.8, .7, 1.7, .6, .45, 'iron'); [line([(s * (3.2 + k * 1.8), 11 + k, 8.2), (s * (3.2 + k * 1.8), 11 + k, 4.6 + k * .4)], .06, 'iron', 6) for k in range(3)]; box(s * 7.8, 11.4, 2.6, 2.6, .2, .2, 'wood'); [box(s * (6.8 + k * .5), 11.3, .5, .14, .06, 2.7, 'steel') for k in range(5)]
    line([(-3.4, 13, .8), (-1.5, 13, 1.2)], [.8, .2], 'wood'); [ball(R.uniform(-3, 3), 11, R.uniform(2, 7), .04, 'fire') for _ in range(40)]
# ---------- 水澤 ----------
def lake(m, y0, z=-.35, far=120): quad((-90, y0, z), (90, y0, z), (90, far, z), (-90, far, z), m)
@scene
def spring():
    col(rock=(.17, .21, .21), earth=(.24, .36, .16), grass2=(.30, .46, .18), moss=(.12, .24, .10), bark=(.13, .09, .06), pink=(.75, .38, .48), leaf=(.13, .30, .14), far2=(.14, .22, .36)); glow('pool', (.35, .92, .72), 1.2); glow('fall', (.75, .95, 1), 1.1); glow('mote', (.9, 1, .6), 5); sky((.24, .34, .52), (.05, .09, .22), .8); lamp(0, 11, 2, (.4, 1, .8), 380); lamp(0, -2, 8, (.6, .75, 1), 700)
    ground('earth', .12); tuft('grass2', 9000, -13, 13, -5, 9.2, (.08, .3)); o = disc(0, 12.2, .10, 4.6, .12, 'pool'); o.scale.y = 2.3; [boulder(4.9 * math.cos(a), 12.2 + 2.6 * math.sin(a), 0, R.uniform(.45, .8), M['rock'], 1, k) for k, a in enumerate([q / 20 * math.tau for q in range(20)])]
    [peak(f'c{s}', x, y, -1, r, h, M['rock'], 2, s, 80) for x, y, r, h, s in ((-7.6, 14, 3.4, 10, 3), (-11, 10, 3.4, 9, 4), (-3.4, 18, 3.6, 8.4, 5))]; quad((-3.6, 13.9, .1), (-2.5, 13.9, .1), (-2.9, 14.4, 7.2), (-3.7, 14.4, 7.2), 'fall')
    line([(8.6 - .1 * k, 11, k * .8) for k in range(8)], [.5 - .05 * k for k in range(8)], 'bark'); [line([(8 + R.uniform(-3.6, 3), 11 + R.uniform(-1.5, 1.5), 6.6), (8 + R.uniform(-3.8, 3.4), 10.6, R.uniform(1.6, 4))], .05, 'leaf', 4) for _ in range(90)]; [(ball(x, y, .25, .45, 'leaf', .15), ball(x, y - .1, .42, .2, 'pink')) for x, y in ((-2.2, 10.4), (1.6, 10.8), (2.8, 12.2), (-.8, 12.4))]; [ball(R.uniform(-7, 7), R.uniform(8, 14), R.uniform(.6, 5), .045, 'mote') for _ in range(36)]
@scene
def harbor():
    col(stone=(.42, .40, .36), wood=(.24, .14, .08), wall=(.48, .42, .33), tile=(.14, .17, .19), sea=(.30, .47, .52), sail=(.62, .48, .28), far2=(.52, .62, .68), iron=(.2, .2, .2)); sky((.90, .84, .74), (.50, .66, .80))
    ground('stone', .02, 9.2); tiles('stone', 1.5, 9, 16, .07, .02); lake('sea', 9, -.6); [post(x, 9.0, -.5, .16, 1.5, 'wood') for x in range(-8, 9, 2)]
    for k, (x, y, w) in enumerate(((-11, 11.5, 5), (-10, 17, 5.4), (-12.5, 23, 6))): [post(x + a, y - 2, -1, .12, 2.2, 'wood') for a in (-2, 0, 2)]; house(x, y, w, 4, 2.6, 'wall', 'tile', 1.0, 0, k == 1); box(x + 1, y - 2.05, 1.2, 1, .1, 1.8, 'wood')
    for bx, by, s in ((6.4, 15, 1.1), (12, 21, 1.3), (1.6, 27, 1.1)):
        V, F = [], []
        for j in range(15):
            t = j / 14 * 2 - 1; w = 1.3 * (1 - abs(t) ** 2.6) + .06
            for i in range(9): a = i / 8 * math.pi; V.append((bx + t * 4 * s, by + math.cos(a) * w, -.55 + 1.2 * abs(t) ** 2.6 + .9 - math.sin(a) * 1.1))
        for j in range(14): F += [(j * 9 + i, j * 9 + i + 1, j * 9 + i + 10, j * 9 + i + 9) for i in range(8)]
        obj('ship', V, F, M['wood'], 1)
        for dx, h, w in ((-1.2, 6.2 * s, 2.7 * s), (1.9, 5.0 * s, 2.2 * s)): post(bx + dx, by, 0, .1, h, 'wood'); [box(bx + dx + .1, by - .1, 1.3 + k * (h - 1.6) / 7, w * (1 - .05 * k), .06, (h - 1.6) / 7 - .07, 'sail', 1, 0) for k in range(7)]
    [box(x, y, z, .95, .95, .9, 'wood', 1, .03, t) for x, y, z, t in ((-7.6, 7.2, 0, .1), (-6.6, 7.8, 0, .3), (-7.2, 7.5, .9, -.1), (8.0, 7.2, 0, .2), (9.0, 7.8, 0, -.2))]; [post(x, 6.6, 0, .36, .9, 'wood') for x in (7.0, -8.8)]; fars([(-20, 60, -3, 6, 13, 5), (4, 80, -4, 7, 15, 8), (26, 66, -4, 7, 15, 6)])
@scene
def swamp():
    col(earth=(.13, .14, .09), pool=((.10, .20, .12), .2), pool2=((.17, .10, .20), .2), bark=(.08, .08, .07), moss=(.22, .30, .12), cap=(.50, .42, .42), stem=(.55, .55, .45), far2=(.30, .38, .26)); glow('g', (.55, .9, .3), 1.5); sky((.50, .56, .32), (.24, .30, .19), .9)
    ground('earth', .14); tuft('moss', 12000, -15, 15, -5, 11, (.08, .4)); tuft('moss', 3000, -15, 15, 9, 18, (.1, .5), 5)
    for x, y, r, m in ((-4, 12.5, 2.6, 'pool'), (4.4, 11.6, 2.2, 'pool2'), (0, 17, 3.6, 'pool'), (10, 12, 2, 'pool'), (-10, 12, 2, 'pool2')): o = disc(x, y, .12, r, .06, m); o.scale.y = r * .6
    for x, y, h, s in ((-8, 9.4, 6.4, 1), (8.4, 10.4, 7, -1), (-5, 16, 6.4, 1), (5.4, 18, 7, -1), (-12, 14, 8, 1), (12.5, 15, 8, -1)): bare(x, y, h, 'bark', s); [line([(x + s * h * .2 + a, y, h * .85), (x + s * h * .2 + a * 1.1, y, h * R.uniform(.35, .6))], .05, 'moss', 4) for a in [R.uniform(-1.6, 1.6) for _ in range(9)]]
    for x, y, h in ((-6.4, 8.2, 1.3), (-5.6, 9.0, .8), (6.6, 8.4, 1.7), (7.5, 7.6, .9), (-2, 15, 1.4), (3, 15.5, 1.1)): post(x, y, 0, h * .11, h, 'stem'); ball(x, y, h, h * .46, 'cap', .5)
    line([(-3.4, 9.8, .2), (-1.4, 10.6, .3)], .24, 'bark'); fars([(-22, 44, -4, 12, 10, 5), (4, 56, -4, 16, 11, 7), (26, 46, -4, 12, 11, 6)])
@scene
def coral():
    col(sand=(.42, .48, .42), shell=(.68, .72, .68), red=(.62, .12, .10), white=(.72, .68, .64), tile=(.14, .42, .40), weed=(.08, .30, .20), far2=(.07, .27, .34)); glow('pearl', (.8, 1, .95), 3); glow('win', (.4, 1, .85), 1.4); sky((.10, .42, .46), (.30, .74, .72), .75); lamp(0, 0, 9, (.6, 1, .95), 900); lamp(0, 11, 4, (.6, 1, .9), 350)
    ground('sand', .12, f=.9); [box(0, 11.4 + q * .5, q * .22, 9 - q * .3, .55, .24, 'shell') for q in range(5)]; box(0, 17, 1.1, 10, 4, 3.4, 'shell'); [post(x, 14.4, 1.1, .3, 3.4, 'red') for x in (-4.4, -1.8, 1.8, 4.4)]; box(0, 14.9, 1.1, 2.4, .1, 2.8, 'win'); roof(0, 16.6, 4.5, 13, 7, 1.8, 1, 1.0, .65); box(0, 17, 6, 6, 2.6, 1.6, 'shell'); roof(0, 17, 7.6, 9, 5, 2, 1, 1.0, .55)
    def cor(x, y, h, m):
        def br(p, d, L, r, k):
            q = p + d * L; line([p, q], [r, r * .75], m, 7)
            if k: [br(q, (d + V3((a, R.uniform(-.2, .2), .25))).normalized(), L * .74, r * .72, k - 1) for a in (-.65, .1, .7)]
            else: ball(*q, r * 1.0, m)
        br(V3((x, y, 0)), V3((0, 0, 1)), h * .36, h * .055, 3)
    [cor(*a) for a in ((-7.4, 9.4, 4.4, 'red'), (-10, 12.6, 6, 'white'), (7.6, 9.2, 4.2, 'white'), (10.2, 12.4, 6.2, 'red'))]; [(ball(x, y, .25, .85, 'shell', .35), ball(x, y + .55, .75, .85, 'shell', .9, 1, .3), ball(x, y - .1, .55, .24, 'pearl')) for x, y in ((-5.4, 8.6), (5.6, 8.4))]; [line([(x + .3 * math.sin(k * 1.3 + x), y, k * .75) for k in range(8)], .09, 'weed', 5) for x, y in [(R.choice((-1, 1)) * R.uniform(8, 13), R.uniform(7, 15)) for _ in range(26)]]; [ball(R.uniform(-8, 8), R.uniform(9, 15), R.uniform(1, 8), R.uniform(.04, .12), 'win') for _ in range(40)]; fars(FAR)
@scene
def styx():
    col(rock=(.10, .12, .14), water=((.015, .03, .04), .15), wood=(.17, .12, .08), bone=(.62, .62, .56), gravel=(.34, .35, .34), peb=(.48, .49, .47)); glow('gl', (.45, 1, .55), 4); glow('bf', (.25, .7, 1), 3); sky((.2, .25, .28), (.15, .2, .25), .4); lamp(0, 2, 6, (.75, .9, 1), 650); lamp(1.4, 11, 2.6, (.4, 1, .6), 160); lamp(-4, 16, 3, (.3, .7, 1), 300)
    cavern('rock', floor='gravel', tips=30); pebbles('peb'); quad((-12, 12.6, .22), (12, 12.6, .22), (12, 17.5, .22), (-12, 17.5, .22), 'water'); [boulder(-9.5 + k * .95, 11.7 + .35 * math.sin(k * 2.3), 0, R.uniform(.5, .85), M['peb'], 1, k) for k in range(21)]; [bare(x, y, h, 'bone', s) for x, y, h, s in ((-5.6, 17, 4.4, 1), (-2, 17.6, 3.6, -1), (4.4, 17.4, 4.6, -1), (7, 16.8, 3.6, 1))]
    V, F = [], []
    for j in range(13):
        t = j / 12 * 2 - 1; w = .8 * (1 - abs(t) ** 2.4) + .05
        for i in range(9): a = i / 8 * math.pi; V.append((.4 + t * 2.9, 14.0 + math.cos(a) * w, .25 + .7 * abs(t) ** 3 + .5 - math.sin(a) * .6))
    for j in range(12): F += [(j * 9 + i, j * 9 + i + 1, j * 9 + i + 10, j * 9 + i + 9) for i in range(8)]
    obj('boat', V, F, M['wood'], 1); line([(2.8, 14, .8), (2.9, 14, 2.9), (2.4, 14, 3.1)], .06, 'wood'); ball(2.4, 14, 2.7, .25, 'gl', 1.3); [flame(x, y, z, .16, 'bf') for x, y, z in ((-4.6, 13, 2.2), (-6.6, 10.4, 1.6), (5.6, 13.4, 2.8), (7.2, 10.2, 1.4), (-1.6, 15, 3.2), (3.4, 15.4, 1.9))]
@scene
def storm():
    col(rock=(.09, .11, .14), shelf=(.34, .32, .29), peb=(.24, .23, .22), sea=((.10, .20, .27), .3), foam=(.75, .82, .85), wood=(.20, .13, .09), cloud=(.13, .16, .21), far2=(.15, .19, .25)); glow('bolt', (.85, .92, 1), 9); sky((.36, .44, .52), (.09, .12, .18), .9)
    ground('shelf', .16, 9.8, f=.9); pebbles('peb', 260, 9, (.1, .5)); quad((-90, 9, -.5), (90, 9, -.5), (90, 120, -.5), (-90, 120, -.5), 'sea')
    for k, (y, h) in enumerate(((13, 1.7), (18, 2.4), (25, 3.2), (34, 4.0))):
        V, F = [], []; n = 90
        for i in range(n + 1): x = (i / n - .5) * 80; a = h * (.55 + .45 * math.sin(x * .35 + k * 2)) * (1 + .3 * fbm((x, y, 0), .4)); V += [(x, y + 2.6, -.5), (x, y, a), (x, y - .5, a * .86), (x, y - 1.6, -.5)]
        for i in range(n): b = i * 4; F += [(b, b + 4, b + 5, b + 1), (b + 1, b + 5, b + 6, b + 2), (b + 2, b + 6, b + 7, b + 3)]
        obj('wave', V, F, M['sea'], 1); obj('foam', V, [f for j, f in enumerate(F) if j % 3 == 1], M['foam'], 1)
    [boulder(x, y, -.1, r, M['rock'], 1, s) for x, y, r, s in ((-8.6, 9, 2.0, 2), (-6, 11, 1.2, 3), (8.8, 10.4, 1.6, 4), (11.5, 9, 2.6, 5), (5.4, 12, .9, 6))]; line([(-9, 42, 20), (-7.6, 42, 15), (-9.4, 42, 11), (-7.4, 42, 6), (-8.4, 42, 1)], [.24, .2, .18, .14, .06], 'bolt', 5); line([(-9.4, 42, 11), (-12, 42, 7.6), (-12.6, 42, 4.6)], [.12, .09, .03], 'bolt', 5)
    line([(7.0, 13, -.4), (9.4, 13, 1.6), (12.4, 13, 2.6)], [.4, 1.1, .7], 'wood', 9); line([(8.6, 13, 1), (6.9, 13, 6.2)], .12, 'wood')
@scene
def falls():
    col(rock=(.20, .27, .20), earth=(.22, .32, .13), stone=(.45, .45, .40), wood=(.36, .14, .08), maple=(.68, .16, .06), bark=(.15, .10, .07), water=((.20, .52, .46), .25), far2=(.38, .56, .54)); glow('fall', (.90, .97, 1), .9); sky((.84, .92, .90), (.48, .70, .82))
    ground('earth', .12, 13); lake('water', 12.6, -.25, 40); [boulder(-15 + k * 1.0, 12.0 + .4 * math.sin(k * 2.1), 0, R.uniform(.45, .8), M['stone'], 1, k) for k in range(31)]; [peak(f'c{s}', x, y, -1, r, h, M['rock'], 2, s, 80) for x, y, r, h, s in ((-15, 22, 5, 13, 3), (-8, 27, 5, 15, 4), (0, 30, 5, 14, 5), (8, 27, 5, 15.5, 6), (15, 22, 5, 13, 7))]
    [quad((x - w, y, -.2), (x + w, y, -.2), (x + w * .8, y + .6, h), (x - w * .8, y + .6, h), 'fall') for x, y, w, h in ((-4.2, 22.6, .8, 11.5), (3.6, 22.8, 1.1, 12.4), (-11.2, 19, .5, 9), (11.4, 19, .55, 9.4))]
    line([(-5 + k, 17, .4 + 1.5 * math.sin(k / 10 * math.pi)) for k in range(11)], .16, 'wood'); line([(-5 + k, 17, 1.2 + 1.5 * math.sin(k / 10 * math.pi)) for k in range(11)], .07, 'wood'); [post(-5 + k, 17, .4 + 1.5 * math.sin(k / 10 * math.pi), .05, .8, 'wood') for k in range(11)]
    tree(-9.4, 9.4, 6.4, 'bark', 'maple', lean=.15, n=13); tree(9.6, 9.2, 6.8, 'bark', 'maple', lean=-.15, n=13); [boulder(x, y, 0, r, M['rock'], 1, s) for x, y, r, s in ((-6.4, 9.8, .8, 3), (6.2, 10, .9, 4), (2.4, 11, .5, 5))]; col(grass2=(.36, .50, .18)); tuft('grass2', 9000, -14, 14, -5, 10, (.08, .3))
# ---------- 林園 ----------
@scene
def herb():
    col(earth=(.32, .26, .16), soil=(.20, .13, .08), leaf=(.12, .33, .13), wood=(.32, .21, .11), thatch=(.52, .40, .20), red=(.55, .10, .06), blue=(.20, .32, .68), rock=(.28, .33, .26), far2=(.42, .58, .52)); glow('g', (.5, 1, .55), 1.2); sky((.84, .92, .82), (.52, .74, .78))
    ground('earth', .06); tuft('leaf', 3500, -16, 16, 6, 20, (.08, .25), 0)
    for r in range(4):
        y, z = 9.8 + r * 2.0, r * .32; box(0, y, 0, 12 - r * .5, 1.5, .28 + z, 'soil', 1, .08)
        for c in range(17): x = -5.6 + c * .7 - 0 * r; m = ('leaf', 'g', 'red', 'blue')[(r + c // 3) % 4]; (cone(x, y, .28 + z, .06, .3, 'wood'), ball(x, y, .62 + z, .24, 'red', .35)) if m == 'red' else [cone(x + a, y, .26 + z, .12, .62, 'leaf' if a else m, .01, 5) for a in (-.12, 0, .12)]
    [post(-8.4 + k * .8, 8.6, 0, .05, .85, 'wood') for k in range(22) if abs(-8.4 + k * .8) > 3]; [box(s * 5.7, 8.6, .55, 5.2, .05, .07, 'wood') for s in (-1, 1)]; ring(-9.0, 12.6, 1.9, 1.8, .14, 'wood', (P2, 0, .3)); [line([(-9, 12.6, 1.9), (-9 + 1.8 * math.cos(a), 12.6, 1.9 + 1.8 * math.sin(a))], .06, 'wood', 5) for a in [k / 8 * math.tau for k in range(8)]]; pavilion(8.8, 13.4, .3, 1.5, 'wood', 'thatch'); [peak(f'h{s}', x, y, -4, r, h, M['rock'], 2, s, 70) for x, y, r, h, s in ((-16, 34, 11, 13, 3), (15, 36, 12, 13, 4))]; fars(FAR)
@scene
def greattree():
    col(earth=(.13, .22, .09), bark=(.26, .18, .11), red=(.62, .07, .05), stone=(.38, .38, .34), wood=(.24, .14, .08), rock=(.12, .20, .15), far2=(.30, .46, .40)); glow('l1', (.32, .72, .34), .55); glow('l2', (.92, .72, .22), .7); sky((.70, .84, .62), (.26, .48, .42)); lamp(0, 9, 7, (1, .9, .5), 500)
    ground('earth', .14); tuft('rock', 5000, -16, 16, 6, 24, (.1, .4), 3); line([(.5 * math.sin(k * .9), 15 + .3 * math.cos(k), k * 1.0) for k in range(9)], [2.5, 2.0, 1.75, 1.6, 1.5, 1.4, 1.2, .9, .5], 'bark', 22)
    for k in range(11): a = -math.pi + k / 10 * math.pi; c, s = math.cos(a), math.sin(a); line([(c * 1.6, 15 + s * 1.4, 1.5), (c * 3.4, 15 + s * 2.6, .5), (c * R.uniform(5, 7.4), 15 + s * 4.4, -.05)], [.75, .45, .12], 'bark', 10)
    for k in range(13): a = R.uniform(-1, 1); b = V3((a * 7.4, 15 + R.uniform(-2, 1), R.uniform(6.4, 9.6))); line([(0, 15, R.uniform(4.2, 6.6)), (a * 3.4, 15, b.z - .9), b], [.6, .4, .1], 'bark', 8); [ball(b.x + R.uniform(-1.4, 1.4), b.y + R.uniform(-1.4, .6), b.z + R.uniform(-.5, .9), R.uniform(.8, 1.6), R.choice(['l1', 'l1', 'l2']), .6) for _ in range(5)]
    [box(R.uniform(-6, 6), 12.6, 3.8 + R.random(), .1, .03, 1.5, 'red', 1, 0) for _ in range(24)]; box(0, 11.6, 0, 1.1, .8, .9, 'stone'); roof(0, 11.6, .9, 1.7, 1.4, .55, 1, .15, .5); [line([(x, y, 0), (x + .3, y, 11)], [.6, .35], 'rock', 9) for x, y in ((-12, 16), (-15, 21), (12.6, 17), (16, 22), (-9, 26), (9.6, 27), (4, 32), (-4, 33))]; fars([(-20, 50, -4, 14, 15, 5), (20, 52, -4, 14, 15, 6)])
@scene
def wildwood():
    col(earth=(.12, .11, .07), bark=(.055, .06, .055), leaf=(.05, .15, .08), fern=(.10, .26, .11), bone=(.58, .56, .46), far2=(.18, .28, .25), rock=(.12, .14, .13)); sky((.46, .60, .48), (.14, .24, .20), .8); lamp(0, 16, 9, (.7, 1, .75), 700)
    ground('earth', .2); tuft('fern', 6000, -16, 16, 7.5, 24, (.2, .8), 5); tuft('leaf', 3000, -9, 9, 8, 16, (.1, .3))
    for x, y, r in ((-8.4, 8.6, 1.1), (8.8, 9.0, 1.25), (-12, 11, 1.3), (12.6, 12, 1.3), (-6, 15, .9), (6.4, 16, .95), (-10, 20, 1.0), (10.6, 21, 1.1), (-3, 24, .8), (3.6, 27, .8), (0, 34, .8), (-7, 31, .8), (7.4, 33, .8)):
        t = R.uniform(-.6, .6); line([(x + t * (k / 6) ** 2, y, 12 * k / 6) for k in range(7)], [r * (1.25 - .1 * k) for k in range(7)], 'bark', 14); [line([(x + r * .5 * math.cos(a), y + r * .5 * math.sin(a), .8), (x + 2.2 * r * math.cos(a), y + 2 * r * math.sin(a), -.05)], [r * .45, r * .08], 'bark', 8) for a in (-2.6, -1.9, -1.1, -.4)]
    [line([(x, y, 9), (x + 1.2, y, 5.6), (x + 3.4, y, 8.4)], .1, 'bark', 6) for x, y in ((-7, 11), (2, 13), (4.4, 10.6), (-3, 17))]; [ball(x, 13, 9.4, 2.4, 'leaf', .5) for x in (-11, -8, -5, 5, 8, 11)]
    for s in (-1, 1): [line([(s * 6.2 + k * .35, 8.6, .1), (s * 6.0 + k * .35, 8.8, .9), (s * 6.5 + k * .35, 9.0, 1.4)], [.08, .07, .02], 'bone', 6) for k in range(4)]
    ball(5.2, 9.0, .3, .4, 'bone', .8); fars([(0, 60, -4, 30, 14, 5)])
@scene
def flowers():
    col(earth=(.32, .46, .20), p1=(.85, .42, .55), p2=(.88, .80, .84), p3=(.52, .36, .74), bark=(.20, .12, .09), petal=(.90, .52, .62), stone=(.80, .80, .76), tile=(.35, .50, .52), far2=(.60, .68, .78)); sky((.95, .88, .88), (.50, .70, .90))
    g = lambda x, y: max(0, y - 9) * .06 + max(0, y - 12) * .5 * (.5 + .5 * math.sin(x * .16 + y * .12)) * .35; ground('earth', .08, 60, lambda x, y, z: z + g(x, y))
    for m, seed in (('p1', 1), ('p2', 2), ('p3', 3), ('p1', 4)):
        V, F = [], []
        for _ in range(11000):
            x, y = R.uniform(-34, 34), 9 + R.random() ** 1.6 * 40
            if fbm((x * .5, y * .4, seed * 9), .5, 3) < .02: continue
            z, h, r = g(x, y), R.uniform(.25, .55), .10 + y * .006; k = len(V); V += [(x - r, y, z + h), (x + r, y, z + h), (x + r, y, z + h + r * 1.4), (x - r, y, z + h + r * 1.4)]; F.append((k, k + 1, k + 2, k + 3))
        obj('f', V, F, M[m], 1, False)
    [(line([(x, y, 0), (x + s * .5, y, 1.8), (x + s * 1.4, y, 3.4), (x + s * 2.4, y, 4.6)], [.42, .34, .24, .1], 'bark'), line([(x + s * .5, y, 1.8), (x - s * 1.2, y, 3.8), (x - s * 1.8, y, 5)], [.28, .18, .06], 'bark'), [ball(x + s * .4 + R.uniform(-2.8, 3.0), y + R.uniform(-1, 1), R.uniform(3.8, 6.4), R.uniform(.5, 1.0), 'petal', .7) for _ in range(20)]) for x, y, s in ((-9.4, 9.4, 1), (9.6, 9.8, -1), (-14, 16, 1), (15, 17, -1))]
    pavilion(3.6, 27, g(3.6, 27) + .3, 1.6, 'stone'); [ball(R.uniform(-8, 8), R.uniform(3, 12), R.uniform(.05, 6), .05, 'petal') for _ in range(70)]; fars(FAR)
# ---------- 城鎮 ----------
@scene
def market():
    col(stone=(.16, .19, .25), wall=(.24, .20, .18), wood=(.17, .10, .06), tile=(.07, .09, .14), a=(.34, .08, .06), b=(.12, .22, .28), c=(.42, .30, .12), d=(.4, .4, .36)); glow('la', (1, .30, .08), 2.6); glow('lb', (1, .62, .18), 2.6); glow('win', (1, .6, .22), 1.1); sky((.18, .24, .44), (.03, .05, .15), .8); lamp(0, 3, 6, (1, .7, .4), 700); [lamp(x, y, 4, (1, .5, .2), 300) for x, y in ((-5, 9), (5, 9), (0, 18))]
    ground('stone', .02); tiles('stone', 1.4, 26, 7.6, .09, .02)
    for s in (-1, 1):
        for k, y in enumerate((9, 14.6, 20.4, 26.4)): X = s * 10.4; house(X, y, 5.2, 4.6, 3.2, 'wall', 'tile', 0, P2, 1); [box(X - s * 2.35, y + q, 1.1, .08, 1.2, 1.6, 'win') for q in (-1.4, 1.4)]; [box(X - s * 1.75, y + q, 5.0, .08, .9, 1.0, 'win') for q in (-.9, .9)]
        for k, y in enumerate((9.2, 13.4, 17.6)): x = s * 6.0; box(x, y, 0, 1.7, 2.4, .95, 'wood'); [post(x + a * .8, y + b * 1.1, 0, .05, 2.5, 'wood') for a in (-1, 1) for b in (-1, 1)]; o = box(x - s * .25, y, 2.5, 2.4, 2.9, .1, 'abc'[k % 3]); o.rotation_euler.y = -s * .22; [ball(x - s * .3 + R.uniform(-.4, .4), y + q * .35, 1.1, .15, R.choice('acd')) for q in range(-3, 4)]
    for y, z in ((10.4, 5.4), (15.4, 5.8), (21, 6.2)):
        line([(-7.4 + k * 1.48, y, z - 1.0 * math.sin(k / 10 * math.pi)) for k in range(11)], .025, 'wood', 4); [ball(-7.4 + k * 1.48, y, z - .35 - 1.0 * math.sin(k / 10 * math.pi), .30, 'la' if k % 2 else 'lb', .9) for k in range(1, 10)]
    house(0, 36, 8, 4, 5, 'wall', 'tile', 0, 0, 1); box(0, 33.9, .5, 2.4, .1, 3, 'win')
@scene
def inn():
    col(wall=(.46, .33, .19), wood=(.25, .13, .06), stone=(.32, .19, .10), jar=(.34, .20, .12), red=(.50, .08, .05), cup=(.60, .60, .54)); glow('win', (1, .80, .48), 1.5); sky((.4, .35, .3), (.4, .35, .3), .45); lamp(0, 3, 7, (1, .85, .62), 850); lamp(0, 11, 5.6, (1, .8, .5), 380)
    room('wall', H=8.6); tiles('stone', 3.0, 15, 12, .03); box(0, 12.4, 0, 6.6, .9, 1.25, 'wood'); box(0, 12.4, 1.25, 7, 1.15, .12, 'wood'); box(0, 14.7, 0, 7.6, .5, 4.6, 'wood'); [ball(-3.2 + k * .8, 14.2, 1.7 + r * 1.05, .3, 'jar', 1.15) for k in range(9) for r in range(3)]; [post(-3.6 + k * .8, 14.2, 1.35 + r * 1.05, .06, .06, 'wood') for k in range(1) for r in range(3)]; [ball(-2.6 + k * .55, 12.3, 1.6, .22, 'jar', 1.2) for k in range(4)]; box(0, 13.6, 5.0, 19, 3.0, .24, 'wood'); [post(-9 + k * .9, 12.1, 5.2, .05, .95, 'wood') for k in range(21)]; box(0, 12.1, 6.1, 19, .12, .12, 'wood'); cols('wood', (-4.8, 4.8), (12.1,), .2, 5)
    for s in (-1, 1): [(box(s * 7.2, y, .85, 1.7, 1.7, .12, 'wood'), [post(s * 7.2 + a * .7, y + b * .7, 0, .07, .85, 'wood') for a in (-1, 1) for b in (-1, 1)], [box(s * 7.2, y + q, .45, 1.6, .35, .08, 'wood') for q in (-1.3, 1.3)], ball(s * 7.1, y, 1.05, .12, 'cup')) for y in (6.2, 10.0)]; [box(s * 9.35, y, 2.2, .12, 2.0, 2.4, 'win') for y in (5, 8.4, 11.6)]
    [box(6.0 + q * .38, 13.4, 0, .4, 1.6, .35 + q * .42, 'wood') for q in range(9)]; [ball(x, 12.0, 4.4, .24, 'red', 1.2) for x in (-3, 3)]
@scene
def auction():
    col(wall=(.20, .07, .05), wood=(.15, .07, .04), stone=(.17, .08, .05), gold=((.60, .36, .09), .4, .4), silk=(.55, .09, .07), silk2=(.60, .46, .22)); glow('la', (1, .62, .22), 3); sky((.3, .25, .2), (.3, .25, .2), .35); lamp(0, 3, 8, (1, .8, .5), 850); lamp(0, 11, 7, (1, .7, .35), 600)
    room('wall', 17, 10.4, 11.4); tiles('stone', 2.6, 17, 12, .03)
    for z in (3.5, 6.9):
        box(0, 16, z, 20.8, 2.0, .26, 'wood'); box(0, 15, z + 1.1, 20.8, .14, .14, 'gold'); [post(-10 + k * .7, 15, z + .2, .05, .95, 'wood') for k in range(29)]
        for s in (-1, 1): box(s * 9.3, 8, z, 2.2, 17, .26, 'wood'); box(s * 8.2, 8, z + 1.1, .14, 16, .14, 'gold'); [post(s * 8.2, .5 + k * .8, z + .2, .05, .95, 'wood') for k in range(19)]
    cols('wood', (-8.2, 8.2), (5, 10, 15), .24, 11.4); cols('wood', (-3.6, 3.6), (15,), .24, 11.4); disc(0, 12, .4, 3.6, .8, 'silk'); ring(0, 12, .8, 3.6, .1, 'gold'); box(0, 12, .8, 1.5, .9, 1.0, 'silk2'); [box(x, 14.8, 4.6, .9, .1, 6.4, 'silk') for x in (-6, -1.9, 1.9, 6)]
    [(ball(x, y, z, .42, 'la', .9), line([(x, y, z + .4), (x, y, 11)], .02, 'wood', 4)) for x, y, z in ((-5.6, 9, 7.0), (5.6, 9, 7.4), (-2.6, 12.5, 8.4), (2.6, 12.5, 7.8), (0, 10, 9), (-7, 13, 5.6), (7, 13, 5.8))]
@scene
def citygate():
    col(brick=(.33, .33, .33), stone=(.42, .39, .33), red=(.38, .05, .04), wood=(.24, .12, .07), tile=(.12, .15, .17), gold=(.60, .40, .10), dark=(.05, .05, .06), cloth=(.50, .12, .08), far2=(.55, .58, .62), earth=(.38, .32, .22)); sky((.90, .84, .74), (.54, .66, .78))
    ground('earth', .05); tiles('stone', 1.8, 16, 5.2, .09, .02); box(0, 19, 0, 62, 6, 6.6, 'brick', 1, .1); [box(-30 + k * 1.3, 16.2, 6.6, .75, .5, .75, 'brick') for k in range(47)]; box(0, 15.7, 0, 7.4, .5, 5.4, 'stone'); box(0, 15.35, 0, 4.2, .3, 3.0, 'dark'); disc(0, 15.35, 3.0, 2.1, .3, 'dark', (P2, 0, 0))
    [(box(s * 2.6, 14.5, 0, .22, 2.0, 4.4, 'red'), [ball(s * 2.45, 13.8 + a * .5, .8 + b * .7, .08, 'gold') for a in range(4) for b in range(5)]) for s in (-1, 1)]; box(0, 19, 6.6, 13, 4, 2.6, 'wood'); [post(-6 + k * 2, 16.9, 6.6, .18, 2.6, 'red') for k in range(7)]; roof(0, 19, 9.2, 17, 7.6, 1.7, 1, .9, .7); box(0, 19, 10.4, 9, 3, 1.7, 'wood'); roof(0, 19, 12, 13, 6, 2.2, 1, .9, .6)
    [house(x, 19, 4, 4, 2.4, 'wood', 'tile', 6.6) for x in (-22, 22)]; [flag(x, 13.4, 5.4, 'cloth', .9, 2.6) for x in (-6.4, 5.6)]; [(box(s * 8, 12.6, 0, 1.1, 1.5, .8, 'stone'), ball(s * 8, 12.8, 1.35, .62, 'stone', 1.1), ball(s * 7.9, 12.3, 2.15, .5, 'stone'), [post(s * 8 + a, 12.1, .8, .13, .9, 'stone') for a in (-.25, .25)]) for s in (-1, 1)]; fars(FAR)
@scene
def manor():
    col(wall=(.80, .78, .72), stone=(.44, .43, .39), wood=(.26, .12, .07), tile=(.13, .15, .17), rock=(.36, .38, .38), water=((.14, .32, .28), .2), pink=(.88, .50, .58), bark=(.14, .09, .07), leaf=(.12, .32, .14), far2=(.55, .66, .68)); glow('beyond', (.62, .80, .66), .8); sky((.88, .90, .86), (.54, .72, .84))
    ground('stone', .02); tiles('stone', 1.2, 14, 14, .08, .02); box(0, 14.4, 0, 30, .5, 4.0, 'wall'); box(0, 14.4, 4.0, 30.6, 1.1, .3, 'tile'); disc(0, 14.1, 2.0, 1.75, .12, 'beyond', (P2, 0, 0)); ring(0, 14.05, 2.0, 1.85, .2, 'stone', (P2, 0, 0)); [cone(x, 14.02, .4, r, h, 'leaf') for x, r, h in ((-1.0, .5, 1.6), (.9, .6, 2.0))]; box(0, 14.0, .28, .9, .1, .5, 'stone')
    [box(x, 14.1, 1.7, 1.3, .1, 1.3, 'tile') for x in (-5.4, 4.6)]; box(10.2, 10.4, 0, 4.2, 8, .3, 'wood'); [post(8.3, 6.8 + k * 1.9, .3, .13, 2.8, 'wood') for k in range(5)]; box(8.3, 10.6, 1.1, .1, 7.6, .1, 'wood'); roof(10.2, 10.6, 3.1, 9, 5.4, 1.3, 1, .4, .8, P2)
    o = disc(-7.4, 9.8, .08, 3.0, .1, 'water'); o.scale.y = 1.65; [boulder(-7.4 + 3.1 * math.cos(a), 9.8 + 1.8 * math.sin(a), 0, .4, M['rock'], 1, k) for k, a in enumerate([q / 14 * math.tau for q in range(14)])]; [ball(-7.4 + k * .8, 9.6 + .4 * k % 1, .18, .36, 'leaf', .12) for k in range(-2, 3)]; [peak(f'r{s}', x, y, -.2, r, h, M['rock'], 2, s, 60) for x, y, r, h, s in ((-9.6, 12, 1.0, 3.6, 3), (-8.0, 12.6, .7, 2.6, 4), (-11, 11, .8, 2.4, 5))]
    line([(-4.6, 12.8, 0), (-4.2, 12.8, 1.6), (-3.2, 12.6, 3.2), (-1.8, 12.4, 4.4)], [.22, .18, .12, .04], 'bark'); line([(-4.2, 12.8, 1.6), (-5.6, 12.8, 3.4), (-6, 12.8, 4.8)], [.15, .1, .03], 'bark'); [ball(R.uniform(-6.4, -1.4), 12.6, R.uniform(3.0, 5.4), R.uniform(.16, .4), 'pink') for _ in range(40)]; tree(5.4, 16.4, 8.4, 'bark', 'leaf', lean=.05, n=14); fars(FAR)
@scene
def immcity():
    col(stone=(.76, .78, .74), jade=(.34, .60, .50), tile=(.20, .48, .44), gold=((.66, .42, .10), .4, .3), cloud=(.96, .86, .68), far2=(.78, .76, .68), wood=(.45, .25, .12)); sky((1, .90, .70), (.48, .70, .88), 1.2)
    ground('cloud', .1, 60); tiles('stone', 2.0, 30, 6.4, .06); [(box(s * 6.9, 16, 0, .5, 22, .9, 'stone'), [post(s * 6.9, 7 + k * 2, .9, .16, .5, 'jade') for k in range(12)]) for s in (-1, 1)]
    def tower(x, y, w, n, z=0):
        for k in range(n): q = w * (1 - .13 * k); box(x, y, z, q, q, 2.1, 'stone'); [box(x + a * q * .3, y - q / 2 - .03, z + .4, q * .16, .06, 1.2, 'jade', 1, 0) for a in (-1, 0, 1)]; t = M['tile']; roof(x, y, z + 2.1, q + 1.5, q + 1.5, .9, 1, .5, .4); M['tile'] = t; z += 2.6
        cone(x, y, z, .16, 1.8, 'gold')
    [tower(*a) for a in ((-11, 13, 4.2, 3), (11.4, 14, 4.2, 4), (-15, 21, 5, 5), (16, 23, 5, 5), (-9, 28, 5, 6, 1), (9.6, 30, 5, 6, 1))]; [box(0, 34 + q * .7, q * .4, 16 - q * .4, .8, .42, 'stone') for q in range(9)]; house(0, 43, 15, 7, 5, 'stone', 'tile', 3.4, 0, 1); line([(-9 + k * 1.8, 25, 5 + 2.0 * math.sin(k / 10 * math.pi)) for k in range(11)], .3, 'stone')
    clouds('cloud', 24, -24, -8, 8, 20, -.6, .5, (1, 2)); clouds('cloud', 24, 8, 24, 8, 20, -.6, .5, (1, 2)); clouds('cloud', 30, -50, 50, 40, 60, 1, 8, (3, 6)); [(line([(x - 1.6, 50, z + .5), (x, 50, z), (x + 1.6, 50, z + .5)], [.1, .5, .1], 'wood'), box(x, 50, z + .3, .1, .1, 2, 'wood'), box(x + .5, 50, z + .9, 1.4, .1, 1.3, 'gold')) for x, z in ((-14, 17), (18, 19))]
# ---------- 山 ----------
@scene
def peak_():
    col(rock=(.24, .23, .23), rock2=(.42, .37, .31), cloud=(.96, .84, .70), stone=(.52, .48, .42), red=(.40, .10, .06), tile=(.13, .17, .20), iron=(.12, .11, .11), pine=(.05, .16, .10), dark=(.15, .22, .32), far2=(.36, .46, .60)); glow('sun', (1, .86, .55), 3); sky((1, .80, .54), (.36, .58, .84), 1.15)
    ground('rock2', .10, 11.2, f=.8); tiles('stone', 2.4, 10.6, 9, .1, .03); pebbles('rock', 160, 9.5); clouds('cloud', 80, -60, 60, 17, 70, -5.5, -3.2, (3, 6)); fars([(-12, 26, -9, 4, 15, 3), (4, 40, -9, 5, 17, 4), (19, 34, -9, 5, 18, 8)], 'dark'); fars([(-28, 60, -9, 7, 24, 5), (-6, 74, -9, 8, 24, 7), (26, 70, -9, 8, 26, 6)]); disc(-1, 110, 13, 5, .1, 'sun', (P2, 0, 0))
    [(post(-7.6 + k * 1.9, 10, 0, .15, 1.0, 'stone'), line([(-7.6 + k * 1.9, 10, .8), (-6.65 + k * 1.9, 10, .5), (-5.7 + k * 1.9, 10, .8)], .045, 'iron', 5)) for k in range(8)]; peak('crag', 11.4, 14, -5, 3.4, 8.2, M['rock'], 2, 5, 80); pavilion(11.0, 13.6, 3.2, 1.35, 'red'); boulder(-9.4, 9, 0, 1.7, M['rock'], 1, 3); boulder(8.4, 8.2, 0, 1.0, M['rock'], 1, 6); pine(-9.8, 9.8, .9, 5.6, .7, 1, 21); pine(-12.8, 12, 0, 6.4, .5, 1, 9)
@scene
def gorge():
    col(rock=(.22, .23, .23), rock2=(.36, .34, .30), wood=(.30, .18, .10), leaf=(.12, .28, .13), far2=(.55, .64, .68)); glow('fall', (.86, .95, 1), .9); sky((.90, .94, .92), (.62, .76, .84), 1.2)
    ground('rock2', .16, f=.8); [peak(f'w{s}', x, y, -1, r, h, M['rock'], 2, s, 90) for x, y, r, h, s in ((-12, 7, 5.4, 26, 3), (-10.6, 14, 5.0, 30, 4), (-9, 22, 5.2, 32, 5), (-7.6, 32, 5, 36, 6), (12, 7, 5.4, 27, 13), (10.8, 14, 5.0, 30, 14), (9.4, 22, 5.2, 33, 15), (8.4, 33, 5, 36, 16))]
    [box(6.7 - k * .16, 9.6 + k * 1.05, 2.6 + k * .10, 2.0, .9, .12, 'wood') for k in range(14)]; [line([(7.6 - k * .32, 9.6 + k * 2.1, 1.2), (5.9 - k * .32, 9.6 + k * 2.1, 2.7 + k * .2)], .1, 'wood', 6) for k in range(7)]; [post(5.8 - k * .32, 9.6 + k * 2.1, 2.7 + k * .2, .05, .9, 'wood') for k in range(7)]
    line([(-7 + k * 1.3, 19, 8.6 - 1.4 * math.sin(k / 10 * math.pi)) for k in range(11)], .09, 'wood', 5); line([(-7 + k * 1.3, 19, 9.5 - 1.3 * math.sin(k / 10 * math.pi)) for k in range(11)], .05, 'wood', 5); [box(-7 + k * .65, 19, 8.6 - 1.4 * math.sin(k / 20 * math.pi), .4, 1.0, .08, 'wood', 1, 0) for k in range(21)]
    tuft('leaf', 4500, -10, 10, 8, 20, (.2, .8), 3.6); [boulder(x, y, 0, r, M['rock'], 1, s) for x, y, r, s in ((-6.2, 8.8, 1.0, 3), (6.4, 8.4, .9, 4), (-3.8, 12, .6, 5), (3.4, 14, .8, 6))]; fars([(0, 70, -4, 9, 24, 7)])
# ---------- 魔域 ----------
@scene
def demonhall():
    col(wall=(.055, .045, .055), wood=(.04, .035, .04), stone=(.085, .07, .08), iron=((.10, .09, .10), .4, .6), bone=(.50, .45, .38), cloth=(.28, .03, .03)); glow('vf', (.62, .18, 1), 4); glow('rf', (1, .16, .05), 4); glow('crack', (.9, .08, .03), 1.2); sky((.2, .15, .2), (.2, .15, .2), .35); lamp(0, 3, 7.4, (.9, .75, .95), 800); [lamp(s * 4.4, 11, 3.2, (.8, .3, 1), 330) for s in (-1, 1)]; lamp(0, 12, 6, (1, .2, .1), 380)
    room('wall', H=10, beams=4); tiles('stone', 2.2, 15, 12, .07)
    for y in (4.5, 9.5, 14):
        for s in (-1, 1): post(s * 5.8, y, 0, .6, 10, 'wood', 1, 20); line([(s * 5.8 + .72 * math.cos(k * .7), y + .72 * math.sin(k * .7), k * .33) for k in range(30)], [.22 - .003 * k for k in range(30)], 'iron')
    z = dais(10.6, 10, 'stone', 5, .28); throne(13.6, z, 'iron', 1.35, 7); [line([(s * 1.7, 13.5, z + 1.6), (s * 2.6, 13.3, z + 2.8), (s * 2.3, 13.1, z + 4)], [.2, .14, .03], 'bone') for s in (-1, 1)]; [brazier(s * 4.2, 11.2, 2.1, 'iron', 'vf' if s < 0 else 'rf', .55) for s in (-1, 1)]; [brazier(s * 7.6, 8, 1.8, 'iron', 'rf' if s < 0 else 'vf', .45) for s in (-1, 1)]
    [box(x, 14.6, 3.2, 1.5, .08, 6, 'cloth') for x in (-7.6, -3.6, 3.6, 7.6)]; [line([(x, y, 10), (x * .9, y, 7.6), (x * .6, y, 10)], .07, 'iron', 6) for x, y in ((-6, 8), (6, 8), (-4, 12), (4, 12))]
@scene
def bloodaltar():
    col(stone=(.11, .09, .10), rock=(.09, .07, .08), iron=((.12, .10, .10), .5, .5), earth=(.12, .08, .08), cloud=(.24, .06, .06), far2=(.23, .08, .09)); glow('ln', (1, .10, .05), 2.4); glow('moon', (.85, .20, .12), 1.6); sky((.44, .12, .10), (.10, .03, .06), .9); lamp(0, 9, 4, (1, .25, .15), 500); lamp(0, -2, 9, (1, .8, .75), 700)
    ground('earth', .08); tiles('stone', 2.0, 10, 12, .12, .04)
    for q in range(6): w = 11 - q * 1.6; box(0, 15.5, q * .62, w, w * .8, .62, 'stone', 1, .04); box(0, 15.5 - w * .4 - .01, q * .62 + .5, w * .98, .05, .06, 'ln', 1, 0)
    [box(0, 10.2 + q * .36, q * .25, 2.2, .38, .27, 'stone') for q in range(13)]; box(0, 15.4, 3.7, 2.2, 1.2, .9, 'stone'); [box(a, 14.75, 3.85, .1, .06, .6, 'ln', 1, 0) for a in (-.6, 0, .6)]
    for k in range(8):
        s = -1 if k < 4 else 1; j = k % 4; x, y = s * (6.6 + j * .7), 10 + j * 3.4; line([(x, y, 0), (x + s * .9, y, 2.4), (x + s * .7, y, 4.6), (x - s * .9, y, 6.8)], [.62, .5, .32, .04], 'rock', 12)
    [line([(s * 6.4, 13.4, 5.6), (s * 3.6, 14.4, 3.9), (s * 1.2, 15, 4.4)], .07, 'iron', 6) for s in (-1, 1)]; o = disc(5.4, 80, 27, 7.4, .1, 'moon', (P2, 0, 0)); col(shade=(.16, .04, .06)); disc(8.6, 79, 28.4, 6.4, .1, 'shade', (P2, 0, 0)); fars([(-24, 50, -6, 10, 20, 5), (22, 54, -6, 10, 16, 6)])
@scene
def bonefield():
    col(earth=(.27, .28, .26), bone=(.64, .62, .53), bark=(.50, .49, .44), rock=(.22, .24, .23), far2=(.34, .41, .37)); glow('gf', (.35, 1, .50), 3); sky((.56, .64, .52), (.22, .29, .27), .9)
    ground('earth', .16, f=.7)
    for k in range(8): x = -11.6 + k * 1.25; h = 6.4 - abs(k - 3) * .5; [line([(x, 13.5, h + .4), (x + .2, 13.5 + s * 2.4, h * .86), (x + .3, 13.5 + s * 3.2, h * .45), (x + .1, 13.5 + s * 2.2, -.1)], [.26, .24, .19, .08], 'bone', 9) for s in (-1, 1)]
    line([(-13 + k, 13.5, 6.2 + .5 * math.sin(k * .35) - .02 * k * k) for k in range(12)], .34, 'bone', 9); ball(8.2, 12, 1.9, 2.1, 'bone', .9, 1.15, 1); ball(6.2, 11.2, 1.0, 1.1, 'bone', .7, 1.4); col(hole=(.03, .04, .03)); [ball(7.2 + a, 10.15, 2.1, .48, 'hole') for a in (-.2, 1.4)]; [line([(8.4 + s * .9, 12, 3.4), (8.4 + s * 2.4, 12, 4.8), (8.4 + s * 2.6, 12, 6.9)], [.42, .3, .04], 'bone') for s in (-1, 1)]; [cone(5.2 + k * .35, 10.4, .1, .1, .5, 'bone') for k in range(7)]
    [bare(x, y, h, 'bark', s) for x, y, h, s in ((-4.4, 18, 5.4, 1), (3.6, 20, 5.6, -1), (13, 15, 6, -1), (-15, 19, 6.4, 1))]; [flame(x, y, z, r, 'gf') for x, y, z, r in ((-6.4, 9.2, .7, .22), (4.6, 8.8, .6, .2), (-1.4, 14, 1.2, .24), (1.6, 16, 1.6, .22), (10.6, 9.4, .8, .24), (-9.6, 10.4, 1.4, .2))]; [boulder(x, y, 0, r, M['rock'], 1, s) for x, y, r, s in ((-7.6, 8.6, .7, 3), (6.8, 7.8, .5, 4))]; fars(FAR)
@scene
def demoncity():
    col(stone=(.10, .09, .11), wall=(.085, .075, .095), tile=(.045, .04, .055), iron=((.09, .08, .09), .5, .5), smoke=(.20, .09, .10), far2=(.17, .07, .09), earth=(.10, .08, .09)); glow('win', (1, .20, .06), 2.2); glow('moon', (.95, .72, .62), 1.4); sky((.46, .11, .10), (.11, .03, .06), .9); lamp(0, -2, 9, (1, .82, .8), 800); lamp(0, 14, 4, (1, .3, .15), 260)
    ground('earth', .04); tiles('stone', 1.7, 14, 13, .1, .03); [box(s * 14, 15.5, 0, 22, 2, 4.6, 'wall', 1, .08) for s in (-1, 1)]; [cone(-24 + k * 1.2, 15, 4.6, .16, 1.3, 'iron', 0, 6) for k in range(41) if abs(-24 + k * 1.2) > 3]
    [(box(s * 3.4, 15, 0, 1.6, 2.4, 6.0, 'wall', 1, .08), cone(s * 3.4, 15, 6, 1.0, 2.6, 'iron', 0, 4)) for s in (-1, 1)]; box(0, 15, 4.6, 6, 1.6, 1.0, 'wall')
    for x, y, w, n in ((-7.6, 20, 3.4, 5), (7.8, 21, 3.4, 6), (-13, 24, 4, 6), (13.6, 25, 4, 5), (0, 30, 6, 7), (-6, 34, 4, 8), (7, 36, 4, 8), (-20, 30, 4.4, 6), (20, 32, 4.4, 7)):
        z = 0
        for k in range(n): q = w * (1 - .10 * k); box(x + .10 * k * math.sin(x), y, z, q, q, 2.0, 'wall', 1, .02); [box(x + a * q * .28, y - q / 2 - .04, z + .7, q * .14, .06, .7, 'win', 1, 0) for a in (-1, 1)]; roof(x + .10 * k * math.sin(x), y, z + 2.0, q + 1.5, q + 1.5, .8, 1, 1.0, .35); z += 2.45
        cone(x, y, z, .3, 2.2, 'iron', 0, 6)
    line([(-7 + k * 1.4, 23, 8.4 + 1.0 * math.sin(k / 10 * math.pi)) for k in range(11)], .3, 'wall'); disc(0, 95, 40, 10, .1, 'moon', (P2, 0, 0)); [brazier(s * 6.2, 11.6, 1.5, 'iron', 'win', .5) for s in (-1, 1)]
# ---------- 荒原 ----------
@scene
def battlefield():
    col(earth=(.36, .27, .16), wood=(.21, .13, .08), steel=((.30, .30, .30), .5, .5), cloth=(.40, .09, .06), cloth2=(.22, .24, .26), smoke=(.40, .33, .26), far2=(.52, .42, .32), grass=(.42, .32, .14), rock=(.28, .23, .18)); sky((.94, .68, .36), (.52, .46, .44))
    ground('earth', .24, f=.45); tuft('grass', 3500, -16, 16, 5, 24, (.1, .4), 4)
    for _ in range(60):
        x, y = R.uniform(-15, 15), R.uniform(8.4, 26)
        if abs(x) < 4.6 and y < 11: continue
        t, h = R.uniform(-.35, .35), R.uniform(1.6, 3); line([(x, y, -.1), (x + t * h, y, h)], .05, 'wood', 6); cone(x + t * h, y, h - .1, .1, .5, 'steel', 0, 4)
    for x, y, s in ((-7.8, 9.6, 1), (8.2, 10.2, -1), (3.8, 18, 1)): ring(x, y, .9, .95, .10, 'wood', (P2, 0, .4 * s)); [line([(x, y, .9), (x + .95 * math.cos(a), y, .9 + .95 * math.sin(a))], .05, 'wood', 5) for a in [k / 8 * math.tau for k in range(8)]]; o = box(x + s * 1.4, y + .7, .5, 2.4, 1.4, .8, 'wood'); o.rotation_euler.y = .3 * s; line([(x + s * 2, y, .7), (x + s * 4, y - .4, .1)], .08, 'wood')
    [flag(x, y, h, m, 1.5, 1.9, 'wood', t) for x, y, h, m, t in ((-5.0, 12.5, 5.4, 'cloth', .12), (5.6, 13.5, 5.0, 'cloth2', -.14), (-10.6, 15, 5.8, 'cloth2', -.08), (11, 16, 6, 'cloth', .1), (0, 24, 5.6, 'cloth', .08))]; [boulder(x, y, 0, r, M['rock'], 1, s) for x, y, r, s in ((-9.8, 8.4, .8, 3), (10.4, 8.4, .7, 5))]; fars([(-24, 60, -7, 14, 16, 5), (4, 74, -8, 18, 17, 7), (28, 62, -7, 14, 16, 6)])
@scene
def desert():
    col(sand=(.60, .29, .13), rock=(.46, .20, .10), stone=(.56, .40, .26), far2=(.66, .40, .26)); glow('sun', (1, .93, .74), 2.4); sky((.97, .74, .46), (.62, .60, .60), 1.15)
    ground('sand', .10, 70, lambda x, y, z: z + max(0, y - 9) ** .8 * .34 * (.5 + .5 * math.sin(x * .13 + y * .17 + .6)) + .05 * math.sin(x * .6 + y * 3.2)); [peak(f'r{s}', x, y, -1, r, h, M['rock'], 2, s, 90) for x, y, r, h, s in ((-10.5, 14, 2.0, 7.4, 3), (-14.5, 19, 2.8, 10, 4), (12.4, 17, 2.4, 9, 6), (17, 24, 3.4, 13, 7))]
    [box(x, 14, -.4, 1.0, 1.0, h, 'stone', 1, .08) for x, h in ((-2.4, 5.2), (2.4, 4.4))]; box(-1.1, 14, 4.5, 3.6, .9, .8, 'stone', 1, .08); [box(x, y, -.2, a, b, c, 'stone', 1, .08, t) for x, y, a, b, c, t in ((3.8, 12.4, 1.6, .9, .9, .4), (-5, 12.6, 1.2, 1.2, 1.7, .2), (6.0, 14, .9, .9, 3.0, .1), (-6.8, 15.4, .9, .9, 3.6, 0), (5.4, 10.4, 1.3, .8, .5, -.5))]; [boulder(x, y, -.1, r, M['rock'], 1, s) for x, y, r, s in ((-8.4, 8.8, .9, 3), (8.6, 9.2, 1.1, 5))]; disc(6, 120, 30, 4.4, .1, 'sun', (P2, 0, 0)); fars([(-28, 70, -7, 12, 20, 5), (24, 76, -8, 13, 21, 6)])
@scene
def outpost():
    col(earth=(.33, .28, .20), wood=(.28, .17, .10), canvas=(.52, .46, .34), cloth=(.42, .08, .06), rock=(.27, .28, .27), iron=(.12, .12, .12), steel=((.36, .36, .36), .5, .5), far2=(.44, .50, .57)); glow('fire', (1, .42, .1), 4); sky((.80, .78, .76), (.42, .51, .62))
    ground('earth', .10); [cone(-17 + k * .52, 15.5, 0, .27, 3.6 + .25 * (k % 2), 'wood', .06, 7) for k in range(66) if abs(-17 + k * .52) > 2.2]; [box(s * 1.05, 15.3, 0, 1.95, .24, 3.5, 'wood') for s in (-1, 1)]; [box(0, 15.1, z, 4.2, .15, .22, 'iron') for z in (.8, 2.5)]; [post(s * 2.3, 15.3, 0, .26, 4.8, 'wood') for s in (-1, 1)]; box(0, 15.3, 4.5, 6, .4, .4, 'wood')
    for s in (-1, 1): x = s * 6.8; [line([(x + a * 1.2, 14.2 + b * 1.0, 0), (x + a * .9, 14.2 + b * .8, 6.4)], .13, 'wood', 7) for a in (-1, 1) for b in (-1, 1)]; box(x, 14.2, 5.6, 2.8, 2.4, .2, 'wood'); [box(x, 14.2 + b * 1.15, 5.8, 2.8, .1, .9, 'wood') for b in (-1, 1)]; q = M['tile']; M['tile'] = M['canvas']; roof(x, 14.2, 7.6, 3.6, 3.4, 1.2, 1, .1, .3); M['tile'] = q; [post(x + a, 14.2, 6.4, .08, 1.4, 'wood') for a in (-1.2, 1.2)]; flag(x + .4, 14.2, 11.0, 'cloth', 1.3, 1.2)
    for s in (-1, 1):
        for x, y, w in ((9.2, 9.4, 3.4), (13, 12, 4)): X = s * x; obj('tent', [(X - w / 2, y - 1.8, 0), (X + w / 2, y - 1.8, 0), (X, y - 1.8, 2.7), (X - w / 2, y + 2.2, 0), (X + w / 2, y + 2.2, 0), (X, y + 2.2, 2.7)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2)], M['canvas'], 1, False)
        box(s * 5.4, 10.6, 1.1, 2.0, .1, .1, 'wood'); [post(s * 5.4 + a, 10.6, 0, .06, 1.2, 'wood') for a in (-.9, .9)]; [(line([(s * 5.4 + a, 10.3, 0), (s * 5.4 + a, 10.8, 2.4)], .04, 'wood', 5), cone(s * 5.4 + a, 10.8, 2.3, .07, .4, 'steel', 0, 4)) for a in (-.6, -.2, .2, .6)]; brazier(s * 3.6, 12.4, 1.2, 'iron', 'fire', .5)
    [peak(f'h{s}', x, y, -4, r, h, M['rock'], 2, s, 80) for x, y, r, h, s in ((-18, 32, 9, 13, 3), (17, 34, 10, 14, 4))]; fars(FAR)
# ---------- 冰與虛空 ----------
@scene
def icehall():
    col(wall=(.36, .56, .72), wood=(.42, .62, .76), stone=(.52, .72, .82), ice=((.30, .58, .78), .2), white=(.80, .88, .92), silver=((.6, .65, .7), .3, .6)); glow('win', (.72, .92, 1), 1.3); glow('bf', (.35, .75, 1), 4); sky((.5, .6, .7), (.5, .6, .7), .6); lamp(0, 3, 7.4, (.85, .95, 1), 1000); lamp(0, 12, 6, (.6, .85, 1), 600)
    room('wall', H=9.4); tiles('stone', 2.2, 15, 12, .05); cols('ice', (-5.4, 5.4), (4.5, 9.5, 14), .55, 9.4, 'white'); cols('ice', (-8.8, 8.8), (7, 13), .45, 9.4, 'white'); z = dais(11, 9.4, 'ice', 4); throne(13.6, z, 'white', 1.1); [spire(a, 14.5, z + 3.2 + 2.2 * (1 - abs(a) / 2.6), .34, 'ice', a * .06) for a in (-2.2, -1.5, -.8, 0, .8, 1.5, 2.2)]
    [box(x, 14.9, 1.8, 1.7, .1, 5.4, 'win') for x in (-7.2, 7.2, -3.9, 3.9)]; [(post(s * x, y, 0, .1, 1.5, 'silver'), [cone(s * x + .25 * math.cos(a), y + .25 * math.sin(a), 1.4, .14, .5, 'white', 0, 6) for a in [k / 6 * math.tau for k in range(6)]], flame(s * x, y, 1.95, .17, 'bf')) for s in (-1, 1) for x, y in ((3.9, 11.4), (7.2, 9))]; [cone(R.uniform(-9, 9), R.uniform(5, 14), 9.4 - 1.4, .14, R.uniform(.8, 1.6), 'white', 0, 8, (math.pi, 0, 0)) for _ in range(26)]
@scene
def icecave():
    col(rock=((.26, .50, .66), .35), white=(.80, .88, .92), ice=((.42, .74, .90), .2), floor=(.60, .76, .84)); glow('beam', (.85, .97, 1), 1.4); glow('cr', (.35, .80, 1), .8); sky((.4, .5, .6), (.4, .5, .6), .5); lamp(0, 3, 6.4, (.85, .95, 1), 800); lamp(0, 14, 6.4, (.6, .9, 1), 700)
    cavern('rock', floor='floor', tips=60); [cone(R.uniform(-9, 9), R.uniform(8, 16), 8.6 - h, R.uniform(.2, .5), h, 'white', 0, 10, (math.pi, 0, 0)) for h in [R.uniform(1.4, 4) for _ in range(26)]]
    for s in (-1, 1): [spire(s * R.uniform(5.6, 9), R.uniform(8.6, 15), R.uniform(1, 4.4), R.uniform(.25, .6), R.choice(['ice', 'cr', 'white']), s * R.uniform(-.3, .3)) for _ in range(20)]
    [line([(-2 + k * .5, 15.4 + .3 * math.sin(k * 2), 8.6), (-2.1 + k * .52, 14.8, 4.5), (-2.4 + k * .6, 14.2, 0)], [.3, .34, .44], 'beam' if k % 2 else 'white', 8) for k in range(9)]; [boulder(x, y, 0, r, M['white'], 1, s) for x, y, r, s in ((-3.6, 13, .7, 3), (3.4, 13, .8, 4), (-7, 8.6, .8, 5), (7, 8.4, .9, 6))]
@scene
def voidbridge():
    col(stone=(.36, .37, .44), rock=(.22, .21, .30), wood=(.27, .17, .13), sail=(.45, .38, .36), n1=(.10, .30, .38), n2=(.28, .12, .40)); glow('star', (1, 1, 1), 5); glow('br', (.62, .86, 1), 1.5); glow('br2', (1, .72, .88), 1.4); sky((.10, .10, .26), (.02, .02, .08), 1.0); lamp(0, -2, 9, (.85, .88, 1), 1000); lamp(0, 14, 6, (.6, .8, 1), 500)
    ground('stone', .06, 9.8, f=.6, w=46); tiles('stone', 2.6, 9.4, 15, .12, .05)
    def isle(x, y, z, r, s): boulder(x, y, z - r * .5, r, M['rock'], 2, s); disc(x, y, z, r * .92, .22, 'stone', n=9)
    [isle(*a) for a in ((-9.6, 14, 1.4, 2.8, 2), (13.4, 30, 9.0, 3.4, 3), (-17, 26, 9, 3, 4), (-2, 48, 20, 3.4, 5))]; pavilion(13.4, 30, 9.3, 1.5, 'stone', 'rock')
    P = [V3((-8 + 20 * t, 14 + 15 * t, 1.6 + 6.4 * t + 4.6 * math.sin(t * math.pi))) for t in [k / 26 for k in range(27)]]; [line([p + V3((0, d, 0)) for p in P], .34, m, 8) for d, m in ((-.9, 'br'), (0, 'br2'), (.9, 'br'))]
    V, F = [], []
    for j in range(15):
        t = j / 14 * 2 - 1; w = 1.4 * (1 - abs(t) ** 2.6) + .06
        for i in range(9): a = i / 8 * math.pi; V.append((10.8 + t * 3.4, 14 + math.cos(a) * w, .2 + 1.5 * abs(t) ** 2.6 + .9 - math.sin(a) * 1.3 + t * .7))
    for j in range(14): F += [(j * 9 + i, j * 9 + i + 1, j * 9 + i + 10, j * 9 + i + 9) for i in range(8)]
    obj('ship', V, F, M['wood'], 1); line([(10.6, 14, 2), (10.0, 14, 5.2)], .12, 'wood'); box(10.8, 13.9, 3.0, 1.7, .06, 1.6, 'sail', 1, 0); [ball(R.uniform(-90, 90), 120, R.uniform(0, 80), R.uniform(.10, .32), 'star') for _ in range(240)]; [boulder(R.uniform(-14, 14), R.uniform(16, 30), R.uniform(-1, 10), R.uniform(.2, .6), M['rock'], 2, k) for k in range(18)]
    fars([(-34, 80, -10, 6, 20, 5)], 'rock')

# ---------- 第一批 14 景重製 ----------
def bamboo(x, y, h, m='bam', leaf='leaf'):
    q = R.uniform(-.1, .1); P = [V3((x + q * h * (k / 9) ** 2, y, h * k / 9)) for k in range(10)]; line(P, [.085 * (1 - .5 * k / 9) for k in range(10)], m, 7); V, F = [], []
    for k in range(4, 10):
        for _ in range(24): b = P[k] + V3((R.uniform(-.8, .8), R.uniform(-.5, .5), R.uniform(-.25, .35))); d = V3((R.uniform(-.45, .45), R.uniform(-.2, .2), R.uniform(-.4, -.05))); n = d.orthogonal().normalized() * .045; i = len(V); V += [tuple(b - n), tuple(b + n), tuple(b + d)]; F.append((i, i + 1, i + 2))
    obj('bl', V, F, M[leaf], 1, False)
def lion(x, y, s=1, m='stone'): box(x, y, 0, 1.2 * s, 1.6 * s, .8 * s, m); ball(x, y + .2 * s, 1.35 * s, .62 * s, m, 1.1); ball(x, y - .3 * s, 2.15 * s, .5 * s, m); [post(x + a * s, y - .5 * s, .8 * s, .13 * s, .9 * s, m) for a in (-.25, .25)]
@scene
def yard():
    col(earth=(.44, .33, .20), stone=(.42, .41, .37), wall=(.70, .64, .52), wood=(.25, .13, .07), red=(.45, .06, .04), tile=(.14, .17, .19), rock=(.24, .32, .30), far2=(.38, .52, .56), pine=(.06, .19, .09), straw=(.62, .46, .22), iron=(.14, .14, .15), grass=(.30, .38, .14)); glow('la', (1, .32, .10), 1.6); sky((.95, .86, .70), (.44, .64, .82), .8, 2.4)
    ground('earth', .05); tuft('grass', 2600, -16, 16, 6, 13, (.06, .22), 5); tiles('stone', 1.6, 13.5, 1.7, .1, .03); [box(1.0, 13.6 + q * .42, q * .22, 7.4 - q * .3, .5, .24, 'stone') for q in range(4)]
    box(1.0, 18, .8, 11, 4.4, 3.5, 'wall'); [post(-4.0 + k * 2.0, 15.4, .8, .2, 3.5, 'red') for k in range(6)]; [box(-3.0 + k * 2.0, 15.75, .8, 1.5, .1, 2.8, 'wood') for k in range(5)]; roof(1.0, 17.6, 4.3, 14.4, 7.6, 2.1, 1, .8, .66); [ball(x, 15.0, 3.6, .28, 'la', 1.15) for x in (-2, 4)]
    box(-12, 16.4, 0, 14, .4, 2.6, 'wall'); box(-12, 16.4, 2.6, 14.4, .9, .28, 'tile'); box(14, 16.4, 0, 14, .4, 2.6, 'wall'); box(14, 16.4, 2.6, 14.4, .9, .28, 'tile'); house(-9.2, 14.6, 2.8, 1.6, 2.9, 'wood', 'tile')
    for k in range(4):
        for j in range(3): post(7.0 + k * .95 + .2 * (j % 2), 9.6 + j * 1.2, 0, .15, 1.1 + .35 * ((k + j) % 3), 'wood')
    for x, y in ((-6.6, 10.4), (-8.4, 11.0)): post(x, y, 0, .10, 2.1, 'wood'); post(x, y, .7, .30, 1.1, 'straw'); ball(x, y, 2.05, .24, 'straw'); line([(x - .7, y, 1.5), (x + .7, y, 1.5)], .09, 'wood')
    box(-10.6, 9.6, .8, 2.0, .1, .1, 'wood'); box(-10.6, 9.6, 1.4, 2.0, .1, .1, 'wood'); [post(-10.6 + a, 9.6, 0, .07, 1.7, 'wood') for a in (-.95, .95)]; [line([(-11.3 + k * .35, 9.4, 0), (-11.3 + k * .35, 9.75, 2.3)], .04, 'iron', 5) for k in range(5)]; [boulder(x, 8.8, 0, .4, M['stone'], 1, k) for k, x in enumerate((-5.4, -6.3))]
    pine(10.6, 13.4, 0, 6.4, -.4, 1, 12); pine(-13, 13, 0, 6.8, .4, 1, 15); fars([(-15, 40, -4, 9, 15, 3), (14, 44, -4, 10, 17, 4)], 'rock'); fars(FAR)
@scene
def cliff():
    col(earth=(.36, .34, .20), rock=(.36, .27, .20), rock2=(.30, .33, .30), stone=(.50, .50, .46), pine=(.05, .19, .10), far2=(.38, .54, .62), dark=(.22, .34, .38), grass=(.38, .44, .17), cloud=(.92, .93, .90)); sky((.96, .90, .78), (.42, .64, .82), .8, 2.4)
    ground('earth', .12, 12.6, f=.8); tuft('grass', 7000, -15, 15, -3, 12, (.06, .28), 1.2); peak('L', -8.6, 14, -1, 2.6, 9.6, M['rock'], 2, 3, 90); peak('L2', -12.4, 12, -1, 2.4, 6.4, M['rock2'], 2, 4, 90); peak('R', 9.0, 14, -1, 3.0, 11.6, M['rock'], 2, 6, 90)
    pine(-10.2, 9.4, 0, 7.0, .5, 1, 21); pine(10.8, 8.8, .2, 3.8, -.6, 1, 9); boulder(-9.0, 8.6, 0, 1.4, M['rock2'], 1, 3); boulder(9.8, 8.4, 0, 1.1, M['rock2'], 1, 6)
    box(5.4, 11.4, 0, 1.9, 1.0, .4, 'stone'); box(5.4, 11.4, .4, 1.3, .4, 3.0, 'stone'); box(5.4, 11.4, 3.4, 1.6, .55, .35, 'stone'); [ball(-3.4 + .5 * k, 11.2, .1, .26, 'rock2', .6) for k in range(3)]
    clouds('cloud', 60, -60, 60, 18, 70, -6, -3.6, (3, 6)); fars([(-3.6, 34, -9, 3.6, 17, 3), (3.4, 40, -9, 4, 20, 4), (17, 42, -9, 5, 19, 8)], 'dark'); fars([(-26, 60, -9, 7, 25, 5), (0, 78, -9, 8, 24, 7), (26, 66, -9, 8, 28, 6)])
@scene
def hall():
    col(stone=(.62, .62, .58), wall=(.60, .30, .20), wood=(.28, .11, .07), red=(.52, .06, .04), tile=(.10, .20, .24), gold=((.62, .38, .09), .4, .4), rock=(.20, .32, .32), far2=(.36, .54, .60), pine=(.05, .19, .10)); sky((.95, .90, .78), (.36, .60, .82), .85, 2.0)
    ground('stone', .02); tiles('stone', 1.9, 13, 13, .07, .01); [box(0, 11.0 + q * .5, q * .22, 11 - q * .1, .55, .24, 'stone') for q in range(9)]; box(0, 21, 0, 22, 11, 2.0, 'stone'); Z = 2.0; [post(k * 2.3, 17, Z, .26, 3.6, 'red') for k in range(-3, 4)]; box(0, 20.4, Z, 14.4, 5.4, 3.6, 'wood'); [box(k * 2.3, 17.6, Z, 1.6, .1, 3.0, 'wall') for k in (-2.5, -1.5, -.5, .5, 1.5, 2.5)]
    roof(0, 19.8, Z + 3.6, 19, 9.6, 1.9, 1, 1.1, .7); box(0, 20.2, Z + 5.2, 9.4, 4, 1.9, 'red'); roof(0, 20.2, Z + 7.0, 13.4, 7.4, 2.4, 1, 1.1, .6)
    for s in (-1, 1): post(s * 7.4, 12, 0, .32, 6.2, 'stone'); box(s * 7.4, 12, 5.2, 2.0, .16, .5, 'stone'); ball(s * 7.4, 12, 6.5, .34, 'stone'); lion(s * 6.8, 9.8, 1.0); post(s * 4.6, 10.6, 0, .5, .9, 'gold'); post(s * 4.6, 10.6, .9, .72, .28, 'gold'); pine(s * 11.4, 10.6, 0, 6.6, -s * .5, 1, 11 + s)
    fars([(-18, 42, -4, 9, 20, 3), (18, 44, -4, 9, 22, 4)], 'rock'); fars(FAR)
@scene
def town():
    col(stone=(.46, .42, .35), wall=(.66, .56, .42), wood=(.30, .16, .08), tile=(.15, .19, .21), red=(.55, .07, .05), a=(.62, .16, .08), b=(.16, .36, .42), c=(.66, .46, .16), fruit=(.80, .36, .08), far2=(.42, .56, .62), leaf=(.16, .36, .14), bark=(.2, .12, .07)); glow('la', (1, .30, .10), 1.4); sky((.97, .88, .70), (.40, .64, .86), .8, 2.4)
    ground('stone', .02); tiles('stone', 1.4, 28, 7.6, .08, .02)
    for s in (-1, 1):
        for k, y in enumerate((9.6, 15.4, 21.4, 27.4)): X = s * 10.4; house(X, y, 5.4, 4.6, 3.1, 'wall', 'tile', 0, P2, k != 1); [post(X - s * 2.6, y + q, 0, .11, 3.1, 'red') for q in (-2, 0, 2)]; box(X - s * 2.35, y, .2, .08, 4.0, 2.3, 'wood'); [ball(X - s * 2.9, y + q, 2.5, .24, 'la', 1.1) for q in (-1.4, 1.4)]; box(X - s * 3.0, y + 2.3, 1.4, .06, .7, 1.5, 'abc'[k % 3], 1, 0)
    for s, y, m in ((-1, 9.4, 'a'), (1, 11.6, 'b'), (-1, 15.6, 'c'), (1, 17.6, 'a')): x = s * 6.0; box(x, y, 0, 1.6, 2.2, .9, 'wood'); [post(x + a * .75, y + b, 0, .05, 2.4, 'wood') for a in (-1, 1) for b in (-1, 1)]; o = box(x - s * .2, y, 2.4, 2.2, 2.7, .1, m); o.rotation_euler.y = -s * .2; [ball(x - s * .3 + R.uniform(-.4, .4), y + q * .3, 1.05, .16, R.choice(['fruit', 'c', 'leaf'])) for q in range(-3, 4)]
    [post(x, y, 0, .34, .8, 'wood') for x, y in ((7.6, 8.6), (8.3, 9.0), (-7.7, 12.4))]; box(0, 36, 0, 9, 3, 4.4, 'wall'); roof(0, 36, 4.4, 11.6, 5, 1.6, 1, .6, .6); box(0, 36, 5.4, 5.5, 2.2, 1.8, 'red'); roof(0, 36, 7.2, 8, 4, 1.9, 1, .6, .55); box(0, 34.4, 0, 2.6, .1, 2.9, 'wood'); tree(-13.6, 30, 11, 'bark', 'leaf'); fars(FAR)
@scene
def grove():
    col(earth=(.30, .30, .15), soil=(.24, .16, .09), bam=(.30, .46, .16), leaf=(.16, .40, .14), wood=(.30, .19, .10), thatch=(.58, .45, .22), wall=(.58, .48, .34), rock=(.26, .32, .26), red=(.60, .14, .08), blue=(.28, .36, .66), far2=(.38, .56, .50), grass=(.28, .42, .16)); glow('g', (.55, 1, .5), .8); sky((.90, .95, .80), (.46, .72, .74), .8, 2.6)
    ground('earth', .09); tuft('grass', 9000, -15, 15, -3, 16, (.06, .26), 1.0)
    for _ in range(46): s = R.choice((-1, 1)); bamboo(s * R.uniform(6.6, 15), R.uniform(9, 20), R.uniform(7.5, 11))
    for r in range(3):
        y = 12.4 + r * 1.6; box(-1.6, y, 0, 7.6 - r * .4, 1.0, .28 + r * .16, 'soil')
        for c in range(12): x = -5.2 + c * .64; m = ('leaf', 'g', 'red', 'blue')[(r * 2 + c // 3) % 4]; [cone(x + a, y, .26 + r * .16, .13, .6, 'leaf' if a else m, .01, 5) for a in (-.13, 0, .13)]
    box(5.2, 15.4, 0, 4.6, 3.2, 2.4, 'wall'); q = M['tile']; M['tile'] = M['thatch']; roof(5.2, 15.4, 2.4, 6.8, 5.6, 2.0, 1, .2, .6); M['tile'] = q; box(4.6, 13.75, 0, 1.1, .1, 1.8, 'wood'); box(6.4, 13.75, .9, 1.0, .1, .9, 'wood'); [post(-6.6 + k * .55, 11.3, 0, .06, .95, 'wood') for k in range(25)]; [box(0, 11.3, z, 13.4, .05, .08, 'wood') for z in (.35, .75)]; [boulder(x, y, 0, r, M['rock'], 1, s) for x, y, r, s in ((-7.4, 8.8, .8, 3), (8.4, 9, 1.1, 5), (9.6, 10.6, .7, 6))]; fars([(-14, 40, -4, 8, 18, 3), (3, 48, -4, 9, 22, 4), (18, 42, -4, 9, 19, 5)])
@scene
def cave():
    col(rock=(.26, .21, .17), stone=(.36, .33, .28), iron=((.30, .17, .08), .4, .6), moss=(.14, .26, .16)); glow('fire', (1, .50, .12), 4); glow('cy', (.25, .75, .85), 1.0); sky((.25, .28, .32), (.25, .28, .32), .35); lamp(0, 3, 6, (1, .86, .66), 720); lamp(0, 12, 3.2, (1, .55, .2), 420); lamp(-7, 13, 3, (.3, .8, .9), 200)
    cavern('rock', tips=46); [box(0, 12.2 + q * .5, q * .28, 6.4 - q * .8, 3.0, .3, 'stone') for q in range(3)]; post(0, 13.8, .84, .55, .7, 'iron'); post(0, 13.8, 1.5, 1.0, .45, 'iron'); [flame(a, 13.8, 2.3 + .2 * (a == 0), .36, 'fire') for a in (-.4, 0, .4)]; [brazier(x, y, 1.5, 'stone', 'fire', .4) for x, y in ((-4.4, 12), (4.4, 12))]
    [cone(R.choice((-1, 1)) * R.uniform(5.4, 8.4), R.uniform(8.8, 13), 0, h * .28, h, 'rock', .02, 12) for h in [R.uniform(.5, 2.2) for _ in range(16)]]; [spire(-R.uniform(6.4, 8), R.uniform(11, 14), R.uniform(.6, 1.8), .2, 'cy', .2) for _ in range(7)]; [boulder(x, y, 0, r, M['rock'], 1, s) for x, y, r, s in ((-6.8, 8.8, .9, 3), (7.2, 9, 1.1, 4))]
@scene
def steppe():
    col(earth=(.52, .42, .17), grass=(.72, .54, .16), grass2=(.44, .46, .16), felt=(.80, .76, .66), red=(.60, .09, .05), wood=(.32, .19, .10), rock=(.32, .32, .30), far2=(.42, .54, .62), dark=(.34, .42, .30), cloud=(.96, .96, .94), pine=(.06, .20, .09)); sky((.96, .90, .74), (.26, .54, .84), .75, 3.4)
    ground('earth', .2, f=.3); tuft('grass', 13000, -17, 17, -4, 24, (.10, .42), .8); tuft('grass2', 5000, -17, 17, -4, 20, (.08, .3), .8)
    for x, y, s in ((-8.6, 12, 1.3), (-3.6, 17.5, 1.15), (7.8, 13, 1.35)): post(x, y, 0, 2.0 * s, 1.55 * s, 'felt'); ball(x, y, 1.45 * s, 2.12 * s, 'felt', .5); post(x, y, 2.4 * s, .42 * s, .22, 'red'); box(x + .1, y - 2.0 * s, 0, .95 * s, .22, 1.35 * s, 'red'); [ring(x, y, q * s, 2.03 * s, .05, 'wood') for q in (.5, 1.1)]
    [flag(x, y, 5.6, 'red', 1.5, 1.2) for x, y in ((-5.6, 10), (4.4, 11), (11.4, 11))]; [post(-12 + k * 1.3, 20, 0, .1, 1.5 + .3 * (k % 2), 'wood') for k in range(20)]; [boulder(x, y, 0, r, M['rock'], 1, s) for x, y, r, s in ((-6.8, 8.8, .8, 3), (8.8, 9, 1.2, 6))]; pine(12.4, 10.4, 0, 5.4, -.5, 1, 9)
    fars([(-26, 60, -8, 18, 17, 5), (4, 72, -8, 22, 18, 7), (32, 62, -8, 18, 18, 6)]); fars([(-16, 38, -6, 14, 9, 3), (18, 40, -6, 15, 9, 4)], 'dark')
@scene
def water():
    col(earth=(.36, .34, .18), water=((.24, .46, .50), .2), wood=(.36, .23, .13), reed=(.40, .46, .18), plume=(.78, .66, .44), rock=(.26, .31, .30), stone=(.44, .43, .38), far2=(.40, .56, .62), dark=(.24, .38, .36), pine=(.06, .20, .10), grass=(.34, .44, .17)); sky((.97, .88, .72), (.42, .66, .82), .8, 2.8)
    ground('earth', .09, 11.4); tuft('grass', 9000, -15, 15, -4, 11, (.06, .3), 1.2); lake('water', 11.0, -.3, 130); [boulder(-15 + k * 1.05, 10.9 + .3 * math.sin(k * 2.1), 0, R.uniform(.25, .5), M['stone'], 1, k) for k in range(29) if not 15 < k < 19]
    [box(3.2, 10.2 + k * .62, .28, 2.4, .56, .1, 'wood') for k in range(17)]; [post(3.2 + s * 1.25, 10.6 + k * 2.2, -1, .11, 2.0, 'wood') for k in range(5) for s in (-1, 1)]; post(5.2, 10.8, 0, .08, 2.6, 'wood'); box(5.2, 10.7, 1.7, 1.2, .08, .6, 'wood')
    V, F = [], []
    for j in range(13):
        t = j / 12 * 2 - 1; w = 1.0 * (1 - abs(t) ** 2.4) + .05
        for i in range(9): a = i / 8 * math.pi; V.append((-2.8 + t * 3.0, 14 + math.cos(a) * w, -.2 + .7 * abs(t) ** 3 + .55 - math.sin(a) * .7))
    for j in range(12): F += [(j * 9 + i, j * 9 + i + 1, j * 9 + i + 10, j * 9 + i + 9) for i in range(8)]
    obj('boat', V, F, M['wood'], 1)
    for s in (-1, 1):
        for m, z0 in (('reed', 0), ('plume', 1)):
            V, F = [], []
            for _ in range(300 if m == 'reed' else 70):
                x, y, h, a = s * R.uniform(7.2, 15), R.uniform(9.6, 14), R.uniform(1.6, 3.0), R.uniform(-.7, .7); n = len(V)
                if m == 'reed': V += [(x - .04, y, -.3), (x + .04, y, -.3), (x + a, y, h)]; F.append((n, n + 1, n + 2))
                else: V += [(x - .08, y, h), (x + .08, y, h), (x + a * .3, y, h + .7)]; F.append((n, n + 1, n + 2))
            obj('reed', V, F, M[m], 1, False)
    pine(-10.8, 10, .2, 7.0, .6, 1, 21); boulder(-9, 9, 0, 1.3, M['rock'], 1, 4); boulder(9.2, 8.8, 0, 1.0, M['rock'], 1, 8); fars([(-18, 46, -3, 5, 15, 5), (12, 52, -3, 6, 17, 6)], 'dark'); fars([(-5, 70, -4, 8, 19, 8), (28, 66, -4, 9, 22, 7)])
@scene
def sea():
    col(sand=(.86, .62, .32), sea=((.12, .50, .54), .2), foam=(.92, .95, .94), rock=(.27, .28, .27), wood=(.34, .19, .10), red=(.55, .09, .06), sail=(.80, .66, .42), far2=(.36, .56, .64), dark=(.22, .42, .38), tile=(.14, .22, .25), cloud=(.97, .97, .95), palm=(.14, .36, .16)); sky((.96, .92, .78), (.22, .54, .82), .7, 4.0)
    ground('sand', .10, 11.6, f=.6); lake('sea', 11.2, -.18, 140); [line([(-30 + k * 2.0, y + .5 * math.sin(k * 1.1 + y), z) for k in range(31)], .09, 'foam', 5) for y, z in ((11.4, 0), (12.8, -.05), (15, -.05))]; [boulder(x, y, -.1, r, M['rock'], 1, s) for x, y, r, s in ((-9.4, 10, 1.8, 3), (-7.0, 10.8, .9, 4), (9.0, 9.8, 1.6, 5), (11.8, 11, 2.4, 6), (6.6, 11.6, .7, 7))]
    peak('isle', -7.6, 18, -2, 3.0, 4.6, M['rock'], 2, 5, 80); pavilion(-7.6, 17.6, 2.7, 1.5, 'red')
    V, F = [], []
    for j in range(15):
        t = j / 14 * 2 - 1; w = 1.5 * (1 - abs(t) ** 2.6) + .06
        for i in range(9): a = i / 8 * math.pi; V.append((6.4 + t * 4.8, 22 + math.cos(a) * w, -.5 + 1.4 * abs(t) ** 2.6 + 1.0 - math.sin(a) * 1.3))
    for j in range(14): F += [(j * 9 + i, j * 9 + i + 1, j * 9 + i + 10, j * 9 + i + 9) for i in range(8)]
    obj('ship', V, F, M['wood'], 1)
    for x, h, w in ((5.0, 7.4, 3.2), (8.6, 6.0, 2.6)): post(x, 22, 0, .12, h, 'wood'); [box(x + .1, 21.9, 1.5 + k * (h - 1.8) / 7, w * (1 - .05 * k), .06, (h - 1.8) / 7 - .08, 'sail', 1, 0) for k in range(7)]
    [boulder(x, 7.8 + .3 * k, 0, .22, M['rock'], 1, k) for k, x in enumerate((-5.6, -5.0, 5.8))]; fars([(-20, 50, -3, 6, 15, 5), (16, 60, -3, 6, 19, 6), (30, 56, -3, 7, 17, 9)], 'dark'); fars([(-4, 80, -4, 9, 17, 8)])
@scene
def altar():
    col(stone=(.42, .44, .40), rock=(.24, .32, .28), moss=(.26, .40, .16), iron=((.24, .16, .09), .4, .5), far2=(.36, .50, .54), earth=(.26, .33, .17), pine=(.05, .18, .10)); glow('gd', (1, .66, .20), 2.2); glow('fire', (1, .48, .12), 4); sky((.90, .82, .66), (.32, .50, .62), .8, 1.8); lamp(0, 13, 3, (1, .7, .3), 420)
    ground('earth', .07); tuft('moss', 6000, -15, 15, 4, 16, (.05, .2), 4); tiles('stone', 1.7, 10, 4.4, .12, .04); [disc(0, 14, h / 2, r, h, 'stone') for r, h in ((7.6, .3), (6.4, .65), (5.0, 1.0))]; [ring(0, 14, 1.02, r, .06, 'gd') for r in (1.6, 3.0, 4.4)]; [box(0, 8.5 - k * .32 + 0, 0, 0.01, .01, .01, 'stone') for k in range(1)]; [box(0, 6.9 + k * .4, 0, 4.4, .42, .16 + k * .2, 'stone') for k in range(5)]
    for k in range(8): a = k / 8 * math.tau + .39; x, y = math.cos(a) * 6.8, 14 + math.sin(a) * 5.6; h = 5.4 if k % 2 else 4.2; post(x, y, .4, .42, h, 'stone'); box(x, y, h + .4, 1.1, 1.1, .28, 'stone'); box(x, y, .3, 1.1, 1.1, .4, 'stone'); ring(x, y, h * .7, .45, .05, 'gd')
    [brazier(s * 9.2, 11.4, 1.3, 'iron', 'fire', .6) for s in (-1, 1)]; peak('L', -13, 24, -4, 4, 15, M['rock'], 2, 3, 80); peak('R', 13, 25, -4, 4.4, 17, M['rock'], 2, 4, 80); [boulder(x, y, 0, r, M['rock'], 1, s) for x, y, r, s in ((-9.4, 8.8, .8, 3), (9.6, 8.8, .9, 5))]; fars(FAR)
@scene
def ice():
    col(snow=(.80, .87, .92), ice=((.34, .62, .82), .2), ice2=((.55, .78, .90), .25), stone=(.46, .54, .60), bark=(.24, .24, .27), tile=(.36, .46, .54), far2=(.50, .68, .82), dark=(.36, .56, .72)); glow('au', (.40, 1, .80), .8); glow('au2', (.60, .55, 1), .7); sky((.72, .84, .92), (.16, .34, .60), 1.1)
    ground('snow', .16, f=.4); tiles('ice2', 3.0, 8.6, 6, .1, .02)
    for s in (-1, 1): [spire(s * R.uniform(6.4, 13), R.uniform(9.6, 18), R.uniform(2.4, 8), R.uniform(.5, 1.2), R.choice(['ice', 'ice2']), -s * R.uniform(-.05, .14)) for _ in range(12)]; [spire(s * R.uniform(5.8, 10), R.uniform(8.8, 12), R.uniform(.5, 1.6), R.uniform(.16, .36), 'ice2', s * .1) for _ in range(10)]
    paifang(15, 'stone', 'tile', 3.8, 5.6); [cone(x, 14.7, z, .10, .7, 'snow', 0, 6, (math.pi, 0, 0)) for x, z in [(R.uniform(-6, 6), R.uniform(2.6, 3.9)) for _ in range(20)]]; bare(-8.6, 9.4, 5.6, 'bark', 1); bare(8.8, 9.8, 5.0, 'bark', -1); [quad((-60 + k * 14, 140, 34 + 4 * math.sin(k * 1.3)), (-46 + k * 14, 140, 34 + 4 * math.sin((k + 1) * 1.3)), (-46 + k * 14, 140, 56 + 5 * math.sin((k + 1) * 1.3)), (-60 + k * 14, 140, 56 + 5 * math.sin(k * 1.3)), 'au' if k % 2 else 'au2') for k in range(0)]
    fars([(-18, 40, -5, 8, 19, 3), (17, 42, -5, 8, 21, 4)], 'dark'); fars(FAR)
@scene
def volcano():
    col(earth=(.16, .13, .12), basalt=(.13, .12, .13), rock=(.22, .16, .14), dark=(.17, .12, .12), far2=(.30, .17, .13)); glow('lava', (1, .28, .03), 3.4); sky((.86, .38, .14), (.20, .10, .10), 1.0); lamp(0, -2, 9, (1, .8, .65), 700); lamp(0, 13, 2, (1, .35, .08), 700)
    ground('earth', .18, f=.6)
    for s in (-1, 1): [post(x, y, -.2, .46, max(.5, (abs(x) - 5.2) * R.uniform(.55, 1.0)), 'basalt') for x, y in [(s * R.uniform(6.4, 13), R.uniform(9.2, 18)) for _ in range(46)]]
    for xs in ([(-1, 34), (.8, 26), (-1.2, 20), (1.8, 15.4), (5.0, 12.4), (11, 10.4)], [(-1, 34), (-3, 24), (-4, 18), (-7, 13.4), (-12, 11)]):
        V, F = [], []
        for k, (x, y) in enumerate(xs): w = .5 + .34 * k / 2; V += [(x - w, y, .30), (x + w, y - .4, .30)]
        obj('lava', V, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(len(xs) - 1)], M['lava'], 1)
    bpy.ops.mesh.primitive_cone_add(vertices=90, radius1=28, radius2=3.6, depth=22, location=(-1, 64, 6)); o = bpy.context.object
    for v in o.data.vertices: v.co.x += 1.6 * fbm(v.co, .12, 4); v.co.z += 1.2 * fbm(v.co, .2, 3)
    o.data.materials.append(M['rock']); disc(-1, 63.5, 17.2, 3.4, .3, 'lava'); line([(-1, 58, 15.4), (.4, 52, 10.4), (-1.4, 46, 5.4), (0, 40, 1)], [.35, .5, .7, .9], 'lava'); [boulder(x, y, 0, r, M['rock'], 1, s) for x, y, r, s in ((-7.0, 8.8, 1.0, 3), (7.8, 8.8, 1.2, 6))]; bare(9.6, 9.6, 4.6, 'basalt', -1); fars([(-30, 54, -8, 11, 17, 5), (30, 52, -8, 11, 18, 6)], 'dark')
@scene
def demon():
    col(earth=(.15, .10, .10), rock=(.12, .10, .12), stone=(.17, .14, .15), iron=(.10, .09, .10), red=(.55, .05, .04), bone=(.62, .56, .48), tile=(.07, .06, .08), wood=(.16, .10, .08), far2=(.30, .08, .09), dark=(.18, .06, .08)); glow('rf', (1, .18, .06), 3); sky((.66, .16, .12), (.16, .03, .06), 1.0); lamp(0, -2, 9, (1, .82, .78), 800); lamp(0, 13, 3, (1, .25, .12), 420)
    ground('earth', .14, f=.6); tiles('stone', 1.9, 10, 4.6, .16, .05)
    for s in (-1, 1): [spire(s * R.uniform(7, 14), R.uniform(10, 20), R.uniform(4, 10.5), R.uniform(.7, 1.5), 'rock', -s * R.uniform(.05, .24), 9) for _ in range(9)]
    [box(s * 2.9, 15, 0, 1.0, 1.0, 5.6, 'iron') for s in (-1, 1)]; [box(s * 2.9, 15, 0, 1.5, 1.5, .7, 'stone') for s in (-1, 1)]; box(0, 15, 5.6, 8.4, 1.0, .6, 'iron'); box(0, 15, 4.3, 6.2, .5, .4, 'iron'); roof(0, 15, 6.2, 9.0, 3.0, 1.5, 1, 1.2, .5); [line([(s * 4.0, 15, 6.4), (s * 5.0, 15, 7.0), (s * 5.4, 15, 8.6)], [.36, .24, .03], 'iron') for s in (-1, 1)]; [box(0, 12.6 + q * .5, q * .26, 7.4 - q * .8, .55, .28, 'stone') for q in range(4)]
    [flag(x, y, 5.6, 'red', 1.0, 2.8) for x, y in ((-6.0, 11), (5.2, 11.4))]; bare(-8.6, 9.2, 5.6, 'bone', 1); bare(8.8, 9.6, 5.2, 'bone', -1); [brazier(s * 4.4, 12.4, 1.5, 'iron', 'rf', .5) for s in (-1, 1)]; [boulder(x, y, 0, r, M['rock'], 1, s) for x, y, r, s in ((-6.6, 8.8, .8, 3), (6.8, 8.8, .8, 8))]; fars([(-18, 42, -8, 7, 25, 5), (18, 44, -8, 7, 27, 6)], 'dark'); fars([(0, 62, -8, 10, 24, 7)])
@scene
def void():
    col(stone=(.44, .42, .50), rock=(.24, .22, .34), wall=(.52, .48, .52), jade=(.34, .55, .55)); glow('star', (1, 1, 1), 5); glow('gate', (.55, .60, 1), 1.6); glow('rune', (.70, .75, 1), 2.4); sky((.16, .12, .34), (.03, .03, .11), 1.0); lamp(0, -2, 9, (.88, .86, 1), 1000); lamp(0, 13, 4, (.6, .6, 1), 600)
    ground('stone', .06, 10.6, f=.5, w=46); tiles('stone', 2.4, 10, 14, .14, .06)
    def isle(x, y, z, r, s): boulder(x, y, z - r * .5, r, M['rock'], 2, s); disc(x, y, z, r * .92, .22, 'stone', n=9)
    [isle(*a) for a in ((-10.4, 16, 3.4, 2.4, 2), (11, 17, 4.6, 2.8, 3), (-8, 30, 10, 2.6, 4), (9.6, 34, 12.6, 3.0, 5), (-19, 28, 8, 3.0, 6), (20, 30, 7, 3.2, 7))]; [box(x, y, 0, .9, .9, h, 'wall') for x, y, h in ((-7.4, 11, 3.4), (-8.8, 11.8, 1.6), (7.6, 11.2, 4.2), (9, 11.8, 1.4))]; [box(-10.4 + a, 16, 3.5, .5, .5, h, 'wall') for a, h in ((-.8, 2.2), (.7, 1.3))]; box(11, 17, 4.7, 1.3, .7, 2.6, 'wall')
    [box(0, 11.8 + q * .5, q * .24, 7.4 - q * .8, 2.0, .26, 'stone') for q in range(4)]; ring(0, 14, 4.2, 3.2, .42, 'stone', (P2, 0, 0)); disc(0, 14.1, 4.2, 2.9, .1, 'gate', (P2, 0, 0)); [box(3.2 * math.cos(a), 13.5, 4.1 + 3.2 * math.sin(a), .22, .1, .22, 'rune') for a in [k / 12 * math.tau for k in range(12)]]; [ball(R.uniform(-90, 90), 120, R.uniform(0, 80), R.uniform(.10, .34), 'star') for _ in range(260)]; [boulder(R.uniform(-14, 14), R.uniform(16, 30), R.uniform(1, 11), R.uniform(.2, .55), M['rock'], 2, k) for k in range(16)]

def shoot(name):
    """與 kit.finish 相同的鏡位；彩色天空與燈，不輸出深度。"""
    s = bpy.context.scene; cam = bpy.data.cameras.new('cam'); C = bpy.data.objects.new('cam', cam); s.collection.objects.link(C); s.camera = C; cam.lens = 22; cam.shift_y = -.10; C.location = (0, -9.4, 2.05); C.rotation_euler = (math.radians(93.5), 0, 0); cam.clip_end = 400
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; nt = wd.node_tree; bg = nt.nodes['Background']; bg.inputs['Strength'].default_value = SKY['s']; tc, sep, ramp = (nt.nodes.new(f'ShaderNode{k}') for k in ('TexCoord', 'SeparateXYZ', 'ValToRGB')); nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], ramp.inputs[0]); nt.links.new(ramp.outputs[0], bg.inputs['Color']); e = ramp.color_ramp.elements; e[0].color = (*SKY['lo'], 1); e[1].position = .5; e[1].color = (*SKY['hi'], 1)
    for x, y, z, c, p, r in SKY['lamps']: l = bpy.data.lights.new('l', 'POINT'); l.energy = p; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = (x, y, z); s.collection.objects.link(o)
    if SKY['sun']: l = bpy.data.lights.new('sun', 'SUN'); l.energy = SKY['sun']; l.color = (1, .82, .56); l.angle = 1.3; o = bpy.data.objects.new('sun', l); o.rotation_euler = (math.radians(38), math.radians(-16), 0); s.collection.objects.link(o)
    r = s.render; r.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 12; s.cycles.use_denoising = True; s.cycles.max_bounces = 3; r.resolution_x, r.resolution_y = 704, 440; s.view_settings.view_transform = 'Standard'; r.image_settings.file_format = 'PNG'; r.filepath = os.path.join(os.path.abspath(OUT), name + '.png'); t = time.time(); bpy.ops.render.render(write_still=True); return time.time() - t
S['peak'] = S.pop('peak_')
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in ONLY or S:
        t = time.time(); R.seed(n); UNIT.clear(); begin(77); S[n](); q = shoot(n); print(f'草圖 {n} 共 {time.time() - t:.0f} 秒（算圖 {q:.0f}）', flush=True)
