"""青竹劍光：用程式產生 Effekseer 專案檔，再由編輯器的命令列匯出 .efk。
用法：python slash.py <輸出資料夾>；接著 Effekseer -cui -in slash.efkproj -e slash.efk
"""
import os, sys
import numpy as np
from PIL import Image

OUT = os.path.abspath(sys.argv[1]); os.makedirs(OUT, exist_ok=True)

def x(d):
    if isinstance(d, bool): return 'True' if d else 'False'
    if isinstance(d, dict): return ''.join(f'<{k}>{x(v)}</{k}>' for k, v in d.items())
    if isinstance(d, list): return ''.join(f'<Node>{x(n)}</Node>' for n in d)
    return str(d)
fix = lambda v: {'Center': v, 'Max': v, 'Min': v}
rnd = lambda a, b: {'Center': (a + b) / 2, 'Max': b, 'Min': a}
rgba = lambda r, g, b, a=255: {'R': r, 'G': g, 'B': b, 'A': a}
v3 = lambda a, b, c: {'X': a, 'Y': b, 'Z': c}

def arc(name, delay, life, outer, inner, center, span, col, core, tilt, squash, turn, glow, fade=9):
    """月牙形劍弧：外緣透明，中線最亮。"""
    return {
        'Name': name,
        'CommonValues': {'Life': fix(life), 'GenerationTimeOffset': fix(delay)},
        'RotationValues': {'Type': 1, 'PVA': {'Rotation': v3(fix(0), fix(0), fix(tilt)), 'Velocity': v3(fix(0), fix(0), fix(turn)), 'Acceleration': v3(fix(0), fix(0), fix(-turn / life * .8))}},
        'ScalingValues': {'Type': 1, 'PVA': {'Scale': v3(fix(1), fix(squash), fix(1)), 'Velocity': v3(fix(.012), fix(.012), fix(0))}},
        'RendererCommonValues': {'AlphaBlend': 2, 'EmissiveScaling': glow, 'FadeInType': 1, 'FadeIn': {'Frame': 2}, 'FadeOutType': 1, 'FadeOut': {'Frame': fade}},
        'DrawingValues': {'Type': 4, 'Ring': {
            'RingShape': {'Type': 1, 'Crescent': {'StartingFade': 95, 'EndingFade': 12, 'StartingAngle_Fixed': span[0], 'EndingAngle_Fixed': span[1]}},
            'Billboard': 2, 'VertexCount': 64,
            'Outer_Fixed': {'Location': {'X': outer, 'Y': 0}}, 'Inner_Fixed': {'Location': {'X': inner, 'Y': 0}},
            'CenterRatio_Fixed': center, 'OuterColor_Fixed': rgba(*col, 0), 'CenterColor_Fixed': rgba(*core, 255), 'InnerColor_Fixed': rgba(*col, 0)}},
        'Children': [],
    }

def sparks(name, count, delay, life, speed, size, col, stretch, radius, gravity):
    return {
        'Name': name,
        'CommonValues': {'MaxGeneration': {'Value': count}, 'Life': rnd(*life), 'GenerationTime': fix(.05), 'GenerationTimeOffset': fix(delay)},
        'LocationValues': {'Type': 1, 'PVA': {'Velocity': v3(rnd(*speed[0]), rnd(*speed[1]), fix(0)), 'Acceleration': v3(fix(0), fix(gravity), fix(0))}},
        'GenerationLocationValues': {'Type': 3, 'Circle': {'Division': 64, 'Radius': rnd(*radius), 'AngleStart': fix(300), 'AngleEnd': fix(420), 'Type': 1}},
        'ScalingValues': {'Type': 1, 'PVA': {'Scale': v3(rnd(size[0] * stretch, size[1] * stretch), rnd(*size), fix(1)), 'Velocity': v3(fix(-size[0] * .02), fix(-size[0] * .012), fix(0))}},
        'RendererCommonValues': {'ColorTexture': 'spark.png', 'AlphaBlend': 2, 'EmissiveScaling': 1.6, 'FadeOutType': 1, 'FadeOut': {'Frame': life[0] * .7}},
        'DrawingValues': {'Type': 2, 'Sprite': {'Billboard': 0, 'ColorAll_Fixed': rgba(*col)}},
        'Children': [],
    }

nodes = [
    arc('主弧', 0, 20, 3.5, 2.35, .62, (-20, 165), (70, 235, 175), (225, 255, 240), -28, .62, -9.5, 1.5),
    arc('外暈', 0, 24, 4.1, 1.7, .55, (-10, 150), (30, 150, 130), (60, 200, 170), -28, .62, -8.5, .8, 14),
    arc('迴鋒', 8, 18, 2.7, 1.95, .6, (10, 190), (120, 245, 200), (255, 255, 240), 200, .5, 8.5, 1.4),
    arc('殘影', 5, 22, 3.2, 2.7, .5, (-30, 150), (40, 170, 210), (120, 230, 240), -40, .66, -7, .7, 15),
    sparks('竹葉光屑', 46, 2, (18, 42), ((-.03, .15), (-.05, .11)), (.05, .15), (150, 255, 205), 2.4, (2.2, 3.4), -.0016),
    sparks('金星', 16, 4, (14, 30), ((0, .2), (-.04, .14)), (.04, .09), (255, 226, 150), 1.2, (2.0, 3.2), -.003),
]
doc = {'Root': {'Name': 'Root', 'Children': nodes}, 'ToolVersion': '1.80.8', 'Version': 3, 'StartFrame': 0, 'EndFrame': 60, 'IsLoop': False}
open(os.path.join(OUT, 'slash.efkproj'), 'w', encoding='utf-8').write('<?xml version="1.0" encoding="utf-8"?>\n<EffekseerProject>' + x(doc) + '</EffekseerProject>')

# 柔邊光點
n = 64; g = np.linspace(-1, 1, n); r = np.hypot(*np.meshgrid(g, g)); a = np.clip(1 - r, 0, 1) ** 2.2 + np.clip(1 - r * 3.2, 0, 1) * .6
Image.fromarray(np.dstack([np.full((n, n, 3), 255, np.uint8), (np.clip(a, 0, 1) * 255).astype(np.uint8)])).save(os.path.join(OUT, 'spark.png'))
