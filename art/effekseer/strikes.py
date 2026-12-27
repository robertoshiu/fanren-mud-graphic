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
    n = sparks(name, count, delay, life, ((-.24, .30), (-.24, .24)), (.05, .12), col, length, (.1, .5), 0); n['GenerationLocationValues']['Circle'].update({'AngleStart': fix(0), 'AngleEnd': fix(360)}); return n

write(OUT, 'slash', [
    arc('主弧', 0, 18, 3.5, 2.4, .62, (-20, 165), JADE, PALE, -28, .62, -10.5, 1.5, 8),
    arc('外暈', 0, 21, 4.0, 1.9, .55, (-10, 150), (30, 150, 130), (60, 200, 170), -28, .62, -9.5, .8, 12),
    sparks('竹葉光屑', 30, 2, (14, 34), ((-.03, .16), (-.05, .11)), (.05, .14), (150, 255, 205), 2.4, (2.2, 3.4), -.0016)], EXE)
write(OUT, 'heavy', [
    arc('巨弧', 0, 26, 4.9, 3.2, .62, (-30, 175), JADE, PALE, -24, .66, -9.0, 1.8, 12),
    arc('巨弧暈', 0, 30, 5.8, 2.5, .55, (-15, 160), (30, 150, 130), (70, 210, 180), -24, .66, -8.2, .9, 18),
    arc('迴鋒', 7, 22, 3.7, 2.7, .6, (10, 190), (120, 245, 200), (255, 255, 240), 200, .5, 9.5, 1.6, 11),
    arc('三疊', 13, 20, 4.4, 3.5, .55, (-25, 165), (90, 225, 215), PALE, 12, .58, -10, 1.4, 11),
    ring('氣浪', 5, 20, 2.6, 3.3, (60, 200, 170), PALE, .085, .9), rays('迸光', 34, 6, (12, 26), 3.4, (190, 255, 225)),
    sparks('竹葉光屑', 70, 2, (22, 54), ((-.05, .20), (-.07, .15)), (.06, .18), (150, 255, 205), 2.4, (2.2, 4.4), -.0016), sparks('金星', 26, 5, (18, 40), ((0, .22), (-.04, .16)), (.05, .11), GOLD, 1.2, (2.0, 3.8), -.003)], EXE, 80)
RED, HOT = (235, 70, 40), (255, 205, 150)
write(OUT, 'claw', [scratch('爪一', 0, -.85, 148, RED, HOT, .92), scratch('爪二', 1, 0, 150, RED, HOT), scratch('爪三', 2, .85, 152, RED, HOT, .9), sparks('碎屑', 18, 3, (10, 24), ((-.04, .16), (-.12, .05)), (.05, .12), (255, 170, 120), 2.0, (.4, 1.6), -.004)], EXE)
VIO, SOFT = (150, 120, 235), (240, 232, 255)
write(OUT, 'fist', [ring('震波', 0, 15, 2.2, 3.2, VIO, SOFT, .055, 1.4), ring('內圈', 2, 12, 1.2, 1.9, VIO, SOFT, .045, 1.2), rays('迸裂', 26, 0, (8, 18), 3.6, (225, 214, 255)), sparks('塵', 14, 1, (14, 30), ((-.10, .14), (-.02, .10)), (.10, .24), (170, 160, 190), 1.0, (.2, 1.2), -.003)], EXE)
