"""把一批人物原畫轉成線上版素材，並量出腳底位置與姿勢比例，寫成 cast.json。
用法：python cast.py <繪製資料夾> <輸出資料夾> <birefnet.onnx> <depth.onnx> [只處理的代號…]
比例：同一人物各姿勢以頭部大小對齊，不以圖高對齊，弓步才不會突然變高。
"""
import json, os, re, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sprite import cut
SRC, OUT, SEG, DEP = sys.argv[1:5]; ONLY = set(sys.argv[5:]); HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(OUT, exist_ok=True)
book = os.path.join(OUT, 'cast.json'); data = json.load(open(book)) if os.path.exists(book) else {}
FLIP = {'hero_hurt', 'quhun_hurt', 'elder_hurt', 'daoist_hurt', 'child_hurt', 'lady_hurt', 'demon_hurt', 'lizard_down', 'mingchong_down', 'hera_hurt', 'youth_hurt', 'maid_hurt', 'xiaojin_hurt', 'ekuai_hurt', 'leilan_hurt'}       # 原畫方向畫反的，鏡射成朝右受擊
MAGIC = {f'{w}_{p}' for w, ps in {'shuizun': 'strike', 'yinzun': 'idle strike guard', 'huajing': 'idle strike', 'mozhu': 'strike guard', 'mulan': 'strike', 'xuehou': 'idle strike guard', 'guhuang': 'strike', 'maliang': 'strike guard', 'xianren': 'strike guard', 'xiannv': 'strike guard',
         'dayan': 'strike guard', 'nangongwan': 'strike guard', 'baohua': 'strike', 'ziling': 'strike', 'yuancha': 'strike guard', 'xuangu': 'strike guard', 'demon': 'strike', 'yuanyao': 'idle strike', 'lingyu': 'idle strike', 'leshang': 'strike', 'bingfeng': 'strike', 'guimu': 'idle strike', 'ganjiu': 'strike', 'xinru': 'idle strike', 'wangtian': 'idle strike', 'xiaojin': 'strike', 'xiongshan': 'strike', 'shichuan': 'idle strike', 'guqian': 'strike',
         'tianjiang': 'strike', 'guhuo': 'idle strike', 'jinyuan': 'idle strike', 'qiling': 'idle strike hurt', 'shiling': 'strike', 'heidao': 'strike', 'husan': 'strike', 'heifeng': 'strike', 'xingmo': 'idle strike', 'laozu': 'strike', 'jiaochi': 'strike', 'duoyan': 'strike', 'jingyi': 'idle strike', 'tiechi': 'idle', 'moyuan': 'strike', 'mukui': 'strike'}.items() for p in ps.split()}   # 帶法術效果的姿勢
SKIP = {'wang_ready', 'youth_ready', 'maid_ready'}  # 多畫了一把劍，改以格擋姿勢起手
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('i_') and f.endswith('.png')): continue
    who, pose = f[2:-4].rsplit('_', 1)
    if re.match('her[oa]_', who): continue                                  # 主角的衣裝由 dress.py 處理
    if ONLY and who not in ONLY: continue
    if f'{who}_{pose}' in SKIP: continue
    dst = os.path.join(OUT, f'{who}.{pose}'); src = os.path.join(SRC, f)
    fresh = ONLY or not os.path.exists(dst + '.webp')
    if not fresh and pose != 'down' and 'area' in data.get(who, {}).get(pose, {}) and (pose != 'idle' or 'face' in data[who]): continue
    if fresh and f'{who}_{pose}' in FLIP: src = os.path.join(OUT, '.flip.png'); Image.open(os.path.join(SRC, f)).transpose(Image.FLIP_LEFT_RIGHT).save(src)
    info = cut(src, dst, SEG, DEP, 768, f'{who}_{pose}' in MAGIC) if fresh else None
    if fresh: os.replace(dst + '.color.webp', dst + '.webp'); os.replace(dst + '.normal.webp', dst + '.n.webp')
    if fresh and pose == 'strike' and os.path.exists(os.path.join(OUT, f'{who}.idle.webp')) and data.get(who, {}).get('idle', {}).get('wide', 0) > .85:
        # 獸類出招沒有參考圖，毛色會略偏：把色彩的平均與對比校回站姿（取七成，保留筆觸）
        s = Image.open(dst + '.webp').convert('RGBA'); g = Image.open(os.path.join(OUT, f'{who}.idle.webp')).convert('RGBA'); sa, ga = (np.asarray(x).astype(np.float32) for x in (s, g)); sm, gm = sa[..., 3] > 230, ga[..., 3] > 230
        mu, sd, mg, sg = sa[sm][:, :3].mean(0), sa[sm][:, :3].std(0) + 1, ga[gm][:, :3].mean(0), ga[gm][:, :3].std(0) + 1; fix = (sa[..., :3] - mu) * np.clip(sg / sd, .8, 1.25) + mg
        sa[..., :3] = sa[..., :3] * .3 + fix * .7; Image.fromarray(sa.clip(0, 255).astype(np.uint8), 'RGBA').save(dst + '.webp', quality=92, method=6, exact=True)
    for e in ('.webp', '.n.webp'):                                     # 橫躺的圖很寬：限制像素，省下載與顯示記憶體
        q = Image.open(dst + e)
        if q.width > 1100: q.resize((1100, round(q.height * 1100 / q.width)), Image.LANCZOS).save(dst + e, quality=92, method=6, exact=True)
    a = np.asarray(Image.open(dst + '.webp').convert('RGBA'))[..., 3] > 110; H, W = a.shape
    low = np.where(a[int(H * .93):].any(0))[0]; rows = np.where(a.any(1))[0]; raw = Image.open(os.path.join(SRC, f))
    # 同一人物不論什麼姿勢，剪影面積大致相同：用面積換算比例，弓步、倒地就不會忽大忽小
    data.setdefault(who, {})[pose] = {'foot': .5 if pose == 'down' else round(float((low.min() + low.max()) / 2 / W), 3), 'wide': round(W / H, 3), 'span': round(float((low.max() - low.min()) / H), 3), 'area': round(float(a.sum()) / H / H, 4)}
    if info and f'{who}_{pose}' in MAGIC: data[who][pose].update(foot=round(info['foot'], 3), span=round(info['span'], 3), area=round(data[who][pose]['area'] * info['body'], 4))   # 比例只看身體，不算效果
    if pose == 'idle':                                                # 頭像位置：人取頂端，獸取最前端（圖朝右）
        ys, xs = np.nonzero(a); human = W < H * .85
        if human: m = (ys > H * .035) & (ys < H * .125); data[who]['face'] = [round(float(np.median(xs[m]) / H), 3), .090, .175]
        else: m = xs > W * .70; data[who]['face'] = [round(W * .80 / H, 3), round(float(np.median(ys[m]) / H), 3), .56]
    if fresh: json.dump(data, open(book, 'w'), indent=1, ensure_ascii=False)
    print(who, pose, (W, H), data[who][pose], flush=True)
