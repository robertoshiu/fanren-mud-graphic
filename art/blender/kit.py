"""場景草模共用元件：材質、岩石、樹、屋頂、攝影機與輸出。各場景先呼叫 begin()，擺好物件後呼叫 finish()。"""
import math, os, random, sys, time
import bpy
from mathutils import Vector, noise

def begin(seed):
    random.seed(seed); bpy.ops.wm.read_factory_settings(use_empty=True); M.clear()
    for k, v in PALETTE.items(): M[k] = mat(k, *v)
M = {}
PALETTE = {'rock': ((.20, .17, .14),), 'rock2': ((.26, .21, .17),), 'far1': ((.34, .33, .36),), 'far2': ((.50, .46, .47),), 'pine': ((.05, .11, .07),), 'bark': ((.13, .08, .05),), 'stone': ((.36, .34, .31), .8),
           'grass': ((.17, .19, .09),), 'earth': ((.33, .26, .18),), 'wood': ((.20, .11, .06), .7), 'red': ((.30, .07, .045), .7), 'wall': ((.62, .58, .50),), 'tile': ((.09, .11, .12), .6), 'iron': ((.10, .10, .11), .5, .8), 'lamp': ((.65, .16, .07), .8)}

def mat(name, col, rough=0.9, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m
def obj(name, verts, faces, m, layer, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); o.pass_index = layer
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def fbm(p, s, o=5): return noise.fractal(Vector(p) * s, 1.0, 2.1, o)
def ridge(p, s, o=5): return noise.ridged_multi_fractal(Vector(p) * s, 0.9, 2.1, o, 1.0, 2.0)

def peak(name, x, y, z, r, h, m, layer, seed, n=110):
    """直立山峰：半徑隨高度收窄，加上垂直裂隙。"""
    V, F = [], []
    rows = 90
    for j in range(rows + 1):
        t = j / rows
        for i in range(n):
            a = i / n * math.tau
            lean = .16 * r * math.sin(seed * 2.7) * t * t                                   # 石柱微微傾斜
            step = .10 * math.sin(t * 17 + seed + 1.5 * math.sin(a + seed)) * (t < .93)      # 一層層岩階
            base = r * (1 - .52 * t ** 1.3) * max(0, 1 - t ** 9) ** .5 * (1 + .22 * math.sin(a * 2 + seed) + .12 * math.sin(a * 3 + seed * 2) + step) + .02
            c = (math.cos(a) * 1.6 + seed * 7.3, math.sin(a) * 1.6, t * 1.1)
            crack = ridge((c[0] * 1.5, c[1] * 1.5, c[2] * .55), 1.3, 6) * .19
            d = base * (.80 + crack + .10 * fbm((c[0], c[1], t * 9), 1.2, 4))
            V.append((x + lean + math.cos(a) * d, y + math.sin(a) * d * .8, z + h * t + .05 * h * fbm((c[0], c[1], t * 3), 2, 3)))
    for j in range(rows):
        for i in range(n): F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    F.append(tuple(rows * n + i for i in range(n)))
    return obj(name, V, F, m, layer)

def boulder(x, y, z, r, m, layer, seed):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1, location=(0, 0, 0)); o = bpy.context.object
    for v in o.data.vertices:
        p = v.co + Vector((seed * 3.1, 0, 0)); v.co *= .78 + .25 * ridge(p, .9, 5) * .5 + .15 * fbm(p, 1.3, 4); v.co.z *= .72
    o.data.materials.append(m); o.location = (x, y, z); o.scale = (r, r * .9, r); o.pass_index = layer; o.rotation_euler.z = seed
    bpy.ops.object.shade_smooth(); return o

def tube(pts, radii, m, layer, n=10):
    V, F = [], []
    for k, (p, r) in enumerate(zip(pts, radii)):
        d = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized(); u = d.orthogonal().normalized(); w = d.cross(u)
        for i in range(n): a = i / n * math.tau; V.append(tuple(p + (u * math.cos(a) + w * math.sin(a)) * r * (1 + .22 * fbm((p.x * 2 + i, p.y, p.z * 2), 1.5, 3))))
    for k in range(len(pts) - 1):
        for i in range(n): F.append((k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i))
    return obj('tube', V, F, m, layer)

def pine(x, y, z, h, lean, layer, seed):
    """迎客松：彎幹＋一團團水平松針。"""
    R = random.Random(seed); pts = []
    for k in range(15):
        t = k / 14; pts.append(Vector((x + lean * (t ** 1.4) * h * .55 + .16 * h * math.sin(t * 5 + seed) * t, y + .06 * h * math.cos(t * 4), z + h * t)))
    tube(pts, [h * .055 * (1 - .75 * k / 14) for k in range(15)], M['bark'], layer)
    nv, nf = [], []
    def pad(c, r):
        for _ in range(int(900 * r)):
            a, q = R.random() * math.tau, math.sqrt(R.random()); b = c + Vector((math.cos(a) * q * r, math.sin(a) * q * r * .7, .16 * r * (1 - q * q) + .05 * R.random()))
            d = Vector((math.cos(a) * .7 + R.uniform(-.5, .5), math.sin(a) * .7 + R.uniform(-.5, .5), R.uniform(.35, 1))).normalized() * R.uniform(.10, .18) * h * .45
            s = d.orthogonal().normalized() * .008 * h; k = len(nv); nv.extend([tuple(b - s), tuple(b + s), tuple(b + d)]); nf.append((k, k + 1, k + 2))
    for k in (6, 8, 9, 11, 12, 14):
        p = pts[k]; side = 1 if k % 2 else -1; L = h * R.uniform(.26, .5) * (1.15 - k / 20)
        e = p + Vector((side * L, R.uniform(-.2, .2), h * R.uniform(.0, .09)))
        if k < 14: tube([p, (p + e) / 2 + Vector((0, 0, h * .035)), e], [h * .02, h * .014, h * .006], M['bark'], layer, 7)
        else: e = p
        pad(e, h * R.uniform(.19, .27)); pad((p + e * 2) / 3 + Vector((0, .1, h * .03)), h * R.uniform(.13, .19))
    obj('needles', nv, nf, M['pine'], layer, False)

