// Tạo ảnh thật (photorealistic) cho 663 thẻ của Bé Khám Phá 3 Tuổi bằng FLUX-1-schnell / DeepInfra.
// Chạy:
//   $env:DEEPINFRA_API_KEY = '...'
//   node scripts/generate-photo-cards.mjs [--topics slug1,slug2] [--ids id1,id2] [--limit N]
//                                          [--concurrency 4] [--steps 4] [--force] [--dry-run]
// Khóa API chỉ đọc từ biến môi trường, không ghi vào mã nguồn hay file log.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG } from '../src/data/catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'cards-photo');
const PROMPT_FILE = path.join(__dirname, 'photo-card-prompts.json');
const STATE_FILE = path.join(__dirname, 'photo-card-state.json');
const RUNTIME_MANIFEST = path.join(ROOT, 'src', 'generated-photo-cards.js');
const API_URL = 'https://api.deepinfra.com/v1/inference/black-forest-labs/FLUX-1-schnell';
const MODEL = 'black-forest-labs/FLUX-1-schnell';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};
const width = Number(option('width', '1024'));
const height = Number(option('height', '1024'));
const steps = Number(option('steps', '4'));
const concurrency = Math.max(1, Math.min(8, Number(option('concurrency', '4'))));
const maxAttempts = Math.max(1, Number(option('max-attempts', '4')));
const variant = Math.max(0, Math.floor(Number(option('variant', '0')) || 0));
const force = flag('force');
const dryRun = flag('dry-run');

const PHOTO = 'A real-life photograph, not an illustration, not a cartoon, not a drawing, not a painting, not a 3D render. Natural true-to-life colors, realistic textures, professional photography, crisp detail, sharp focus on the main subject, balanced square composition.';
const NO_MARKS = 'No caption, no subtitle, no watermark, no brand logo, no decorative outer border.';

// Không tạo ảnh AI cho thẻ này: nhãn "Lả lơi" không phù hợp với trẻ 2–4 tuổi.
// Giữ nguyên SVG gốc làm phương án an toàn; cần chủ máy quyết định đổi hoặc bỏ nhãn.
const EXCLUDED = {
  'cam-xuc:flirty': 'Nhãn "Lả lơi" không phù hợp với trẻ 2–4 tuổi; giữ SVG gốc.',
};
// Hai chủ đề này là sơ đồ dạy học cần hình học/số lượng chính xác tuyệt đối.
// FLUX-1-schnell thử nghiệm tạo ảnh nhưng sai số chấm và một số hình; giữ SVG gốc.
const KEEP_SVG_TOPICS = {
  'hinh-khoi': 'FLUX-1-schnell vẽ sai một số hình (trapezoid, lục giác, bán nguyệt…) hoặc ra 3D render; SVG gốc chính xác hơn.',
  'the-cham-1-10': 'FLUX-1-schnell đếm sai số chấm ở mẫu 1/4/7/10; giữ SVG gốc để không dạy bé sai số lượng.',
};

