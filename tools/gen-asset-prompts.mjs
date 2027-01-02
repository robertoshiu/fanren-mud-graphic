#!/usr/bin/env node
// 從 core/content/looks.js 與 core/daemons/partner.js 產生 51 張立繪＋24 張寬幅水墨場景（共 75 張）Prompt 清單。
// 輸出：1) scratch/colab/jobs.json（不進 git） 2) assets/manifest.json（僅登錄磁碟實存 .webp，零死鏈）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOOKS } from '../core/content/looks.js';
import { PARTNER_WOMEN, PARTNER_APPEARANCES } from '../core/daemons/partner.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS_DIR = path.join(ROOT, 'assets');
const MANIFEST_PATH = path.join(ASSETS_DIR, 'manifest.json');
const DEFAULT_JOBS_OUT = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/343a1f8e-fac4-463f-a635-136c7154018a/scratch/colab/jobs.json';
const outArg = process.argv.indexOf('--out');
const JOBS_OUT = outArg >= 0 ? path.resolve(process.argv[outArg + 1]) : DEFAULT_JOBS_OUT;

const PORTRAIT_STYLE = 'Chinese xianxia ink-wash gongbi portrait painting, ethereal misty background, delicate silk brushwork, gold leaf accents, upper-body vertical composition, refined serene lighting, museum-grade guofeng digital painting, soft xuan paper texture, masterwork';
const SCENE_STYLE = 'Chinese xianxia panoramic shanshui ink-wash landscape painting, sweeping atmospheric perspective, layered misty mountains, delicate gold and mineral pigments, xuan paper texture, dramatic sky depth, no characters, no text, wide scenic vista';
const NEG_PROMPT = 'modern clothing, western fantasy, anime chibi, 3d render, plastic skin, blurry, distorted face, extra limbs, extra fingers, watermark, text, signature, logo, frame, border, split screen, photo';

const seedOf = (s) => {
  let h = 2166136261 >>> 0;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return (h % 90000000) + 1000;
};

