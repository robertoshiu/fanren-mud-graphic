"""抹掉畫裡的假字：框內比周圍深的筆畫以鄰近底色補平。用法：python wipe.py <原圖.png> x0,y0,x1,y1 [更多框…]"""
import sys, cv2, numpy as np
from PIL import Image
P = sys.argv[1]; a = np.asarray(Image.open(P).convert('RGB')).copy()
for q in sys.argv[2:]:
    x0, y0, x1, y1 = map(int, q.split(',')); r = a[y0:y1, x0:x1]; L = r.mean(2); m = (L < np.median(L) - 14).astype(np.uint8); m = cv2.dilate(m, np.ones((5, 5), np.uint8)); a[y0:y1, x0:x1] = cv2.inpaint(r, m, 4, cv2.INPAINT_TELEA)
Image.fromarray(a).save(P); print(P, '已抹平', len(sys.argv) - 2, '處')
