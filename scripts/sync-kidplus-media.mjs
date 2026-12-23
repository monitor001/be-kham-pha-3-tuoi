// Đồng bộ hình ảnh SVG và âm thanh MP3 tiếng Việt có sẵn từ D:\APP KIDPLUS sang APP Be Kham Pha 3 Tuoi
// Chỉ lấy tiếng Việt (không lấy tiếng Anh), giữ chuẩn nhãn tiếng Việt cho cả 663 thẻ + 88 âm thanh quanh bé.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, '..');
const KIDPLUS_ROOT = 'D:\\APP KIDPLUS';

const FC_ROOT = path.join(KIDPLUS_ROOT, 'content', 'flashcards', 'tu-lieu');
const MUSIC_ROOT = path.join(KIDPLUS_ROOT, 'content', 'amnhac', 'tu-lieu');

const SELECTED_TOPICS = [
  { folder: 'Farm Animals', slug: 'dong-vat-nuoi', vi: 'Động vật nuôi', emoji: '🐄', group: 'nature', color: '#16a34a' },
  { folder: 'Wild Animals', slug: 'dong-vat-hoang-da', vi: 'Động vật hoang dã', emoji: '🦁', group: 'nature', color: '#ea580c' },
  { folder: 'Aquatic Animals', slug: 'dong-vat-duoi-nuoc', vi: 'Động vật dưới nước', emoji: '🐬', group: 'nature', color: '#0284c7' },
  { folder: 'Flying Animals', slug: 'dong-vat-co-canh', vi: 'Động vật có cánh', emoji: '🦜', group: 'nature', color: '#0d9488' },
  { folder: 'Insects', slug: 'con-trung', vi: 'Bọ & Côn trùng', emoji: '🐞', group: 'nature', color: '#65a30d' },
  { folder: 'Fruits', slug: 'trai-cay', vi: 'Trái cây', emoji: '🍎', group: 'food', color: '#dc2626' },
  { folder: 'Vegetables', slug: 'rau-cu', vi: 'Rau củ', emoji: '🥕', group: 'food', color: '#15803d' },
  { folder: 'Foods', slug: 'do-an', vi: 'Đồ ăn ngon', emoji: '🍞', group: 'food', color: '#d97706' },
  { folder: 'Colors', slug: 'mau-sac', vi: 'Màu sắc', emoji: '🌈', group: 'basics', color: '#ec4899' },
  { folder: '2D Shapes', slug: 'hinh-khoi', vi: 'Hình khối cơ bản', emoji: '🔺', group: 'basics', color: '#7c3aed' },
  { folder: 'Numbers', slug: 'so-dem-1-10', vi: 'Số đếm 0–10', emoji: '🔢', group: 'basics', color: '#2563eb', maxItems: 11, filterNum: true },
  { folder: 'Dot Cards', slug: 'the-cham-1-10', vi: 'Thẻ chấm 1–10', emoji: '🔴', group: 'basics', color: '#e11d48', maxItems: 10, filterDot: true },
  { folder: 'Body Parts', slug: 'co-the-be', vi: 'Bộ phận cơ thể', emoji: '🧒', group: 'life', color: '#f97316' },
  { folder: 'Family', slug: 'gia-dinh', vi: 'Gia đình yêu thương', emoji: '👨‍👩‍👧', group: 'life', color: '#db2777' },
  { folder: 'Emotions', slug: 'cam-xuc', vi: 'Cảm xúc của bé', emoji: '😊', group: 'life', color: '#eab308' },
  { folder: 'Weather', slug: 'thoi-tiet', vi: 'Thời tiết', emoji: '☀️', group: 'nature', color: '#0ea5e9' },
  { folder: 'Vehicles', slug: 'phuong-tien', vi: 'Phương tiện giao thông', emoji: '🚗', group: 'vehicles', color: '#2563eb' },
  { folder: 'Construction Vehicles', slug: 'xe-cong-trinh', vi: 'Xe công trình', emoji: '🚜', group: 'vehicles', color: '#ca8a04' },
  { folder: 'Marine Vehicles', slug: 'tau-thuyen', vi: 'Tàu thuyền', emoji: '⛵', group: 'vehicles', color: '#0369a1' },
  { folder: 'Toys', slug: 'do-choi', vi: 'Đồ chơi của bé', emoji: '🧸', group: 'home', color: '#9333ea' },
  { folder: 'Clothes', slug: 'quan-ao', vi: 'Quần áo', emoji: '👕', group: 'home', color: '#ec4899' },
  { folder: 'Living Room', slug: 'phong-khach', vi: 'Đồ phòng khách', emoji: '🛋️', group: 'home', color: '#0f766e' },
  { folder: 'Kitchen', slug: 'phong-bep', vi: 'Đồ phòng bếp', emoji: '🍳', group: 'home', color: '#b45309' },
  { folder: 'Bath Room', slug: 'phong-tam', vi: 'Đồ phòng tắm', emoji: '🛁', group: 'home', color: '#0284c7' },
  { folder: 'Bedroom', slug: 'phong-ngu', vi: 'Đồ phòng ngủ', emoji: '🛏️', group: 'home', color: '#4f46e5' },
];