const pretty = (slug) => slug.replaceAll('-', ' ');
const withA = (noun) => `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;

// Tên hiển thị tiếng Việt đôi khi khác slug tiếng Anh; các mục dưới đây ưu tiên nghĩa bé nhìn thấy.
const ANIMAL_OVERRIDES = {
  'dong-vat-nuoi:hen': 'a brown hen with soft feathers',
  'dong-vat-nuoi:ox': 'a strong ox with curved horns',
  'dong-vat-nuoi:cow': 'a healthy black-and-white dairy cow with a visible udder',
  'dong-vat-nuoi:buffalo': 'a Vietnamese water buffalo with dark grey skin and large curved horns',
  'dong-vat-nuoi:pig': 'a healthy pink domestic pig standing naturally, with one head, one snout and two ears',
  'dong-vat-hoang-da:orca': 'an orca',
  'dong-vat-hoang-da:sika-deer': 'a spotted sika deer',
  'dong-vat-hoang-da:moose': 'a large bull moose with broad antlers',
  'dong-vat-hoang-da:panther': 'a black panther',
  'dong-vat-hoang-da:mole': 'a European mole with dark velvety fur, tiny hidden eyes, no visible ears, a long pink pointed snout and broad paddle-shaped front paws',
  'dong-vat-co-canh:oriole': 'a small bright yellow canary bird',
  'dong-vat-co-canh:crane-bird': 'a red-crowned crane with long legs',
  'dong-vat-co-canh:kiwi-bird': 'a brown kiwi bird with a long slender beak',
  'dong-vat-co-canh:peacock': 'a peacock displaying its colorful tail feathers',
  'dong-vat-co-canh:toucan': 'a toucan with a large colorful bill',
  'dong-vat-co-canh:vulture': 'a vulture with a bare head perched on a rock',
  'dong-vat-co-canh:swallow': 'a small barn swallow perched on a branch',
  'dong-vat-co-canh:seagull': 'a white seagull standing near the sea',
  'dong-vat-duoi-nuoc:sperm-whale': 'a giant sperm whale with a huge block-shaped head, a narrow lower jaw and dark grey wrinkled skin',
  'dong-vat-duoi-nuoc:octopus': 'a common octopus with exactly eight distinct tentacles lined with suction cups, spread on the seabed',
  'dong-vat-duoi-nuoc:squid': 'a whole longfin squid seen from the side, with a long pointed mantle, two eyes on its head and a crown of ten short arms and two longer feeding tentacles in front of the mantle',
  'dong-vat-duoi-nuoc:crab': 'a red rock crab seen from above on the seabed, with exactly two symmetrical claws, six walking legs, one pair of stalked eyes and a broad oval shell',
  'dong-vat-duoi-nuoc:lobster': 'a whole cooked red lobster seen from above, with two large claws, long antennae, a segmented body and a broad fan-shaped tail',
  'dong-vat-duoi-nuoc:seal': 'a seal resting on a natural rocky shore',
  'dong-vat-duoi-nuoc:walrus': 'a walrus resting on a natural icy shore',
  'dong-vat-duoi-nuoc:clownfish': 'an orange clownfish with white stripes',
  'dong-vat-duoi-nuoc:starfish': 'a colorful starfish on a natural seabed',
  'con-trung:red-bug': 'a red cotton stainer bug with a flat oval red body, six thin legs, short antennae and dark wing pads',
  'con-trung:scarab-beetle': 'a metallic green scarab beetle',
  'con-trung:stag-beetle': 'a large stag beetle with prominent antlers',
  'con-trung:firefly': 'a firefly with a softly glowing abdomen at dusk',
  'con-trung:stink-bug': 'a stink bug with a shield-shaped body',
  'con-trung:praying-mantis': 'a green praying mantis with a triangular head, long thin body, and two folded grasping forelegs held up in front, standing upright',
  'con-trung:spider': 'a large brown orb-weaver spider with eight clearly separated long legs and a rounded abdomen',
  'con-trung:scorpion': 'a scorpion with two pincers and a curved segmented tail',
  'con-trung:centipede': 'a centipede with a long segmented body and many small legs',
  'con-trung:worm': 'an earthworm with a long soft pink segmented body, a small swollen band, and completely legless and eyeless',
  'con-trung:snail': 'a garden snail with a spiral shell and soft eyestalks',
  'con-trung:flea': 'a wingless flea in side profile, with a small reddish-brown laterally flattened body, six legs and two exceptionally long hind legs for jumping',
  'con-trung:termite': 'a pale cream worker termite seen from above, with a soft rounded segmented abdomen, a broad waist and six short legs, no wings',
  'con-trung:cicada': 'a stout dark brown cicada seen from above, with a wide blunt head, short antennae, clear veined wings folded over a broad abdomen',
};

function animalPrompt(topic, slug) {
  const id = `${topic}:${slug}`;
  const subject = ANIMAL_OVERRIDES[id] || withA(pretty(slug));
  if (topic === 'con-trung') {
    return `Extreme macro wildlife photograph of ${subject} resting naturally on a fresh green leaf, the whole small creature clearly visible, large in the frame and centered, anatomically correct natural body and appendages for this species, fine realistic surface detail, soft outdoor daylight, clean softly blurred natural green background. ${PHOTO} ${NO_MARKS}`;
  }
  if (id === 'dong-vat-duoi-nuoc:seal' || id === 'dong-vat-duoi-nuoc:walrus') {
    return `Real wildlife photograph of ${subject}, the whole marine mammal clearly visible and centered, natural realistic pose and authentic skin texture, natural outdoor shallow coastal background softly blurred, soft natural daylight. ${PHOTO} ${NO_MARKS}`;
  }
  if (topic === 'dong-vat-duoi-nuoc') {
    return `Underwater wildlife photograph of ${subject}, a single animal in clear natural water, whole body clearly visible, centered and filling most of the frame, authentic colors, fine realistic skin and scale detail, soft natural aquatic light, clean softly blurred blue water behind it. ${PHOTO} ${NO_MARKS}`;
  }
  return `Real wildlife photograph of ${subject}, one animal, whole body clearly visible and centered, natural lifelike pose, realistic fur feathers scales and eyes, natural daylight, clean softly blurred natural habitat background, sharp focus on the animal. ${PHOTO} ${NO_MARKS}`;
}

const FRUIT_OVERRIDES = {
  apple: 'a fresh ripe red apple with a short stem',
  grapes: 'a bunch of fresh ripe purple grapes with a small green leaf',
  blueberry: 'a small pile of fresh ripe blueberries',
  cherry: 'two fresh ripe red cherries with green stems',
  'green-grapes': 'a bunch of fresh green grapes',
  lime: 'a fresh bright green lime fruit, whole and cut in half',
  lemon: 'a fresh yellow lemon fruit with one cut half',
  'dragon-fruit': 'a fresh dragon fruit, whole and a half cut to show white flesh with tiny black seeds',
  'custard-apple': 'a fresh Vietnamese custard apple (mãng cầu) with bumpy pale green scaly skin, one whole fruit and one half cut open showing creamy white segmented flesh with shiny black seeds',
  'cantaloupe': 'a ripe cantaloupe melon with a cut wedge showing orange flesh',
  avocado: 'a ripe avocado, whole and a half showing green flesh and the brown pit',
  coconut: 'a whole brown coconut and a cut half showing white flesh',
  durian: 'a whole durian fruit with a cut section showing golden flesh',
  jackfruit: 'a large Vietnamese jackfruit with bumpy green spiky skin, one whole fruit and a cut section showing bright yellow fleshy bulbs',
  papaya: 'a ripe papaya, whole and a half showing orange flesh and black seeds',
  pomegranate: 'a ripe pomegranate with one half broken open showing glossy red seeds',
  pineapple: 'a whole ripe pineapple with green crown leaves',
  watermelon: 'a whole watermelon with a red cut wedge showing black seeds',
  banana: 'a bunch of three ripe yellow bananas with natural brown tips',
  mango: 'a ripe Vietnamese mango with smooth golden-yellow skin and a cut half showing orange flesh',
  guava: 'a ripe Vietnamese guava with light green skin, one whole fruit and one cut half showing pale pinkish-white flesh with small seeds',
  persimmon: 'a ripe orange-red persimmon fruit with smooth glossy skin and a dry brown leafy calyx, whole and one half cut open showing orange flesh',
  starfruit: 'a fresh yellow Vietnamese starfruit (khế) with distinct sharp longitudinal ridges, one whole fruit and one crosswise slice clearly showing its five-pointed star shape',
  pomelo: 'a large Vietnamese pomelo with thick pale yellow-green rind, one whole fruit and a peeled half showing pale yellow juice sacs',
  'passion-fruit': 'two fresh passion fruits with wrinkled dark purple rind, one cut in half showing yellow pulp and many black seeds',
};

function fruitPrompt(slug) {
  const subject = FRUIT_OVERRIDES[slug] || `a fresh ripe ${pretty(slug)}`;
  return `Real close-up food photograph of ${subject}, fresh and ripe, centered on a clean light neutral surface, subject filling most of the frame, soft natural studio daylight, true-to-life colors, crisp realistic skin and flesh texture, translucent juice droplets where natural, shallow depth of field. ${PHOTO} ${NO_MARKS}`;
}

const VEG_OVERRIDES = {
  corn: 'a fresh ear of sweet corn with the green husk partly open revealing yellow kernels',
  tomato: 'a fresh ripe red tomato with a green stem and a cut half',
  'bell-pepper': 'a glossy fresh red bell pepper and a cut half showing crisp flesh',
  broccoli: 'a fresh green broccoli head',
  cauliflower: 'a fresh white cauliflower head with green leaves around it',
  cabbage: 'a fresh green cabbage head with one cut half',
  'chili-pepper': 'a few glossy fresh red chili peppers with green stems',
  eggplant: 'a glossy fresh purple eggplant with green calyx',
  onion: 'a brown onion bulb and one cut half showing layers',
  mushroom: 'three fresh white button mushrooms, each with a domed round white cap and a short thick stem, not garlic',
  'sweet-potato': 'a fresh whole sweet potato with natural earthy skin',
  garlic: 'a whole garlic bulb with a few separated cloves',
  ginger: 'fresh ginger roots with a cut slice showing yellow flesh',
  mint: 'a fresh sprig of green mint leaves',
  dill: 'a fresh bunch of dill with delicate green leaves',
  lemongrass: 'a small bunch of fresh pale-green lemongrass stalks with thick white bulbous bases, long thin blade leaves and a cut stalk end',
  turmeric: 'fresh orange turmeric roots with a cut slice showing vivid color',
  olive: 'a few fresh green olives with a small olive leaf',
  bean: 'a small pile of fresh green beans',
  okra: 'a few fresh green okra pods',
  'spring-onions': 'a small bunch of fresh green spring onions with white roots',
  scallion: 'a few fresh green scallions with long green leaves',
  'bok-choy': 'a fresh bok choy plant with white stems and green leaves',
  kale: 'a fresh bunch of curly green kale leaves',
  squash: 'a fresh green squash with a cut half showing pale yellow flesh',
  luffa: 'a fresh green Vietnamese luffa gourd with distinctive raised longitudinal ridges on its peel',
  beetroot: 'a fresh beetroot bulb with a cut half showing deep red flesh',
  daikon: 'a fresh white daikon radish with green tops',
  'kohlrabi': 'a fresh pale green kohlrabi bulb with a cut half',
};

function vegetablePrompt(slug) {
  const subject = VEG_OVERRIDES[slug] || `a fresh ${pretty(slug)}`;
  return `Real close-up food photograph of ${subject}, fresh raw ingredient, centered on a clean light neutral surface, subject filling most of the frame, soft natural daylight, true-to-life colors, crisp realistic plant and peel texture, subtle water droplets, shallow depth of field. ${PHOTO} ${NO_MARKS}`;
}

const FOOD_OVERRIDES = {
  'ice-cream': 'a bowl of creamy strawberry ice cream with a wafer cone',
  candy: 'a small pile of colorful wrapped fruit candies',
  lollipop: 'a glossy red swirl lollipop on a wooden stick resting on a small white plate in a bright sunlit kitchen',
  cookie: 'a small stack of freshly baked chocolate-chip cookies',
  cupcake: 'a vanilla cupcake in a paper liner topped with pink frosting',
  'birthday-cake': 'a small decorated layer birthday cake with strawberries and lit candles',
  donut: 'a golden glazed ring donut with colorful sprinkles resting on a small white plate in a bright sunlit kitchen',
  jam: 'a small jar of ruby strawberry jam with a spoon beside it',
  jelly: 'a colorful translucent molded gelatin jelly dessert with fruit pieces inside, quivering translucent texture, on a white plate, not flan',
  croissant: 'a crisp golden-brown butter croissant',
  bread: 'a crusty golden loaf of artisan bread on a wooden board',
  pancake: 'a stack of fluffy golden pancakes with a pat of butter and syrup',
  cereal: 'a bowl of colorful breakfast cereal with milk and a spoon',
  milk: 'a clear glass of fresh white milk on a light table',
  water: 'a clear glass of still drinking water with gentle bubbles and a splash on a light table',
  yogurt: 'a small glass bowl of vanilla yogurt with a spoon',
  coffee: 'a white ceramic cup of coffee with a little foam on a saucer',
  'orange-juice': 'a tall clear glass of fresh orange juice with an orange slice beside it',
  'coke-can': 'a plain unlabelled silver aluminum soda can with a blue pull tab and tiny water droplets, with no writing on it, beside a clear glass of fizzy cola',
  hotdog: 'a hot dog sausage in a soft bun with mustard and tomato sauce',
  hamburger: 'a juicy hamburger in a sesame bun with lettuce, tomato and cheese',
  fries: 'a serving of golden crispy French fries in a paper cone',
  'crispy-fried-chicken': 'golden crispy fried chicken pieces on a ceramic plate with lettuce',
  'fried-chicken': 'a serving of golden fried chicken pieces on a ceramic plate',
  'boiled-egg': 'a peeled boiled egg cut in half showing the firm yolk on a small plate',
  'fried-egg': 'a sunny-side-up fried egg with a bright yellow yolk on a white plate',
  'hot-pot': 'an Asian hot pot in a divided metal pot with simmering broth and fresh vegetables and mushrooms around it',
  soup: 'a bowl of hot vegetable soup with carrots, peas and herbs with a spoon',
  pasta: 'a white plate of spaghetti pasta in tomato sauce with basil leaves',
  pizza: 'a freshly baked margherita pizza with melted cheese and basil on a wooden board',
  rice: 'a serving of steamed white rice in a ceramic bowl with a spoon',
  noodle: 'a bowl of fresh noodles with broth and green herbs',
  popcorn: 'a striped paper container overflowing with freshly popped popcorn',
  salad: 'a bowl of fresh tossed green salad with tomatoes and cucumber',
  meat: 'a fresh raw red meat cut on a wooden board with a rosemary sprig',
  steak: 'a perfectly grilled beef steak with grill marks on a plate',
  'caramel-flan': 'a golden caramel flan custard dessert on a small plate',
  cheese: 'a wedge of golden cheese with a few cut slices on a wooden board',
  chocolate: 'a bar of dark chocolate divided into squares with broken pieces beside it',
  'cold-cuts': 'a neat arrangement of thinly sliced cold cuts and ham on a wooden board',
  'cup-noodle': 'an open paper cup of instant noodles with broth and vegetables',
  honey: 'a glass jar of golden honey with a wooden dipper',
  salmon: 'a fresh salmon fillet on crushed ice with lemon slices',
  skewer: 'two grilled meat and vegetable skewers on a plate',
  sausage: 'three grilled sausages on a plate with fresh herbs',
  sandwich: 'a layered triangle sandwich with lettuce, tomato and cheese',
  'dim-sum': 'an open bamboo steamer filled with assorted dim sum dumplings',
  'steamed-bun': 'a fluffy white steamed bun partly broken open showing savory filling',
  'salted-pork': 'slices of Vietnamese salted pork on a small plate with fresh herbs',
  sushi: 'an assortment of colorful nigiri and maki sushi on a wooden board',
};

function foodPrompt(slug) {
  const subject = FOOD_OVERRIDES[slug] || `a freshly prepared serving of ${pretty(slug)}`;
  return `Real professional food photograph of ${subject}, freshly made and appetizing, subject filling most of the frame, on a natural ceramic or wooden table in soft natural daylight, true-to-life colors, realistic fine food textures, gentle steam where hot, shallow depth of field, clean softly blurred background. ${PHOTO} ${NO_MARKS}`;
}

const COLOR_NAMES = {
  red: 'rich vivid red', blue: 'bright true blue', yellow: 'bright sunny yellow',
  green: 'fresh leaf green', pink: 'soft pastel pink', purple: 'rich royal purple',
  black: 'deep velvety black', white: 'clean pure bright white', orange: 'vibrant tangerine orange',
  brown: 'warm chocolate brown', gray: 'neutral medium cool gray', lime: 'bright lime green',
  cyan: 'bright cyan blue-green', silver: 'shiny metallic silver', beige: 'warm light beige sand',
  olive: 'earthy olive green', magenta: 'vivid magenta pink-purple', maroon: 'deep dark maroon red',
  gold: 'rich metallic gold', teal: 'deep teal blue-green', turquoise: 'bright turquoise blue-green',
};

function colorPrompt(slug) {
  const color = COLOR_NAMES[slug] || slug;
  return `Real full-frame studio photograph of ${color} satin fabric gently draped with soft natural folds filling the entire square frame, clearly and predominantly ${color}, realistic woven sheen and fine cloth texture, soft diffused daylight, subtle highlights and shadows, no other objects. ${PHOTO} ${NO_MARKS}`;
}

const SHAPES = {
  circle: 'a round circle', square: 'a square with four equal straight sides',
  triangle: 'a solid filled equilateral triangle with one point at the top and a flat base', rectangle: 'a rectangle wider than it is tall',
  heart: 'a symmetrical heart with two rounded lobes and one downward point', star: 'a solid filled five-pointed star', arrow: 'an arrow with a triangular head pointing to the right',
  semicircle: 'a solid half-circle with its straight flat edge at the bottom', 'right-triangle': 'a solid right-angled triangle with a vertical left side, a horizontal bottom side and a diagonal slope from lower left to upper right',
  rhombus: 'a diamond-shaped rhombus with four equal sides standing on one sharp point', crescent: 'a crescent moon with a convex rounded outer curve and a concave inner curve',
  hexagon: 'a regular six-sided hexagon', pentagon: 'a regular five-sided pentagon with a point at the top',
  trapezoid: 'a trapezoid with two parallel horizontal edges, a short top edge and a visibly longer bottom edge, and two outward-sloping diagonal sides',
  parallelogram: 'a parallelogram with two horizontal sides and two parallel sides slanting to the right', oval: 'an oval egg shape elongated vertically',
  kite: 'a kite-shaped diamond with a pointed bottom and shorter top point', cross: 'a solid filled plus-sign cross with four equal rectangular arms',
};
const SHAPE_COLORS = ['red', 'yellow', 'blue', 'green', 'orange', 'purple'];

function shapePrompt(slug, index) {
  const shape = SHAPES[slug] || pretty(slug);
  const color = SHAPE_COLORS[index % SHAPE_COLORS.length];
  return `Real studio photograph of one single thick solid ${color} painted wooden geometric toy, precisely shaped as ${shape}, a filled solid block with visible thickness and softly rounded bevels, lying flat centered on a clean white surface, slightly elevated camera view, the entire block fully visible and large in the frame, the silhouette must be unmistakably ${shape}, realistic painted wood texture, soft daylight and a natural cast shadow. ${PHOTO} ${NO_MARKS}`;
}

function numberPrompt(n) {
  return `Real macro studio photograph of one painted wooden number block for a toddler, showing the Arabic numeral ${n} in clear bold dark blue centered on its front face, block centered on a clean warm white background and filling most of the frame, realistic wood grain and matte paint texture, soft natural daylight, sharp focus. The only visible writing is the numeral ${n}. Photorealistic photograph, realistic materials and lighting, not an illustration, not a cartoon, not a drawing. No extra letters, no words, no watermark, no logo.`;
}

function dotPrompt(n) {
  let layout;
  if (n === 1) layout = 'one disc alone in the center';
  else if (n === 2) layout = 'two discs in one horizontal row';
  else if (n === 3) layout = 'three discs in one horizontal row';
  else if (n === 4) layout = 'four discs in a neat two-by-two grid';
  else if (n === 5) layout = 'five discs with three in the top row and two centered below';
  else if (n === 6) layout = 'six discs in two neat rows of three';
  else if (n === 7) layout = 'seven discs with four in the top row and three centered below';
  else if (n === 8) layout = 'eight discs in two neat rows of four';
  else if (n === 9) layout = 'nine discs in a neat three-by-three grid';
  else layout = 'ten discs in two neat rows of five';
  return `Real overhead studio photograph of exactly ${n} separate glossy red round wooden counting discs, ${layout}, on a clean white background, every disc clearly separated and fully visible, realistic lacquered wood with subtle highlights and soft individual shadows, soft even studio light, the group centered and filling most of the frame. There are exactly ${n} discs, no more and no fewer. Photorealistic photograph, real objects, not an illustration, not a cartoon, not a drawing. No text, no numbers, no letters, no watermark, no logo.`;
}

const BODY_OVERRIDES = {
  head: 'a close-up portrait photograph of the head of a real happy Vietnamese toddler boy about three years old with short black hair, head and face fully visible, looking at the camera, clean soft neutral indoor background',
  hair: 'a close-up rear-view photograph of the healthy shiny short black hair of a Vietnamese child, hairstyle clearly visible, clean neutral background',
  eye: 'an extreme close-up macro photograph of one healthy brown eye of a child, clear iris and natural eyelashes, sharp detail',
  nose: 'a close-up photograph of the small nose on the face of a real Vietnamese toddler, natural skin texture, face cropped around the nose, soft neutral background',
  mouth: 'a close-up photograph of the smiling mouth of a real Vietnamese toddler, clear lips and a few small white teeth, face cropped around the mouth',
  tongue: 'a real candid photograph of a happy Vietnamese toddler playfully sticking out the tongue, mouth and tongue clearly visible, natural skin texture',
  teeth: 'a close-up photograph of the clean white teeth of a smiling young Vietnamese child, joyful natural smile, lips open showing teeth clearly',
  lip: 'a close-up photograph of the natural lips of a young Vietnamese child, face cropped around the mouth, realistic soft skin detail',
  forehead: 'a close-up photograph of the smooth forehead and hairline of a real Vietnamese toddler, face cropped around the forehead, natural skin texture, neutral expression',
  chin: 'a close-up photograph of the chin and lower jaw of a real Vietnamese child, face cropped around the chin, natural skin texture',
  cheek: 'a close-up photograph of the soft rosy cheek of a smiling Vietnamese toddler, face turned slightly to the side, natural skin texture',
  eyebrow: 'a close-up photograph of one dark natural eyebrow of a Vietnamese child above a brown eye, sharp realistic skin and hair detail',
  ear: 'a close-up side photograph of one ear of a Vietnamese child, realistic ear anatomy and skin texture, clean neutral background',
  neck: 'a photography portrait of the neck and shoulders of a Vietnamese child wearing a soft yellow T-shirt, face cropped above the mouth, realistic skin texture',
  shoulder: 'a close-up photograph of the shoulder of a child wearing a soft yellow T-shirt, shoulder and upper arm clearly visible, clean neutral background',
  arm: 'a close-up photograph of the bare arm of a real Vietnamese child held out horizontally to the side, the complete arm connected naturally to the shoulder and ending in a relaxed hand, wearing a yellow short-sleeved T-shirt, arm filling most of the frame against a clean light neutral background, realistic skin texture',
  elbow: 'a close-up photograph of the bent elbow of a child, elbow clearly visible in focus, natural bare skin, clean neutral background',
  hand: 'a close-up photograph of a real young child\'s open hand held up with the palm facing the camera, showing exactly five clearly separated well-formed digits, one thumb on the left and four separate fingers, whole hand large and centered on a clean soft neutral background, natural realistic skin lines',
  finger: 'a close-up photograph of a child\'s hand with the index finger extended and pointing upward, whole hand visible, clean neutral background, realistic skin texture',
  leg: 'a photograph of the bare lower leg of a Vietnamese toddler from knee to foot, whole leg visible against a clean neutral background, realistic skin texture',
  knee: 'a close-up photograph of a child\'s bent knee, the leg bent at an angle with the rounded kneecap clearly visible at the center of the image, child wearing shorts, natural bare skin, clean neutral background',
  foot: 'a close-up top-down photograph of a single bare toddler foot resting on a soft cream blanket, real human foot with exactly five toes: one large big toe and four smaller toes, whole foot visible, natural soft daylight, realistic skin detail',
  bone: 'a real photograph of a clean white educational anatomical model of a human femur bone on a light gray background, medical science teaching model, realistic bone shape and surface',
  blood: 'a real clinical still-life photograph of a sealed clear glass medical sample tube filled with bright red blood beside one small round drop of blood on a clean white surface, medical laboratory photography, healthy educational science image',
  heart: 'a real photograph of a detailed educational anatomical model of a human heart on a clean light gray background, medical science teaching model with visible chambers and aorta, realistic plastic and paint texture',
  lungs: 'a real photograph of a detailed educational anatomical model of human lungs on a clean light gray background, medical science teaching model with realistic pink tissue texture and trachea',
  liver: 'a real photograph of a detailed educational anatomical model of a human liver on a clean light gray background, medical science teaching model with realistic reddish-brown surface',
  kidney: 'a real photograph of a detailed educational anatomical model of a human kidney on a clean light gray background, medical science teaching model, realistic bean-shaped organ',
  stomach: 'a real photograph of a detailed educational anatomical model of a human stomach on a clean light gray background, medical science teaching model with realistic pink tissue texture',
  intestine: 'a real photograph of a detailed educational anatomical model of human intestines on a clean light gray background, medical science teaching model clearly showing coiled small intestine and large intestine',
  brain: 'a real photograph of a detailed educational anatomical model of a human brain on a clean light gray background, medical science teaching model showing realistic folds and texture',
};

function bodyPrompt(slug) {
  if (BODY_OVERRIDES[slug]) {
    return `${BODY_OVERRIDES[slug].replace(/^a real photograph of /, 'Real photograph of ')}. Natural realistic lighting, true-to-life skin or material texture, sharp focus, clean composition, subject centered and filling most of the frame. ${PHOTO} ${NO_MARKS}`;
  }
  return `Real close-up photograph of the ${pretty(slug)} of a real Vietnamese child, clearly visible and in focus, clean soft neutral background, natural realistic lighting and skin texture. ${PHOTO} ${NO_MARKS}`;
}

const EMOTIONS = {
  happy: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, genuinely smiling a warm happy smile, bright eyes, relaxed shoulders, natural candid close-up portrait',
  surprised: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, eyes wide open and eyebrows raised in delighted surprise, mouth in a small round O shape, shoulders slightly raised, no hands in frame, natural candid close-up portrait',
  sad: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, looking sad with downcast eyes and a quivering downturned mouth, gentle natural portrait, comforting soft light',
  angry: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, pouting with furrowed brows and arms crossed, grumpy angry expression, no violence, natural candid close-up portrait',
  scared: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, looking mildly scared with wide eyes and raised shoulders while hugging a soft teddy bear, safe and comforting setting, natural candid portrait',
  tearful: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, eyes glistening with a single tear on the cheek, emotional teary sad expression, gentle close-up portrait',
  nervous: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, biting the lower lip with worried eyes and fidgeting hands, anxious nervous expression, natural candid portrait',
  embarrassed: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, blushing rosy cheeks, shyly looking down with a small awkward smile, one hand touching the back of the head, natural candid portrait',
  joyful: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, laughing out loud with pure joy, squinting happy eyes and a huge smile, natural candid portrait',
  excited: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, jumping with excitement, arms raised and eyes shining with delight, big joyful smile, natural candid photo',
  shocked: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, mouth wide open in a gasp and eyes opened very wide with raised eyebrows, a shocked astonished expression, no hands in frame, natural candid close-up portrait',
  confused: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, head tilted to one side, one eyebrow raised and face scrunched in confusion, natural candid portrait',
  bored: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, resting chin on one hand with half-lidded eyes and an unimpressed expression, bored, natural candid portrait',
  thoughtful: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, looking upward with one finger touching the chin, thoughtful curious expression, natural candid portrait',
  calm: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, sitting peacefully with closed eyes and a soft relaxed smile, calm and content, soft natural window light',
  cool: 'a real Vietnamese preschool child about three years old with short black hair, wearing dark sunglasses and a little denim jacket, arms crossed with a confident playful smirk, stylish and age-appropriate, natural candid portrait',
  cheeky: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, playfully winking and sticking out the tip of the tongue with a cheeky grin, natural candid close-up portrait',
  flirty: 'a real Vietnamese preschool child playfully winking with a cheeky grin',
  frustrated: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, trying to tie shoelaces and frowning with puffed cheeks in frustration, eyebrows knitted, natural candid portrait',
  disgusted: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, holding a lemon slice near the nose with a wrinkled nose and squeezed eyes and tongue slightly out, disgusted expression, natural candid portrait',
  nauseous: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, looking queasy and pale with one hand covering the mouth and the other on the tummy, mild nausea, natural candid portrait',
  sick: 'a real Vietnamese preschool child about three years old with short black hair in a yellow cotton T-shirt, sitting on a sofa wrapped in a soft blanket with a thermometer in the mouth, looking mildly unwell, cared-for and safe, natural portrait',
};

function emotionPrompt(slug) {
  return `Real candid close-up portrait photograph of ${EMOTIONS[slug] || `a real Vietnamese preschool child showing the emotion ${pretty(slug)}`}, face clearly visible, centered and filling most of the frame, soft natural daylight, realistic skin texture and natural eyes, clean softly blurred neutral home background. ${PHOTO} ${NO_MARKS}`;
}

const WEATHER = {
  sunny: 'A bright sunny day photograph of a clear blue sky with the golden sun shining over a green meadow and wildflowers, warm sunlight, crisp natural colors',
  rainy: 'A real outdoor photograph of steady rain falling from soft gray clouds over a quiet green garden and wet leaves, visible raindrops and glistening puddles, viewed safely from a sheltered porch, moody natural daylight',
  snowy: 'A real winter landscape photograph of a quiet pine forest and meadow covered in fresh white snow, gentle snowflakes falling, soft pale winter daylight, realistic snow crystal texture',
  rainbow: 'A real outdoor photograph of a vivid full rainbow arching across a clearing sky above a green valley after rain, natural sunlight on the grass, true-to-life colors',
  cloudy: 'A real outdoor photograph looking up at a sky filled with many soft layered white and gray clouds on a calm day, subtle blue patches, natural daylight over a green treeline',
  windy: 'A real outdoor photograph of strong wind blowing through tall grass and bending leafy trees and palm fronds, leaves swirling through the air, visible motion in the branches, breezy overcast daylight, no people',
  thunderstorm: 'A real dramatic outdoor photograph of a distant thunderstorm over an open green plain, dark layered storm clouds with a bright bolt of lightning far on the horizon, safe distant viewpoint, natural dramatic light',
  foggy: 'A real outdoor photograph of a quiet countryside road and trees in thick soft morning fog, distant shapes fading into pale gray mist, cool muted natural colors, calm atmosphere',
};

function weatherPrompt(slug) {
  return `${WEATHER[slug]}. ${PHOTO} Square composition, subject clearly filling the frame. ${NO_MARKS}`;
}

const FAMILY = {
  baby: 'a real happy Vietnamese baby about eight months old in a pastel yellow onesie, safely lying on a soft cream blanket, smiling with bright eyes, soft natural window light',
  father: 'a warm realistic portrait photograph of a kind Vietnamese father in his early thirties with short black hair wearing a casual light blue shirt, gentle happy smile, at home with a softly blurred warm living room',
  mother: 'a warm realistic portrait photograph of a kind Vietnamese mother in her early thirties with shoulder-length black hair wearing a cream blouse, gentle happy smile, at home with a softly blurred warm living room',
  grandfather: 'a warm realistic portrait photograph of a kind Vietnamese grandfather in his late sixties with neatly combed silver hair wearing a light checked shirt, gentle smile, at home with a softly blurred garden veranda',
  grandmother: 'a warm realistic portrait photograph of a kind Vietnamese grandmother in her late sixties with gray hair tied back wearing a soft floral blouse, gentle warm smile, at home with a softly blurred living room',
  brother: 'a warm realistic portrait photograph of a happy Vietnamese boy about seven years old with short black hair wearing a blue T-shirt, friendly natural smile, at home, softly blurred background',
  sister: 'a warm realistic portrait photograph of a cheerful Vietnamese girl about five years old with black hair in two pigtails wearing a pink T-shirt, bright natural smile, at home, softly blurred background',
  uncle: 'a warm realistic portrait photograph of a friendly Vietnamese man in his early forties with short black hair wearing a green polo shirt, relaxed natural smile, at home in soft daylight',
  aunt: 'a warm realistic portrait photograph of a friendly Vietnamese woman in her late thirties with shoulder-length black hair wearing a pastel peach blouse, gentle natural smile, at home in soft daylight',
  cousin: 'a warm real candid photograph of two happy Vietnamese cousins, a boy about six and a girl about six, sitting side by side in casual play clothes and smiling together, bright cozy living room, natural window light',
};

function familyPrompt(slug) {
  return `Real portrait photograph of ${FAMILY[slug] || `a friendly Vietnamese ${pretty(slug)}`}, head and shoulders centered, face clearly visible and large in the frame, realistic natural skin texture and eyes, true-to-life colors. ${PHOTO} ${NO_MARKS}`;
}

const VEHICLES = {
  scooter: 'a modern kick scooter for a child with two wheels and a handlebar',
  'motor-scooter': 'a modern automatic motor scooter with a step-through frame',
  'big-bike': 'a large powerful sport motorcycle',
  'kids-bike': 'a small children\'s bicycle with training wheels',
  'balance-bike': 'a simple wooden toddler balance bike with exactly two wheels in total, one front wheel and one rear wheel, one seat, one handlebar, no pedals and no training wheels, shown in clean side profile',
  'three-wheeler': 'a vintage Vietnamese xe lam three-wheeled motorized passenger cabin vehicle',
  'motor-racing': 'a colorful racing sport motorcycle',
  'road-bike': 'a lightweight road racing bicycle with exactly two thin wheels in total, one front and one rear, drop handlebars, a triangular frame and a chain, shown in clean side profile',
  'hoverboard': 'a self-balancing two-wheel electric hoverboard',
  'carriage': 'an elegant horse-drawn passenger carriage',
  'limousine': 'a long black stretch limousine',
  'coach': 'a modern long-distance passenger coach bus',
  'van': 'a compact light commercial delivery van',
  'train': 'a modern passenger train on railway tracks',
  'subway': 'a modern metro subway train inside a clean underground station',
  'airplane': 'a modern white passenger jet airplane in flight',
};

function vehiclePrompt(topic, slug) {
  let subject = VEHICLES[slug] || withA(pretty(slug));
  if (topic === 'xe-cong-trinh') subject = `a heavy construction ${pretty(slug)} machine`;
  if (topic === 'xe-cong-trinh' && slug === 'backhoe') subject = 'a heavy yellow wheeled backhoe loader with exactly one rear digging arm and bucket and one front loader bucket';
  if (topic === 'xe-cong-trinh' && slug === 'pile-driver') subject = 'a tall crawler-mounted pile driver construction machine with a vertical steel leader mast and a heavy pile driving hammer hanging from it, ready to drive a concrete pile into the ground';
  if (topic === 'xe-cong-trinh' && slug === 'tracked-backhoe') subject = 'a heavy tracked excavator on continuous steel tracks with one articulated digging boom and one bucket';
  if (topic === 'phuong-tien' && slug === 'airplane') {
    return `Real outdoor aviation photograph of ${subject}, the whole airplane clearly visible in three-quarter view flying high against a clear blue sky with soft white clouds, realistic metal fuselage and wings, sharp detail, natural daylight. ${PHOTO} ${NO_MARKS}`;
  }
  if (topic === 'phuong-tien' && slug === 'subway') {
    return `Real photograph of ${subject}, the whole train clearly visible in three-quarter view on railway tracks beside a clean platform inside a modern underground station, bright soft station lighting, realistic metal and glass surfaces, sharp mechanical detail. ${PHOTO} ${NO_MARKS}`;
  }
  if (topic === 'phuong-tien' && slug === 'train') {
    return `Real outdoor photograph of ${subject}, the whole train clearly visible in three-quarter view on railway tracks in a clean station, realistic metal surfaces, natural daylight, sharp mechanical detail. ${PHOTO} ${NO_MARKS}`;
  }
  if (topic === 'tau-thuyen') {
    const boatOverrides = {
      canoe: 'a sleek motorboat speedboat', cruise: 'a large white ocean cruise ship',
      'jet-ski': 'a jet ski personal watercraft', dinghy: 'a bright orange inflatable rescue boat with thick buoyant orange tubes and a small outboard motor',
      'fishing-boat': 'a colorful wooden Vietnamese fishing boat', sailboat: 'a white sailboat with billowing sails',
      yacht: 'a luxury white motor yacht', 'cargo-ship': 'a large container cargo ship loaded with shipping containers',
      'patrol-boat': 'a modern white coast guard patrol boat with a plain blue stripe and no lettering on its hull', submarine: 'a dark navy submarine surfacing at sea',
    };
    subject = boatOverrides[slug] || withA(pretty(slug));
    return `Real outdoor photograph of ${subject}, one complete vessel clearly visible, three-quarter view centered and filling most of the frame, realistic marine paint and metal surfaces, calm blue sea and clear sky, natural daylight, crisp nautical detail. ${PHOTO} ${NO_MARKS}`;
  }
  return `Real outdoor photograph of ${subject}, one complete vehicle clearly visible in three-quarter front view, centered and filling most of the frame, realistic metal and rubber surfaces with natural reflections, parked on a clean paved or dirt roadside, softly blurred natural scenery, natural daylight. ${PHOTO} ${NO_MARKS}`;
}

const TOY_OVERRIDES = {
  ball: 'a colorful rubber playground ball with bright panels',
  balloon: 'a single inflated shiny red balloon tied with a white string',
  doll: 'a realistic lifelike baby doll toy in a pastel outfit sitting upright',
  'stuffed-animal': 'a soft cuddly plush stuffed animal toy',
  'teddy-bear': 'a classic soft brown plush teddy bear sitting upright',
  'toy-boat': 'a brightly painted wooden toy boat',
  'toy-plane': 'a colorful plastic toy airplane',
  'toy-truck': 'a sturdy toy dump truck with chunky wheels',
  'toy-robot': 'a colorful toy robot made of plastic and metal',
  'toy-helicopter': 'a colorful toy helicopter with spinning rotor blades',
  'toy-train': 'a colorful wooden toy train with small carriages',
  'toy-guitar': 'a colorful child-sized toy guitar',
  'toy-keyboard': 'a small colorful toy piano keyboard for toddlers',
  'toy-tank': 'a green plastic toy military tank with toy treads',
  'dinosaur-toy': 'a realistic-looking plastic toy dinosaur figure',
  'milk-bottle': 'a clear baby bottle with a soft yellow nipple and measurement marks',
  rattle: 'a colorful baby rattle with a soft handle',
  tricycle: 'a bright red child\'s tricycle with pedals and three wheels',
  'rocking-horse': 'a wooden rocking horse toy on curved rockers',
  'building-blocks': 'a pile of colorful wooden building blocks with simple shapes',
  'castle-building-blocks': 'a small toy castle built from colorful wooden building blocks',
  'alphabet-blocks': 'three colorful wooden alphabet toy blocks showing the large clear capital letters A, B and C',
  'shape-sorter': 'a brightly colored wooden shape-sorter toy with geometric holes',
  'ring-stacker': 'a colorful rainbow ring-stacker toy with five graduated rings on a cone',
  puzzle: 'a colorful wooden children\'s jigsaw puzzle with chunky pieces',
  crayons: 'a neat row of colorful wax crayons with paper wrappers',
  plasticine: 'a few balls of bright colorful modeling clay with one small sculpted shape',
  'water-gun': 'a bright colorful plastic children\'s water pistol toy',
  pinwheel: 'a colorful spinning paper pinwheel on a stick',
  kite: 'a colorful diamond-shaped kite with a long ribbon tail flying in a blue sky',
  'paper-airplane': 'a classic folded white paper dart airplane with a sharp pointed nose, swept triangular wings and a triangular tail fold, resting on a light wooden table',
  'remote-control-car': 'a colorful remote-control toy race car with a handheld controller beside it',
  'rocket-toy': 'a colorful plastic toy rocket standing upright',
  'rubiks-cube': 'a classic colorful twisty puzzle cube with mixed colored squares',
  jenga: 'a tall tower of plain wooden stacking blocks',
  'tumbler-doll': 'a round colorful roly-poly tumbler doll toy with a painted smiling face',
  'spinning-top': 'a colorful spinning top toy with concentric painted rings',
  domino: 'a short row of colorful domino tiles with black dots',
  dice: 'two standard white six-sided toy dice with rounded corners and black pips, opposite faces adding to seven, resting naturally on a wooden table',
  blackjack: 'a neat small stack of playing cards fanned face down showing ornate red and blue backs with a simple diamond pattern',
  'billionaire-flag': 'a colorful family board game with play money, small colored flags and tokens',
  'action-figure': 'a colorful articulated plastic robot action figure toy standing upright',
  puppet: 'a colorful handmade cloth hand puppet with a friendly face',
  'sand-toys': 'a set of bright plastic beach sand toys including a bucket, spade and molds',
  stroller: 'a modern colorful baby stroller with four wheels and a canopy',
  yoyo: 'a glossy red yo-yo toy with a white string',
  'magnetic-tiles': 'colorful translucent magnetic building tiles',
};

function toyPrompt(slug) {
  if (slug === 'kite') {
    return `Real outdoor photograph of a colorful diamond-shaped kite with a long red ribbon tail flying high in a clear bright blue sky, the whole kite clearly visible and large in the frame, thin string leading down out of view, soft sunlight, realistic fabric texture, a softly blurred grassy park horizon at the bottom. ${PHOTO} ${NO_MARKS}`;
  }
  return `Real product photograph of ${TOY_OVERRIDES[slug] || `a real physical ${pretty(slug)} toy`}, single toy or set centered and fully visible, filling most of the frame, resting naturally on a clean light wooden table in a bright child\'s playroom with softly blurred background, soft natural window light, realistic plastic wood fabric and paint textures, child-safe rounded parts, natural true-to-life colors. ${PHOTO} ${NO_MARKS}`;
}

