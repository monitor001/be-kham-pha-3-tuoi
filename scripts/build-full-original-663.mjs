// Sinh 100% tài nguyên SVG nguyên bản + danh sách 751 câu đọc VieNeu-TTS
// Chỉ đọc DANH SÁCH TÊN TIẾNG VIỆT của 25 chủ đề (663 thẻ) & 88 âm thanh — KHÔNG copy bất kỳ ảnh SVG hay MP3 nào từ KidsUP.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, '..');
const SOURCE_CATALOG_PATH = path.resolve(APP_ROOT, '..', 'APP Sieu App', 'www', 'app', 'be-kham-pha-3-tuoi', 'src', 'data', 'catalog.js');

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

const SOUND_META_VI = {
  // animals
  bat: ['Con dơi', '🦇', 'Chít chít! Con dơi bay trong đêm!'],
  bear: ['Con gấu', '🐻', 'Gừm gừm! Chú gấu to kêu gừm gừm!'],
  bee: ['Con ong', '🐝', 'Vo ve vo ve! Chú ong đi tìm mật hoa!'],
  bird: ['Chim hót', '🐦', 'Chíp chíp líu lo! Tiếng chim hót trên cành!'],
  cat: ['Con mèo', '🐱', 'Meo meo! Con mèo nhỏ kêu meo meo!'],
  cicada: ['Ve sầu', '🪲', 'Ve ve ve! Tiếng ve sầu kêu mùa hè!'],
  cow: ['Con bò', '🐄', 'Ùm bò! Con bò sữa kêu ùm bò!'],
  cricket: ['Con dế', '🦗', 'Rích rích! Tiếng con dế kêu ngoài vườn!'],
  crow: ['Con quạ', '🐦‍⬛', 'Quạ quạ! Tiếng con quạ kêu trên cây!'],
  dog: ['Con chó', '🐶', 'Gâu gâu! Chú chó ngoan sủa gâu gâu!'],
  donkey: ['Con lừa', '🫏', 'Hí họ! Tiếng con lừa kêu vang!'],
  duck: ['Con vịt', '🦆', 'Cạp cạp cạp! Chú vịt kêu cạp cạp!'],
  eagle: ['Đại bàng', '🦅', 'Tiếng đại bàng kêu vang trên bầu trời!'],
  elephant: ['Con voi', '🐘', 'Tiếng chú voi to thổi vòi gọi bầy!'],
  fly: ['Con ruồi', '🪰', 'Vo ve! Tiếng con ruồi bay qua!'],
  frog: ['Con ếch', '🐸', 'Ộp ộp! Chú ếch xanh kêu ộp ộp!'],
  goat: ['Con dê', '🐐', 'Be be! Con dê kêu be be!'],
  goose: ['Con ngỗng', '🪿', 'Cạc cạc! Con ngỗng cổ dài kêu cạc cạc!'],
  hen: ['Gà mái', '🐔', 'Cục tác cục tác! Gà mái đẻ trứng rồi!'],
  horse: ['Con ngựa', '🐴', 'Hí! Chú ngựa chạy nhanh và hí vang!'],
  lion: ['Sư tử', '🦁', 'Gừm gừm! Chú sư tử gầm thật to!'],
  monkey: ['Con khỉ', '🐵', 'Khẹc khẹc! Chú khỉ con trèo cây!'],
  mosquito: ['Con muỗi', '🦟', 'Vo ve! Tiếng con muỗi bay vo ve!'],
  mouse: ['Con chuột', '🐭', 'Chít chít! Chú chuột nhỏ kêu chít chít!'],
  owl: ['Cú mèo', '🦉', 'Cú cú! Chim cú mèo kêu ban đêm!'],
  panther: ['Con báo', '🐆', 'Gừm! Con báo chạy thật nhanh!'],
  parrot: ['Con vẹt', '🦜', 'Xin chào! Chú vẹt biết nói tiếng người!'],
  pig: ['Con lợn', '🐷', 'Ụt ịt ụt ịt! Chú lợn hồng kêu ụt ịt!'],
  pigeon: ['Chim bồ câu', '🕊️', 'Gù gù! Chim bồ câu gù thật êm!'],
  rooster: ['Gà trống', '🐓', 'Ò ó o! Gà trống gáy gọi bé dậy sớm!'],
  seagull: ['Chim hải âu', '🕊️', 'Tiếng chim hải âu bay trên mặt biển!'],
  sheep: ['Con cừu', '🐑', 'Be be! Chú cừu bông kêu be be!'],
  sparrow: ['Chim sẻ', '🐦', 'Chíp chíp! Đàn chim sẻ nhảy nhót!'],
  tiger: ['Con hổ', '🐯', 'Gầm gừ! Chú hổ vằn gầm vang rừng!'],
  turkey: ['Gà tây', '🦃', 'Tiếng chú gà tây kêu rộn ràng!'],
  whale: ['Cá voi', '🐳', 'Tiếng cá voi hát dưới đại dương sâu!'],
  wolf: ['Chó sói', '🐺', 'Hú! Tiếng chó sói hú dưới ánh trăng!'],
  // human
  chewing: ['Nhai thức ăn', '😋', 'Nhoàm nhoàm! Bé nhai cơm thật kỹ nhé!'],
  clapping: ['Vỗ tay', '👏', 'Bôm bốp bôm bốp! Bé vỗ tay hoan hô nào!'],
  crying: ['Em bé khóc', '😢', 'Oa oa! Em bé đang khóc nhè kìa!'],
  drinking: ['Uống nước', '🥤', 'Ừng ực! Uống nước mát quá bé ơi!'],
  farting: ['Xì hơi', '💨', 'Bủm! Ôi ai vừa xì hơi thế nhỉ!'],
  hiccuping: ['Nấc cụt', '😮', 'Nấc! Bé bị nấc cụt rồi, uống ngụm nước nhé!'],
  laughing: ['Cười vui', '😄', 'Ha ha ha! Bé cười thật là giòn tan!'],
  shouting: ['Gọi to', '🗣️', 'Ơi! Tiếng gọi thật to vang vọng!'],
  sighing: ['Thở dài', '😮‍💨', 'Phù! Thở một hơi thật dài nhé!'],
  sneezing: ['Hắt hơi', '🤧', 'Ắt xì! Nhớ che miệng khi hắt hơi bé nhé!'],
  snoring: ['Ngáy ngủ', '😴', 'Khò khò! Ai đang ngủ ngon ngáy khò khò!'],
  talking: ['Nói chuyện', '💬', 'Ríu rít! Mọi người đang trò chuyện vui vẻ!'],
  whistling: ['Huýt sáo', '😗', 'Fiu fiu! Tiếng huýt sáo vui tai quá!'],
  yawning: ['Ngáp ngủ', '🥱', 'Oáp! Buồn ngủ quá rồi, bé đi ngủ thôi!'],
  // nature
  'crackling-fire': ['Lửa cháy tí tách', '🔥', 'Tí tách tí tách! Bếp lửa hồng ấm áp!'],
  'heavy-rain': ['Mưa rào', '🌧️', 'Ào ào! Cơn mưa rào rơi thật to!'],
  'ice-cracking': ['Băng nứt', '🧊', 'Rắc rắc! Tiếng tảng băng nứt ra!'],
  landslide: ['Đất đá lở', '🪨', 'Ầm ầm! Tiếng đất đá lăn từ trên cao!'],
  'leaves-rustling': ['Lá cây xào xạc', '🍃', 'Xào xạc xào xạc! Gió thổi qua tán lá!'],
  'ocean-waves': ['Sóng biển vỗ', '🌊', 'Rì rào rì rào! Tiếng sóng biển vỗ bờ!'],
  'rain-on-a-tin-roof': ['Mưa rơi mái tôn', '🌧️', 'Lộp độp lộp độp! Hạt mưa gõ lên mái nhà!'],
  'still-lake-water': ['Nước hồ êm', '💧', 'Lăn tăn! Mặt hồ phẳng lặng thật êm!'],
  'strong-wind': ['Gió thổi mạnh', '💨', 'Vi vu vi vu! Cơn gió thổi mát rượi!'],
  'volcano-eruption': ['Núi lửa phun', '🌋', 'Ầm ầm! Tiếng núi lửa phun trào!'],
  'water-drip': ['Giọt nước rơi', '💧', 'Tí tách tí tách! Từng giọt nước rơi!'],
  'water-stream': ['Suối chảy róc rách', '🏞️', 'Róc rách róc rách! Dòng suối nhỏ chảy êm!'],
  thunder: ['Tiếng sấm', '⛈️', 'Đùng đoàng! Tiếng sấm kêu trên bầu trời!'],
  waterfall: ['Thác nước', '🌊', 'Ào ào! Tiếng thác nước đổ xuống thật mạnh!'],
  // instruments
  accordion: ['Đàn xếp', '🪗', 'Tiếng đàn xếp kéo ra kéo vào thật vui!'],
  bagpipes: ['Kèn túi', '🎶', 'Tiếng kèn túi vang xa khắp thảo nguyên!'],
  bell: ['Cái chuông', '🔔', 'Leng keng leng keng! Tiếng chuông reo vui tai!'],
  cello: ['Đàn Cello', '🎻', 'Tiếng đàn Cello trầm ấm ngân vang!'],
  clarinet: ['Kèn Clarinet', '🎷', 'Tiếng kèn Clarinet trong trẻo dịu dàng!'],
  cymbal: ['Chũm chọe', '🥁', 'Xèng xèng! Tiếng chũm chọe va vào nhau!'],
  djembe: ['Trống Djembe', '🪘', 'Tùng tùng! Tiếng trống gỗ gõ nhịp vui!'],
  drum: ['Cái trống', '🥁', 'Tùng tùng tùng! Tiếng trống đánh thật vang!'],
  'drum-set': ['Bộ trống', '🥁', 'Thình thình chát! Tiếng bộ trống sôi động!'],
  'electric-guitar': ['Guitar điện', '🎸', 'Tưng tưng! Tiếng đàn ghi ta điện thật ngầu!'],
  'electronic-keyboard': ['Đàn phím điện tử', '🎹', 'Đô rê mi! Tiếng đàn phím điện tử vui nhộn!'],
  flute: ['Sáo trúc', '🪈', 'Véo von véo von! Tiếng sáo trúc du dương!'],
  'french-horn': ['Kèn Co', '📯', 'Tò te! Tiếng kèn Co vang ấm áp!'],
  gong: ['Cái chiêng', '🔔', 'Boong! Tiếng chiêng đồng ngân dài!'],
  guitar: ['Đàn Ghi-ta', '🎸', 'Tưng từng tưng! Tiếng đàn ghi ta rộn ràng!'],
  guzheng: ['Đàn tranh', '🪕', 'Tình tang tình tang! Tiếng đàn tranh dịu dàng!'],
  harmonica: ['Kèn Harmonica', '🎼', 'Tiếng kèn Harmonica thổi thật ngọt ngào!'],
  harp: ['Đàn hạc', '🪕', 'Ting ting! Tiếng đàn hạc như cổ tích!'],
  maracas: ['Lục lạc', '🪇', 'Xóc xắc xóc xắc! Tiếng lục lạc lắc vui!'],
  'musical-triangle': ['Kẻng tam giác', '🔺', 'Keng keng! Tiếng kẻng tam giác trong vắt!'],
  organ: ['Đàn Organ', '🎹', 'Đô rê mi fa sol! Tiếng đàn Organ rộn rã!'],
  piano: ['Đàn Piano', '🎹', 'Đô rê mi fa sol! Tiếng đàn Piano trong trẻo!'],
  recorder: ['Sáo dọc', '🪈', 'Tiếng sáo dọc thổi vang nhẹ nhàng!'],
  saxophone: ['Kèn Saxophone', '🎷', 'Tiếng kèn Saxophone êm ái du dương!'],
  'snare-drum': ['Trống lẫy', '🥁', 'Tắc tùng tắc! Tiếng trống lẫy giòn giã!'],
  tambourine: ['Trống lắc', '🪘', 'Xèng xèng! Tiếng trống lắc reo vui!'],
  trombone: ['Kèn Trombone', '🎺', 'Tò te! Tiếng kèn Trombone vang trầm!'],
  trumpet: ['Kèn Trumpet', '🎺', 'Tò tí te! Tiếng kèn Trumpet thật vang!'],
  ukulele: ['Đàn Ukulele', '🎸', 'Tưng tưng! Tiếng đàn Ukulele nhỏ xinh!'],
  violin: ['Đàn Vi-ô-lông', '🎻', 'Du dương êm ái! Tiếng đàn vi ô lông!'],
  xylophone: ['Đàn Xylophone', '🎶', 'Ting tong ting tong! Tiếng đàn cầu vồng!'],
};

