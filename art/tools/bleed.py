"""補滿畫邊：深色天空的場景，把邊緣露出的白紙補成鄰近的顏色。用法：python bleed.py <場景.webp> [只處理上方幾成，預設 0.42]"""
import sys, cv2, numpy as np
from PIL import Image
P = sys.argv[1]; TOP = float(sys.argv[2]) if len(sys.argv) > 2 else .42
a = np.asarray(Image.open(P).convert('RGB')); H, W = a.shape[:2]; h = int(H * TOP)
light = (cv2.GaussianBlur(a[:h], (0, 0), 2).min(2) > 168).astype(np.uint8); _, lab = cv2.connectedComponents(light)
edge = set(lab[0]) | set(lab[:, 0]) | set(lab[:, -1]); m = np.isin(lab, [k for k in edge if k]).astype(np.uint8); m = cv2.dilate(m, np.ones((25, 25), np.uint8))
small = cv2.resize(a[:h], (W // 4, h // 4), interpolation=cv2.INTER_AREA); sm = cv2.resize(m, (W // 4, h // 4), interpolation=cv2.INTER_NEAREST)
fill = cv2.resize(cv2.inpaint(small, sm, 6, cv2.INPAINT_TELEA), (W, h), interpolation=cv2.INTER_CUBIC).astype(np.float32); fill = cv2.GaussianBlur(fill, (0, 0), 5)
grain = a[:h].astype(np.float32) - cv2.GaussianBlur(a[:h].astype(np.float32), (0, 0), 5); fill += np.clip(np.roll(grain, W // 3, 1), -7, 7)        # 借別處的紙紋，補上的地方才不會太平滑
w = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 5)[..., None]; w = np.clip(w * 1.6, 0, 1) * np.clip((h - np.arange(h)) / (h * .3), 0, 1)[:, None, None]; o = a.copy(); o[:h] = np.clip(a[:h] * (1 - w) + fill * w, 0, 255)
Image.fromarray(o).save(P, quality=88, method=6); print(P, f'補了 {m.mean() * 100:.1f}%')