// 18 要角專屬英文描述（忠於原著與 Phase 1 考據）
const LOOK_META = {
  hanli: { cn: '韓立', aliases: ['韓立', '韓天尊', '韓老魔', '輪迴殿主'], en: 'ordinary-looking composed male daoist cultivator in plain dark celadon green silk robes, black hair in simple jade crown, subtle emerald jade vial at waist, faint hovering bamboo flying swords in mist, calm shrewd eyes' },
  nangongwan: { cn: '南宮婉', aliases: ['南宮婉'], en: 'graceful peerless female immortal cultivator in snow-white palace silk dress with soft ice-blue sash ribbons, raven black hair pinned with silver hairpins, gentle poised expression, glowing translucent silk ribbons floating around shoulders' },
  mojuren: { cn: '墨居仁', aliases: ['墨居仁', '墨大夫'], en: 'aged scheming mortal physician elder with sharp narrow eyes and neatly trimmed white beard, wearing muted ochre-brown scholar robes, wooden medicinal gourd and herb pouch, calm eerie half-smile' },
  quhun: { cn: '曲魂', aliases: ['曲魂'], en: 'tall imposing dark-armored undead bodyguard cultivator, pale leaden skin with subtle arcane veins, deep indigo iron armor wrapped in dark chains, yellow daoist paper talisman strip on forehead, stoic glowing violet eyes' },
  lihuayuan: { cn: '李化元', aliases: ['李化元'], en: 'dignified middle-aged daoist sect elder in deep navy-blue and ivory robes with gold trim, silver-streaked beard and high daoist crown, holding white horsetail whisk, serene commanding aura' },
  xiangzhili: { cn: '向之禮', aliases: ['向之禮'], en: 'jovial chubby wandering old cultivator disguising immense power, worn bamboo conical hat, humble patched tan robes, bronze wine gourd hanging from waist, twinkling sly eyes and white beard' },
  yuancha: { cn: '元剎', aliases: ['元剎', '元剎聖祖'], en: 'fierce regal female demon ancestor, obsidian crimson silk battle dress, curved crimson demonic horns and translucent dark-red membrane wings unfurling behind, glowing ruby eyes, pale flawless skin, intimidating aura' },
  yinyue: { cn: '銀月', aliases: ['銀月'], en: 'alluring silver-haired fox spirit maiden, delicate white fox ears, flowing moon-silver long hair, indigo-and-white embroidered palace robes, ethereal ghostly silver fox tails swirling in moonlight' },
  ziling: { cn: '紫靈', aliases: ['紫靈', '汪凝'], en: 'breathtakingly graceful female cultivator in fitted deep-violet silk gauze dress, jet-black flowing hair with lavender hairpin, enchanting almond eyes, gently cradling a carved wooden pipa lute, subtle purple spirit glow' },
  dayan: { cn: '大衍神君', aliases: ['大衍神君'], en: 'translucent jade-tinted spirit sage elder with serene wisdom, flowing white hair and long beard, cyan-emerald daoist robes illuminated by spectral halo, miniature golden articulated wooden puppet floating nearby' },
  baohua: { cn: '寶花', aliases: ['寶花', '寶花始祖', '寶花分身'], en: 'ethereal peerless demon realm ancestor known as Wisdom Demon, wearing a serene pure plain white flowing silk dress, waist-length jet-black silk hair, breathtakingly beautiful calm face, delicate pale-pink sacred lotus petals swirling softly behind her' },
  maliang: { cn: '馬良', aliases: ['馬良'], en: 'cold ruthless true immortal man in obsidian-black and burnished-gold crimson-patterned silk robes, sharp cold slit eyes, dark hair bound high, faint crimson talismanic seal ring and dark-gold saber aura behind shoulders, clean pale face with zero blemishes' },
  guhuojin: { cn: '古或今', aliases: ['古或今'], en: 'supreme stern celestial emperor ancestor of time, solemn bearded patriarch in imperial obsidian-and-gold daoist robes, tall golden crown, glowing amber eyes, rotating intricate golden celestial clockwork sundial halo behind his head' },
  yudianzhu: { cn: '魚店主', aliases: ['魚店主', '魚店主（五光雷獸偽大乘）'], en: 'fierce proud pseudo-mahayana spirit entity merging five-colored peacock and thunder beast, dark-azure armored silk robes, violet lightning horns, radiant five-colored iridescent peacock tail feathers halo and arcing pale-violet thunderbolts' },
  yuanyao: { cn: '元瑤', aliases: ['元瑤'], en: 'serene exquisite female ghostly-dao cultivator in pale cyan-teal flowing silk dress, jade-white skin, calm clear eyes, ghostly jade-cyan yin-yang spirit flame hovering beside her slender hand' },
  bingfeng: { cn: '冰鳳', aliases: ['冰鳳'], en: 'aloof radiant ice phoenix maiden with crystalline pale-blue eyes and flowing silver-white hair, frost-white and glacier-blue feather palace robes, ethereal translucent crystalline ice-phoenix wings spreading gently behind' },
  lingyuling: { cn: '凌玉靈', aliases: ['凌玉靈'], en: 'heroic noble young sect heir in crisp white scholar-daoist robe and jade topknot crown, graceful sharp brows and star-bright eyes, subtle glowing silver-blue starlight motes orbiting her fingers' },
  xiedaoren: { cn: '蟹道人', aliases: ['蟹道人'], en: 'stoic imposing ancient daoist thunder puppet sovereign in heavy burnished dark-gold armored robes, bronzed skin, intense golden eyes, jagged golden heavenly tribulation lightning arcs crackling behind his broad shoulders' },
};

