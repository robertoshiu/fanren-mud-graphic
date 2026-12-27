"""落日峰試煉崖（遊戲用寬鏡位）。用法：python luori_wide.py <輸出資料夾> [寬] [高] [取樣數]"""
from kit import *
begin(1042)

def ground():
    V, F = [], []; nx, ny = 260, 130
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = (i / nx - .5) * 40; y = j / ny * 14.5 - 6.5
            edge = 5.6 + 1.1 * fbm((x, 3, 0), .35, 4)            # 崖邊
            drop = max(0, y - edge)
            flat = .10 * fbm((x, y, 0), .7, 5) + .035 * ridge((x, y, 2), 1.7, 5)
            V.append((x, y, flat - drop * drop * 5 - .5 * max(0, abs(x) - 13)))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    return obj('ground', V, F, M['rock2'], 1)

def grass():
    V, F = [], []; R = random.Random(5)
    for _ in range(9000):
        x, y = R.uniform(-13, 13), R.uniform(-5, 5)
        if fbm((x, y, 4), .6, 3) < .12: continue
        hgt, a = R.uniform(.06, .2), R.uniform(-.06, .06); k = len(V); z = .02
        V += [(x - .007, y, z), (x + .007, y, z), (x + a, y + .03, z + hgt)]; F.append((k, k + 1, k + 2))
    obj('grass', V, F, M['grass'], 1, False)

ground(); grass()
for a in [(-8.6, 3.0, -.1, 1.7, 1), (-6.9, 2.0, -.1, .8, 2), (9.4, 2.4, -.2, 1.5, 3), (7.7, 3.4, -.1, .7, 4), (3.6, 4.9, -.1, .42, 5), (-3.1, 4.8, -.1, .36, 6), (-10.5, -1.5, -.2, 1.5, 7), (11.0, -1.2, -.2, 1.3, 8)]: boulder(*a[:4], M['rock'], 1, a[4])
for q in range(3): box(5.6, 4.0, -.01 + q * .1, 1.6 - q * .3, 1.1 - q * .2, .12, 'stone', 1, .02)      # 石碑只有一座，碑面空白
box(5.6, 4.0, .28, .66, .22, 2.2, 'stone', 1, .05)
pine(-8.2, 3.0, .9, 5.2, .62, 1, 11); pine(10.6, 3.4, .7, 3.0, -.5, 1, 23)
for a in [(-9.6, 17, -9, 3.0, 17.0, 'rock', 2, 1), (-4.4, 25, -10, 2.1, 15.0, 'far1', 2, 8), (10.6, 20, -9, 3.6, 19.5, 'rock', 2, 2), (5.4, 29, -10, 2.3, 17, 'far1', 2, 3), (.8, 36, -11, 2.7, 18.5, 'far1', 2, 9)]: peak(f'mid{a[7]}', *a[:5], M[a[5]], a[6], a[7])
for a in [(-10.4, 15.8, 7.7, 1.6, .5, 31), (10.2, 18.6, 10.2, 2.0, -.5, 33)]: pine(*a[:5], 2, a[5])
for a in [(-30, 52, -12, 11, 30, 4), (-9, 62, -12, 9, 26, 5), (17, 64, -12, 11, 32, 6), (38, 56, -12, 12, 27, 7)]: peak(f'far{a[5]}', *a[:5], M['far2'], 3, a[5], 90)
finish()