const SOUND_LABELS_VI = {
  bat: 'Con dơi', bear: 'Con gấu', bee: 'Con ong', bird: 'Chim hót', cat: 'Con mèo',
  cicada: 'Ve sầu', cow: 'Con bò', cricket: 'Con dế', crow: 'Con quạ', dog: 'Con chó',
  donkey: 'Con lừa', duck: 'Con vịt', eagle: 'Đại bàng', elephant: 'Con voi', fly: 'Con ruồi',
  frog: 'Con ếch', goat: 'Con dê', goose: 'Con ngỗng', hen: 'Gà mái', horse: 'Con ngựa',
  lion: 'Sư tử', monkey: 'Con khỉ', mosquito: 'Con muỗi', mouse: 'Con chuột', owl: 'Cú mèo',
  panther: 'Con báo', parrot: 'Con vẹt', pig: 'Con lợn', pigeon: 'Chim bồ câu', rooster: 'Gà trống',
  seagull: 'Chim hải âu', sheep: 'Con cừu', sparrow: 'Chim sẻ', tiger: 'Con hổ', turkey: 'Gà tây',
  whale: 'Cá voi', wolf: 'Chó sói',
  chewing: 'Nhai thức ăn', clapping: 'Vỗ tay', crying: 'Em bé khóc', drinking: 'Uống nước',
  farting: 'Xì hơi', hiccuping: 'Nấc cụt', laughing: 'Cười vui', shouting: 'Gọi to',
  sighing: 'Thở dài', sneezing: 'Hắt hơi', snoring: 'Ngáy ngủ', talking: 'Nói chuyện',
  whistling: 'Huýt sáo', yawning: 'Ngáp ngủ',
  'crackling-fire': 'Lửa cháy tí tách', 'heavy-rain': 'Mưa rào', 'ice-cracking': 'Băng nứt',
  landslide: 'Đất đá lở', 'leaves-rustling': 'Lá cây xào xạc', 'ocean-waves': 'Sóng biển vỗ',
  'rain-on-a-tin-roof': 'Mưa rơi mái tôn', 'still-lake-water': 'Nước hồ êm', 'strong-wind': 'Gió thổi mạnh',
  'volcano-eruption': 'Núi lửa phun', 'water-drip': 'Giọt nước rơi', 'water-stream': 'Suối chảy róc rách',
  thunder: 'Tiếng sấm', waterfall: 'Thác nước',
  accordion: 'Đàn xếp', bagpipes: 'Kèn túi', bell: 'Cái chuông', cello: 'Đàn Cello',
  clarinet: 'Kèn Clarinet', cymbal: 'Chũm chọe', djembe: 'Trống Djembe', drum: 'Cái trống',
  'drum-set': 'Bộ trống', 'electric-guitar': 'Guitar điện', 'electronic-keyboard': 'Đàn phím điện tử',
  flute: 'Sáo trúc', 'french-horn': 'Kèn Co', gong: 'Cái chiêng', guitar: 'Đàn Ghi-ta',
  guzheng: 'Đàn tranh', harmonica: 'Kèn Harmonica', harp: 'Đàn hạc', maracas: 'Lục lạc',
  'musical-triangle': 'Kẻng tam giác', organ: 'Đàn Organ', piano: 'Đàn Piano', recorder: 'Sáo dọc',
  saxophone: 'Kèn Saxophone', 'snare-drum': 'Trống lẫy', tambourine: 'Trống lắc',
  trombone: 'Kèn Trombone', trumpet: 'Kèn Trumpet', ukulele: 'Đàn Ukulele', violin: 'Đàn Vi-ô-lông',
  xylophone: 'Đàn Xylophone',
};

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function findFileCaseInsensitive(dir, targetName) {
  if (!fs.existsSync(dir)) return null;
  const direct = path.join(dir, targetName);
  if (fs.existsSync(direct)) return direct;
  const lower = targetName.toLowerCase();
  for (const f of fs.readdirSync(dir)) {
    if (f.toLowerCase() === lower) return path.join(dir, f);
  }
  return null;
}