// 額外 33 位唯一道侶英文描述（對應 sanjie-partners / PARTNER_APPEARANCES）
const EXTRA_PARTNER_META = {
  'rj-leshangshi': { en: 'strikingly aloof steppe saintess in teal-green and gold-patterned daoist silk robe, tiny sacred bird crest mark between her brows, proud composed expression' },
  'rj-meining': { en: 'gentle delicate maiden in simple pale celadon-green silk robe, willow brows and expressive dark eyes, pure humble grace, soft river mist aura' },
  'rj-chen-qiaoqian': { en: 'dignified graceful young woman in soft pale-yellow daoist palace dress, clear watery eyes, poised aristocratic warmth, gentle nostalgic gaze' },
  'rj-dong-xuaner': { en: 'captivating youthful enchantress in rose-crimson gossamer silk dress, lively peach-blossom eyes, slight playful smile, fluttering pink silk ribbons' },
  'rj-yanli': { en: 'gentle warm-hearted female cultivator in pale jade-blue brocade dress, soft serene eyes, delicate graceful posture, calm oceanic aura' },
  'rj-wensiyue': { en: 'refined slender maiden in pale-blue water-sleeve silk robe, oval face, serene moonlit smile, soft rippling water reflection light' },
  'rj-mupeiling': { en: 'cool porcelain-skinned beauty in light-lavender silk palace dress, crisp sculpted features, faint aloofness hiding delicate resolve' },
  'rj-songyu': { en: 'tall luminous noblewoman in emerald-jade palace dress, bright resolute phoenix eyes, calm proud bearing, subtle sword-qi mist' },
  'rj-liumei': { en: 'mysterious veiled female cultivator with sheer white silk face veil, ink-drawn brows and deep obsidian eyes, flowing monochrome black-and-moon-white robes' },
  'rj-hanyunzhi': { en: 'cheerful spirited young woman in fresh light-green silk skirt, bright clear lively eyes, warm gentle smile, tiny spirit leaf hair ornament' },
  'rj-mingxin': { en: 'composed radiant elder woman in crimson-and-gold embroidered artisan palace robes, confident poised gaze, faint golden forge ember glow near fingertips' },
  'rj-yan-ruyan': { en: 'aristocratic ice-jade beauty in moon-white silver-embroidered brocade dress, refined delicate features, serene noble distance' },
  'rj-mo-caihuan': { en: 'sweet radiant mortal maiden in soft pale-pink silk dress, lightly pinned dark hair, clear autumn-water eyes, tender wistful smile' },
  'rj-mo-yuzhu': { en: 'poised gentle young woman in soft teal-green silk dress, calm intelligent eyes, graceful warm composure' },
  'rj-mo-fengwu': { en: 'bold spirited young heroine in scarlet-red tailored silk skirt and waist sash, bright slanted brows, dazzling lively eyes' },
  'rj-xin-ruyin': { en: 'delicate frail genius maiden in crisp white silk scholar dress with cyan trim, slightly pale complexion, brilliant starlight-bright eyes, subtle glowing formation runes floating nearby' },
  'rj-lin-yinping': { en: 'noble serene tribe saintess in silver-white and gold-trimmed ceremonial robes, jade forehead circlet, sculpted refined face, tranquil authority' },
  'rj-nie-ying': { en: 'graceful fair young woman in spring-green palace silk dress, gentle spring-breeze expression, green jade blossom hairpin' },
  'rj-zhong-weiniang': { en: 'spirited lively swordswoman in scarlet fitted daoist attire, high ponytail bound with gold ring, crisp bright eyes and confident smile' },
  'lj-bingpo-xianzi': { en: 'frosty breathtaking immortal lady in pure white wide-sleeve feathered robe, jet-black hair adorned with crystalline ice hairpins, subtle frost mist' },
  'lj-ying-xianzi': { en: 'bewitching graceful spirit lady in soft pink-violet brocade gauze dress, alluring slanted eyes, drifting cherry-blossom petals' },
  'lj-lan-yao': { en: 'pure serene young woman in sea-blue water-pattern silk robe, pearl hairpins in black hair, crystal-clear blue-star eyes' },
  'lj-liu-shuier': { en: 'pure aloof young fairy in pale ice-blue silk dress, clear luminous eyes, fair snow-white skin, soft drifting sea-frost particles' },
  'lj-lei-lan': { en: 'vibrant heroic woman in violet-gold fitted battle skirt, high sleek black ponytail, faint violet thunder arcs crackling near her bracelets' },
  'lj-ye-ying': { en: 'regal warm-hearted noble lady in soft lotus-pink palace dress, dignified exquisite face, faint warm golden phoenix-blood radiance' },
  'lj-zhu-guoer': { en: 'bright cheerful young woman in vermilion-red gold-trimmed short skirt, clear round eyes, rosy cheeks, energetic radiant smile' },
  'xj-ganjiuzhen': { en: 'cool enigmatic immortal woman in dark crimson-and-black fitted robe, holding a carved scarlet mask lightly near her cheek, breathtaking aloof beauty' },
  'xj-luyuqing': { en: 'quiet celestial beauty in sky-blue silver-trimmed immortal dress, jade-like pale face, subtle shimmering heterochromatic eyes, serene stillness' },
  'xj-miaofa-xianzun': { en: 'transcendent dignified immortal empress in spotless white wide-sleeve robe, tall jade hairpin chignon, serene all-seeing eyes, radiant faint gold aura' },
  'xj-chimeng': { en: 'radiant proud beauty in dazzling gold-and-crimson palace dress, ornate dangling gold hairpins, slender tall silhouette, fierce confident gaze' },
  'xj-yunni': { en: 'graceful composed elder immortal in pale gold flowing-cloud robe, luminous jade-like complexion, calm poised authority' },
  'xj-lanyan': { en: 'alluring delicate immortal woman in translucent aqua-blue gauze dress, creamy fair skin, subtle celestial-fox grace and expressive misty eyes' },
  'xj-bai-suyuan': { en: 'tranquil elegant immortal lady in pure white kingfisher-accented palace dress, serene cool beauty like winter spring water reflecting snow' },
};