# 以臉高校準：同一人每個姿勢的頭要一樣大。剪影面積會被衣袍與兵器影響，只當備援。臉部偵測 YuNet（MIT），躺姿與仰頭先轉正再找
FACE = os.environ.get('YUNET')
if FACE:
    import cv2
    det = cv2.FaceDetectorYN.create(FACE, '', (320, 320), .5, .3, 50)
    for who, ps in data.items():
        for p, q in ps.items():
            if p in ('face', 'moved', 'grow') or 'head' in q or not os.path.exists(os.path.join(OUT, f'{who}.{p}.webp')): continue
            im = Image.open(os.path.join(OUT, f'{who}.{p}.webp')).convert('RGBA'); flat = Image.new('RGB', im.size, (200, 200, 200)); flat.paste(im, (0, 0), im); best = (0, 0)
            for r in {'down': (-90, -75, -105), 'hurt': (0, -30, 30, -60, 60)}.get(p, (0,)):
                a = np.asarray(flat.rotate(r, expand=True, fillcolor=(200, 200, 200)))[:, :, ::-1].copy(); det.setInputSize((a.shape[1], a.shape[0])); f = det.detect(a)[1]
                for b in (f if f is not None else ()): best = max(best, (float(b[14]), float(b[3])))
            q['head'] = round(best[1] / im.height, 4) if best[0] > .75 else 0
# 量不準的（低頭、被頭髮或法術擋住），以頭的大小目測校正
TUNE = {'molady_strike': 1.25, 'guqian_strike': 1.25, 'chengtian_strike': 1.20, 'wangtian_strike': 1.28, 'dongxuan_strike': 1.12, 'yuanyao_strike': 1.10, 'heidao_strike': 1.12, 'bingfeng_strike': 1.08, 'yecha_strike': 1.08, 'heidao_hurt': .87, 'laozu_hurt': .90, 'guimu_strike': .86, 'xiongshan_hurt': .94}
FACEX = {'guhuo': .10, 'leshang': .084}                                    # 頭旁有大件物品（金輪、神鳥杖）的，頭像往臉的方向移
for who, dx in FACEX.items():
    if who in data and not data[who].get('moved'): data[who]['face'][0] = round(data[who]['face'][0] + dx, 3); data[who]['moved'] = 1
for who, ps in data.items():
    for p, q in ps.items():
        if p not in ('face', 'moved', 'grow') and 'area' in q and 'area' in ps.get('idle', {}):
            q['h'] = round((ps['idle']['area'] / q['area']) ** .5, 3)
            a, b = ps['idle'].get('head'), q.get('head')
            if a and b and p != 'idle' and ps['idle']['wide'] < .85:
                A, F = q['h'], a / b                                          # 出招時衣袍與兵器讓剪影偏大、面積法低估；側臉與仰頭讓臉偏高、臉部法低估
                q['h'] = round(A ** .5 * F ** .5 if p == 'down' else min(1.12, F ** .8 * A ** .2) if F >= A else (A * max(F, .82 * A)) ** .5, 3)
            q['h'] = round(q['h'] * TUNE.get(f'{who}_{p}', 1), 3)
            if p == 'down': q['h'] = round(min(q['h'], 1.25 * max(1, ps['idle']['wide']) / q['wide']), 3)      # 躺平後的長度有上限
if os.path.exists(os.path.join(OUT, '.flip.png')): os.remove(os.path.join(OUT, '.flip.png'))
json.dump(data, open(book, 'w'), indent=1, ensure_ascii=False)
js = ',\n'.join('  %s: { face: %s,%s poses: { %s } }' % (w, json.dumps(ps.get('face')), ' grow: %s,' % ps['grow'] if 'grow' in ps else '', ', '.join('%s: [%s, %s, %s]' % (p, q.get('rel', q.get('h', 1)), q['foot'], q['span']) for p, q in ps.items() if p not in ('face', 'moved', 'grow'))) for w, ps in sorted(data.items()))
open(os.path.join(HERE, '..', '..', 'online', 'cast.gen.js'), 'w', encoding='utf-8').write('// 由 art/tools/cast.py 產生，請勿手改。每個姿勢：[相對站姿的高度, 腳底中心在圖寬的位置, 腳距]\nexport const MEASURED = {\n' + js + '\n};\n')