// Xóa assets cũ để copy sạch từ KIDPLUS
const assetsDir = path.join(APP_ROOT, 'assets');
if (fs.existsSync(assetsDir)) fs.rmSync(assetsDir, { recursive: true, force: true });

const cardsDir = path.join(assetsDir, 'cards');
const audioViDir = path.join(assetsDir, 'audio', 'vi');
const soundsQuizDir = path.join(assetsDir, 'sounds-quiz');

// 1. Copy 25 chủ đề Tráo Thẻ (663 thẻ SVG + MP3 tiếng Việt)
const gdsList = JSON.parse(fs.readFileSync(path.join(FC_ROOT, 'data', 'gds-data.json'), 'utf8'));
const topicsOut = [];
let totalCards = 0;
let totalAudioVi = 0;

for (const cfg of SELECTED_TOPICS) {
  const srcTopic = gdsList.find((t) => t.folder === cfg.folder);
  if (!srcTopic || !Array.isArray(srcTopic.items)) continue;

  let items = srcTopic.items.filter((it) => it && it.path && it.name && (it.name.vi || it.name.en));
  if (cfg.filterNum) {
    items = items.filter((it) => {
      const m = String(it.path).match(/^(\d+)\.svg$/i);
      return m && Number(m[1]) >= 0 && Number(m[1]) <= 10;
    });
  } else if (cfg.filterDot) {
    items = items.filter((it) => {
      const m = String(it.path).match(/(\d+)/);
      return m && Number(m[1]) >= 1 && Number(m[1]) <= 10;
    });
  }
  if (cfg.maxItems && items.length > cfg.maxItems) items = items.slice(0, cfg.maxItems);

  const outImgDir = path.join(cardsDir, cfg.slug);
  const outViDir = path.join(audioViDir, cfg.slug);
  ensureDir(outImgDir);
  ensureDir(outViDir);

  const srcImgDir = path.join(FC_ROOT, 'images', 'topics', cfg.folder);
  const srcViDir = path.join(FC_ROOT, 'sounds', 'vi', 'topics', cfg.folder);

  const used = new Set();
  const cards = [];

  for (const it of items) {
    const srcImg = findFileCaseInsensitive(srcImgDir, it.path);
    if (!srcImg) continue;

    const rawStem = String(it.path).replace(/\.svg$/i, '');
    let safeBase = slugify(rawStem);
    let idx = 2;
    while (used.has(safeBase)) safeBase = `${slugify(rawStem)}-${idx++}`;
    used.add(safeBase);

    fs.copyFileSync(srcImg, path.join(outImgDir, `${safeBase}.svg`));

    let viAudioRel = '';
    const srcVi = findFileCaseInsensitive(srcViDir, `${rawStem}.mp3`);
    if (srcVi) {
      fs.copyFileSync(srcVi, path.join(outViDir, `${safeBase}.mp3`));
      viAudioRel = `assets/audio/vi/${cfg.slug}/${safeBase}.mp3`;
      totalAudioVi += 1;
    }

    const viRaw = String(it.name.vi || it.name.en || rawStem).trim();
    const vi = viRaw.charAt(0).toUpperCase() + viRaw.slice(1);

    cards.push({
      id: `${cfg.slug}:${safeBase}`,
      vi,
      img: `assets/cards/${cfg.slug}/${safeBase}.svg`,
      audioVi: viAudioRel,
    });
    totalCards += 1;
  }

  topicsOut.push({
    slug: cfg.slug,
    vi: cfg.vi,
    emoji: cfg.emoji,
    group: cfg.group,
    color: cfg.color,
    cards,
  });
}

// Gắn audio số đếm 1-10 cho 10 thẻ chấm (the-cham-1-10) để 100% 663 thẻ đều có tiếng đọc
const numTopic = topicsOut.find((t) => t.slug === 'so-dem-1-10');
const dotTopic = topicsOut.find((t) => t.slug === 'the-cham-1-10');
if (numTopic && dotTopic) {
  for (const c of dotTopic.cards) {
    if (c.audioVi) continue;
    const m = c.id.match(/(\d+)$/);
    if (!m) continue;
    const numCard = numTopic.cards.find((n) => n.id.endsWith(`:${m[1]}`));
    if (numCard && numCard.audioVi) {
      c.audioVi = numCard.audioVi;
    }
  }
}

