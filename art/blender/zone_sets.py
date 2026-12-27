"""通用地貌草模：town 街市、grove 竹林藥園、cave 洞窟、steppe 荒原、water 渡口、altar 陣台。
用法：python zone_sets.py <名稱> <輸出資料夾> [寬] [高] [取樣數]
"""
import sys
NAME = sys.argv.pop(1)
from kit import *
R = random.Random(NAME)

def plain(m, amp=.05, y0=-8.2, y1=18, w=40, edge=None, f=.5):
    V, F = [], []; nx, ny = 240, 120
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = (i / nx - .5) * w, y0 + j / ny * (y1 - y0); z = amp * fbm((x, y, 0), f, 4) + amp * .3 * ridge((x, y, 3), 2.1, 4)
            V.append((x, y, edge(x, y, z) if edge else z))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    return obj('ground', V, F, M[m], 1)
def tufts(n, x0, x1, y0, y1, h=(.08, .26), skip=.05):
    V, F = [], []
    for _ in range(n):
        x, y = R.uniform(x0, x1), R.uniform(y0, y1)
        if fbm((x, y, 4), .6, 3) < skip: continue
        q, a, k = R.uniform(*h), R.uniform(-.1, .1), len(V); V += [(x - .012, y, .02), (x + .012, y, .02), (x + a, y + .03, q)]; F.append((k, k + 1, k + 2))
    obj('tufts', V, F, M['grass'], 1, False)
def lamp(x, y, z, layer=2, r=.3): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z)); o = bpy.context.object; o.data.materials.append(M['lamp']); o.pass_index = layer; bpy.ops.object.shade_smooth()

def town():
    plain('stone', .03)
    for r in range(15):
        for c in range(-3, 4): box(c * 1.5 + (r % 2) * .75, -6.5 + r * 1.2, 0, 1.42, 1.12, .05, 'stone', 1, .03, R.uniform(-.02, .02))
    for s in (-1, 1):
        for k, (y, w, h, two) in enumerate(((3.5, 5.0, 2.9, 0), (9.2, 5.4, 3.2, 1), (15.2, 5.6, 3.0, 0), (21, 5.6, 3.4, 1))):
            X = s * (9.2 + .3 * k); box(X, y, 0, 4.4, w, h, 'wall', 2, .02); F = X - s * 2.25
            for q in (-1.7, 0, 1.7): post(F - s * .55, y + q, 0, .11, h, 'red', 2)
            box(F, y, .1, .12, w * .8, h * .72, 'wood', 2, .02); box(F - s * .6, y, h * .95, .3, w, .25, 'wood', 2, .02); roof(X, y, h, w + 1.4, 7.0, 1.5, 2, .4, .8, math.pi / 2)
            if two: box(X, y, h + .8, 3.0, w * .7, 1.9, 'wood', 2); roof(X, y, h + 2.6, w * .7 + 1.4, 5.2, 1.5, 2, .5, .7, math.pi / 2)
            lamp(F - s * .95, y - 1.5, h - .5); lamp(F - s * .95, y + 1.5, h - .5)
            box(F - s * 1.35, y + .1, h * .42, .05, .75, 1.35, 'lamp' if k % 2 else 'wall', 2, .01)        # 空白招旗
    box(-5.0, 2.2, .0, 1.9, 1.0, .8, 'wood', 1); box(-5.0, 2.2, 2.0, 2.4, 1.6, .08, 'wall', 1); [post(-5.0 + a, 2.2 + b, 0, .05, 2.0, 'wood', 1) for a in (-1, 1) for b in (-.6, .6)]
    for k in range(5): bpy.ops.mesh.primitive_uv_sphere_add(radius=.17, location=(-5.7 + k * .35, 2.0, .95)); o = bpy.context.object; o.data.materials.append(M['earth']); o.pass_index = 1
    for x, y in ((5.4, 1.2), (6.0, 1.7), (5.9, .7)): post(x, y, 0, .33, .75, 'wood', 1)
    box(0, 27, 0, 9, 3, 4.2, 'wall', 2); roof(0, 27, 4.2, 11.5, 5, 1.6, 2, .6, .6); box(0, 27, 5.2, 5.5, 2.2, 1.7, 'wood', 2); roof(0, 27, 6.8, 8, 4, 1.9, 2, .6, .55); box(0, 25.4, 0, 2.6, .1, 2.9, 'wood', 2)
    for a in [(-14, 60, -6, 9, 24, 5), (12, 64, -6, 10, 28, 6)]: peak(f'far{a[5]}', *a[:5], M['far2'], 3, a[5], 90)

def bamboo(x, y, h, layer):
    lean = R.uniform(-.12, .12); pts = [Vector((x + lean * h * (k / 9) ** 2, y, h * k / 9)) for k in range(10)]; tube(pts, [.075 * (1 - .5 * k / 9) for k in range(10)], M['grass'], layer, 8)
    V, F = [], []
    for k in range(4, 10):
        for _ in range(26):
            b = pts[k] + Vector((R.uniform(-.7, .7), R.uniform(-.5, .5), R.uniform(-.25, .35))); d = Vector((R.uniform(-.4, .4), R.uniform(-.2, .2), R.uniform(-.38, -.05))); n = d.orthogonal().normalized() * .035; q = len(V); V += [tuple(b - n), tuple(b + n), tuple(b + d)]; F.append((q, q + 1, q + 2))
    obj('leaf', V, F, M['pine'], layer, False)