const LOOK_TO_PERSON = {
  nangongwan: 'nangong-wan', ziling: 'ziling', yuanyao: 'yuanyao',
  bingfeng: 'bingfeng', lingyuling: 'rj-ling-yuling', yinyue: 'lj-yinyue', baohua: 'baohua',
};

// 12 基礎地貌 ＋ 12 名場面覆寫
const SCENE_DEFS = [
  // 12 基礎地貌保底
  { key: 'biome-mountain', match: 'biome', pattern: '^mountain$', en: 'towering misty karst immortal mountain peaks, ancient twisted pine trees clinging to cliffs, tiny cliffside pavilion, sea of soft clouds below' },
  { key: 'biome-sect', match: 'biome', pattern: '^sect$', en: 'grand tiered daoist mountain sect complex carved into dramatic cliffs, jade-tiled multi-story halls, winding stone stairways, floating spirit clouds' },
  { key: 'biome-town', match: 'biome', pattern: '^town$', en: 'historic bustling ancient Chinese cultivation market town, curved eaves wooden pavilions, warm paper lanterns along stone canal streets, hazy dusk mountains' },
  { key: 'biome-water', match: 'biome', pattern: '^water$', en: 'vast serene jade-blue spirit sea and misty lotus lakes, sheer misty island peaks rising from tranquil water, distant solitary wooden skiff, drifting clouds' },
  { key: 'biome-grove', match: 'biome', pattern: '^grove$', en: 'lush ancient bamboo and medicinal herb valley, glowing emerald spirit mist, mossy stepping stones, dappled sunbeams through tall bamboo canopy' },
  { key: 'biome-ice', match: 'biome', pattern: '^ice$', en: 'vast frozen polar glacier plateau, jagged translucent sapphire ice spires, aurora ribbons in pale indigo sky, swirling frost mist over snowfields' },
  { key: 'biome-steppe', match: 'biome', pattern: '^steppe$', en: 'expansive sweeping golden-green highland grasslands stretching to distant jagged mountains, drifting banners under dramatic wide sky, faint wind-blown grass' },
  { key: 'biome-volcano', match: 'biome', pattern: '^volcano$', en: 'dramatic volcanic caldera cliffs, glowing magma rivers carving obsidian basalt canyons, rising ember ash clouds, moody crimson-bronze haze' },
  { key: 'biome-demon', match: 'biome', pattern: '^demon$', en: 'ominous demon realm barren spires and twisted ancient deadwood, deep plum-crimson twilight mist, floating fractured obsidian monoliths, eerie blood-moon glow' },
  { key: 'biome-altar', match: 'biome', pattern: '^altar$', en: 'ancient circular carved stone teleportation altar floating atop a misty cliff summit, glowing golden daoist runes etched into weathered marble pillars, grand sky' },
  { key: 'biome-cave', match: 'biome', pattern: '^cave$', en: 'vast subterranean crystal cultivator cavern, glowing turquoise stalactites, ancient carved stone daoist gates, quiet underground spirit pool reflecting soft light' },
  { key: 'biome-void', match: 'biome', pattern: '^void$', en: 'infinite astral spatial rift canyon, shattered floating jade stone bridges drifting across deep indigo starry cosmos, shimmering golden-violet spatial ribbons' },
  // 12 大原著經典名場面覆寫（優先度高於基礎地貌）
  { key: 'scene-qixuan', match: 'room', pattern: 'qixuan|shenshou', en: 'secluded misty Seven Mysteries mountain valley, tranquil bamboo courtyard and medicine garden beside a stone cliff pavilion, gentle morning sunbeams through pine mist' },
  { key: 'scene-xuese', match: 'room', pattern: 'xuese', en: 'Bloody Forbidden Trial misty crimson-leafed ancient forest, towering giant spirit vines, glowing fog-shrouded marshes and crumbling ancient stone ruins' },
  { key: 'scene-tianxing', match: 'room', pattern: 'tianxing', en: 'monumental five-tiered circular island metropolis rising from an endless sapphire sea, concentric white-jade palaces and floating spirit airships amid golden clouds' },
  { key: 'scene-xutian', match: 'room', pattern: 'xutian', en: 'legendary Sky Void Palace split ice-and-fire corridor, left side crystalline blue glacier walls, right side roaring golden-crimson lava pillars meeting in ancient bronze hall' },
  { key: 'scene-kunwu', match: 'room', pattern: 'kunwu', en: 'colossal ancient nine-story bronze Demon-Suppressing Pagoda looming over misty dark peaks of Mount Kunwu, golden sealing chains swirling in storm clouds' },
  { key: 'scene-tianyuan', match: 'room', pattern: 'tianyuan', en: 'vast fortified immortal bastion Tian Yuan City spanning cloud-shrouded cliffs, towering white-jade defensive walls, soaring golden barrier rings and grand watchtowers' },
  { key: 'scene-guanghan', match: 'room', pattern: 'guanghan', en: 'ethereal Broad Cold Realm celestial herb garden and ancient jade star-astrolabe terrace, glowing silver moonlight mist, rare luminescent spirit flowers and crystal ruins' },
  { key: 'scene-minghe', match: 'room', pattern: 'minghe|kuling', en: 'silent eerie Nether River sweeping past dark rocky Bitter Spirit Island, pale jade ghost lanterns drifting across obsidian water, withered silver-bone trees in thick fog' },
  { key: 'scene-mojie', match: 'room', pattern: 'baohua|mojie-ancestor|liuji|yuanyan', en: 'majestic Demon Realm Ancestor sanctuary, floating black-jade palaces surrounded by swirling pale-pink sacred lotus petals and dramatic crimson-gold dusk clouds' },
  { key: 'scene-minghan', match: 'room', pattern: 'minghan|suiyue', en: 'frozen ancient Profound Cold Immortal Mansion, towering crystalline ice sword forest leading to a glowing golden timeless lantern hall suspended in swirling frost' },
  { key: 'scene-lunhui', match: 'room', pattern: 'lunhui|liudao', en: 'sublime Samsara Palace hall housing a gargantuan rotating stone Six-Paths Wheel floating over luminous obsidian mirror pools, soft golden-silver daoist mist' },
  { key: 'scene-tianting', match: 'room', pattern: 'tianting|time-sea|time-origin|lingxiao', en: 'grand Heavenly Court Lingxiao Palace overlooking the infinite shimmering golden Sea of Time Origin, colossal floating marble archways and cascading golden hourglass ripples' },
];

