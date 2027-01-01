"""物品圖示：每張圖集 3×3 共九件，畫完由 art/tools/icons.py 切開、去背、合成一張大圖。執行後產生 items.json。
順序就是圖集裡由左到右、由上到下的順序；代號是 online/items.js 用的名稱。"""
import json
HEAD = "A game item icon sheet: exactly nine separate objects arranged in a neat 3 by 3 grid with wide empty gaps between them, each object whole, centred in its own cell and filling most of it, on one flat plain pale warm grey background with no frames, no lines, no shadows and no lettering. Painted in Chinese ink and thick opaque gouache with crisp dark ink outlines, rich mineral colours, bold readable silhouettes and clear highlights; ancient Chinese xianxia fantasy treasures of strictly ancient Chinese design, nothing Japanese and nothing European. "
ROW = "Top row, left to right: {}; {}; {}. Middle row, left to right: {}; {}; {}. Bottom row, left to right: {}; {}; {}."
S = {}
S['swords'] = [
 ('sword_wood', "a simple carved peach-wood practice sword, diagonal"), ('sword_iron', "a plain steel double-edged perfectly straight Chinese jian sword with leather grip, diagonal"), ('sword_jade', "a slender jade-green double-edged perfectly straight Chinese jian sword with silver guard and green tassel, diagonal"),
 ('sword_ice', "a pale blue ice crystal double-edged perfectly straight Chinese jian sword with frost mist, diagonal"), ('sword_thunder', "a violet double-edged perfectly straight Chinese jian sword wrapped in small lightning, diagonal"), ('sword_fire', "a red-hot double-edged perfectly straight Chinese jian sword with flames along the blade, diagonal"),
 ('sword_gold', "an ornate golden double-edged perfectly straight Chinese jian sword with a dragon guard, diagonal"), ('sword_dark', "a black jagged demonic double-edged perfectly straight Chinese jian sword with a dark red glow, diagonal"), ('sword_star', "a midnight-blue double-edged perfectly straight Chinese jian sword with stars and galaxy inside the blade, diagonal")]
S['materials'] = [
 ('ore_iron', "a rough lump of dark iron ore"), ('crystal_blue', "a cluster of glowing blue crystals"), ('crystal_green', "a cluster of glowing jade-green crystals"),
 ('herb_ginseng', "a ginseng root with leaves and red berries"), ('herb_lingzhi', "a lingzhi reishi fungus: a flat glossy red-brown kidney-shaped woody cap with concentric growth rings on a curved dark side stem, no white dots"), ('flame_red', "a floating ball of orange-red fire"),
 ('blood', "a small opaque white jade gourd-shaped bottle with dark red blood dripping from its mouth"), ('hide', "a tanned brown fur pelt spread flat with four short leg flaps"), ('egg', "a mottled purple oval monster egg resting on a tuft of white silk")]
S['blades'] = [
 ('blade_iron', "a crude iron woodcutter's chopping knife with a wooden handle, diagonal"), ('blade_dark', "a broad black iron Chinese dao sabre with a ring pommel, diagonal"), ('blade_blood', "a curved demonic dao sabre with a glowing blood-red edge, diagonal"),
 ('blade_moon', "a silver crescent moon-shaped throwing blade set with seven small star gems"), ('blade_gold', "an ornate golden dao sabre with cloud engravings, diagonal"), ('dagger', "a short black double-edged dagger with a faint purple glow, diagonal"),
 ('halberd', "a long Chinese ji halberd with a spear point and one crescent side blade, diagonal"), ('spear', "a white jade spear with a red horsehair tassel, diagonal"), ('swordset', "a fan-shaped spread of seven slender bamboo-green flying swords")]
S['staves'] = [
 ('staff_bamboo', "a green bamboo walking staff with a few leaves, diagonal"), ('staff_wood', "a gnarled spirit wood staff holding a glowing blue crystal in its twisted head, diagonal"), ('staff_gold', "a golden staff topped with a violet lightning orb in a ring, diagonal"),
 ('rod_wood', "a plain thick wooden fighting cudgel, diagonal"), ('rod_iron', "a heavy black iron cudgel with metal bands, diagonal"), ('rod_gold', "a golden cudgel carved with a coiling dragon, diagonal"),
 ('whip_rope', "a coiled brown hemp rope whip"), ('whip_silk', "a coiled pale jade-green silk whip with a silver handle"), ('whip_gold', "a coiled golden chain with a hooked tip")]
