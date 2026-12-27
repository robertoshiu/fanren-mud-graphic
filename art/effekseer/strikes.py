"""線上版的出手特效：slash 劍弧、heavy 大招、claw 獸爪、fist 重拳。
用法：python strikes.py <輸出資料夾> <Effekseer 執行檔>。畫面朝右為正向；一個人高約 6.2 單位。
"""
import sys
from efk import *
OUT, EXE = os.path.abspath(sys.argv[1]), sys.argv[2]
JADE, PALE, GOLD = (70, 235, 175), (225, 255, 240), (255, 226, 150)

def scratch(name, delay, off, tilt, col, core, size=1.0):
    """一道爪痕：細長的月牙，斜斜劃過。"""
    n = arc(name, delay, 16, 3.9 * size, 3.05 * size, .55, (10, 96), col, core, tilt, .82, -5.5, 1.7, 8)
    n['LocationValues'] = {'Type': 0, 'Fixed': {'Location': v3(off * .4 + .7, 2.7 + off * 1.15, 0)}}; return n

def ring(name, delay, life, r0, r1, col, core, grow, glow):
    n = arc(name, delay, life, r1, r0, .6, (0, 360), col, core, 0, 1, 0, glow, life * .7); n['DrawingValues']['Ring']['RingShape'] = {'Type': 0}
    n['ScalingValues']['PVA']['Velocity'] = v3(fix(grow), fix(grow), fix(0)); n['ScalingValues']['PVA']['Scale'] = v3(fix(.35), fix(.35), fix(1)); return n

def rays(name, count, delay, life, length, col):
    """衝擊時向四周迸開的短線。"""
    n = sparks(name, count, delay, life, ((-.24, .30), (-.24, .24)), (.05, .12), col, length, (.1, .5), 0); n['GenerationLocationValues']['Circle'].update({'AngleStart': fix(0), 'AngleEnd': fix(360)})
    n['DrawingValues']['Sprite']['Billboard'] = 4; s = n['ScalingValues']['PVA']['Scale']; s['X'], s['Y'] = s['Y'], s['X']; return n      # 短線順著飛行方向

write(OUT, 'slash', [
    arc('主弧', 0, 18, 3.5, 2.4, .62, (-20, 165), JADE, PALE, -28, .62, -10.5, 1.5, 8),
    arc('外暈', 0, 21, 4.0, 1.9, .55, (-10, 150), (30, 150, 130), (60, 200, 170), -28, .62, -9.5, .8, 12),
    sparks('竹葉光屑', 30, 2, (14, 34), ((-.03, .16), (-.05, .11)), (.05, .14), (150, 255, 205), 2.4, (2.2, 3.4), -.0016)], EXE)
write(OUT, 'heavy', [
    arc('巨弧', 0, 26, 4.9, 3.2, .62, (-30, 175), JADE, PALE, -24, .66, -9.0, 1.8, 12),
    arc('巨弧暈', 0, 30, 5.8, 2.5, .55, (-15, 160), (30, 150, 130), (70, 210, 180), -24, .66, -8.2, .9, 18),
    arc('迴鋒', 7, 22, 3.7, 2.7, .6, (10, 190), (120, 245, 200), (255, 255, 240), 200, .5, 9.5, 1.6, 11),
    arc('三疊', 13, 20, 4.4, 3.5, .55, (-25, 165), (90, 225, 215), PALE, 12, .58, -10, 1.4, 11),
    rays('迸光', 34, 6, (12, 26), 3.4, (190, 255, 225)),
    sparks('竹葉光屑', 70, 2, (22, 54), ((-.05, .20), (-.07, .15)), (.06, .18), (150, 255, 205), 2.4, (2.2, 4.4), -.0016), sparks('金星', 26, 5, (18, 40), ((0, .22), (-.04, .16)), (.05, .11), GOLD, 1.2, (2.0, 3.8), -.003)], EXE, 80)