const jobs = [];
const portraitAliases = {};

// 1) 18 位要角
for (const key of LOOKS) {
  const meta = LOOK_META[key];
  if (!meta) throw new Error(`Missing LOOK_META for ${key}`);
  for (const a of meta.aliases) portraitAliases[a] = key;
  jobs.push({
    key,
    kind: 'portrait',
    name: meta.cn,
    genWidth: 768,
    genHeight: 1152,
    targetWidth: 512,
    targetHeight: 768,
    focusY: 0.24,
    seed: seedOf(`portrait:${key}`),
    prompt: `${meta.en}, ${PORTRAIT_STYLE}`,
    negativePrompt: NEG_PROMPT,
  });
}

// 2) 額外 33 位唯一道侶
const lookPersons = new Set(Object.values(LOOK_TO_PERSON));
const seenPartner = new Set();
for (const p of PARTNER_WOMEN) {
  const baseName = String(p.name || '').replace(/（.*?）|\(.*?\)/g, '').trim();
  const matchedLook = Object.entries(LOOK_TO_PERSON).find(([, pid]) => pid === p.personId)?.[0];
  if (matchedLook) {
    if (baseName) portraitAliases[baseName] = matchedLook;
    continue;
  }
  if (lookPersons.has(p.personId) || seenPartner.has(p.id)) continue;
  const extra = EXTRA_PARTNER_META[p.id];
  if (!extra) continue;
  seenPartner.add(p.id);
  const key = p.id;
  if (baseName) portraitAliases[baseName] = key;
  const appCn = PARTNER_APPEARANCES[p.id]?.appearance || '';
  jobs.push({
    key,
    kind: 'portrait',
    name: p.name,
    canonRef: appCn,
    genWidth: 768,
    genHeight: 1152,
    targetWidth: 512,
    targetHeight: 768,
    focusY: 0.24,
    seed: seedOf(`portrait:${key}`),
    prompt: `${extra.en}, ${PORTRAIT_STYLE}`,
    negativePrompt: NEG_PROMPT,
  });
}