const CLOTHES = {
  shirt: 'a neatly pressed light blue button-down cotton shirt', 't-shirt': 'a plain bright yellow cotton T-shirt',
  'tank-top': 'a plain sky-blue sleeveless tank top', 'sleeveless-shirt': 'a soft mint-green sleeveless cotton shirt',
  blouse: 'an elegant white women\'s blouse with short sleeves', dress: 'a pretty floral summer dress',
  'polo-shirt': 'a navy blue cotton polo shirt with a collar', jeans: 'a pair of classic blue denim jeans',
  shorts: 'a pair of casual navy cotton shorts', skirt: 'a pastel pink pleated skirt',
  'khaki-pants': 'a pair of beige khaki pants', trousers: 'a complete pair of dark navy formal trousers with two separate full legs, neatly hanging from a clip hanger, both legs clearly visible and equal in length',
  sweater: 'a cozy knitted wool sweater', cardigan: 'an open-front knitted cardigan',
  'sweater-vest': 'a knitted sweater vest', hoodie: 'a comfortable grey hoodie with a hood',
  jacket: 'a lightweight navy windbreaker jacket', blazer: 'a tailored dark blue blazer',
  coat: 'a long warm camel-colored winter coat', parka: 'a warm hooded winter parka with soft faux-fur trim around the hood',
  'puffer-jacket': 'a quilted puffer jacket', 'rain-boots': 'a pair of bright yellow rubber rain boots',
  'high-heels': 'a pair of elegant women\'s red high-heeled shoes', boots: 'a pair of brown leather ankle boots',
  loafers: 'a pair of brown leather loafers', sneakers: 'a pair of clean white sneakers',
  'running-shoes': 'a pair of bright blue and orange running shoes', sandals: 'a pair of brown leather sandals',
  'wedge-sandals': 'a pair of women\'s woven wedge sandals', socks: 'a pair of clean white cotton socks',
  underwear: 'a clean pair of soft white cotton children\'s training underwear briefs with a small yellow duck print, neatly flat-laid', bra: 'a simple modest soft white cotton girls\' cotton training bra with thin straps, neatly flat-laid',
  'sports-bra': 'a modest children\'s athletic outfit: a bright blue short-sleeved sports T-shirt with matching navy shorts', gloves: 'a pair of warm knitted winter gloves',
  cap: 'a red cotton baseball cap', 'sun-hat': 'a wide-brimmed natural straw sun hat',
  'bucket-hat': 'a soft beige cotton bucket hat', beret: 'a classic red wool beret',
  bow: 'a decorative pink satin ribbon bow', tie: 'a neatly rolled striped necktie',
  belt: 'a brown leather belt neatly coiled', suspenders: 'a pair of navy trouser suspenders',
  waistcoat: 'a formal tailored dark grey waistcoat', gilet: 'a sleeveless padded navy gilet vest',
  pullover: 'a warm knitted cream pullover sweater', sweatpants: 'a pair of comfortable grey fleece sweatpants',
  jumpsuit: 'a stylish one-piece denim jumpsuit', scarf: 'a soft knitted colorful scarf',
  'wool-hat': 'a warm red knitted wool beanie hat', 'thermal-shirt': 'a snug white long-sleeved thermal undershirt',
  'fur-jacket': 'a fluffy soft beige faux-fur winter jacket', swimsuit: 'a modest colorful striped one-piece swimsuit',
};

