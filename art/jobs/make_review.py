"""品質複檢後的重畫與補件：python art/jobs/make_review.py → art/jobs/review.json
重點：獸類出招不給參考圖（給了會連姿勢一起照抄）；補上通用人物的備戰姿勢與缺漏的出招。"""
import json, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import importlib.util
sp = importlib.util.spec_from_file_location('w', 'make_wave1.py'); W = importlib.util.module_from_spec(sp); sp.loader.exec_module(W)
KEEP, HURT, AN = W.KEEP, W.HURT, W.AN
IN = " The whole weapon and both of its ends stay completely inside the picture with a wide empty margin."
J = []; seed = 3000
RESEED = {'i_robber_guard': 3401, 'i_yuancha_guard': 3402, 'i_yinyue_guard': 3403, 'i_snake_strike': 3305, 'i_bee_strike': 3306}
def add(i, p, w, h, ref=None):
    global seed; seed += 1; d = dict(id=i, w=w, h=h, seed=RESEED.get(i, seed), prompt=p)
    if ref: d.update(ref=[f'../../.work/paint/{ref}.png'], refmax=704)
    J.append(d)
AB = " Extreme dynamic action pose, body stretched and off balance, strong diagonal line of motion, facing right. Entire creature visible with wide empty margin, even soft light, no cast shadow, plain flat light grey background. No text, no seal stamps, no blood."
LEAP = {
 'rabbit': "A grey spirit hare with white belly, black-tipped long ears and amber eyes in mid-leap attack: body fully stretched in the air, ears streaming back, both powerful hind legs kicking forward to the right.",
 'monkey': "A scruffy reddish-brown mountain monkey with a pale face and a long black-ringed tail in mid-leap: flying through the air to the right, both arms stretched forward with claws spread, legs trailing behind, screaming with bared teeth.",
 'boar': "A heavy bristled black wild boar with curved tusks charging to the right at full gallop: head lowered almost to the ground, all four legs gathered under the body in the air, bristles raised, small clods of earth kicked up behind.",
 'weasel': "A slender golden-yellow weasel with white belly and black-ringed bushy tail in a flying lunge to the right: long body stretched out straight like an arrow, front claws reaching, jaws wide open.",
 'snake': "A limbless snake: one single long smooth tube of a body, thick emerald-green scales with pale yellow-green belly, a pit viper with absolutely no legs, no feet, no claws and no arms. It strikes to the right: loose loops of the body lie on the left, the neck shoots forward in a long straight line through the air, head at the far right with jaws gaping wide and two long fangs.",
 'bee': "A giant honeybee insect with golden fuzzy thorax, black and gold banded abdomen and four translucent wings, flying steeply downward to the right, head low and wings raised high behind, abdomen arched up over the back ending in a short sharp stinger at the very tip of the tail, six thin insect legs spread. Short antennae. Nothing sticking out of the mouth.",
 'bat': "A large dark purple-brown bat swooping down steeply to the right: both leathery wings folded back in a sharp V, small clawed feet thrust forward, big ears flattened, mouth wide open with fangs, red eyes.",
 'hawk': "A fierce spirit hawk with slate-blue and ochre feathers and inky wing tips in a diving strike to the right: wings swept high and back, both yellow talons thrust far forward and open, hooked beak open, tail fanned.",
 'lizard': "A large grey-brown lizard armoured with rough stone-like plates lunging to the right: front half of the body reared up and thrown forward, jaws gaping, both front claws slashing, thick tail whipped up behind.",
 'golem': "A towering ancient stone guardian built of heavy rectangular weathered granite blocks with moss, flat angular carved stone mask face with two narrow slits of amber light, in a huge forward punch to the right: deep lunge, torso twisted, right stone fist far extended at the right side, left fist drawn back behind, stone dust bursting from the joints.",
 'dog': "A lean wild hound with dark bamboo-green fur, spiky green mane along the spine and yellow eyes in mid-leap to the right: all four legs off the ground, front claws reaching forward, jaws wide open.",
 'tiger': "A powerful spirit tiger with pale silver-white fur and inky black stripes and ice-blue eyes pouncing to the right: huge body stretched in mid-air, front claws spread wide, jaws roaring, tail lashing.",
 'bear': "A massive shaggy dark brown bear with a pale chest crescent reared up on its hind legs, leaning forward to the right and swinging one huge clawed front paw, the other paw raised, jaws roaring.",
 'turtle': "A huge ancient spirit tortoise with a craggy dark green moss-grown shell stamping forward to the right: front legs raised off the ground, long wrinkled neck shot far forward, beak snapping wide open.",
 'dragon': "A river dragon of Chinese legend with dark teal scales, pale belly, whiskers, small antlers and flowing dark mane surging to the right through the air: long serpentine body whipping in a big S wave, head and front claws thrust forward, jaws wide open.",
 'spider': "A giant glossy black cave spider with crimson markings and a cluster of red eyes leaping to the right: front four legs raised high and spread, fangs open, hind legs pushing off.",
 'qilin': "A majestic fire qilin of Chinese legend, deer-like armoured body with dark red scales, lion-like mane and tail of orange flame, two curved horns, charging to the right in a full bounding leap, head lowered with horns forward, flames streaming far behind.",
 'wraith': "A vengeful ghost in tattered translucent grey-blue shrouds with a shadowed hood, hollow glowing pale eyes and long thin clawed hands, swooping low to the right through the air: both arms stretched far forward to grab, mouth open in a scream, shrouds and cold blue mist streaming behind, no legs.",
 'fish': "A giant armoured spirit fish with dark slate-blue bony plates, pale belly and torn silk-like fins leaping to the right through the air: body bent like a drawn bow, jaws wide open full of sharp teeth, tail whipping.",
}
for k, v in LEAP.items(): add(f'i_{k}_strike', AN + v + AB, 896, 640)
# 有明顯瑕疵的人物姿勢
add('i_quhun_hurt', HURT.replace('left arm flung up', 'both arms flung up, no loose chains') + KEEP, 704, 768, 'i_quhun_idle')
add('i_youth_hurt', HURT + " Both hands empty, no sword in the hands; the only sword stays sheathed on his back." + KEEP, 704, 768, 'i_youth_idle')
add('i_lady_hurt', HURT + " She wears her full long ivory skirt reaching the shoes, not trousers. Exactly two arms and two hands." + KEEP, 704, 768, 'i_lady_idle')
add('i_elder_strike', "Fighting pose: the character lunges to the right swinging the long gnarled wooden staff with both hands in a wide arc, both ends of the full-length staff visible, robe and beard streaming." + IN + KEEP, 960, 704, 'i_elder_idle')
add('i_hanli_strike', "Fighting pose: the character steps forward and points to the right with two fingers of his right hand, left hand behind his back; three slender jade-green flying swords fly side by side in front of his hand, small and short." + IN + KEEP, 1024, 704, 'i_hanli_idle')
add('i_lihuayuan_strike', "Fighting pose: the character lunges to the right thrusting one straight sword of normal arm length in his right hand, elbow slightly bent, left hand raised behind." + IN + KEEP, 1024, 704, 'i_lihuayuan_idle')
add('i_robber_idle2', "Keep exactly the same man, face, mask, clothing, standing pose and painting style as the reference image. Only change one thing: he holds exactly one single sabre, in his right hand. His left hand is empty and relaxed. There is no second sabre. Plain flat light grey background. No text.", 576, 896, 'i_robber_idle')
# 原本沒有出招的人
add('i_merchant_strike', "Fighting pose: the character lunges clumsily to the right, shoving both palms forward with all his weight, sleeves flying, face red with effort." + KEEP, 832, 704, 'i_merchant_idle')
add('i_child_strike', "Fighting pose: the character lunges to the right swinging one short wooden stick in the right hand, brave shouting face." + IN + KEEP, 832, 704, 'i_child_idle')
add('i_lady_strike', "Fighting pose: the character steps to the right and sweeps her right palm forward, wide sleeves and long sash streaming, stern eyes, full long skirt." + KEEP, 832, 704, 'i_lady_idle')
# 備戰姿勢：交手空檔不再像閒站著
G = "Combat ready stance: the character faces right with knees bent, weight low, body turned sideways, alert fierce eyes, "
for k, v in {
 'guard': "holding his single long spear diagonally across the body with both hands, tip pointing up to the right.", 'robber': "right arm bent, holding one single intact broad sabre upright in front of his chest, one straight unbroken blade pointing up, left palm open behind him. Only one blade in the picture.", 'elder': "holding his long gnarled staff diagonally in front with both hands.",
 'daoist': "right hand raised in front with two fingers extended in a spell gesture, horsehair whisk held back in the left hand.", 'demon': "both clawed hands raised in front, fingers curled.", 'mojuren': "left palm raised in front, right hand hidden behind his back.",
 'hanli': "right hand raised in front with two fingers extended in a sword gesture, three slender jade-green flying swords hovering behind.", 'nangongwan': "both palms raised in front in a graceful guard, a faint crescent of pale light between them.", 'lihuayuan': "one straight sword held up in front in his right hand, left hand in a two-finger sword gesture.",
 'xiangzhili': "swaying like a drunkard, wine gourd raised in the left hand, right fist cocked.", 'yuancha': "both clawed gauntlets raised in front of his chest, a small dark crimson flame between them. No staff, no torch, no weapon, nothing behind him.", 'yinyue': "crouched like a wolf, one short curved silver sabre held forward in her right hand, left hand open. Only one blade in the picture, nothing behind her, no tail.",
 'ziling': "the long dark whip coiled in her right hand ready to strike, left hand raised.", 'dayan': "both hands raised with thin glowing teal threads stretched between the fingers.", 'baohua': "one hand raised with a flowering green vine curling around the arm.",
 'maliang': "one hand raised palm up with a swirl of red mist above it, the other behind his back, contemptuous look.", 'xianwei': "holding the single long gold-tipped halberd diagonally across the body with both hands.", 'xianren': "one palm raised in front with a soft golden glow, ribbon floating.", 'xiannv': "both hands raised in a graceful spell gesture, ribbons floating, a few white petals.", 'huayao': "both arms raised in front with thorny green vines curling around them."}.items():
    add(f'i_{k}_guard', G + v + IN + KEEP, 704, 768, 'i_robber_idle2' if k == 'robber' else f'i_{k}_idle')
json.dump(J, open('review.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print('複檢件', len(J))