def grove():
    plain('earth', .10); tufts(9000, -14, 14, -6, 9)
    for _ in range(26): s = R.choice((-1, 1)); bamboo(s * R.uniform(5.6, 13), R.uniform(3.0, 13), R.uniform(6.5, 10), 1 if R.random() < .3 else 2)
    for r in range(3):
        box(0, 4.6 + r * 1.9, 0, 8.4 - r * .6, 1.0, .22, 'earth', 1, .1)
        for c in range(9):
            x = -3.6 + c * .9; bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=.24, location=(x, 4.6 + r * 1.9, .38)); o = bpy.context.object; o.scale.z = .8; o.data.materials.append(M['pine' if (r + c) % 3 else 'lamp']); o.pass_index = 1
    box(3.4, 13.6, 0, 4.2, 3, 2.2, 'wood', 2); roof(3.4, 13.6, 2.2, 6.2, 5, 1.8, 2, .2, .7); box(3.4, 12.0, 0, 1.1, .1, 1.7, 'wall', 2)
    for k in range(13): post(-6 + k * .95, 10.6, 0, .05, .9, 'wood', 1)
    box(-.3, 10.6, .62, 12, .05, .07, 'wood', 1, .01)
    boulder(-5.4, 1.8, -.1, .8, M['rock'], 1, 3); boulder(6.4, 1.6, -.1, 1.0, M['rock'], 1, 5)
    for a in [(-16, 40, -6, 9, 24, 5), (0, 52, -6, 9, 26, 7), (18, 46, -6, 10, 24, 6)]: peak(f'far{a[5]}', *a[:5], M['far2'], 3, a[5], 90)

def cave():
    plain('rock2', .13, f=.8)
    for a in [(-11, 3, -1, 4.6, 11), (-9, 9, -1, 4.2, 12), (-6, 15, -1, 4, 13), (11, 3, -1, 4.6, 14), (9.4, 9, -1, 4.2, 15), (7, 15, -1, 4, 16), (0, 21, -2, 7.5, 17)]: peak(f'w{a[4]}', a[0], a[1], a[2], a[3], 15, M['rock'], 2, a[4], 100)
    for k in range(38):
        x, y = R.uniform(-10, 10), R.uniform(3, 16); h, r = R.uniform(.8, 3.0), R.uniform(.12, .42); bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=r, radius2=.01, depth=h, location=(x, y, 8.3 - h / 2 - .06 * abs(x)), rotation=(math.pi, 0, R.uniform(0, 3))); o = bpy.context.object; o.data.materials.append(M['rock']); o.pass_index = 2; bpy.ops.object.shade_smooth()
    V = [(-16, -2, 8.6), (16, -2, 8.6), (16, 22, 7.8), (-16, 22, 7.8)]; obj('ceil', V, [(0, 1, 2, 3)], M['rock'], 2)
    for k in range(14): x, y = R.choice((-1, 1)) * R.uniform(4.8, 9), R.uniform(2, 12); h = R.uniform(.4, 1.6); bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=h * .28, radius2=.03, depth=h, location=(x, y, h / 2 - .05)); o = bpy.context.object; o.data.materials.append(M['rock']); o.pass_index = 1; bpy.ops.object.shade_smooth()
    for q in range(3): box(0, 11 + q * .5, q * .3, 6 - q * .8, 3.4 - q * .7, .32, 'stone', 1, .04)
    post(0, 12.4, .95, .75, .9, 'iron', 1, 28); post(0, 12.4, 1.85, .95, .35, 'iron', 1, 28)
    for x in (-3.6, 3.6, -6.2, 6.2): post(x, 9.5, 0, .10, 1.5, 'stone', 1); lamp(x, 9.5, 1.72, 1, .2)

def steppe():
    plain('earth', .28, f=.28); tufts(12000, -15, 15, -6, 14, (.12, .5), .0)
    for x, y, s in ((-7.8, 9, 1.2), (-4.0, 13.5, 1.0), (7.6, 11, 1.25)):
        bpy.ops.mesh.primitive_cone_add(vertices=28, radius1=2.2 * s, radius2=.35, depth=2.6 * s, location=(x, y, 1.3 * s)); o = bpy.context.object; o.data.materials.append(M['wall']); o.pass_index = 2; bpy.ops.object.shade_smooth(); box(x + .1, y - 2.0 * s, 0, .8 * s, .3, 1.3 * s, 'wood', 2)
    for x, y in ((-5.6, 6.8), (4.6, 7.6), (10.2, 7.2)): post(x, y, 0, .07, 5.2, 'wood', 1); box(x + .75, y, 3.6, 1.4, .05, 1.3, 'lamp', 1, .01)
    for k in range(17): post(-9 + k * 1.15, 16.5, 0, .1, 1.6 + .3 * (k % 2), 'wood', 2)
    boulder(-6.6, 1.5, -.15, .75, M['rock'], 1, 3); boulder(7.6, 2.2, -.2, 1.2, M['rock'], 1, 6); pine(10.6, 5.5, 0, 4.0, -.5, 1, 9)
    for a in [(-26, 60, -8, 16, 17, 5), (2, 72, -8, 20, 19, 7), (30, 62, -8, 16, 18, 6)]: peak(f'far{a[5]}', *a[:5], M['far2'], 3, a[5], 90)