function clothesPrompt(slug) {
  return `Real studio product photograph of ${CLOTHES[slug] || withA(pretty(slug))}, neatly displayed alone on a simple wooden hanger or neatly flat-laid, no person, no mannequin body, centered on a clean light neutral background and filling most of the frame, soft natural studio light, true-to-life colors, crisp realistic fabric weave, seams, stitching and natural folds. ${PHOTO} ${NO_MARKS}`;
}

const OBJECT_OVERRIDES = {
  'phong-khach:chair': 'a simple wooden dining chair', 'phong-khach:armchair': 'a comfortable upholstered armchair',
  'phong-khach:sofa': 'a cozy modern fabric sofa with cushions', 'phong-khach:table': 'a wooden dining table',
  'phong-khach:tv-cabinet': 'a low wooden television cabinet with drawers',
  'phong-khach:television': 'a modern flat-screen television on a wooden stand with the screen off',
  'phong-khach:floor-lamp': 'a tall standing floor lamp with a fabric shade glowing warmly',
  'phong-khach:ceiling-light': 'a modern ceiling light fixture with a warm glowing shade',
  'phong-khach:ceiling-fan': 'a white ceiling fan with wooden blades mounted on a ceiling',
  'phong-khach:clock': 'a round wall clock with a wooden frame, clear hands and numerals',
  'phong-khach:door': 'a warm wooden panel interior door with a metal handle',
  'phong-khach:staircases': 'a clean wooden indoor staircase with a railing',
  'phong-khach:display-shelves': 'a tall open wooden display shelving unit with several shelves holding a few tasteful decorative objects, the complete shelf unit centered and fully visible, standing against a living-room wall',
  'phong-khach:bookshelf': 'a tall wooden bookshelf neatly filled with colorful books',
  'phong-khach:wall-art': 'a framed realistic botanical photograph of green fern leaves hanging on a wall',
  'phong-khach:houseplant': 'a healthy lush green potted houseplant in a ceramic pot',
  'phong-khach:vase': 'a ceramic vase holding a small bouquet of fresh flowers',
  'phong-khach:fireplace': 'a cozy traditional fireplace with a rustic wooden mantel',
  'phong-khach:vacuum-cleaner': 'a modern canister vacuum cleaner with a hose and floor head',
  'phong-khach:wet-wipes': 'a plain white soft pack of wet wipes with a flip-top lid and one wipe pulled out slightly',
  'phong-khach:plug': 'a single white electrical plug with two flat metal prongs and a short white cord, resting on a light wooden table, clearly a removable plug and not a wall outlet',
  'phong-khach:socket': 'a clean white wall electrical outlet securely mounted in a wall plate',
  'phong-khach:switch': 'a clean white wall light switch on a tidy painted wall',
  'phong-khach:remote-control': 'a black television remote control with colorful buttons',
  'phong-khach:game-controller': 'a modern handheld video game controller with buttons and joysticks',
  'phong-khach:radio': 'a classic portable radio with a speaker grille and tuning dial',
  'phong-khach:speaker': 'a compact modern Bluetooth speaker with a woven mesh front',
  'phong-khach:newspaper': 'a neatly folded printed daily newspaper with visible columns and a photograph',
  'phong-khach:calendar': 'a small desk flip calendar with a neat date grid',
  'phong-khach:slippers': 'a pair of comfortable soft house slippers', 'phong-khach:teapot': 'a ceramic teapot with a handle and spout',
  'phong-khach:teacup': 'a small ceramic teacup of warm tea on a matching saucer',
  'phong-khach:wall': 'a clean smooth painted cream interior wall with soft daylight and subtle natural texture',
  'phong-bep:cup': 'a plain ceramic drinking cup', 'phong-bep:plate': 'a round white ceramic dinner plate',
  'phong-bep:bowl': 'a ceramic soup bowl', 'phong-bep:spoon': 'one stainless-steel spoon lying flat with its whole handle visible on a white ceramic saucer',
  'phong-bep:fork': 'one stainless-steel dinner fork lying flat horizontally on a clean light wooden table, whole handle clearly visible',
  'phong-bep:chopsticks': 'a pair of wooden chopsticks lying side by side flat on a small ceramic rest',
  'phong-bep:knife': 'a kitchen paring knife with a wooden handle lying flat on a wooden cutting board', 'phong-bep:spatula': 'one slotted stainless-steel kitchen spatula with a long wooden handle lying flat on a white plate, whole handle visible',
  'phong-bep:peeler': 'a simple handheld Y-shaped stainless-steel vegetable peeler with a green plastic handle, lying flat on a wooden cutting board', 'phong-bep:ladle': 'a stainless-steel soup ladle resting on a white saucer',
  'phong-bep:chopping-board': 'a thick wooden chopping board lying flat horizontally on a clean kitchen counter', 'phong-bep:colander': 'a metal kitchen colander with drainage holes',
  'phong-bep:pot': 'a large stainless-steel cooking pot with lid', 'phong-bep:pan': 'a black non-stick frying pan',
  'phong-bep:saucepan': 'a small stainless-steel saucepan with a long handle', 'phong-bep:cleaver': 'a Chinese kitchen vegetable cleaver with a wooden handle',
  'phong-bep:mincer': 'a hand-cranked metal meat mincer', 'phong-bep:garlic-press': 'a stainless-steel garlic press',
  'phong-bep:citrus-juicer': 'a manual citrus juicer with a fresh orange half', 'phong-bep:scale': 'a small digital kitchen scale',
  'phong-bep:cooking-oil': 'a clear glass bottle of golden cooking oil with a small glass bowl of oil beside it',
  'phong-bep:pepper-mill': 'a wooden pepper grinder mill', 'phong-bep:hot-sauce': 'a small glass jar of red chili sauce with a spoon',
  'phong-bep:kettle': 'a classic stovetop stainless-steel kettle with a whistle spout',
  'phong-bep:electric-kettle': 'a modern stainless-steel electric kettle on its base',
  'phong-bep:induction-stove': 'a sleek black single-burner induction cooktop',
  'phong-bep:gas-stove': 'a stainless-steel two-burner gas stove with blue flames',
  'phong-bep:microwave': 'a clean white countertop microwave oven with the door closed',
  'phong-bep:oven': 'a stainless-steel kitchen oven with a glass window',
  'phong-bep:toaster-oven': 'a small countertop toaster oven with a glass door',
  'phong-bep:grill': 'a tabletop electric grill with grill marks', 'phong-bep:crockpot': 'a ceramic slow cooker with a glass lid',
  'phong-bep:dishwasher': 'a modern stainless-steel built-in dishwasher', 'phong-bep:trash-bin': 'a clean stainless-steel pedal trash bin with lid closed',
  'phong-bep:apron': 'a neatly hung cotton kitchen apron', 'phong-bep:dish-gloves': 'a pair of bright yellow rubber washing-up gloves',
  'phong-bep:oven-gloves': 'a pair of thick quilted fabric oven mitts',
  'phong-bep:electric-mixer': 'a stand electric mixer with a stainless-steel bowl',
  'phong-bep:whisk': 'a stainless-steel wire balloon whisk lying on a white plate', 'phong-bep:rolling-pin': 'a wooden rolling pin lying flat horizontally on a lightly floured wooden kitchen counter',
  'phong-bep:bottle-opener': 'a stainless-steel bottle opener', 'phong-bep:wine-opener': 'a waiter\'s corkscrew wine opener',
  'phong-bep:pitcher': 'a clear glass water pitcher with handle', 'phong-bep:fridge': 'a modern silver two-door refrigerator',
  'phong-bep:shears': 'a pair of stainless-steel kitchen scissors lying closed flat on a clean wooden cutting board', 'phong-bep:wine-bottle': 'a dark glass wine bottle without a label',
  'phong-bep:wine-glass': 'an empty clear stemmed wine glass',
  'phong-tam:toilet': 'a clean white modern ceramic toilet with lid closed', 'phong-tam:toilet-paper': 'a roll of white toilet paper on a holder',
  'phong-tam:sink': 'a clean white ceramic bathroom washbasin with chrome tap', 'phong-tam:tap': 'a shiny chrome bathroom faucet with water gently running',
  'phong-tam:soap': 'a bar of mild cream-colored soap on a soap dish',
  'phong-tam:shampoo': 'a plain unbranded pastel pump bottle of shampoo', 'phong-tam:shower-gel': 'a plain unbranded pale green bottle of shower gel',
  'phong-tam:bath-towel': 'a fluffy pastel blue bath towel hanging straight on a small wall hook', 'phong-tam:bathrobe': 'a soft white cotton bathrobe hanging on a hook',
  'phong-tam:bath-rug': 'a soft fluffy rectangular bath mat on a clean tiled bathroom floor',
  'phong-tam:rubber-duck': 'a bright yellow rubber duck toy floating on clear bathwater with gentle ripples and bubbles', 'phong-tam:mirror': 'a round wall mirror with a simple frame above a washbasin',
  'phong-tam:shower-curtain': 'a fresh light blue fabric shower curtain hanging from rings', 'phong-tam:bathtub': 'a clean white modern bathtub',
  'phong-tam:bucket': 'a clean bright blue plastic bucket', 'phong-tam:mop': 'a cotton string mop with a long wooden handle',
  'phong-tam:broom': 'a traditional straw broom with a long wooden handle leaning against a clean bright wall', 'phong-tam:dustpan': 'a plastic dustpan and hand brush set lying on a tiled floor',
  'phong-tam:laundry-basket': 'a woven wicker laundry basket with folded clothes inside',
  'phong-tam:sponge': 'a natural yellow bath sponge with soft pores', 'phong-tam:plunger': 'a rubber toilet plunger with wooden handle',
  'phong-tam:toothpaste': 'a plain unbranded tube of white toothpaste with its cap on, lying flat beside a clean toothbrush with a neat strip of toothpaste on the bristles, on a white ceramic sink',
  'phong-tam:mouthwash': 'a clear bottle of blue mouthwash with a small cup', 'phong-tam:vanity-unit': 'a bathroom vanity cabinet with a white sink and mirror',
  'phong-tam:washing-machine': 'a modern white front-loading washing machine',
  'phong-tam:scratcher': 'a wooden long-handled back scratcher lying flat on a folded white towel', 'phong-tam:toilet-brush': 'a white toilet brush in its holder',
  'phong-tam:detergent': 'an unbranded plastic bottle of liquid laundry detergent in pastel blue',
  'phong-tam:glass-cleaner': 'an unbranded spray bottle of glass cleaner with a blue spray trigger',
  'phong-tam:hand-sanitizer': 'a small clear bottle of gel hand sanitizer with a pump',
  'phong-tam:toilet-cleaner': 'an unbranded blue liquid toilet bowl cleaner in a distinctive swan-neck bottle with a curved angled dispensing nozzle under a coloured cap',
  'phong-ngu:bed': 'a neatly made cozy bed with soft white and pastel bedding and pillows',
  'phong-ngu:pillow': 'a plump white soft bed pillow with a clean pillowcase',
  'phong-ngu:blanket': 'a neatly folded soft pastel knitted blanket', 'phong-ngu:bolster': 'a cylindrical long soft bolster pillow',
  'phong-ngu:cot': 'a wooden baby cot with a soft mattress and small pillow', 'phong-ngu:couch': 'a comfortable fabric daybed couch',
  'phong-ngu:cushion': 'a square decorative throw cushion with a soft textured cover',
  'phong-ngu:lamp': 'a small bedside table lamp with warm glowing fabric shade',
  'phong-ngu:nightstand': 'a small wooden bedside nightstand with a drawer',
  'phong-ngu:dressing-table': 'a wooden dressing table with an oval mirror and small drawer',
  'phong-ngu:picture-frame': 'a wooden photo frame with a simple family photograph',
  'phong-ngu:window': 'a bright white-framed bedroom window with soft daylight and sheer curtains',
  'phong-ngu:curtain': 'a pair of soft pastel fabric curtains hanging on a rod by a window',
  'phong-ngu:carpet': 'a soft rectangular patterned area rug on a wooden floor',
  'phong-ngu:wardrobe': 'a tall wooden bedroom wardrobe with doors closed',
  'phong-ngu:clothes-hanger': 'a wooden clothes hanger on a rail', 'phong-ngu:fan': 'a white pedestal standing electric fan',
  'phong-ngu:air-conditioner': 'a modern white wall-mounted air conditioner above a bed',
  'phong-ngu:iron': 'a modern electric steam iron standing upright on its base',
  'phong-ngu:ironing-board': 'a padded ironing board with a clean cover',
  'phong-ngu:flowerpot': 'a terracotta flowerpot with a pretty flowering plant',
  'phong-ngu:eye-mask': 'a soft silky lavender sleep eye mask with a thin elastic strap, lying flat on a clean white pillow and filling most of the frame',
  'phong-ngu:alarm': 'a classic round twin-bell alarm clock on a wooden table',
};