S['fists'] = [
 ('fist_cloth', "a pair of rough cloth hand wraps"), ('fist_iron', "a Chinese iron knuckle ring weapon with four finger holes"), ('fist_jade', "one armoured gauntlet of jade-green plates"),
 ('fist_gold', "one golden armoured gauntlet with a glowing palm"), ('hammer', "a huge stone-headed war hammer with bronze bands, diagonal"), ('ruler', "a flat green jade ruler with carved notches, diagonal"),
 ('drum', "a red war drum with golden studs and small lightning"), ('bell', "an ancient green bronze Chinese bell"), ('wheel', "a round golden ring-shaped flying wheel with blade teeth and blue light")]
S['banners'] = [
 ('banner_soul', "a black tattered triangular spirit banner on a short pole with purple smoke"), ('banner_blood', "a tattered dark red long banner on a bone pole"), ('banner_dragon', "a blue triangular silk flag embroidered with a small dragon"),
 ('fan_fire', "an open fan made of seven flame-coloured feathers"), ('fan_plain', "a white crane-feather fan with a jade handle"), ('umbrella', "a yellow silk ceremonial umbrella with golden tassels"),
 ('gourd_plain', "a brown calabash gourd with a red cord"), ('gourd_jade', "a celestial calabash gourd of green jade and gold, glowing"), ('ring_bird', "a red-gold bracelet shaped like a phoenix biting its tail")]
S['robes'] = [
 ('robe_hemp', "a folded coarse brown hemp robe"), ('robe_blue', "a blue Daoist robe with wide sleeves laid open"), ('robe_silk', "a white silk immortal robe with flowing ribbons laid open"),
 ('robe_gold', "a ceremonial robe of gold thread with cloud patterns laid open"), ('robe_fire', "a flame-red feather robe laid open"), ('armor_iron', "a dark iron Chinese lamellar armour vest"),
 ('armor_ice', "a pale blue ice-crystal scale armour vest"), ('armor_gold', "a golden immortal armour vest with a lion-face buckle"), ('armor_dark', "a black demonic armour vest with purple glow")]
S['wear'] = [
 ('scarf', "a folded teal cloth headscarf"), ('crown_jade', "a small white jade hair cap with a horizontal jade hairpin, ancient Chinese scholar style"), ('crown_gold', "a small golden flame-shaped Chinese hair crown with a red gem and a hairpin"),
 ('sandals', "a pair of woven straw sandals"), ('boots_cloth', "a pair of black cloth Chinese boots with white soles"), ('boots_cloud', "a pair of white and gold immortal boots with small curling clouds"),
 ('gloves_cloth', "a pair of grey cloth gloves"), ('bracers', "a pair of iron forearm bracers with straps"), ('belt_jade', "a coiled belt of white jade plaques with a gold buckle")]
S['ornaments'] = [
 ('mirror', "a round bronze mirror with a cloud-pattern rim and blue glow"), ('pendant', "a round green jade pendant with a red tassel"), ('mask', "a half-face mask of bronze and white jade"),
 ('feather_gold', "one large glowing golden feather, diagonal"), ('feather_peacock', "one peacock tail feather with a bright eye, diagonal"), ('collar', "a thick silver beast collar ring with small glowing gems"),
 ('lamp', "an ancient bronze oil lamp with a golden flame"), ('bottle_jade', "a small dark green jade bottle with a pale leaf pattern, softly glowing"), ('ring_jade', "a jade finger ring with a deep blue gem")]
S['vessels'] = [
 ('cauldron', "a three-legged bronze Chinese ding cauldron with two handles"), ('cauldron_blue', "a dark blue three-legged ding cauldron with ice-blue flames inside"), ('furnace', "a round bronze pill furnace with a lid and glowing vents"),
 ('mountain', "a miniature floating five-peaked rock mountain"), ('disc', "a round bronze formation disc with concentric rings and glowing blue inlay"), ('wheel_six', "a dark golden wheel with six spokes and a glowing hub"),
 ('seal_jade', "a square white jade seal with a carved lion on top"), ('seal_dark', "a square black seal with a horned demon beast on top and red glow"), ('chart', "a half unrolled scroll painting showing a glowing star map")]
