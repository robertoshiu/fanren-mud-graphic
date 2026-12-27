"""落日峰試煉崖：場景草模。輸出構圖底圖、法線、深度與分層遮罩。
用法：python luori_cliff.py <輸出資料夾> [寬] [高] [取樣數]
"""
import math, os, random, sys, time
import bpy
from mathutils import Vector, noise

OUT = os.path.abspath(sys.argv[1]); W = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
H = int(sys.argv[3]) if len(sys.argv) > 3 else 640; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 32
os.makedirs(OUT, exist_ok=True)
random.seed(1042)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene

def mat(name, col, rough=0.9, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m
ROCK, ROCK2, FAR1, FAR2 = mat('rock', (.20, .17, .14)), mat('rock2', (.26, .21, .17)), mat('far1', (.34, .33, .36)), mat('far2', (.50, .46, .47))
PINE, BARK, STONE, GRASS = mat('pine', (.05, .11, .07)), mat('bark', (.13, .08, .05)), mat('stone', (.36, .34, .31), .8), mat('grass', (.17, .19, .09))

def obj(name, verts, faces, m, layer, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); me.materials.append(m); o.pass_index = layer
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

def ground():
    V, F = [], []; nx, ny = 260, 130
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = (i / nx - .5) * 26; y = j / ny * 11 - 3
            edge = 5.6 + 1.1 * fbm((x, 3, 0), .35, 4)            # 崖邊
            drop = max(0, y - edge)
            flat = .10 * fbm((x, y, 0), .7, 5) + .035 * ridge((x, y, 2), 1.7, 5)
            V.append((x, y, flat - drop * drop * 5 - .5 * max(0, abs(x) - 9)))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    return obj('ground', V, F, ROCK2, 1)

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
    tube(pts, [h * .055 * (1 - .75 * k / 14) for k in range(15)], BARK, layer)
    nv, nf = [], []
    def pad(c, r):
        for _ in range(int(900 * r)):
            a, q = R.random() * math.tau, math.sqrt(R.random()); b = c + Vector((math.cos(a) * q * r, math.sin(a) * q * r * .7, .16 * r * (1 - q * q) + .05 * R.random()))
            d = Vector((math.cos(a) * .7 + R.uniform(-.5, .5), math.sin(a) * .7 + R.uniform(-.5, .5), R.uniform(.35, 1))).normalized() * R.uniform(.10, .18) * h * .45
            s = d.orthogonal().normalized() * .008 * h; k = len(nv); nv.extend([tuple(b - s), tuple(b + s), tuple(b + d)]); nf.append((k, k + 1, k + 2))
    for k in (6, 8, 9, 11, 12, 14):
        p = pts[k]; side = 1 if k % 2 else -1; L = h * R.uniform(.26, .5) * (1.15 - k / 20)
        e = p + Vector((side * L, R.uniform(-.2, .2), h * R.uniform(.0, .09)))
        if k < 14: tube([p, (p + e) / 2 + Vector((0, 0, h * .035)), e], [h * .02, h * .014, h * .006], BARK, layer, 7)
        else: e = p
        pad(e, h * R.uniform(.19, .27)); pad((p + e * 2) / 3 + Vector((0, .1, h * .03)), h * R.uniform(.13, .19))
    obj('needles', nv, nf, PINE, layer, False)

def grass():
    V, F = [], []; R = random.Random(5)
    for _ in range(5200):
        x, y = R.uniform(-9, 9), R.uniform(-2.6, 5)
        if fbm((x, y, 4), .6, 3) < .12: continue
        hgt, a = R.uniform(.06, .2), R.uniform(-.06, .06); k = len(V); z = .02
        V += [(x - .007, y, z), (x + .007, y, z), (x + a, y + .03, z + hgt)]; F.append((k, k + 1, k + 2))
    obj('grass', V, F, GRASS, 1, False)

ground(); grass()
for a in [(-7.6, 3.2, -.1, 1.5, 1), (-6.2, 2.2, -.1, .7, 2), (7.9, 2.5, -.2, 1.3, 3), (6.6, 3.6, -.1, .6, 4), (3.6, 4.9, -.1, .42, 5), (-3.1, 4.8, -.1, .36, 6)]: boulder(*a[:4], ROCK, 1, a[4])
# 試煉石碑與石階平台
for q in range(3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(5.0, 4.0, .05 + q * .1)); o = bpy.context.object; o.scale = (1.5 - q * .3, 1.0 - q * .2, .12); o.data.materials.append(STONE); o.pass_index = 1
    mod = o.modifiers.new('b', 'BEVEL'); mod.width = .02; mod.segments = 2
bpy.ops.mesh.primitive_cube_add(size=1, location=(5.0, 4.0, 1.35)); o = bpy.context.object; o.scale = (.62, .2, 2.1); o.data.materials.append(STONE); o.pass_index = 1; mod = o.modifiers.new('b', 'BEVEL'); mod.width = .05; mod.segments = 3
pine(-7.0, 3.0, .9, 4.6, .62, 1, 11); pine(8.6, 3.6, .7, 2.6, -.5, 1, 23)
# 中景孤峰、遠山
for a in [(-7.6, 17, -9, 2.7, 14.6, ROCK, 2, 1), (-3.6, 25, -10, 1.9, 13.2, FAR1, 2, 8), (9.6, 21, -9, 3.5, 18.0, ROCK, 2, 2), (5.0, 29, -10, 2.0, 14.5, FAR1, 2, 3), (1.0, 36, -11, 2.4, 15.2, FAR1, 2, 9)]: peak(f'mid{a[7]}', *a[:5], a[5], a[6], a[7])
for a in [(-8.4, 15.6, 5.4, 1.5, .5, 31), (-6.6, 16.2, 5.9, 1.2, -.4, 32), (8.6, 19.4, 9.2, 1.9, -.5, 33)]: pine(*a[:5], 2, a[5])  # 峰頂松
for a in [(-22, 52, -12, 11, 26, 4), (-6, 60, -12, 8, 21, 5), (13, 64, -12, 10, 27, 6), (31, 56, -12, 12, 23, 7)]: peak(f'far{a[5]}', *a[:5], FAR2, 3, a[5], 90)

cam = bpy.data.cameras.new('cam'); C = bpy.data.objects.new('cam', cam); S.collection.objects.link(C); S.camera = C
cam.lens = 30; C.location = (0, -9.4, 2.05); C.rotation_euler = (math.radians(93.5), 0, 0); cam.clip_end = 300
sun = bpy.data.lights.new('sun', 'SUN'); L = bpy.data.objects.new('sun', sun); S.collection.objects.link(L); sun.energy = 4.2; sun.color = (1, .72, .46); sun.angle = .03
L.rotation_euler = (math.radians(66), 0, math.radians(-128))
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; nt = wd.node_tree; bg = nt.nodes['Background']; bg.inputs['Strength'].default_value = .75
tc, sep, ramp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], ramp.inputs[0]); nt.links.new(ramp.outputs[0], bg.inputs['Color'])
e = ramp.color_ramp.elements; e[0].position = 0; e[0].color = (1, .62, .36, 1); e[1].position = .5; e[1].color = (.20, .30, .48, 1); k = e.new(.16); k.color = (.85, .60, .52, 1)

R = S.render; R.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 3
R.resolution_x, R.resolution_y = W, H; S.view_settings.view_transform = 'AgX'
vl = S.view_layers[0]; vl.use_pass_normal = vl.use_pass_z = vl.use_pass_object_index = vl.use_pass_diffuse_color = vl.use_pass_ambient_occlusion = True
R.image_settings.media_type = 'MULTI_LAYER_IMAGE'; R.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; R.image_settings.color_depth = '32'
sun.energy = 0; bg.inputs['Strength'].default_value = 1.15   # 不烘日照，光影交給執行期
R.filepath = os.path.join(OUT, 'pass.exr')
t0 = time.time(); bpy.ops.render.render(write_still=True); print('算圖秒數', round(time.time() - t0, 1), 'faces', sum(len(o.data.polygons) for o in S.objects if o.type == 'MESH'))
R.image_settings.media_type = 'IMAGE'
R.image_settings.file_format = 'PNG'
bpy.data.images['Render Result'].save_render(os.path.join(OUT, 'beauty.png'), scene=S)