function objectPrompt(topic, slug) {
  const id = `${topic}:${slug}`;
  const subject = OBJECT_OVERRIDES[id] || withA(pretty(slug));
  const isClothesLike = ['apron', 'dish-gloves', 'oven-gloves', 'bathrobe', 'bath-towel', 'gloves'].includes(slug);
  const display = isClothesLike ? 'shown alone neatly hanging and fully visible in a bright tidy Vietnamese home' : 'shown alone in its natural place in a bright tidy Vietnamese home, fully visible';
  return `Real interior product photograph of ${subject}, ${display}, subject fills most of the frame, soft natural window daylight, true-to-life colors, crisp realistic material, wood, metal, glass, ceramic or fabric texture, clean softly blurred home background. ${PHOTO} ${NO_MARKS}`;
}

function promptFor(topic, card, indexInTopic) {
  switch (topic.slug) {
    case 'dong-vat-nuoi':
    case 'dong-vat-hoang-da':
    case 'dong-vat-duoi-nuoc':
    case 'dong-vat-co-canh':
    case 'con-trung': return animalPrompt(topic.slug, card.slug);
    case 'trai-cay': return fruitPrompt(card.slug);
    case 'rau-cu': return vegetablePrompt(card.slug);
    case 'do-an': return foodPrompt(card.slug);
    case 'mau-sac': return colorPrompt(card.slug);
    case 'hinh-khoi': return shapePrompt(card.slug, indexInTopic);
    case 'so-dem-1-10': return numberPrompt(Number(card.slug));
    case 'the-cham-1-10': return dotPrompt(Number(card.slug));
    case 'co-the-be': return bodyPrompt(card.slug);
    case 'gia-dinh': return familyPrompt(card.slug);
    case 'cam-xuc': return emotionPrompt(card.slug);
    case 'thoi-tiet': return weatherPrompt(card.slug);
    case 'phuong-tien':
    case 'xe-cong-trinh':
    case 'tau-thuyen': return vehiclePrompt(topic.slug, card.slug);
    case 'do-choi': return toyPrompt(card.slug);
    case 'quan-ao': return clothesPrompt(card.slug);
    case 'phong-khach':
    case 'phong-bep':
    case 'phong-tam':
    case 'phong-ngu': return objectPrompt(topic.slug, card.slug);
    default: return `Real photograph of ${withA(pretty(card.slug))}. ${PHOTO} ${NO_MARKS}`;
  }
}