S['orbs'] = [
 ('pearl_white', "a large glowing white pearl on a small cloud"), ('pearl_fire', "a red orb with fire swirling inside"), ('pearl_water', "a deep blue orb with waves swirling inside"),
 ('pearl_dark', "a black orb with purple mist swirling inside"), ('pearl_gold', "a golden orb with small lightning around it"), ('core_beast', "a rough cracked amber beast core glowing from inside"),
 ('lotus', "a dark crimson lotus flower with a glowing centre"), ('puppet', "a small jointed wooden puppet doll in ancient Chinese style"), ('puppet_core', "a mechanical heart of brass gears with a blue light inside")]
S['books'] = [
 ('book_blue', "an old Chinese thread-bound book with a blue cloth cover and an empty title strip"), ('book_red', "an old Chinese thread-bound book with a red cover and an empty title strip"), ('book_green', "an old Chinese thread-bound book with a green cover and an empty title strip"),
 ('book_gold', "a precious Chinese book with a gold brocade cover and jade clasps"), ('book_dark', "a sinister black leather Chinese book with purple smoke"), ('book_purple', "a Chinese thread-bound book with a violet cover scattered with silver stars"),
 ('book_old', "a bundle of torn yellowed old pages tied with string"), ('slip_jade', "a glowing green jade tablet slip"), ('scroll', "a rolled paper scroll with wooden ends and a red cord")]
S['papers'] = [
 ('talisman', "a yellow paper talisman strip with abstract red brush swirls"), ('letter', "a folded paper envelope with a red wax seal"), ('token_iron', "a black iron command token plaque with a tassel"),
 ('token_jade', "a green jade command token plaque with a tassel"), ('token_gold', "a golden command token plaque with cloud patterns and a tassel"), ('token_red', "a blood-red demonic command token plaque with horns"),
 ('key', "an ancient glowing bronze key"), ('box', "a carved dark wooden box with a brass lock"), ('pouch', "an embroidered cloth pouch full of glowing stones")]
S['pills'] = [
 ('pill_gold', "one round golden pill with a swirl pattern, glowing"), ('pill_red', "one round crimson pill with a swirl pattern, glowing"), ('pill_green', "one round jade-green pill with a swirl pattern, glowing"),
 ('pill_violet', "one round violet pill with a swirl pattern, glowing"), ('pill_white', "one round pearl-white pill with a swirl pattern, glowing"), ('pill_black', "one round black pill with a red swirl pattern"),
 ('pill_bottle', "a small white porcelain medicine bottle with a red cloth stopper"), ('powder', "an opened paper packet of green herbal powder"), ('nectar', "a jade cup of glowing milky white nectar")]
S['herbs'] = [
 ('herb_orchid', "a glowing blue orchid flower with leaves"), ('herb_vine', "a coiled green vine with small golden flowers"), ('herb_grass', "a tied bunch of glowing green spirit grass"),
 ('fruit_red', "a flame-red round fruit with two leaves"), ('fruit_green', "a cluster of three jade-green fruits with leaves"), ('lotus_root', "a translucent red crystal lotus root"),
 ('bamboo', "a short segment of golden bamboo crackling with small lightning"), ('wood', "a short log of dark spirit wood with one green sprout"), ('silk', "a skein of glowing red silk thread")]
S['minerals'] = [
 ('ore_gold', "a lump of rock with bright gold veins"), ('crystal_violet', "a cluster of glowing violet crystals"), ('crystal_red', "a cluster of glowing red crystals"),
 ('stone_jade', "a raw slab of white jade"), ('stone_black', "a glossy black stone with glowing red cracks"), ('ice_marrow', "a chunk of clear ice with blue light frozen inside"),
 ('sand', "a small heap of glittering silver sand"), ('water_drop', "one large floating dark blue water drop"), ('earth', "a handful of glowing golden-brown soil")]
S['essence'] = [
 ('flame_blue', "a floating ice-blue flame"), ('flame_violet', "a floating violet flame"), ('flame_ghost', "a floating pale green ghost flame"),
 ('blood_gold', "one large glowing drop of golden blood"), ('soul', "a wisp of pale blue soul smoke"), ('stele', "a small black stone stele with glowing cracks"),
 ('sphere', "an ancient bronze armillary sphere"), ('coffin', "a small dark wooden coffin bound with chains"), ('shard', "a broken fragment of an ancient bronze blade glowing green")]
