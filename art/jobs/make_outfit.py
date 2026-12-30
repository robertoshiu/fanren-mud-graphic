"""主角衣裝的繪製清單：7 套 × 男女 × 9 個動作（＋飛昇背影、打坐各一張，背影也用在御劍；青布道袍與布衣同款，執行時染色）。用法：python make_outfit.py [階段 idle|pose] → outfit-<階段>.json
先畫站姿定衣裝，再以「原本的動作圖＋新站姿」兩張參考圖換衣，動作、臉與劍才不會跑掉。
"""
import json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); REF, READY, ROBE = '../../.work/paint/', '../../.work/ready/', '../../.work/robe/'   # ready：布衣各動作的定稿；robe：抹掉劍的衣服樣張（tools/unsword.py）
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
EXTRA = {'rise': 'rt_{w}_rise', 'sit': 'rt_{w}_sit'}
KEEP = 'the same face, hairstyle, hands, small jade-green gourd bottle at the belt and single jade-green sword'
def size(name, base=REF):
    im = Image.open(os.path.join(HERE, base, name + '.png')); return im.width, im.height
def idle():
    for k, (robe, bg) in LOOK.items():
        for w, (_, he) in WHO.items():
            W, H = size(f'i_{w}_idle'); modest = ' Modest, high collar, long skirt to the ankles. Her hand on the left side of the picture is empty, open and relaxed beside her skirt, with plain background visible around it.' if w == 'hera' else ''
            yield dict(id=f'i_{w}_{k}_idle', w=W, h=H, seed=7, refmax=768, ref=[f'{READY}i_hera_plain.png' if w == 'hera' else f'{READY}i_{w}_idle.png'], prompt=f'Change only the clothing of this character. {he} now wears {robe}.{modest} Keep exactly {KEEP}, the same standing pose and framing. {STYLE} {BACK.format(bg=bg)}')
# 這幾張要把姿勢講明，不然會學到第二張參考圖的站姿
SAY = {'hurt': 'Exact copy of the pose in image 1: {who} has just been struck and recoils off balance, the whole upper body bent far backwards, head thrown back with clenched teeth and closed eyes{chin}, one arm flung up high, knees bent, a single jade-green sword in one hand, robe and hair whipping. Only the clothing changes: {robe}. Image 2 only shows the fabric and colours, do not copy its upright standing pose.',
       'rise': 'Exact copy of image 1, a back view: {who} floats in the air seen from behind, the back of the head and the loose hair towards the viewer, both arms spread low and open, robe hem streaming to the right, wearing the same dark cloth shoes as in image 1. Only the clothing changes: seen from behind, the clothing is {robe}. Image 2 only shows the fabric and colours, do not copy its pose.',
       'sit': 'Exact copy of image 1: {who} sits cross-legged in meditation facing the viewer, eyes gently closed, calm face, both hands resting on the knees with thumb and finger touching, no sword. Only the clothing changes: {robe}. Image 2 only shows the fabric and colours, do not copy its pose.'}
def redress(src, dst, w, k, seed, base=REF):
    who, _ = WHO[w]; robe, bg = LOOK[k]; W, H = size(src, base)
    return dict(id=dst, w=W, h=H, seed=seed, refmax=[640, 416], ref=[f'{base}{src}.png', f'{ROBE}i_{w}_{k}_idle.png'], prompt=(SAY[dst.rsplit('_', 1)[1]].format(who=who, robe=robe, chin=', a young smooth clean-shaven chin and jaw' if w == 'hero' else '') if dst.rsplit('_', 1)[1] in SAY else f'Dress {who} of image 1 in the clothing of image 2: {robe}. Keep the pose, body position, camera angle, framing, face, hair, hands and weapon of image 1 exactly.') + f' {STYLE} {BACK.format(bg=bg)}')
def pose():                                                                    # 一套一套畫完，隨時可先切出畫好的
    for k in LOOK:
        for w in WHO:
            for i, p in enumerate(POSES): yield redress(f'i_{w}_{p}', f'i_{w}_{k}_{p}', w, k, 20 + i, READY)
            for i, (p, src) in enumerate(EXTRA.items()): yield redress(src.format(w=w), f'x_{w}_{k}_{p}', w, k, 40 + i, READY if p == 'sit' else REF)
# 重畫後定案的：換種子，或把手勢說得更清楚
FIX = {'i_hera_xian_idle': (19, ''), 'i_hera_ziwei_idle': (19, ''), 'i_hero_ziwei_hurt': (77, ''), 'i_hero_ziwei_cast': (78, 'He raises the left hand in front of the chest in a two-finger casting gesture while the jade-green sword floats above the open right palm. ')}
if __name__ == '__main__':
    for name in sys.argv[1:] or ['idle', 'pose']:
        jobs = [{**j, 'seed': FIX[j['id']][0], 'prompt': j['prompt'].replace('Keep the pose,', FIX[j['id']][1] + 'Keep the pose,')} if j['id'] in FIX else j for j in {'idle': idle, 'pose': pose}[name]()]; json.dump(jobs, open(os.path.join(HERE, f'outfit-{name}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(name, len(jobs))