function buildCards() {
  const cards = [];
  for (const topic of CATALOG.topics) {
    topic.cards.forEach((card, indexInTopic) => {
      if (EXCLUDED[card.id]) return;
      if (KEEP_SVG_TOPICS[topic.slug]) return;
      const slug = card.id.split(':').slice(1).join(':');
      const file = path.join(OUT_DIR, topic.slug, `${slug}.jpg`);
      cards.push({
        id: card.id, topic: topic.slug, topicVi: topic.vi, slug, vi: card.vi,
        svg: card.img, file: path.relative(ROOT, file).replaceAll('\\', '/'),
        prompt: promptFor(topic, { slug }, indexInTopic),
      });
    });
  }
  return cards;
}

function atomicWriteJson(file, value) {
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

function loadState() {
  if (!fs.existsSync(STATE_FILE)) return { model: MODEL, config: { width, height, steps }, images: {} };
  const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  return { model: MODEL, config: { width, height, steps }, images: {}, ...parsed };
}

function writeRuntimeManifest(state, cards) {
  const ids = cards
    .filter(card => state.images[card.id]?.status === 'ok' && fs.existsSync(path.join(ROOT, card.file)))
    .map(card => card.id);
  fs.writeFileSync(
    RUNTIME_MANIFEST,
    `// Tự sinh bởi scripts/generate-photo-cards.mjs — không sửa tay.\n// Chỉ các thẻ đã tạo ảnh thành công mới dùng JPG; thẻ khác tiếp tục dùng SVG gốc.\nexport const PHOTO_CARD_IDS = new Set(${JSON.stringify(ids, null, 2)});\n`,
    'utf8',
  );
  console.log(`Manifest runtime: ${ids.length}/${cards.length} thẻ dùng ảnh AI (${path.relative(ROOT, RUNTIME_MANIFEST)}).`);
  return ids.length;
}

function seedFor(id, attempt) {
  const material = variant === 0 ? `be3tuoi-photo:${id}:${attempt}` : `be3tuoi-photo:${id}:${attempt}:v${variant}`;
  const h = crypto.createHash('sha256').update(material).digest();
  return h.readUInt32BE(0) % 4294967295;
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
const redact = (text, key) => String(text).replaceAll(key, '[redacted]');

class NonRetryableError extends Error {}

function extractImage(json) {
  const first = Array.isArray(json.images) ? json.images[0] : null;
  if (!first) throw new Error('Phản hồi không có ảnh');
  if (typeof first === 'string' && first.startsWith('data:')) {
    const m = /^data:([^;,]+)?(?:;base64)?,(.+)$/s.exec(first);
    if (!m) throw new Error('Data URL ảnh không hợp lệ');
    return { buf: Buffer.from(m[2], 'base64'), mime: m[1] || 'image/jpeg' };
  }
  if (typeof first === 'string' && /^https?:\/\//.test(first)) return { url: first };
  if (first && typeof first === 'object' && first.url) return { url: first.url };
  if (json.image_url) return { url: new URL(json.image_url, 'https://api.deepinfra.com').href };
  throw new Error('Không nhận dạng được định dạng ảnh trả về');
}

async function requestOne(card, apiKey, attempt) {
  const seed = seedFor(card.id, attempt);
  const started = Date.now();
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: card.prompt, width, height, num_inference_steps: steps, seed }),
    signal: AbortSignal.timeout(300000),
  });
  const raw = await res.text();
  if (!res.ok) {
    const message = `HTTP ${res.status}: ${redact(raw.slice(0, 700), apiKey)}`;
    if ([400, 401, 402, 403, 404, 422].includes(res.status)) throw new NonRetryableError(message);
    const error = new Error(message);
    error.status = res.status;
    error.retryAfter = res.headers.get('retry-after');
    throw error;
  }
  let json;
  try { json = JSON.parse(raw); } catch { throw new Error('Phản hồi API không phải JSON'); }
  const status = json.inference_status || {};
  const costUsd = Number(status.cost) || 0;
  if (Array.isArray(json.nsfw_content_detected) && json.nsfw_content_detected.some(Boolean)) {
    const error = new Error('Bộ lọc nội dung đã từ chối ảnh');
    error.costUsd = costUsd;
    throw error;
  }
  const image = extractImage(json);
  if (image.url) {
    const downloaded = await fetch(image.url, { signal: AbortSignal.timeout(120000) });
    if (!downloaded.ok) throw new Error(`Tải ảnh HTTP ${downloaded.status}`);
    image.buf = Buffer.from(await downloaded.arrayBuffer());
  }
  if (!image.buf || image.buf.length < 5000) throw new Error('Ảnh trả về rỗng hoặc quá nhỏ');
  const isJpeg = image.buf[0] === 0xff && image.buf[1] === 0xd8;
  const isPng = image.buf[0] === 0x89 && image.buf[1] === 0x50;
  if (!isJpeg && !isPng) throw new Error('Dữ liệu ảnh nhận được không hợp lệ');
  return { buf: image.buf, seed, costUsd, elapsedMs: Date.now() - started, runtimeMs: status.runtime_ms || null, bytes: image.buf.length };
}