S['beast'] = [
 ('hide_fine', "a rolled white striped beast pelt tied with a gold cord"), ('scale', "one large green dragon scale"), ('bone', "a carved white beast bone"),
 ('claw', "one big curved black claw set in gold, diagonal"), ('wing', "a pair of small silver-blue bird wings"), ('gear', "a ring of sharp golden teeth like a saw wheel"),
 ('beetle', "a golden beetle seen from above"), ('crab', "a golden crab seen from above"), ('tail', "a segmented white bone tail")]
S['food'] = [
 ('bun', "a stack of two dry flatbreads on a leaf"), ('rice_cake', "a glowing white rice cake on a green leaf"), ('pouch_beast', "a small green brocade sack tied with a cord and a soft glow"),
 ('charm', "a wooden sword-shaped charm with a red knot"), ('fang_token', "a wolf fang amulet on a leather cord"), ('eye', "a round purple crystal eye amulet"),
 ('needle', "a bundle of thin silver flying needles"), ('coin', "a string of ancient round bronze coins with square holes"), ('chain', "a coiled heavy black iron chain with a lock")]
# 考據不合的重畫；同名的以後面為準
S['fix_arms'] = [
 ('sword_gold', "an ornate golden double-edged perfectly straight Chinese jian sword with cloud engravings and a red tassel, diagonal"), ('staff_wood', "one single long straight spirit-wood staff whose forked top holds a glowing blue crystal, diagonal"), ('rod_wood', "one long straight wooden fighting staff with bronze bands, diagonal"),
 ('rod_iron', "one long straight black iron staff with bands, diagonal"), ('rod_gold', "one long straight golden staff engraved with a coiling dragon, diagonal"), ('whip_silk', "a long coiled pale jade-green silk whip with a silver handle"),
 ('gourd_plain', "a brown Chinese hulu calabash gourd with two round bulbs, a small one on top and a large one below, narrow waist tied with a red cord"), ('gourd_jade', "a celestial jade-green hulu calabash gourd with two round bulbs and a narrow waist, golden cloud ornaments, softly glowing"), ('drum', "a red lacquered Chinese barrel war drum with a cream leather skin and rows of golden studs on a small wooden stand, tiny lightning")]
S['fix_wear'] = [
 ('robe_blue', "an empty floor-length blue Daoist hanfu robe with very wide sleeves and pale collar"), ('robe_silk', "an empty floor-length white silk immortal hanfu robe with very wide sleeves and light blue sash"), ('robe_gold', "an empty floor-length golden brocade ceremonial hanfu robe with very wide sleeves, cloud patterns and red sash"),
 ('robe_fire', "an empty floor-length flame-red hanfu robe with very wide sleeves covered in fiery feathers"), ('armor_iron', "an empty ancient Chinese lamellar armour of small laced dark iron plates with skirt panels"), ('armor_dark', "an empty ancient Chinese lamellar armour of small laced black plates with purple glow"),
 ('armor_gold', "an empty ancient Chinese lamellar armour of small laced golden plates with red belt"), ('crown_jade', "a small white jade guan hair crown, a rounded ribbed cap pierced by a long horizontal jade hairpin"), ('crown_gold', "a small golden guan hair crown shaped like a flame with a red gem, pierced by a long horizontal golden hairpin, no face, no head")]
S['fix_books'] = [
 ('book_blue', "an ancient Chinese thread-bound book with a soft indigo blue cloth cover, visible white stitching along the right spine edge and one long empty title strip at the upper left"), ('book_red', "an ancient Chinese thread-bound book with a soft crimson red cloth cover, visible white stitching along the right spine edge and one long empty title strip at the upper left"), ('book_green', "an ancient Chinese thread-bound book with a soft jade green cloth cover, visible white stitching along the right spine edge and one long empty title strip at the upper left"),
 ('book_gold', "an ancient Chinese thread-bound book with a soft gold brocade cloth cover, visible white stitching along the right spine edge and one long empty title strip at the upper left and a green silk band"), ('book_dark', "an ancient Chinese thread-bound book with a soft black cloth cover, visible white stitching along the right spine edge and one long empty title strip at the upper left and wisps of purple smoke"), ('book_purple', "an ancient Chinese thread-bound book with a soft violet cloth cover, visible white stitching along the right spine edge and one long empty title strip at the upper left scattered with tiny silver stars"),
 ('slip_jade', "one long upright glowing green jade tablet slip with a red cord and tassel"), ('letter', "a tall upright ancient Chinese paper envelope with a vertical red band and an empty white strip"), ('token_iron', "a tall black iron command token plaque with a cloud border, completely blank centre and a red tassel")]
