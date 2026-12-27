"""七玄門外院：夯土演武場、三列石鎖與木樁、缺了木牌的牆角木架，後方正殿與山門。
用法：python qixuan_yard.py <輸出資料夾> [寬] [高] [取樣數]
"""
from kit import *
begin(345)

# 夯土地面，微有起伏
V, F = [], []; nx, ny = 240, 120
for j in range(ny + 1):
    for i in range(nx + 1):
        x, y = (i / nx - .5) * 36, j / ny * 26 - 8.2; V.append((x, y, .05 * fbm((x, y, 0), .5, 4) + .015 * ridge((x, y, 3), 2.1, 4)))
for j in range(ny):
    for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
obj('ground', V, F, M['earth'], 1)
for k in range(12): box(1.9 + random.uniform(-.1, .1), -6.2 + k * 1.25, -.02, 2.0, 1.12, .07, 'stone', 1, .03, random.uniform(-.04, .04))   # 通往正殿的石板路

# 正殿：台基、石階、柱、牆、雙層簷
hx, hy = 2.0, 13.5
box(hx, hy, 0, 13.4, 6.6, .9, 'stone', 2); [box(hx, hy - 3.5 - k * .32, 0, 4.2, .34, .72 - k * .18, 'stone', 2) for k in range(4)]
box(hx, hy + .4, .9, 10.6, 4.2, 3.3, 'wall', 2)
for k in range(7):
    X = hx - 5.4 + k * 1.8; post(X, hy - 2.5, .9, .19, 3.3, 'red', 2)
    if k < 6: box(X + .9, hy - 1.75, 1.0, 1.25, .1, 2.5, 'wood', 2, .02)
box(hx, hy - 2.5, 3.9, 11.6, .3, .36, 'red', 2)
roof(hx, hy, 4.2, 15.4, 8.4, 2.1, 2, .75, .60); box(hx, hy, 5.3, 8.2, 3.2, 1.3, 'wood', 2); roof(hx, hy, 6.4, 11.2, 6.0, 2.3, 2, .7, .58)
box(hx, hy - 3.0, 3.0, 2.0, .1, .72, 'wood', 2)                                # 匾額（空白，文字由程式疊）

# 左側山門與圍牆
gx, gy = -9.2, 10.5
for s in (-1.7, 1.7): post(gx + s, gy, 0, .22, 4.3, 'red', 2); box(gx + s, gy, 0, .8, .8, .5, 'stone', 2)
box(gx, gy, 3.6, 4.6, .26, .42, 'red', 2); roof(gx, gy, 4.25, 6.2, 2.4, 1.2, 2, .55, .66)
for x0, x1 in ((-17, -11.6), (-6.8, -5.0), (9.4, 18)):
    L = x1 - x0; box((x0 + x1) / 2, 11.6, 0, L, .5, 2.5, 'wall', 2, .02); roof((x0 + x1) / 2, 11.6, 2.45, L + .3, 1.3, .5, 2, .05, .99)

# 演武場：三列木樁、三列石鎖
for r in range(3):
    for c in range(4): post(6.0 + c * 1.05 + r * .3, 2.6 + r * 1.35, 0, .13, 1.0 + .35 * ((c + r) % 3), 'wood', 1)
for r in range(3):
    for c in range(3): X, Y = -6.9 + c * .95, 3.6 + r * 1.0; box(X, Y, 0, .52, .3, .34, 'stone', 1, .06); box(X, Y, .34, .34, .12, .2, 'stone', 1, .05)
# 牆角木架與名牌：缺了好幾塊
for s in (-1.15, 1.15): post(-8.9 + s, 5.6, 0, .08, 2.5, 'wood', 1)
for z in (.9, 1.6, 2.35): box(-8.9, 5.6, z, 2.5, .09, .1, 'wood', 1, .01)
for i, z in ((0, .98), (1, .98), (3, .98), (0, 1.68), (2, 1.68), (3, 1.68)): box(-9.75 + i * .56, 5.52, z, .32, .05, .5, 'red', 1, .01)
# 兵器架
for s in (-.8, .8): post(9.6 + s, 6.6, 0, .07, 1.7, 'wood', 1)
box(9.6, 6.6, 1.35, 1.9, .09, .1, 'wood', 1, .01)
for k in range(4): o = post(9.0 + k * .4, 6.45, 0, .03, 2.5, 'iron', 1, 8); o.rotation_euler.x = .1
# 簷下燈籠
for X in (hx - 2.7, hx + 2.7): bpy.ops.mesh.primitive_uv_sphere_add(radius=.34, location=(X, hy - 3.0, 3.1)); o = bpy.context.object; o.data.materials.append(M['lamp']); o.pass_index = 2; bpy.ops.object.shade_smooth()
pine(-6.4, 13.2, 0, 7.2, .4, 2, 41); pine(11.8, 13.0, 0, 6.0, -.45, 2, 52)
for a in [(-15, 46, -6, 8, 22, 4), (-3, 58, -8, 9, 26, 5), (15, 52, -8, 9, 24, 6), (29, 50, -8, 8, 19, 7)]: peak(f'far{a[5]}', *a[:5], M['far2'], 3, a[5], 90)
finish()