// 3) 24 張寬幅水墨場景
for (const s of SCENE_DEFS) {
  jobs.push({
    key: s.key,
    kind: 'scene',
    match: s.match,
    pattern: s.pattern,
    genWidth: 1344,
    genHeight: 512,
    targetWidth: 1280,
    targetHeight: 480,
    seed: seedOf(`scene:${s.key}`),
    prompt: `${s.en}, ${SCENE_STYLE}`,
    negativePrompt: NEG_PROMPT,
  });
}

// 名場面規則排前，基礎地貌保底排後
const sceneRules = [
  ...SCENE_DEFS.filter((s) => s.match !== 'biome'),
  ...SCENE_DEFS.filter((s) => s.match === 'biome'),
].map(({ key, match, pattern }) => ({ match, pattern, key }));

// 寫入 scratch jobs.json
fs.mkdirSync(path.dirname(JOBS_OUT), { recursive: true });
fs.writeFileSync(JOBS_OUT, JSON.stringify({ version: 1, negativePrompt: NEG_PROMPT, count: jobs.length, jobs }, null, 2) + '\n', 'utf8');

// 更新 assets/manifest.json（僅保留磁碟實際存在的 webp）
fs.mkdirSync(ASSETS_DIR, { recursive: true });
const existing = fs.existsSync(MANIFEST_PATH) ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) : {};
const portraits = {};
const scenes = {};
for (const [k, v] of Object.entries(existing.portraits || {})) {
  if (v?.file && fs.existsSync(path.join(ASSETS_DIR, v.file))) portraits[k] = v;
}
for (const [k, v] of Object.entries(existing.scenes || {})) {
  if (v?.file && fs.existsSync(path.join(ASSETS_DIR, v.file))) scenes[k] = v;
}
const manifest = {
  version: 1,
  style: 'xianxia-ink-wash',
  portraitAliases,
  sceneRules,
  portraits,
  scenes,
};
fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

const pCount = jobs.filter((j) => j.kind === 'portrait').length;
const sCount = jobs.filter((j) => j.kind === 'scene').length;
console.log(`已產出 ${jobs.length} 筆生成任務（立繪 ${pCount} 張、場景 ${sCount} 張）-> ${JOBS_OUT}`);
console.log(`已更新 ${MANIFEST_PATH}（aliases ${Object.keys(portraitAliases).length}、sceneRules ${sceneRules.length}、實存立繪 ${Object.keys(portraits).length}、實存場景 ${Object.keys(scenes).length}）`);
