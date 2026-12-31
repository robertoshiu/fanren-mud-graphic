"""切圖在原圖裡的位置：先縮小找大概，再逐像素對準。place 回傳 x0, y0, 縮放, 原圖上同一塊的顏色。"""
import cv2, numpy as np
from PIL import Image
def crop_of(im, src, flip):                                                   # 切圖當初取自原圖的哪一塊
    S = Image.open(src).convert('RGB'); S = S.transpose(Image.FLIP_LEFT_RIGHT) if flip else S; s = np.asarray(S, np.uint8); return s
def place(cutim, px, src, flip):
    s = crop_of(None, src, flip); k = px / cutim.height; w = round(cutim.width * k); t = cutim.resize((w, px), Image.BICUBIC); a = np.asarray(t); al = (a[..., 3] > 200).astype(np.uint8); f = .5; S2, T2, M2 = (cv2.resize(x, None, fx=f, fy=f, interpolation=cv2.INTER_AREA) for x in (s, a[..., :3].copy(), al * 255)); pad = 12; S2 = cv2.copyMakeBorder(S2, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    r = cv2.matchTemplate(S2, T2, cv2.TM_SQDIFF, mask=(M2 > 200).astype(np.uint8)); _, _, loc, _ = cv2.minMaxLoc(r); x, y = round((loc[0] - pad) / f), round((loc[1] - pad) / f)
    S1 = cv2.copyMakeBorder(s, 40, 40, 40, 40, cv2.BORDER_REPLICATE)[y + 36:y + 44 + px, x + 36:x + 44 + w]; r = cv2.matchTemplate(S1, a[..., :3].copy(), cv2.TM_SQDIFF, mask=al); _, _, loc, _ = cv2.minMaxLoc(r); x, y = x + loc[0] - 4, y + loc[1] - 4
    raw = cv2.copyMakeBorder(s, 40, 40, 40, 40, cv2.BORDER_REPLICATE)[y + 40:y + 40 + px, x + 40:x + 40 + w]; return x, y, k, np.asarray(Image.fromarray(raw).resize(cutim.size, Image.LANCZOS))