RED, HOT = (235, 70, 40), (255, 205, 150)
write(OUT, 'claw', [scratch('爪一', 0, -.85, 148, RED, HOT, .92), scratch('爪二', 1, 0, 150, RED, HOT), scratch('爪三', 2, .85, 152, RED, HOT, .9), sparks('碎屑', 18, 3, (10, 24), ((-.04, .16), (-.12, .05)), (.05, .12), (255, 170, 120), 2.0, (.4, 1.6), -.004)], EXE)
VIO, SOFT = (150, 120, 235), (240, 232, 255)
write(OUT, 'fist', [ring('震波', 0, 15, 2.2, 3.2, VIO, SOFT, .055, 1.4), ring('內圈', 2, 12, 1.2, 1.9, VIO, SOFT, .045, 1.2), rays('迸裂', 26, 0, (8, 18), 3.6, (225, 214, 255)), sparks('塵', 14, 1, (14, 30), ((-.10, .14), (-.02, .10)), (.10, .24), (170, 160, 190), 1.0, (.2, 1.2), -.003)], EXE)

STEEL, WHITE = (120, 215, 225), (240, 255, 255)
def lance(name, delay, y, length, thick, col, core, glow):
    """直刺的劍光：壓扁的長月牙，貼著前方一線。"""
    n = arc(name, delay, 13, length, length * .72, .6, (62, 118), col, core, -90, 1, 0, glow, 8); n['LocationValues'] = {'Type': 1, 'PVA': {'Location': v3(fix(-length + .4), fix(y), fix(0)), 'Velocity': v3(fix(.16), fix(0), fix(0))}}
    n['ScalingValues']['PVA']['Scale'] = v3(fix(thick), fix(1), fix(1)); return n
def burst(name, count, delay, life, speed, size, length, col):
    n = rays(name, count, delay, life, length, col); v = n['LocationValues']['PVA']['Velocity']; v['X'], v['Y'] = rnd(-speed, speed), rnd(-speed, speed); s = n['ScalingValues']['PVA']['Scale']; s['X'], s['Y'] = rnd(size * .6, size), rnd(size * length * .6, size * length); return n
def dart(name, delay, y, size, col, speed):
    n = sparks(name, 1, delay, (12, 12), ((speed, speed), (0, 0)), (size, size), col, 15, (0, 0), 0); n['GenerationLocationValues'] = {'Type': 0}; n['ScalingValues']['PVA']['Velocity'] = v3(fix(.05), fix(-size * .05), fix(0)); n['RendererCommonValues']['EmissiveScaling'] = 2.2; return n
write(OUT, 'stab', [dart('刺一', 0, 0, .55, STEEL, .20), dart('刺二', 0, 0, .22, WHITE, .26), dart('刺三', 3, .3, .26, STEEL, .16), burst('破空', 16, 1, (8, 16), .24, .14, 5, WHITE),
    sparks('竹葉光屑', 24, 1, (12, 28), ((.02, .26), (-.07, .07)), (.05, .13), (150, 255, 205), 2.6, (.1, .8), -.0014)], EXE)
write(OUT, 'hit', [burst('迸一', 46, 0, (7, 15), .50, .20, 7, (255, 242, 214)), burst('迸二', 30, 1, (12, 24), .30, .30, 3.2, (255, 190, 120)), burst('墨點', 22, 0, (14, 28), .22, .42, 1.2, (255, 220, 180)),
    sparks('濺', 26, 0, (16, 34), ((-.02, .26), (-.02, .18)), (.09, .26), (255, 225, 190), 1.1, (.1, .5), -.008)], EXE)
write(OUT, 'parry', [dart('橫光', 0, 0, .34, (255, 250, 225), .01), burst('火星', 40, 0, (8, 18), .40, .11, 8, (255, 228, 150)), sparks('落星', 18, 1, (16, 32), ((-.14, .12), (.02, .18)), (.06, .12), GOLD, 1.1, (.1, .4), -.010)], EXE)
write(OUT, 'dust', [sparks('左塵', 14, 0, (18, 38), ((-.17, -.03), (.00, .05)), (.22, .62), (150, 145, 135), 1.5, (.2, 1.2), -.0008), sparks('右塵', 14, 0, (18, 38), ((.03, .17), (.00, .05)), (.22, .62), (150, 145, 135), 1.5, (.2, 1.2), -.0008), sparks('碎石', 10, 0, (12, 26), ((-.12, .12), (.05, .16)), (.05, .11), (120, 112, 100), 1.0, (.1, 1.0), -.010)], EXE)