// Bộ ánh xạ từ khóa tiếng Việt/Anh -> Emoji sắc nét (ưu tiên cụm từ dài trước)
const KEYWORD_EMOJI = [
  ['cá heo', '🐬'], ['cá voi', '🐳'], ['cá mập', '🦈'], ['cá sấu', '🐊'], ['cá ngựa', ' Seahorse'.trim() ? '🐠' : '🐠'],
  ['cá vàng', '🐠'], ['cá hề', '🐠'], ['bạch tuộc', '🐙'], ['mực', '🦑'], ['sứa', '🪼'], ['sao biển', '⭐'],
  ['cua', '🦀'], ['tôm', '🦐'], ['sò', '🐚'], ['ốc sên', '🐌'], ['rùa', '🐢'], ['ếch', '🐸'],
  ['cánh cụt', '🐧'], ['hải cẩu', '🦭'], ['hải âu', '🕊️'], ['bồ câu', '🕊️'], ['vẹt', '🦜'],
  ['cú mèo', '🦉'], ['đại bàng', '🦅'], ['thiên nga', '🦢'], ['hồng hạc', '🦩'], ['công', '🦚'],
  ['gà trống', '🐓'], ['gà mái', '🐔'], ['gà con', '🐣'], ['gà tây', '🦃'], ['gà', '🐔'],
  ['vịt', '🦆'], ['ngỗng', '🪿'], ['chim', '🐦'], ['dơi', '🦇'],
  ['mèo', '🐱'], ['chó', '🐶'], ['lợn', '🐷'], ['heo', '🐷'], ['bò sữa', '🐄'], ['bò', '🐄'],
  ['trâu', '🐃'], ['cừu', '🐑'], ['dê', '🐐'], ['ngựa vằn', '🦓'], ['ngựa', '🐴'], ['lừa', '🫏'],
  ['thỏ', '🐰'], ['chuột túi', '🦘'], ['chuột', '🐭'], ['sóc', '🐿️'], ['nhím', '🦔'],
  ['sư tử', '🦁'], ['hổ', '🐯'], ['cọp', '🐯'], ['báo', '🐆'], ['voi', '🐘'], ['tê giác', '🦏'],
  ['hà mã', '🦛'], ['khỉ đột', '🦍'], ['khỉ', '🐵'], ['gấu trúc', '🐼'], ['gấu bắc cực', '🐻‍❄️'],
  ['gấu túi', '🐨'], ['gấu bông', '🧸'], ['gấu', '🐻'], ['hươu cao cổ', '🦒'], ['hươu', '🦌'],
  ['cáo', '🦊'], ['sói', '🐺'], ['lạc đà', '🐪'], ['khủng long', '🦕'], ['rắn', '🐍'], ['thằn lằn', '🦎'],
  ['bướm', '🦋'], ['ong', '🐝'], ['bọ rùa', '🐞'], ['kiến', '🐜'], ['sâu', '🐛'], ['chuồn chuồn', '🪲'],
  ['châu chấu', '🦗'], ['dế', '🦗'], ['nhện', '🕷️'], ['muỗi', '🦟'], ['ruồi', '🪰'], ['gián', '🪳'], ['bọ cạp', '🦂'],
  // Trái cây & Rau củ & Đồ ăn
  ['dưa hấu', '🍉'], ['dâu tây', '🍓'], ['dâu', '🍓'], ['táo', '🍎'], ['chuối', '🍌'], ['cam', '🍊'],
  ['quýt', '🍊'], ['chanh', '🍋'], ['nho', '🍇'], ['dứa', '🍍'], ['thơm', '🍍'], ['xoài', '🥭'],
  ['lê', '🍐'], ['đào', '🍑'], ['anh đào', '🍒'], ['cherry', '🍒'], ['dừa', '🥥'], ['kiwi', '🥝'],
  ['bơ', '🥑'], ['việt quất', '🫐'], ['lựu', '🍎'], ['ổi', '🍐'], ['mận', '🍑'],
  ['cà rốt', '🥕'], ['cà chua', '🍅'], ['cà tím', '🍆'], ['ngô', '🌽'], ['bắp', '🌽'],
  ['bông cải', '🥦'], ['súp lơ', '🥦'], ['khoai tây', '🥔'], ['khoai lang', '🍠'], ['dưa chuột', '🥒'],
  ['dưa leo', '🥒'], ['bí ngô', '🎃'], ['bí đỏ', '🎃'], ['hành', '🧅'], ['tỏi', '🧄'], ['nấm', '🍄'],
  ['ớt', '🌶️'], ['đậu', '🫛'], ['rau', '🥬'], ['xà lách', '🥬'], ['bắp cải', '🥬'],
  ['bánh mì', '🍞'], ['bánh kem', '🎂'], ['bánh sinh nhật', '🎂'], ['bánh ngọt', '🧁'], ['bánh quy', '🍪'],
  ['bánh bao', '🥟'], ['bánh pizza', '🍕'], ['pizza', '🍕'], ['hamburger', '🍔'], ['bánh kẹp', '🥪'],
  ['khoai chiên', '🍟'], ['xúc xích', '🌭'], ['trứng', '🥚'], ['phô mai', '🧀'], ['sữa', '🥛'],
  ['kem', '🍦'], ['kẹo', '🍬'], ['sô cô la', '🍫'], ['cơm', '🍚'], ['phở', '🍜'], ['mì', '🍜'],
  ['bún', '🍜'], ['súp', '🍲'], ['canh', '🍲'], ['thịt', '🍖'], ['gà rán', '🍗'], ['cá', '🐟'],
  ['mật ong', '🍯'], ['nước', '🥤'], ['trà', '🍵'], ['bỏng ngô', '🍿'], ['bánh rán', '🍩'],
  // Cơ thể, Gia đình, Cảm xúc, Thời tiết
  ['mắt', '👀'], ['mũi', '👃'], ['miệng', '👄'], ['môi', '👄'], ['lưỡi', '👅'], ['răng', '🦷'],
  ['tai', '👂'], ['bàn tay', '✋'], ['ngón tay', '☝️'], ['tay', '💪'], ['bàn chân', '🦶'], ['chân', '🦵'],
  ['tim', '❤️'], ['não', '🧠'], ['tóc', '💇'], ['xương', '🦴'], ['đầu', '🧒'], ['mặt', '😊'],
  ['ông', '👴'], ['bà', '👵'], ['bố', '👨'], ['cha', '👨'], ['mẹ', '👩'], ['em bé', '👶'],
  ['anh', '👦'], ['chị', '👧'], ['gia đình', '👨‍👩‍👧‍👦'], ['cô', '👩'], ['chú', '👨'],
  ['vui', '😊'], ['cười', '😄'], ['hạnh phúc', '🥰'], ['yêu', '😍'], ['buồn', '😢'], ['khóc', '😭'],
  ['giận', '😠'], ['tức', '😡'], ['sợ', '😨'], ['ngạc nhiên', '😮'], ['ngủ', '😴'], ['mệt', '😫'],
  ['ngại', '😳'], ['ốm', '🤒'], ['lạnh', '🥶'], ['nóng', '🥵'],
  ['mặt trời', '☀️'], ['nắng', '☀️'], ['mây', '☁️'], ['mưa', '🌧️'], ['cầu vồng', '🌈'],
  ['tuyết', '❄️'], ['sấm', '⛈️'], ['sét', '⚡'], ['gió', '💨'], ['bão', '🌪️'], ['trăng', '🌙'], ['sao', '🌟'],
  // Xe cộ & Phương tiện
  ['cứu hỏa', '🚒'], ['cảnh sát', '🚓'], ['cứu thương', '🚑'], ['taxi', '🚕'], ['buýt', '🚌'],
  ['xe tải', '🚚'], ['máy kéo', '🚜'], ['máy xúc', '🚜'], ['cần cẩu', '🏗️'], ['xe công trình', '🚜'],
  ['ô tô', '🚗'], ['xe hơi', '🚗'], ['xe đạp', '🚲'], ['xe máy', '🛵'], ['tàu hỏa', '🚂'],
  ['tàu điện', '🚆'], ['máy bay', '✈️'], ['trực thăng', '🚁'], ['tên lửa', '🚀'], ['khinh khí cầu', '🎈'],
  ['thuyền buồm', '⛵'], ['cano', '🚤'], ['tàu thủy', '🚢'], ['tàu ngầm', '🚢'], ['thuyền', '🛶'], ['phà', '⛴️'],
  // Đồ chơi, Quần áo, Đồ trong nhà
  ['bóng bay', '🎈'], ['bóng', '⚽'], ['búp bê', '🪆'], ['rô bốt', '🤖'], ['diều', '🪁'],
  ['xếp hình', '🧩'], ['xúc xắc', '🎲'], ['cờ', '♟️'], ['trống', '🥁'], ['đàn', '🎹'], ['xe trượt', '🛴'],
  ['áo khoác', '🧥'], ['áo len', '🧶'], ['áo', '👕'], ['váy', '👗'], ['quần', '👖'], ['tất', '🧦'],
  ['vớ', '🧦'], ['giày', '👟'], ['dép', '🩴'], ['ủng', '🥾'], ['mũ', '🧢'], ['nón', '👒'],
  ['kính', '👓'], ['khăn', '🧣'], ['găng tay', '🧤'], ['túi', '👜'], ['ba lô', '🎒'], ['ô', '☂️'], ['dù', '☂️'],
  ['ghế sofa', '🛋️'], ['ghế', '🪑'], ['bàn', '🪵'], ['tivi', '📺'], ['đèn', '💡'], ['đồng hồ', '🕰️'],
  ['quạt', '🌀'], ['hoa', '🪴'], ['sách', '📖'], ['tranh', '🖼️'], ['thảm', '🧶'], ['rèm', '🪟'], ['cửa', '🚪'],
  ['giường', '🛏️'], ['gối', '🛏️'], ['chăn', '🛏️'], ['tủ lạnh', '🧊'], ['tủ', '🗄️'], ['gương', '🪞'],
  ['bồn tắm', '🛁'], ['vòi sen', '🚿'], ['bồn cầu', '🚽'], ['xà phòng', '🧼'], ['bàn chải', '🪥'],
  ['khăn mặt', '🧻'], ['giấy', '🧻'], ['lược', '🪮'], ['chậu', '🪣'], ['xô', '🪣'], ['chổi', '🧹'],
  ['nồi', '🍲'], ['chảo', '🍳'], ['bát', '🥣'], ['chén', '🥣'], ['đĩa', '🍽️'], ['cốc', '🥤'],
  ['ly', '🥛'], ['thìa', '🥄'], ['muỗng', '🥄'], ['dĩa', '🍴'], ['đũa', '🥢'], ['dao', '🔪'],
  ['ấm', '🫖'], ['bếp', '🔥'], ['lò', '♨️'], ['thùng rác', '🗑️'], ['kéo', '✂️'], ['bút', '🖍️'],
];