async function generateWithRetry(card, apiKey) {
  let lastError;
  let totalCost = 0;
  const errors = [];
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const result = await requestOne(card, apiKey, attempt);
      totalCost += result.costUsd;
      return { ...result, attempts: attempt, totalCostUsd: totalCost, errors };
    } catch (error) {
      lastError = error;
      totalCost += Number(error.costUsd) || 0;
      errors.push({ attempt, status: error.status || null, message: error.message });
      if (error instanceof NonRetryableError || error.name === 'AbortError') break;
      if (attempt < maxAttempts) {
        const retryAfter = Number(error.retryAfter);
        const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : Math.min(30000, 1200 * (2 ** (attempt - 1)) + Math.floor(Math.random() * 500));
        await sleep(waitMs);
      }
    }
  }
  const error = new Error(lastError?.message || 'Không rõ lỗi');
  error.costUsd = totalCost;
  error.errors = errors;
  throw error;
}

async function main() {
  const cards = buildCards();
  const now = new Date().toISOString();
  atomicWriteJson(PROMPT_FILE, {
    generatedAt: now, model: MODEL, width, height, numInferenceSteps: steps,
    note: 'Prompt sinh tự động từ nhãn thẻ; không sửa tay. Ảnh lưu riêng, SVG gốc được giữ nguyên.',
    excluded: {
      cards: { ...EXCLUDED },
      topicsKeptAsSvg: { ...KEEP_SVG_TOPICS },
    },
    cards,
  });
  console.log(`Đã ghi ${cards.length} prompt vào ${path.relative(ROOT, PROMPT_FILE)}`);
  if (dryRun) return;

  const apiKey = (process.env.DEEPINFRA_API_KEY || '').trim();
  if (!apiKey) {
    console.error('Thiếu biến môi trường DEEPINFRA_API_KEY.');
    process.exitCode = 1;
    return;
  }
  const topics = option('topics', '') ? new Set(option('topics', '').split(',').map(x => x.trim()).filter(Boolean)) : null;
  const ids = option('ids', '') ? new Set(option('ids', '').split(',').map(x => x.trim()).filter(Boolean)) : null;
  const limitArg = Number(option('limit', '0'));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const state = loadState();
  let excludedCleaned = false;
  for (const id of Object.keys(state.images).filter(key => EXCLUDED[key] || KEEP_SVG_TOPICS[key.split(':')[0]])) {
    if (state.images[id]) {
      state.discardedCostUsd = Number(((state.discardedCostUsd || 0) + (Number(state.images[id].costUsd) || 0)).toFixed(6));
      delete state.images[id];
      excludedCleaned = true;
    }
  }
  for (const topic of Object.keys(KEEP_SVG_TOPICS)) {
    const dir = path.join(OUT_DIR, topic);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true });
      excludedCleaned = true;
    }
  }
  for (const id of Object.keys(EXCLUDED)) {
    const file = path.join(OUT_DIR, ...id.split(':')).concat('.jpg');
    if (fs.existsSync(file)) {
      fs.rmSync(file);
      excludedCleaned = true;
    }
  }
  if (excludedCleaned) atomicWriteJson(STATE_FILE, state);
  state.config = { width, height, steps };
  state.updatedAt = now;
  const exists = (card) => fs.existsSync(path.join(ROOT, card.file)) && fs.statSync(path.join(ROOT, card.file)).size > 5000;
  let selected = cards.filter(card => (!topics || topics.has(card.topic)) && (!ids || ids.has(card.id)));
  if (limitArg > 0) selected = selected.slice(0, limitArg);
  const pending = selected.filter(card => force || state.images[card.id]?.status !== 'ok' || !exists(card));
  console.log(`Chọn ${selected.length}/${cards.length} thẻ; cần tạo ${pending.length}; model=${MODEL}; ${width}x${height}; steps=${steps}; concurrency=${concurrency}`);
  if (!pending.length) {
    writeRuntimeManifest(state, cards);
    return;
  }
  if (force) {
    for (const card of pending) {
      const previous = Number(state.images[card.id]?.costUsd) || 0;
      if (previous) state.discardedCostUsd = Number(((state.discardedCostUsd || 0) + previous).toFixed(6));
    }
  }
  if (pending.length > 20) {
    const estimate = (0.0005 * (width / 1024) * (height / 1024) * steps) * pending.length;
    console.log(`Chi phí danh nghĩa ước tính cho lô này: $${estimate.toFixed(3)} (giá thực tế lấy từ inference_status.cost).`);
  }

  let cursor = 0, done = 0, failed = 0, spentUsd = 0, processed = 0;
  const started = Date.now();
  const worker = async () => {
    while (true) {
      const index = cursor++;
      if (index >= pending.length) return;
      const card = pending[index];
      try {
        const result = await generateWithRetry(card, apiKey);
        const file = path.join(ROOT, card.file);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const tmp = `${file}.part-${process.pid}`;
        fs.writeFileSync(tmp, result.buf);
        if (fs.existsSync(file)) fs.rmSync(file);
        fs.renameSync(tmp, file);
        state.images[card.id] = {
          status: 'ok', file: card.file, bytes: result.bytes, width, height, steps,
          seed: result.seed, variant, runtimeMs: result.runtimeMs, elapsedMs: result.elapsedMs,
          attempts: result.attempts, costUsd: Number(result.totalCostUsd.toFixed(6)),
          errors: result.errors, createdAt: new Date().toISOString(),
        };
        spentUsd += result.totalCostUsd;
        done += 1; processed += 1;
        console.log(`[${processed}/${pending.length}] OK ${card.id} ${Math.round(result.elapsedMs / 100) / 10}s $${result.totalCostUsd.toFixed(4)} ${Math.round(result.bytes / 1024)}KB`);
      } catch (error) {
        state.images[card.id] = {
          status: 'error', file: card.file, attempts: maxAttempts,
          costUsd: Number((Number(error.costUsd) || 0).toFixed(6)),
          errors: error.errors || [{ message: error.message }], updatedAt: new Date().toISOString(),
        };
        spentUsd += Number(error.costUsd) || 0;
        failed += 1; processed += 1;
        console.error(`[${processed}/${pending.length}] LỖI ${card.id}: ${error.message}`);
      }
      state.updatedAt = new Date().toISOString();
      atomicWriteJson(STATE_FILE, state);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, pending.length) }, () => worker()));
  const okInState = Object.values(state.images).filter(x => x.status === 'ok').length;
  const savedCost = Object.values(state.images).reduce((sum, x) => sum + (Number(x.costUsd) || 0), 0);
  writeRuntimeManifest(state, cards);
  console.log(`XONG lô: OK=${done}, lỗi=${failed}, chi phí lô≈$${spentUsd.toFixed(4)}, thời gian=${Math.round((Date.now() - started) / 1000)}s. Tổng ảnh lưu trong state=${okInState}/${cards.length}; chi phí ảnh đã thử rồi loại bỏ=${Number(state.discardedCostUsd || 0).toFixed(4)} USD; tổng chi phí ghi nhận≈$${(savedCost + Number(state.discardedCostUsd || 0)).toFixed(4)}.`);
  if (failed > 0) process.exitCode = 1;
}

await main();