S['fix_vessels'] = [
 ('cauldron', "an ancient Chinese bronze ding tripod vessel with two upright loop handles, three straight legs and a band of taotie relief"), ('cauldron_blue', "a dark blue ding tripod vessel with two upright loop handles, three straight legs and ice-blue flames rising from it"), ('furnace', "a round-bellied bronze pill furnace with a domed lid, ring handles, three legs and glowing vents"),
 ('seal_jade', "a square white jade Chinese seal block with a carved crouching beast as its handle on top"), ('seal_dark', "a square black Chinese seal block with a carved dark red horned demon beast as its handle on top"), ('lamp', "an ancient Chinese bronze lotus-shaped oil lamp on a tall stand with a golden flame"),
 ('nectar', "a small footed jade wine cup without handles filled with glowing milky nectar and rising steam"), ('pill_bottle', "a small round white porcelain medicine flask with a narrow neck, one blue line and a red cloth stopper"), ('key', "a long simple ancient Chinese bronze key with a ring head, diagonal")]
S['fix_misc'] = [
 ('sandals', "a pair of ancient Chinese woven straw-rope sandals with rope thongs seen from above"), ('boots_cloth', "a pair of plain black ancient Chinese cloth boots with thick white soles, no laces"), ('boots_cloud', "a pair of white ancient Chinese immortal boots with upturned toes, golden soles and golden cloud trim, no laces"),
 ('gloves_cloth', "one plain grey cloth glove with a wrist wrap"), ('bracers', "a pair of iron forearm guards with leather straps"), ('fist_jade', "one armoured gauntlet glove of jade-green plates with gold trim and a glowing round gem on the back"),
 ('lotus_root', "a translucent red crystal lotus root rhizome of three plump segments with a cut end showing round holes"), ('wing', "a pair of spread silver-blue feathered wings only, no bird, no body"), ('coffin', "a long dark wooden coffin bound with iron chains and a yellow blank paper strip")]
# 引擎 v157 的新物品：現有圖示代替不了的九件
S['v157'] = [
 ('stinger', "one long curved purple scorpion tail stinger needle with venom glowing at the tip, diagonal"), ('fang', "one large smooth white jade beast fang with a thin gold band, diagonal"), ('bowl', "a round golden Buddhist alms bowl with a soft golden glow, cloud relief around the rim"),
 ('armillary', "an ancient Chinese bronze armillary sphere of nested rings around a small glowing moon pearl on a dragon stand"), ('umbrella_jade', "an open ancient Chinese oil-paper parasol of translucent jade-teal crystal silk with a slim bamboo handle, seen from the side"), ('shield_scale', "a tall oval shield covered in clear iridescent pale blue moth-shell scales with a silver rim"),
 ('mountain_jade', "a small miniature mountain of glowing teal-green jade with sharp peaks and a wisp of cloud"), ('duo', "a strange black iron hooked short blade weapon with a crescent hand guard and a dragon-head hilt, diagonal"), ('scroll_swords', "a hanging silk scroll painting half unrolled, many tiny glowing silver swords flying out of it")]
REF = {'swords', 'blades', 'fix_arms', 'fix_wear', 'fix_books', 'fix_vessels', 'fix_misc'}                                                  # 有輪廓草圖的圖集（art/tools/item_sketch.py）
KEEP = "Repaint this rough layout as finished artwork; keep every object's position, angle, straight or curved shape and proportions exactly as in the reference image. "
J = [dict(id=f'i_{k}', w=960, h=960, seed=5000 + n, **(dict(ref=[f'../../.work/lay/i_{k}.png'], refmax=704) if k in REF else {}), prompt=(KEEP if k in REF else '') + HEAD + ROW.format(*[d for _, d in L])) for n, (k, L) in enumerate(S.items())]
if __name__ == '__main__':
    json.dump(J, open('items.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); json.dump({f'i_{k}': [n for n, _ in L] for k, L in S.items()}, open('items-order.json', 'w'), indent=0); print(len(J), '張圖集', sum(len(L) for L in S.values()), '件')