// 2. Copy 4 nhóm Âm thanh quanh bé (88 hình SVG + 88 file MP3 hiệu ứng âm thanh thật)
const SOUND_GROUPS = [
  { key: 'animals', srcFolder: 'animals', vi: 'Tiếng kêu động vật', emoji: '🐾', color: '#16a34a' },
  { key: 'human', srcFolder: 'human', vi: 'Âm thanh con người', emoji: '👏', color: '#ea580c' },
  { key: 'nature', srcFolder: 'nature', vi: 'Âm thanh thiên nhiên', emoji: '🌧️', color: '#0284c7' },
  { key: 'instruments', srcFolder: 'musical instruments', vi: 'Tiếng nhạc cụ', emoji: '🎺', color: '#9333ea' },
];

const soundGroupsOut = [];
let totalSounds = 0;

for (const grp of SOUND_GROUPS) {
  const srcImgDir = path.join(MUSIC_ROOT, 'images', 'music', grp.srcFolder);
  const srcSndDir = path.join(MUSIC_ROOT, 'sounds', 'effect', 'music', grp.srcFolder);
  if (!fs.existsSync(srcImgDir) || !fs.existsSync(srcSndDir)) continue;

  const outDir = path.join(soundsQuizDir, grp.key);
  ensureDir(outDir);

  const imgFiles = fs.readdirSync(srcImgDir).filter((f) => f.toLowerCase().endsWith('.svg'));
  const sndFiles = fs.readdirSync(srcSndDir).filter((f) => f.toLowerCase().endsWith('.mp3'));

  const sndByStem = new Map();
  for (const sf of sndFiles) {
    const st = sf.replace(/\.mp3$/i, '').toLowerCase();
    if (!sndByStem.has(st)) sndByStem.set(st, sf);
    const clean = st.replace(/[_\s-]*\d+$/, '');
    if (!sndByStem.has(clean)) sndByStem.set(clean, sf);
  }

  const items = [];
  for (const imf of imgFiles) {
    const rawStem = imf.replace(/\.svg$/i, '');
    const key = rawStem.toLowerCase().trim();
    const matchedSnd = sndByStem.get(key) || sndByStem.get(key.replace(/\s+/g, '_')) || sndByStem.get(key.replace(/_/g, ' '));
    if (!matchedSnd) continue;

    const safeBase = slugify(rawStem);
    fs.copyFileSync(path.join(srcImgDir, imf), path.join(outDir, `${safeBase}.svg`));
    fs.copyFileSync(path.join(srcSndDir, matchedSnd), path.join(outDir, `${safeBase}.mp3`));

    const viLabel = SOUND_LABELS_VI[safeBase] || SOUND_LABELS_VI[key] || rawStem;
    items.push({
      id: `${grp.key}:${safeBase}`,
      vi: viLabel,
      img: `assets/sounds-quiz/${grp.key}/${safeBase}.svg`,
      sound: `assets/sounds-quiz/${grp.key}/${safeBase}.mp3`,
    });
    totalSounds += 1;
  }

  soundGroupsOut.push({
    key: grp.key,
    vi: grp.vi,
    emoji: grp.emoji,
    color: grp.color,
    items,
  });
}

// 3. Ghi catalog.js
ensureDir(path.join(APP_ROOT, 'src', 'data'));
fs.writeFileSync(
  path.join(APP_ROOT, 'src', 'data', 'catalog.js'),
  `// Dữ liệu Tiếng Việt sử dụng hình ảnh SVG & âm thanh MP3 từ kho KidsUP\nexport const CATALOG = ${JSON.stringify({ generatedAt: new Date().toISOString(), topics: topicsOut, soundGroups: soundGroupsOut }, null, 2)};\n`,
  'utf8',
);

function dirSize(dir) {
  let s = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    s += e.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return s;
}
console.log(`Xong! ${topicsOut.length} chủ đề (${totalCards} thẻ SVG, ${totalAudioVi} MP3 VI gốc + 10 thẻ chấm dùng chung số 1-10)`);
console.log(`Âm thanh quanh bé: ${soundGroupsOut.length} nhóm (${totalSounds} mục SVG + MP3 thật)`);
console.log(`Tổng dung lượng assets/: ${(dirSize(assetsDir) / 1048576).toFixed(2)} MB`);
