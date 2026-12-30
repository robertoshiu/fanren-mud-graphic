"""把衣裝站姿圖上的劍抹成底色，另存成只供參考的「衣服樣張」：動作圖拿它當第二張參考，才不會多畫一把劍。
用法：python unsword.py <繪製資料夾> <輸出資料夾>"""
import os, re, sys
import cv2, numpy as np
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
for f in sorted(os.listdir(SRC)):
    if not re.fullmatch(r'i_her[oa]_[a-z]+_idle\.png', f): continue
    a = cv2.imread(os.path.join(SRC, f)); H, W = a.shape[:2]; b, g, r = (a[..., i].astype(int) for i in range(3)); y, x = np.mgrid[0:H, 0:W]
    m = ((g > r + 14) & (g > b + 4) & (x > W * .62) & (y > H * .50)).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(m); k = 1 + int(np.argmax(st[1:, 4])); pts = np.argwhere(np.isin(lab, [i for i in range(1, n) if st[i, 4] > st[k, 4] * .05]))[:, ::-1]
    hull = cv2.minAreaRect(pts.astype(np.float32)); box = cv2.boxPoints((hull[0], (hull[1][0] + 14, hull[1][1] + 14), hull[2])); q = np.zeros((H, W), np.uint8); cv2.fillPoly(q, [box.astype(np.int32)], 255); bg = np.median(a[:40].reshape(-1, 3), 0); s = cv2.GaussianBlur(q, (0, 0), 1)[..., None] / 255.
    cv2.imwrite(os.path.join(OUT, f), cv2.inpaint(a, q, 7, cv2.INPAINT_TELEA) if f == 'i_hero_ziwei_idle.png' else np.uint8(a * (1 - s) + bg * s))   # 神甲的披風在劍後面，用披風的顏色補
