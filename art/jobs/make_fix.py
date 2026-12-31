"""主角其餘動作的「沒有劍」版本：只裁出被劍擋住的一小塊重畫，再貼回整張（之後由 tools/disarm.py 取用）。
用法：python make_fix.py crop <切圖 art/cast> <布衣定稿> <衣裝原圖> → fix.json 與 .work/crop/；畫完後 python make_fix.py paste（同樣參數）→ 衣裝原圖資料夾的 n_*.png"""
import json, os, sys
import cv2, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); MODE, SRC, BASE, SUIT = sys.argv[1:5]; CROP = '.work/crop'; os.makedirs(CROP, exist_ok=True)
BOX = json.load(open(f'{SRC}/dress.json'))                                      # 布衣切圖在原圖的位置；各套原圖的構圖相同
LOOKS = ['', 'can', 'xuan', 'bing', 'jin', 'xian', 'ming', 'ziwei']
# 動作：（布衣切圖座標的中心、寬、高）、畫面說明
FIX = {
 ('hero', 'ready'): ((125, 215, 300, 300), 'the raised fist at the left is an empty closed fist, and the wide sleeve below it and the edge of the robe at the right are complete with clean folds and unbroken ink outlines, plain empty grey background between the sleeve and the robe'),
 ('hero', 'walk'): ((245, 430, 300, 300), 'the hand hanging in the middle is an empty loosely closed fist below a complete sleeve cuff, and the robe beside it is complete with clean folds and an unbroken ink outline'),
 ('hero', 'strike'): ((740, 285, 280, 280), 'the outstretched fist is an empty clenched fist coming out of a complete wide sleeve cuff'),
 ('hera', 'ready'): ((130, 225, 280, 280), 'the raised fist at the left is an empty closed fist coming out of a complete sleeve, and the robe at the right is complete with clean folds and unbroken ink outlines'),
 ('hera', 'strike'): ((695, 285, 260, 260), 'the outstretched fist is an empty clenched fist with four clearly painted fingers and natural skin colour, coming out of a white inner cuff and a complete wide sleeve'),
 ('hera', 'cast'): ((325, 190, 280, 280), 'the raised hand in front of the chest makes an empty two-finger sign with index and middle finger pointing up, holding nothing, no stick and no rod, and the robe and shoulder behind it are complete with clean folds'),
 ('hera', 'walk'): ((325, 385, 250, 250), 'the hand hanging at the right is an empty relaxed hand below a complete sleeve cuff, and the robe, the belt and the small round gourd bottle beside it are complete with clean folds and unbroken ink outlines'),
 ('hero', 'hurt'): ((62, 315, 230, 230), 'the fist at the left is an empty clenched fist coming out of a complete wide sleeve, nothing below or above the fist'),
 ('hera', 'hurt'): ((565, 75, 230, 230), 'the raised fist is an empty clenched fist coming out of a white inner cuff and a complete wide sleeve, nothing below or above the fist'),
 ('hera', 'down'): ((750, 205, 400, 224), 'the long skirt of the lying figure has one smooth unbroken lower edge along the ground with clean folds and ink outline, and the ground below it is empty'),
}
def match(old, new, gain):                                                     # 顏色依原圖校正：布料與皮膚分開，手才不會跟著衣服變色
    flesh = lambda c: (c[..., 0] > 118) & (c[..., 0] > c[..., 1] + 12) & (c[..., 1] > c[..., 2] + 4) & (c[..., 0] - c[..., 2] < 105) & (c[..., 2] > 72); bg = np.median(np.concatenate([new[:6].reshape(-1, 3), new[:, :6].reshape(-1, 3)]), 0); thing = lambda c: np.abs(c - bg).max(2) > 26; sword = (old[..., 1] > old[..., 0] + 14) & (old[..., 1] > old[..., 2] + 3)
    s, t = flesh(new), flesh(old); cloth = thing(old) & thing(new) & ~s & ~t & ~cv2.dilate(sword.astype(np.uint8), np.ones((9, 9))).astype(bool); out = new * np.clip(gain, .8, 1.25)
    if cloth.sum() > 1500: a, b = new[cloth], old[cloth]; k = np.clip(b.std(0) / (a.std(0) + 1), .7, 1.4); out = (new - a.mean(0)) * k + b.mean(0); out = np.where(thing(new)[..., None], out, new * np.clip(gain, .9, 1.1))
    skin = new * np.clip((np.median(old[t], 0) + 4) / (np.median(new[s], 0) + 4), .84, 1.14) if s.sum() > 200 and t.sum() > 200 else new; w = cv2.GaussianBlur(cv2.morphologyEx(s.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5))).astype(np.float32), (0, 0), 1.4)[..., None]; return np.clip(out * (1 - w) + skin * w, 0, 255)