def water():
    plain('earth', .10, edge=lambda x, y, z: z - max(0, y - 4.6 - .8 * math.sin(x * .5)) * .5); obj('sea', [(-60, 3, -.55), (60, 3, -.55), (60, 90, -.55), (-60, 90, -.55)], [(0, 1, 2, 3)], M['far1'], 2); tufts(5000, -14, 14, -6, 4.8)
    for k in range(17): box(2.6, 3.4 + k * .62, .12, 2.5, .56, .09, 'wood', 1, .02, R.uniform(-.02, .02))
    for k in range(6):
        for s in (-1.3, 1.3): post(2.6 + s, 3.6 + k * 2.0, -1.2, .11, 2.1 + .3 * (k % 2), 'wood', 1)
    V, F = [], []
    for j in range(13):
        t = j / 12 * 2 - 1; w = .95 * (1 - abs(t) ** 2.4) + .05
        for i in range(9): a = i / 8 * math.pi; V.append((-3.4 + t * 2.7, 9.4 + math.cos(a) * w, -.35 + .55 * abs(t) ** 3 + .5 - math.sin(a) * .62))
    for j in range(12):
        for i in range(8): q = j * 9 + i; F.append((q, q + 1, q + 10, q + 9))
    obj('boat', V, F, M['wood'], 1).modifiers.new('s', 'SOLIDIFY').thickness = .07
    for k in range(7): a = k / 6 * math.pi; tube([Vector((-4.3 + d, 9.4 + math.cos(a) * .85, .15 + math.sin(a) * 1.25)) for d in (0, .85, 1.7)], [.04] * 3, M['wood'], 1, 6)
    for s in (-1, 1):
        for k in range(60): x, y = s * R.uniform(6.5, 13), R.uniform(3.2, 8); post(x, y, -.5, .022, R.uniform(1.6, 3.0), 'grass', 1, 5)
    boulder(-7.6, 3.4, -.3, 1.2, M['rock'], 1, 4); boulder(8.4, 2.6, -.3, .9, M['rock'], 1, 8); pine(-9.4, 4.6, .3, 5.6, .6, 1, 21)
    for a in [(-20, 48, -3, 5, 15, 5), (-6, 66, -4, 8, 19, 8), (13, 54, -3, 6, 17, 6), (27, 60, -4, 8, 20, 7)]: peak(f'isle{a[5]}', *a[:5], M['far2'], 3, a[5], 90)

def altar():
    plain('stone', .05)
    for r, h in ((7.6, .22), (6.3, .44), (5.0, .66)): bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=80, location=(0, 11.5, h / 2)); o = bpy.context.object; o.data.materials.append(M['stone']); o.pass_index = 1; b = o.modifiers.new('b', 'BEVEL'); b.width = .05; b.segments = 2
    for r in (1.5, 2.8, 4.2): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.055, major_segments=80, location=(0, 11.5, .67)); o = bpy.context.object; o.data.materials.append(M['far1']); o.pass_index = 1
    for k in range(8): a = k / 8 * math.tau + .39; x, y = math.cos(a) * 5.7, 11.5 + math.sin(a) * 5.7; post(x, y, .4, .34, 4.6 if k % 2 else 3.6, 'stone', 1, 20); box(x, y, 4.9 if k % 2 else 3.9, .95, .95, .22, 'stone', 1); box(x, y, .4, .95, .95, .3, 'stone', 1)
    for k in range(4): box(0, 3.5 - k * .36, 0, 4.4, .38, .6 - k * .15, 'stone', 1)
    for x in (-10.5, 10.5): box(x, 9, 0, 1.6, 1.6, 1.0, 'stone', 1); post(x, 9, 1.0, .5, 1.2, 'iron', 1, 24); lamp(x, 9, 2.5, 1, .38)
    for r in range(8): box(0, -6.0 + r * 1.15, 0, 3.4, 1.05, .05, 'stone', 1, .03)
    for a in [(-13, 26, -8, 4, 20, 3), (13, 28, -8, 4.4, 22, 4)]: peak(f'mid{a[5]}', *a[:5], M['far1'], 2, a[5])
    for a in [(-26, 56, -10, 10, 27, 5), (0, 66, -10, 10, 30, 7), (26, 58, -10, 11, 28, 6)]: peak(f'far{a[5]}', *a[:5], M['far2'], 3, a[5], 90)

begin(77); globals()[NAME](); finish()