const COLOR_HEX_MAP = [
  ['đỏ', '#ef4444'], ['vàng chanh', '#bef264'], ['vàng đồng', '#ca8a04'], ['vàng', '#facc15'],
  ['xanh dương', '#3b82f6'], ['xanh lam', '#2563eb'], ['xanh da trời', '#38bdf8'], ['xanh biển', '#0284c7'],
  ['xanh ngọc', '#14b8a6'], ['xanh lục', '#22c55e'], ['xanh lá', '#22c55e'], ['xanh', '#3b82f6'],
  ['cam', '#f97316'], ['tím than', '#4c1d95'], ['tím', '#a855f7'], ['hồng', '#f472b6'],
  ['nâu', '#92400e'], ['trắng', '#ffffff'], ['đen', '#1e293b'], ['xám', '#94a3b8'],
  ['bạc', '#cbd5e1'], ['kem', '#fef3c7'], ['be', '#e7e5e4'], ['chàm', '#4338ca'],
];

const SHAPE_MAP = [
  ['tròn', 'circle', '#ef4444'], ['vuông', 'square', '#3b82f6'], ['tam giác', 'triangle', '#22c55e'],
  ['chữ nhật', 'rect', '#f97316'], ['ngôi sao', 'star', '#facc15'], ['sao', 'star', '#facc15'],
  ['trái tim', 'heart', '#ec4899'], ['tim', 'heart', '#ec4899'], ['bầu dục', 'oval', '#a855f7'],
  ['oval', 'oval', '#a855f7'], ['thoi', 'diamond', '#14b8a6'], ['ngũ giác', 'pentagon', '#6366f1'],
  ['lục giác', 'hexagon', '#0ea5e9'], ['bát giác', 'octagon', '#f43f5e'], ['thang', 'trapezoid', '#eab308'],
  ['bán nguyệt', 'semicircle', '#10b981'], ['trăng', 'crescent', '#f59e0b'], ['mũi tên', 'arrow', '#2563eb'],
  ['chữ thập', 'cross', '#ef4444'], ['bình hành', 'parallelogram', '#8b5cf6'],
];

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function escXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function pickEmoji(labelVi, fallbackEmoji) {
  const low = labelVi.toLowerCase();
  for (const [kw, em] of KEYWORD_EMOJI) {
    if (low.includes(kw)) return em;
  }
  return fallbackEmoji;
}

