"""主角動作圖「沒有劍」的版本：只用來補被劍擋住的衣服與手（tools/disarm.py 會取用）。用法：python make_bare.py → bare.json"""
import json, os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); W2 = ['', 'can', 'xuan', 'bing', 'jin', 'xian', 'ming', 'ziwei']
SAY = {'guard': 'the fist on the left of the picture stays clenched in front of the body and the open hand on the right stays raised, both hands empty, and the chest, collar, belt and sleeves that the sword used to cover are now fully painted with clean folds and ink lines',
       'idle': 'the hand on the right of the picture hangs down beside the skirt as a loosely closed empty fist, and the belt, skirt and sleeve edge that the sword used to cover are now fully painted with clean folds and ink lines; nothing hangs from the belt except the small gourd bottle',
       'chop': 'both hands stay closed as empty fists in the same places, no pole, no stick and no scabbard anywhere, and the sleeves, belt and robe that the sword and its long handle used to cover are now fully painted with clean folds and ink lines'}
BASE = '../../.work/'
J = []
for p in SAY:
  for w, he in (('hero', 'man'), ('hera', 'woman')):
    for k in W2:
            say = SAY[p]; src = f'../../.work/{"paint" if k else "ready"}/i_{w}{"_" + k if k else ""}_{p}.png'; im = Image.open(os.path.join(HERE, src)); J.append(dict(id=f'n_{w}{"_" + k if k else ""}_{p}', w=im.width, h=im.height, seed=61, ref=[src], refmax=768, prompt=f'Remove the green sword, its guard and its handle completely from this picture. The {he} keeps exactly the same pose, face, hair, clothing, colours, position and size: {say}. Refined Chinese ink wash and gouache character painting, plain flat light grey background, no weapon anywhere. No text.'))
json.dump(J, open(os.path.join(HERE, 'bare.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(len(J))