def box(x, y, z, w, d, h, m, layer=1, bevel=.03, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2)); o = bpy.context.object; o.scale = (w, d, h); o.rotation_euler.z = rot; o.data.materials.append(M[m]); o.pass_index = layer
    if bevel: k = o.modifiers.new('b', 'BEVEL'); k.width = bevel; k.segments = 2
    return o

def post(x, y, z, r, h, m, layer=1, n=18):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=n, location=(x, y, z + h / 2)); o = bpy.context.object; o.data.materials.append(M[m]); o.pass_index = layer; bpy.ops.object.shade_smooth(); return o

def roof(x, y, z, w, d, h, layer=1, lift=.5, ridge=.62, rot=0):
    """廡殿頂：屋面內凹、簷角上揚、瓦壟起伏。"""
    nu, nv, V, F = 150, 28, [], []; c, s = math.cos(rot), math.sin(rot)
    for side in (1, -1):
        base = len(V)
        for j in range(nv + 1):
            t = j / nv                                                # 0 屋脊、1 屋簷
            half = w / 2 * (ridge + (1 - ridge) * t)
            for i in range(nu + 1):
                u = i / nu * 2 - 1; px, py = u * half, side * d / 2 * t
                pz = h * (1 - t) ** 1.7 + lift * (abs(u) ** 5) * t ** 3 + .035 * abs(math.sin(px * 7.5))
                V.append((x + px * c - py * s, y + px * s + py * c, z + pz))
        for j in range(nv):
            for i in range(nu): q = base + j * (nu + 1) + i; F.append((q, q + 1, q + nu + 2, q + nu + 1))
    for sx in (1, -1):                                                # 兩側山面
        k = len(V); L = []
        for side in (1, -1):
            for j in range(nv + 1):
                t = j / nv; hx = sx * w / 2 * (ridge + (1 - ridge) * t); py = side * d / 2 * t; V.append((x + hx * c - py * s, y + hx * s + py * c, z + h * (1 - t) ** 1.7 + lift * t ** 3))
        for j in range(nv): F.append((k + j, k + j + 1, k + nv + 1 + j + 1, k + nv + 1 + j))
    o = obj('roof', V, F, M['tile'], layer); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .12
    box(x, y, z + h - .05, w * ridge, .26, .34, 'tile', layer, .05, rot); return o

def finish(pitch=93.5, lens=22, shift=-.10):
    """遊戲用鏡位：地平線約在 40% 高、人物腳底在 62% 高，下方留給文字面板。
    攝影機、均勻天光、輸出 beauty.png 與 pass.exr。命令列：<輸出資料夾> [寬] [高] [取樣數]"""
    OUT = os.path.abspath(sys.argv[1]); W = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; H = int(sys.argv[3]) if len(sys.argv) > 3 else 640; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 16
    os.makedirs(OUT, exist_ok=True); S = bpy.context.scene
    cam = bpy.data.cameras.new('cam'); C = bpy.data.objects.new('cam', cam); S.collection.objects.link(C); S.camera = C
    cam.lens = lens; cam.shift_y = shift; C.location = (0, -9.4, 2.05); C.rotation_euler = (math.radians(pitch), 0, 0); cam.clip_end = 300
    wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; nt = wd.node_tree; bg = nt.nodes['Background']; bg.inputs['Strength'].default_value = 1.15
    tc, sep, ramp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], ramp.inputs[0]); nt.links.new(ramp.outputs[0], bg.inputs['Color'])
    e = ramp.color_ramp.elements; e[0].color = (.86, .83, .78, 1); e[1].position = .5; e[1].color = (.55, .63, .72, 1)
    R = S.render; R.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; R.resolution_x, R.resolution_y = W, H; S.view_settings.view_transform = 'AgX'
    vl = S.view_layers[0]; vl.use_pass_normal = vl.use_pass_z = vl.use_pass_object_index = True
    R.image_settings.media_type = 'MULTI_LAYER_IMAGE'; R.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; R.image_settings.color_depth = '32'; R.filepath = os.path.join(OUT, 'pass.exr')
    t0 = time.time(); bpy.ops.render.render(write_still=True); print('算圖秒數', round(time.time() - t0, 1))
    R.image_settings.media_type = 'IMAGE'; R.image_settings.file_format = 'PNG'; bpy.data.images['Render Result'].save_render(os.path.join(OUT, 'beauty.png'), scene=S)