MIRROR = Image.FLIP_LEFT_RIGHT; turn = lambda im, pose: im.transpose(MIRROR) if pose == 'hurt' else im   # 受創的原圖面向另一邊，座標以翻過來的為準
jobs, meta = [], {}
for (who, pose), ((cx, cy, w, h), say) in FIX.items():
    for look in LOOKS:
        me = f'{who}_{look}' if look else who; path = f'{SUIT}/i_{me}_{pose}.png' if look else f'{BASE}/i_{who}_{pose}.png'; b = BOX[f'{who}_{pose}']; kb = (b[3] - b[1]) / Image.open(f'{SRC}/{who}.{pose}.webp').height; c = np.array([cx, cy]) * kb + b[:2]; im = turn(Image.open(path).convert('RGB'), pose); hw, hh = w * kb / 2, h * kb / 2
        r = [int(round(c[0] - hw)), int(round(c[1] - hh)), int(round(c[0] + hw)), int(round(c[1] + hh))]; r = [max(0, r[0]), max(0, r[1]), min(im.width, r[2]), min(im.height, r[3])]; W, H = r[2] - r[0], r[3] - r[1]; s = 480 / max(W, H); ow, oh = round(W * s / 16) * 16, round(H * s / 16) * 16; key = f'f_{me}_{pose}'; meta[key] = dict(rect=r, src=path)
        if MODE == 'crop':
            im.crop(r).resize((ow, oh), Image.LANCZOS).save(f'{CROP}/{key}.png')
            jobs.append(dict(id=key, w=ow, h=oh, seed=77, ref=[f'../../{CROP}/{key}.png'], refmax=480, prompt=f'This is a close-up detail of a character painting. Remove the sword, its blade, guard, handle and scabbard completely from this picture. Everything else keeps exactly the same position, shape, size and colours: {say}. Refined Chinese ink wash and gouache character painting, plain flat light grey background, no weapon anywhere. No text.'))
        else:
            f = f'{SUIT}/{key}.png'
            if not os.path.exists(f): print('缺', key); continue
            old = np.asarray(im.crop(r)).astype(np.float32); new = np.asarray(Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS)).astype(np.float32)
            edge = np.ones((H, W), bool); m = max(8, min(W, H) // 12); edge[m:-m, m:-m] = False; near = edge & (np.abs(old - new).mean(2) < 40); gain = (old[near].mean(0) + 4) / (new[near].mean(0) + 4) if near.sum() > 300 else np.ones(3)      # 明暗依四周對齊
            f1 = np.ones((H, W), np.float32); f1[:2] = 0; f1[:, :2] = f1[:, -2:] = 0; f1[-2:] = 0 if pose != 'down' else 1        # 倒地的劍貼著下緣：下緣不漸層，免得又混回來
            f1 = np.clip(cv2.distanceTransform((f1 > 0).astype(np.uint8), cv2.DIST_L2, 3) / (m * 1.6), 0, 1)[..., None]
            o = np.asarray(im).copy(); o[r[1]:r[3], r[0]:r[2]] = (old * (1 - f1) + match(old, new, gain) * f1).astype(np.uint8); turn(Image.fromarray(o), pose).save(f'{SUIT}/n_{me}_{pose}.png')
if MODE == 'crop': json.dump(jobs, open(os.path.join(HERE, 'fix.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(len(jobs), jobs[0]['w'], jobs[0]['h'])
else: json.dump(meta, open(f'{CROP}/meta.json', 'w')); print(len(meta))
