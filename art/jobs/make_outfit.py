"""主角衣裝的繪製清單：7 套 × 男女 × 9 個動作（＋御劍、打坐各一張；青布道袍與布衣同款，執行時染色）。用法：python make_outfit.py [階段 idle|pose] → outfit-<階段>.json
先畫站姿定衣裝，再以「原本的動作圖＋新站姿」兩張參考圖換衣，動作、臉與劍才不會跑掉。
"""
import json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); REF, READY = '../../.work/paint/', '../../.work/ready/'   # ready：布衣各動作的定稿
STYLE = 'Refined Chinese ink wash and gouache character painting for a cinematic xianxia game, rich wet ink washes with soft dry-brush texture and believable cloth weight, not anime.'
BACK = 'Even soft light, no cast shadow, plain flat {bg} background, the whole figure visible with empty margin on every side. Chinese hanfu, collar closing to the right, nothing Japanese or European. No text.'
# 代號：（衣裝全述, 短述）
LOOK = {
    'can': ('a luminous moon-white spirit-silk robe with wide sleeves, faint silver-blue woven cloud pattern along the hem and cuffs, a pale blue inner collar, a sky-blue sash and a small white jade belt ornament', 'medium grey'),
    'xuan': ('a stately black silk robe with wide sleeves, broad gold-embroidered cloud borders on collar, cuffs and hem, a short black shoulder cape edged with gold, a dark red inner collar and a wide black belt with a gold plaque', 'light grey'),
    'bing': ('Chinese ice armour: a full close-fitting chest cuirass, waist guard and layered shoulder guards of overlapping frost-white crystal scales with silver edges, worn over a deep glacier-blue robe, a white frost pattern climbing up from the hem, silver belt', 'light grey'),
    'jin': ('a ceremonial robe woven of shimmering old-gold thread with a fine scale-like weave, worn open over a deep crimson inner robe, crimson cuffs and a long crimson sash with gold tassels', 'light grey'),
    'xian': ('a flowing immortal robe in layers of white and pale azure gauze with wide sleeves, silver star-and-cloud embroidery, a long translucent azure ribbon floating around the shoulders and arms, and a pale gold belt', 'medium grey'),
    'ming': ('dark Chinese lamellar armour of black iron plates with thin glowing turquoise seams on chest and shoulders, over a deep teal-black robe, black shoulder guards shaped like turtle shell, and a long black cloak', 'light grey'),
    'ziwei': ('majestic celestial armour: gold lamellar plates on chest, waist and cloud-shaped shoulder guards over an imperial purple robe with gold star embroidery, a long purple cape and a small gold hair crown around the topknot', 'light grey'),
}
WHO = {'hero': ('the man', 'He'), 'hera': ('the woman', 'She')}
POSES = ['ready', 'strike', 'cast', 'chop', 'down', 'guard', 'hurt', 'walk']
EXTRA = {'go': 'fly_{w}_go', 'sit': 'rt_{w}_sit'}
KEEP = 'the same face, hairstyle, hands, small jade-green gourd bottle at the belt and single jade-green sword'
def size(name, base=REF):
    im = Image.open(os.path.join(HERE, base, name + '.png')); return im.width, im.height
def idle():
    for k, (robe, bg) in LOOK.items():
        for w, (_, he) in WHO.items():
            W, H = size(f'i_{w}_idle'); modest = ' Modest, high collar, long skirt to the ankles. She carries only the one jade-green sword in her hand; nothing hangs behind her other hip, no scabbard, no second weapon.' if w == 'hera' else ''
            yield dict(id=f'i_{w}_{k}_idle', w=W, h=H, seed=7, refmax=768, ref=[f'{READY}i_hera_plain.png' if w == 'hera' else f'{READY}i_{w}_idle.png'], prompt=f'Change only the clothing of this character. {he} now wears {robe}.{modest} Keep exactly {KEEP}, the same standing pose and framing. {STYLE} {BACK.format(bg=bg)}')
def redress(src, dst, w, k, seed, base=REF):
    who, _ = WHO[w]; robe, bg = LOOK[k]; W, H = size(src, base)
    return dict(id=dst, w=W, h=H, seed=seed, refmax=[640, 416], ref=[f'{base}{src}.png', f'{REF}i_{w}_{k}_idle.png'], prompt=f'Dress {who} of image 1 in the clothing of image 2: {robe}. Keep the pose, body position, camera angle, framing, face, hair, hands and weapon of image 1 exactly. {STYLE} {BACK.format(bg=bg)}')
def pose():                                                                    # 一套一套畫完，隨時可先切出畫好的
    for k in LOOK:
        for w in WHO:
            for i, p in enumerate(POSES): yield redress(f'i_{w}_{p}', f'i_{w}_{k}_{p}', w, k, 20 + i, READY)
            for i, (p, src) in enumerate(EXTRA.items()): yield redress(src.format(w=w), f'x_{w}_{k}_{p}', w, k, 40 + i, READY if p == 'sit' else REF)
if __name__ == '__main__':
    for name in sys.argv[1:] or ['idle', 'pose']:
        jobs = list({'idle': idle, 'pose': pose}[name]()); json.dump(jobs, open(os.path.join(HERE, f'outfit-{name}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(name, len(jobs))