function makeEmojiCardSvg(emoji, accent, seed) {
  const hueShift = (seed * 37) % 360;
  const ringColors = ['#fb923c', '#34d399', '#38bdf8', '#f472b6', '#a78bfa', '#facc15'];
  const sparkle = ringColors[seed % ringColors.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <defs>
    <radialGradient id="bg${seed}" cx="50%" cy="46%" r="50%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="100" cy="104" r="78" fill="url(#bg${seed})"/>
  <circle cx="${34 + (hueShift % 24)}" cy="36" r="7" fill="${sparkle}" opacity="0.55"/>
  <circle cx="${164 - (hueShift % 20)}" cy="164" r="5.5" fill="${accent}" opacity="0.45"/>
  <text x="100" y="128" text-anchor="middle" font-size="108" font-family="Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif">${escXml(emoji)}</text>
</svg>
`;
}

function makeColorSvg(labelVi, seed) {
  const low = labelVi.toLowerCase();
  let hex = ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#f97316', '#a855f7'][seed % 6];
  for (const [kw, h] of COLOR_HEX_MAP) {
    if (low.includes(kw)) { hex = h; break; }
  }
  const isLight = hex === '#ffffff' || hex === '#fef3c7' || hex === '#e7e5e4';
  const eyeColor = hex === '#1e293b' || hex === '#4c1d95' ? '#ffffff' : '#1e293b';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <path d="M100 22 C136 68 164 96 164 128 C164 162 135 184 100 184 C65 184 36 162 36 128 C36 96 64 68 100 22 Z" fill="${hex}" stroke="${isLight ? '#94a3b8' : '#1e293b'}" stroke-width="4.5"/>
  <ellipse cx="76" cy="108" rx="10" ry="18" fill="#ffffff" opacity="0.3" transform="rotate(-22 76 108)"/>
  <circle cx="80" cy="132" r="6" fill="${eyeColor}"/>
  <circle cx="120" cy="132" r="6" fill="${eyeColor}"/>
  <path d="M84 150 Q100 164 116 150" fill="none" stroke="${eyeColor}" stroke-width="5" stroke-linecap="round"/>
</svg>
`;
}

function makeShapeSvg(labelVi, seed) {
  const low = labelVi.toLowerCase();
  let kind = 'circle';
  let fill = ['#ef4444', '#3b82f6', '#22c55e', '#f97316', '#a855f7', '#ec4899'][seed % 6];
  for (const [kw, k, c] of SHAPE_MAP) {
    if (low.includes(kw)) { kind = k; fill = c; break; }
  }
  let shape = '';
  let faceY = 104;
  if (kind === 'circle') shape = `<circle cx="100" cy="100" r="74" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else if (kind === 'square') shape = `<rect x="30" y="30" width="140" height="140" rx="16" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else if (kind === 'triangle') { shape = `<polygon points="100,24 176,166 24,166" stroke-linejoin="round" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`; faceY = 124; }
  else if (kind === 'rect') shape = `<rect x="18" y="48" width="164" height="104" rx="16" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else if (kind === 'star') { shape = `<polygon points="100,18 123,70 180,75 136,112 150,168 100,138 50,168 64,112 20,75 77,70" stroke-linejoin="round" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`; faceY = 108; }
  else if (kind === 'heart') { shape = `<path d="M100 172 C52 138 24 106 24 72 C24 44 46 26 70 26 C85 26 95 34 100 46 C105 34 115 26 130 26 C154 26 176 44 176 72 C176 106 148 138 100 172 Z" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`; faceY = 96; }
  else if (kind === 'oval') shape = `<ellipse cx="100" cy="100" rx="80" ry="54" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else if (kind === 'pentagon') shape = `<polygon points="100,22 174,76 146,166 54,166 26,76" stroke-linejoin="round" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else if (kind === 'hexagon') shape = `<polygon points="100,20 170,60 170,140 100,180 30,140 30,60" stroke-linejoin="round" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else if (kind === 'octagon') shape = `<polygon points="68,24 132,24 176,68 176,132 132,176 68,176 24,132 24,68" stroke-linejoin="round" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else if (kind === 'trapezoid') shape = `<polygon points="56,42 144,42 178,158 22,158" stroke-linejoin="round" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else if (kind === 'parallelogram') shape = `<polygon points="54,44 180,44 146,156 20,156" stroke-linejoin="round" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else if (kind === 'semicircle') { shape = `<path d="M24 136 A76 76 0 0 1 176 136 Z" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`; faceY = 108; }
  else if (kind === 'cross') shape = `<polygon points="74,24 126,24 126,74 176,74 176,126 126,126 126,176 74,176 74,126 24,126 24,74 74,74" stroke-linejoin="round" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else if (kind === 'arrow') shape = `<polygon points="22,74 112,74 112,42 178,100 112,158 112,126 22,126" stroke-linejoin="round" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;
  else shape = `<polygon points="100,20 172,100 100,180 28,100" stroke-linejoin="round" fill="${fill}" stroke="#1e293b" stroke-width="4.5"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  ${shape}
  <circle cx="82" cy="${faceY - 6}" r="5.5" fill="#1e293b"/>
  <circle cx="118" cy="${faceY - 6}" r="5.5" fill="#1e293b"/>
  <path d="M86 ${faceY + 10} Q100 ${faceY + 22} 114 ${faceY + 10}" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"/>
</svg>
`;
}

function makeNumberSvg(num) {
  const colors = ['#64748b', '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#0ea5e9', '#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e'];
  const fill = colors[num % colors.length];
  const dots = [];
  if (num > 0) {
    const cols = num <= 5 ? num : Math.ceil(num / 2);
    const rows = num <= 5 ? 1 : 2;
    const gap = 24;
    let placed = 0;
    for (let r = 0; r < rows; r += 1) {
      const inRow = r === 0 ? cols : num - cols;
      const startX = 100 - ((inRow - 1) * gap) / 2;
      const y = rows === 1 ? 166 : (r === 0 ? 154 : 178);
      for (let c = 0; c < inRow && placed < num; c += 1) {
        dots.push(`<circle cx="${startX + c * gap}" cy="${y}" r="8.5" fill="${fill}" stroke="#ffffff" stroke-width="2"/>`);
        placed += 1;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <rect x="28" y="14" width="144" height="122" rx="28" fill="${fill}" opacity="0.16" stroke="${fill}" stroke-width="4"/>
  <text x="100" y="106" text-anchor="middle" font-size="86" font-weight="900" fill="${fill}" font-family="Segoe UI, Arial Rounded MT Bold, sans-serif">${num}</text>
  ${dots.join('\n  ')}
</svg>
`;
}

function makeDotCardSvg(num) {
  const dots = [];
  const cols = num <= 3 ? num : (num <= 6 ? 3 : (num <= 8 ? 4 : 5));
  const rows = Math.ceil(num / cols);
  const gapX = cols >= 5 ? 34 : 44;
  const gapY = 48;
  const startY = 100 - ((rows - 1) * gapY) / 2;
  let placed = 0;
  for (let r = 0; r < rows; r += 1) {
    const inRow = Math.min(cols, num - placed);
    const startX = 100 - ((inRow - 1) * gapX) / 2;
    for (let c = 0; c < inRow; c += 1) {
      dots.push(`<circle cx="${startX + c * gapX}" cy="${startY + r * gapY}" r="${num >= 8 ? 13 : 16}" fill="#e11d48" stroke="#fda4af" stroke-width="3"/>`);
      placed += 1;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <rect x="14" y="14" width="172" height="172" rx="26" fill="#fff1f2" stroke="#fda4af" stroke-width="4"/>
  ${dots.join('\n  ')}
</svg>
`;
}

// Xóa thư mục SVG & audio cũ để sinh 100% mới (sạch bản quyền)
for (const d of [path.join(APP_ROOT, 'assets', 'cards'), path.join(APP_ROOT, 'assets', 'sounds-quiz'), path.join(APP_ROOT, 'assets', 'audio')]) {
  if (fs.existsSync(d)) fs.rmSync(d, { recursive: true, force: true });
}

const rawSrc = fs.readFileSync(SOURCE_CATALOG_PATH, 'utf8');
const srcCatalog = JSON.parse(rawSrc.replace(/^[\s\S]*?export const CATALOG = /, '').replace(/;\s*$/, ''));
const ttsTexts = [];
const topicsOut = [];
let globalSeed = 1;

for (const srcTopic of srcCatalog.topics) {
  const cfg = SELECTED_TOPICS.find((t) => t.slug === srcTopic.slug) || srcTopic;
  const imgDir = path.join(APP_ROOT, 'assets', 'cards', srcTopic.slug);
  ensureDir(imgDir);

  const cards = [];
  for (const it of srcTopic.cards) {
    const safeBase = String(it.id).split(':')[1] || slugify(it.vi);
    const viRaw = String(it.vi || safeBase).trim();
    const vi = viRaw.charAt(0).toUpperCase() + viRaw.slice(1);

    let svg = '';
    if (srcTopic.slug === 'mau-sac') {
      svg = makeColorSvg(vi, globalSeed);
    } else if (srcTopic.slug === 'hinh-khoi') {
      svg = makeShapeSvg(vi, globalSeed);
    } else if (srcTopic.slug === 'so-dem-1-10') {
      const m = safeBase.match(/(\d+)/);
      svg = makeNumberSvg(m ? Number(m[1]) : 0);
    } else if (srcTopic.slug === 'the-cham-1-10') {
      const m = safeBase.match(/(\d+)/);
      svg = makeDotCardSvg(m ? Number(m[1]) : 1);
    } else {
      const em = pickEmoji(vi, cfg.emoji || '✨');
      svg = makeEmojiCardSvg(em, cfg.color || '#ea580c', globalSeed);
    }

    fs.writeFileSync(path.join(imgDir, `${safeBase}.svg`), svg, 'utf8');
    const audioKey = `card__${srcTopic.slug}__${safeBase}`;
    const ttsText = srcTopic.slug === 'so-dem-1-10' ? `Số ${vi.toLowerCase()}` : vi;
    ttsTexts.push({ key: audioKey, text: ttsText });

    cards.push({
      id: `${srcTopic.slug}:${safeBase}`,
      vi,
      img: `assets/cards/${srcTopic.slug}/${safeBase}.svg`,
      audioVi: `assets/audio/${audioKey}.mp3`,
    });
    globalSeed += 1;
  }

  topicsOut.push({
    slug: srcTopic.slug,
    vi: cfg.vi || srcTopic.vi,
    emoji: cfg.emoji || srcTopic.emoji,
    group: cfg.group || srcTopic.group,
    color: cfg.color || srcTopic.color,
    cards,
  });
}

// 4 nhóm Âm thanh quanh bé (88 mục nguyên bản: tự sinh SVG + câu mô tả tiếng kêu VieNeu-TTS)
const soundGroupsOut = [];
for (const srcGrp of srcCatalog.soundGroups) {
  const outDir = path.join(APP_ROOT, 'assets', 'sounds-quiz', srcGrp.key);
  ensureDir(outDir);

  const items = [];
  for (const it of srcGrp.items) {
    const safeBase = String(it.id).split(':')[1] || slugify(it.vi);
    const meta = SOUND_META_VI[safeBase] || SOUND_META_VI[safeBase.replace(/-/g, '')] || [it.vi, srcGrp.emoji, `Đây là âm thanh ${it.vi.toLowerCase()}!`];
    const [viLabel, emoji, spokenText] = meta;

    fs.writeFileSync(path.join(outDir, `${safeBase}.svg`), makeEmojiCardSvg(emoji, srcGrp.color, globalSeed), 'utf8');
    const audioKey = `snd__${srcGrp.key}__${safeBase}`;
    ttsTexts.push({ key: audioKey, text: spokenText });

    items.push({
      id: `${srcGrp.key}:${safeBase}`,
      vi: viLabel,
      spoken: spokenText,
      img: `assets/sounds-quiz/${srcGrp.key}/${safeBase}.svg`,
      sound: `assets/audio/${audioKey}.mp3`,
    });
    globalSeed += 1;
  }

  soundGroupsOut.push({
    key: srcGrp.key,
    vi: srcGrp.vi,
    emoji: srcGrp.emoji,
    color: srcGrp.color,
    items,
  });
}

ensureDir(path.join(APP_ROOT, 'src', 'data'));
fs.writeFileSync(
  path.join(APP_ROOT, 'src', 'data', 'catalog.js'),
  `// 100% tài nguyên nguyên bản (SVG tự sinh + giọng đọc VieNeu-TTS tiếng Việt)\nexport const CATALOG = ${JSON.stringify({ generatedAt: new Date().toISOString(), topics: topicsOut, soundGroups: soundGroupsOut }, null, 2)};\n`,
  'utf8',
);

ensureDir(path.join(APP_ROOT, '.tmp-audio'));
fs.writeFileSync(
  path.join(APP_ROOT, '.tmp-audio', 'tts-texts.json'),
  JSON.stringify(ttsTexts, null, 2),
  'utf8',
);

const totalCards = topicsOut.reduce((s, t) => s + t.cards.length, 0);
const totalSounds = soundGroupsOut.reduce((s, g) => s + g.items.length, 0);
console.log(`Xong! ${topicsOut.length} chủ đề (${totalCards} thẻ SVG nguyên bản) + ${soundGroupsOut.length} nhóm âm thanh (${totalSounds} mục SVG nguyên bản).`);
console.log(`Tổng câu VieNeu-TTS cần sinh: ${ttsTexts.length}`);
