import { CATALOG } from './data/catalog.js';
import { PHOTO_CARD_IDS } from './generated-photo-cards.js';

// Thẻ có ảnh AI chân thực dùng JPG; thẻ chưa có hoặc cần sơ đồ chính xác tiếp tục dùng SVG gốc.
const SVG_FALLBACKS = new Map();
for (const topic of CATALOG.topics) {
  for (const card of topic.cards) {
    if (!PHOTO_CARD_IDS.has(card.id)) continue;
    const photo = card.img.replace('assets/cards/', 'assets/cards-photo/').replace(/\.svg$/i, '.jpg');
    SVG_FALLBACKS.set(new URL(photo, document.baseURI).href, new URL(card.img, document.baseURI).href);
    card.img = photo;
  }
}
document.addEventListener('error', (event) => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement)) return;
  const fallback = SVG_FALLBACKS.get(img.src);
  if (fallback) img.src = fallback;
}, true);

const STORAGE_KEY = 'be-kham-pha-3t-v1';

const GROUP_FILTERS = [
  { id: 'all', label: '✨ Tất cả (25)' },
  { id: 'nature', label: '🐾 Động vật & Thiên nhiên' },
  { id: 'food', label: '🍎 Trái cây & Đồ ăn' },
  { id: 'basics', label: '🌈 Màu, Hình & Số' },
  { id: 'life', label: '🧒 Bé & Gia đình' },
  { id: 'vehicles', label: '🚗 Xe cộ' },
  { id: 'home', label: '🏠 Đồ dùng quanh bé' },
];

const BALLOON_COLORS = ['#fb7185', '#fbbf24', '#34d399', '#38bdf8', '#a78bfa', '#fb923c'];

const numberTopic = CATALOG.topics.find((t) => t.slug === 'so-dem-1-10');

// --- State & Storage ---
function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      completedTopics: Array.isArray(raw.completedTopics) ? raw.completedTopics : [],
      gamesCompleted: Number(raw.gamesCompleted) || 0,
      stars: Number(raw.stars) || 0,
      soundsDiscovered: Array.isArray(raw.soundsDiscovered) ? raw.soundsDiscovered : [],
    };
  } catch {
    return { completedTopics: [], gamesCompleted: 0, stars: 0, soundsDiscovered: [] };
  }
}

let progress = loadProgress();
function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch { /* ignore */ }
  updateTopProgress();
}

function markTopicDone(slug) {
  if (!progress.completedTopics.includes(slug)) {
    progress.completedTopics.push(slug);
    progress.stars += 1;
    saveProgress();
  }
}

function addGameStar() {
  progress.gamesCompleted += 1;
  progress.stars += 1;
  saveProgress();
}

function markSoundDiscovered(id) {
  if (!progress.soundsDiscovered.includes(id)) {
    progress.soundsDiscovered.push(id);
    saveProgress();
  }
}

// --- Audio & SFX ---
let activeAudio = null;
let audioCtx = null;
let autoFlipTimer = null;
let balloonSpawnTimer = null;

function stopVoice() {
  if (activeAudio) {
    try { activeAudio.pause(); activeAudio.currentTime = 0; } catch {}
    activeAudio = null;
  }
  if (window.speechSynthesis) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
}

function playFile(src) {
  return new Promise((resolve) => {
    if (!src) { resolve(false); return; }
    stopVoice();
    const audio = new Audio(src);
    activeAudio = audio;
    audio.onended = () => { if (activeAudio === audio) activeAudio = null; resolve(true); };
    audio.onerror = () => { if (activeAudio === audio) activeAudio = null; resolve(false); };
    audio.play().catch(() => resolve(false));
  });
}

function speakFallback(text, lang = 'vi-VN') {
  if (!window.speechSynthesis || !text) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  } catch {}
}

async function speakCard(card) {
  if (!card) return;
  const ok = await playFile(card.audioVi);
  if (!ok) speakFallback(card.vi, 'vi-VN');
}

function ensureAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playSfx(kind) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (kind === 'ok') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.08);
    osc.frequency.setValueAtTime(783.99, now + 0.16);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.start(now);
    osc.stop(now + 0.34);
  } else if (kind === 'pop') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.09);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.13);
  } else if (kind === 'bad') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.linearRampToValueAtTime(180, now + 0.18);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.start(now);
    osc.stop(now + 0.24);
  } else if (kind === 'win') {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.connect(g);
      g.connect(ctx.destination);
      o.frequency.setValueAtTime(freq, now + i * 0.1);
      g.gain.setValueAtTime(0.18, now + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.22);
      o.start(now + i * 0.1);
      o.stop(now + i * 0.1 + 0.24);
    });
  }
}

function shuffle(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 1800);
}

// --- Topbar & Tabs ---
function updateTopProgress() {
  const el = document.getElementById('topProgress');
  el.textContent = `${progress.completedTopics.length}/${CATALOG.topics.length}`;
}

let activeTab = 'cards';
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    stopAutoFlip();
    stopBalloonTimer();
    stopVoice();
    activeTab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const on = b.dataset.tab === activeTab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    document.getElementById('panelCards').hidden = activeTab !== 'cards';
    document.getElementById('panelGames').hidden = activeTab !== 'games';
    document.getElementById('panelSounds').hidden = activeTab !== 'sounds';
  });
});

// ======================================================
// TAB 1: TRÁO THẺ
// ======================================================
let activeGroup = 'all';
let currentTopic = null;
let currentCardIndex = 0;
let seenCardIds = new Set();
let suppressCardClickUntil = 0;

function renderGroupFilters() {
  const row = document.getElementById('groupFilterRow');
  row.innerHTML = '';
  for (const g of GROUP_FILTERS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip-btn${activeGroup === g.id ? ' active' : ''}`;
    btn.textContent = g.label;
    btn.addEventListener('click', () => {
      activeGroup = g.id;
      renderGroupFilters();
      renderTopicGrid();
    });
    row.appendChild(btn);
  }
}

function renderTopicGrid() {
  const grid = document.getElementById('topicGrid');
  grid.innerHTML = '';
  const list = activeGroup === 'all'
    ? CATALOG.topics
    : CATALOG.topics.filter((t) => t.group === activeGroup);

  for (const topic of list) {
    const done = progress.completedTopics.includes(topic.slug);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `topic-card${done ? ' done' : ''}`;
    const thumb = topic.cards[0]?.img || '';
    btn.innerHTML = `
      ${done ? '<span class="topic-done-badge">✓ Đã xem</span>' : ''}
      <div class="topic-thumb"><img src="${thumb}" alt="" loading="lazy" /></div>
      <div class="topic-name">${topic.emoji} ${topic.vi}</div>
      <div class="topic-meta">${topic.cards.length} thẻ</div>
    `;
    btn.addEventListener('click', () => openTopic(topic.slug));
    grid.appendChild(btn);
  }
}

function populateTopicSelect() {
  const sel = document.getElementById('fcTopicSelect');
  if (!sel) return;
  sel.innerHTML = '';
  for (const t of CATALOG.topics) {
    const opt = document.createElement('option');
    opt.value = t.slug;
    opt.textContent = `${t.emoji} ${t.vi}`;
    sel.appendChild(opt);
  }
}

function syncTopicControls() {
  if (!currentTopic) return;
  const sel = document.getElementById('fcTopicSelect');
  if (sel) sel.value = currentTopic.slug;
  document.getElementById('fcTopicEmoji').textContent = currentTopic.emoji;
  document.getElementById('fcTopicTitle').textContent = currentTopic.vi;
}

function showTopic(topic, { cardIndex = 0 } = {}) {
  if (!topic) return;
  stopAutoFlip();
  stopVoice();
  currentTopic = topic;
  currentCardIndex = Math.max(0, Math.min(cardIndex, topic.cards.length - 1));
  seenCardIds = new Set();
  syncTopicControls();
  renderCardStrip();
  renderCurrentCard(true);
}

function openTopic(slug) {
  const topic = CATALOG.topics.find((t) => t.slug === slug);
  if (!topic) return;
  document.getElementById('topicsBrowser').hidden = true;
  document.getElementById('flashcardStage').hidden = false;
  showTopic(topic, { cardIndex: 0 });
}

function switchTopic(slug, options = {}) {
  const topic = CATALOG.topics.find((t) => t.slug === slug);
  if (!topic || topic === currentTopic) return;
  showTopic(topic, options);
}

function getAdjacentTopic(delta) {
  const idx = CATALOG.topics.findIndex((t) => t.slug === currentTopic.slug);
  const next = (idx + delta + CATALOG.topics.length) % CATALOG.topics.length;
  return CATALOG.topics[next];
}

function moveCard(delta, { crossTopic = true, auto = false } = {}) {
  if (!currentTopic) return;
  if (!auto) stopAutoFlip();
  const len = currentTopic.cards.length;
  const next = currentCardIndex + delta;
  if (next >= 0 && next < len) {
    currentCardIndex = next;
    renderCurrentCard(true);
    return;
  }
  if (!crossTopic) {
    currentCardIndex = ((next % len) + len) % len;
    renderCurrentCard(true);
    return;
  }
  const topic = getAdjacentTopic(delta > 0 ? 1 : -1);
  showTopic(topic, { cardIndex: delta > 0 ? 0 : topic.cards.length - 1 });
  showToast(`${topic.emoji} ${topic.vi}`);
}

function renderCardStrip() {
  const strip = document.getElementById('fcStrip');
  strip.innerHTML = '';
  currentTopic.cards.forEach((card, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `fc-mini${idx === currentCardIndex ? ' active' : ''}`;
    b.title = card.vi;
    b.innerHTML = `<img src="${card.img}" alt="${card.vi}" loading="lazy" />`;
    b.addEventListener('click', () => {
      stopAutoFlip();
      currentCardIndex = idx;
      renderCurrentCard(true);
    });
    strip.appendChild(b);
  });
}

function renderCurrentCard(shouldSpeak) {
  if (!currentTopic) return;
  const card = currentTopic.cards[currentCardIndex];
  document.getElementById('fcCounter').textContent = `${currentCardIndex + 1} / ${currentTopic.cards.length}`;
  document.getElementById('fcImg').src = card.img;
  document.getElementById('fcImg').alt = card.vi;

  const lblVi = document.getElementById('fcLabelVi');
  lblVi.textContent = card.vi;

  const cardBtn = document.getElementById('fcCardBtn');
  cardBtn.classList.remove('pop');
  void cardBtn.offsetWidth;
  cardBtn.classList.add('pop');

  const strip = document.getElementById('fcStrip');
  const stripBtns = strip.querySelectorAll('.fc-mini');
  stripBtns.forEach((b, i) => b.classList.toggle('active', i === currentCardIndex));
  const activeBtn = stripBtns[currentCardIndex];
  if (activeBtn) {
    const stripRect = strip.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const delta = btnRect.left - stripRect.left - (stripRect.width - btnRect.width) / 2;
    if (typeof strip.scrollBy === 'function') {
      strip.scrollBy({ left: delta, behavior: 'smooth' });
    }
  }

  seenCardIds.add(card.id);
  const needSeen = Math.min(5, currentTopic.cards.length);
  if (seenCardIds.size >= needSeen) {
    markTopicDone(currentTopic.slug);
  }

  if (shouldSpeak) speakCard(card);
}

function stopAutoFlip() {
  if (autoFlipTimer) {
    clearInterval(autoFlipTimer);
    autoFlipTimer = null;
  }
  const btn = document.getElementById('btnAutoFlip');
  if (btn) {
    btn.classList.remove('active');
    btn.textContent = '▶️ Tự tráo';
  }
}

document.getElementById('btnBackTopics').addEventListener('click', () => {
  stopAutoFlip();
  stopVoice();
  document.getElementById('flashcardStage').hidden = true;
  document.getElementById('topicsBrowser').hidden = false;
  renderTopicGrid();
});

document.getElementById('btnFcPrev').addEventListener('click', () => {
  moveCard(-1);
});

document.getElementById('btnFcNext').addEventListener('click', () => {
  moveCard(1);
});

document.getElementById('fcTopicSelect')?.addEventListener('change', (e) => {
  switchTopic(e.target.value, { cardIndex: 0 });
});

document.getElementById('fcCardBtn').addEventListener('click', () => {
  if (!currentTopic || Date.now() < suppressCardClickUntil) return;
  const cardBtn = document.getElementById('fcCardBtn');
  cardBtn.classList.remove('pop');
  void cardBtn.offsetWidth;
  cardBtn.classList.add('pop');
  speakCard(currentTopic.cards[currentCardIndex]);
});

function setupCardSwipe() {
  const cardBtn = document.getElementById('fcCardBtn');
  if (!cardBtn) return;
  let drag = null;

  cardBtn.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), axis: null };
    try { cardBtn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });

  cardBtn.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.axis) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) drag.axis = 'x';
      else if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) drag.axis = 'y';
    }
  });

  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const elapsed = Date.now() - drag.t;
    const horizontal = drag.axis === 'x' || (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2);
    const threshold = Math.min(90, Math.max(42, cardBtn.clientWidth * 0.16));
    const isSwipe = horizontal && Math.abs(dx) >= threshold && elapsed < 900;
    drag = null;
    try { cardBtn.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    if (isSwipe) {
      suppressCardClickUntil = Date.now() + 450;
      moveCard(dx < 0 ? 1 : -1);
    }
  };

  cardBtn.addEventListener('pointerup', endDrag);
  cardBtn.addEventListener('pointercancel', (e) => {
    if (drag && e.pointerId === drag.id) drag = null;
  });

  cardBtn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveCard(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      moveCard(1);
    }
  });
}

document.getElementById('btnAutoFlip').addEventListener('click', () => {
  const btn = document.getElementById('btnAutoFlip');
  if (autoFlipTimer) {
    stopAutoFlip();
    return;
  }
  btn.classList.add('active');
  btn.textContent = '⏸️ Dừng tráo';
  speakCard(currentTopic.cards[currentCardIndex]);
  autoFlipTimer = setInterval(() => {
    moveCard(1, { crossTopic: false, auto: true });
  }, 2600);
});

document.getElementById('btnPlayTopic').addEventListener('click', () => {
  if (!currentTopic) return;
  const slug = currentTopic.slug;
  stopAutoFlip();
  stopVoice();
  document.querySelector('.tab-btn[data-tab="games"]').click();
  document.getElementById('gameTopicSelect').value = slug;
  startGame('listen-pick');
});

// ======================================================
// TAB 2: 5 TRÒ CHƠI NHẬN BIẾT CHO TRẺ 3 TUỔI
// ======================================================
let currentGameId = null;
let gameRound = 0;
let gameTotal = 5;
let currentTargetCard = null;
let gameLocked = false;
let memPairs = 2; // 2 cặp (4 ô) hoặc 3 cặp (6 ô)

function populateGameTopicSelect() {
  const sel = document.getElementById('gameTopicSelect');
  sel.innerHTML = `<option value="mixed">🌟 Trộn các chủ đề quen thuộc (Động vật, Trái cây, Xe cộ, Đồ chơi)</option>`;
  for (const t of CATALOG.topics) {
    if (t.slug === 'the-cham-1-10') continue;
    const opt = document.createElement('option');
    opt.value = t.slug;
    opt.textContent = `${t.emoji} ${t.vi} (${t.cards.length} hình)`;
    sel.appendChild(opt);
  }
}

function getGameCardPool() {
  const val = document.getElementById('gameTopicSelect').value;
  if (val === 'mixed') {
    const fav = ['dong-vat-nuoi', 'trai-cay', 'phuong-tien', 'do-choi', 'mau-sac', 'hinh-khoi'];
    return CATALOG.topics.filter((t) => fav.includes(t.slug)).flatMap((t) => t.cards);
  }
  const found = CATALOG.topics.find((t) => t.slug === val);
  return found ? found.cards : CATALOG.topics[0].cards;
}

function stopBalloonTimer() {
  if (balloonSpawnTimer) {
    clearInterval(balloonSpawnTimer);
    balloonSpawnTimer = null;
  }
}

document.querySelectorAll('.game-card').forEach((btn) => {
  btn.addEventListener('click', () => startGame(btn.dataset.game));
});

document.getElementById('btnBackGames').addEventListener('click', () => {
  stopBalloonTimer();
  stopVoice();
  document.getElementById('gameStage').hidden = true;
  document.getElementById('gamesMenu').hidden = false;
});

document.getElementById('btnGameReplayAudio').addEventListener('click', () => {
  if (currentTargetCard) {
    speakCard(currentTargetCard);
  } else if (currentGameId === 'count-5') {
    speakFallback('Bé hãy đếm xem có mấy hình nhé!', 'vi-VN');
  }
});

function startGame(gameId) {
  stopBalloonTimer();
  stopVoice();
  currentGameId = gameId;
  gameRound = 0;
  gameTotal = gameId === 'balloon-pop' ? 8 : (gameId === 'memory-flip' ? 1 : 5);
  currentTargetCard = null;
  gameLocked = false;

  document.getElementById('gamesMenu').hidden = true;
  document.getElementById('gameStage').hidden = false;

  const titles = {
    'listen-pick': '🔊 Nghe & Chạm Hình',
    'balloon-pop': '🎈 Đập Bóng Bay',
    'shadow-match': '🌑 Tìm Bóng Sự Vật',
    'memory-flip': '🃏 Lật Thẻ Trí Nhớ',
    'count-5': '🔢 Đếm 1–5 Cùng Bé',
  };
  document.getElementById('gameStageTitle').textContent = titles[gameId] || 'Chơi Nhận Biết';
  document.getElementById('btnGameReplayAudio').hidden = gameId === 'balloon-pop' || gameId === 'memory-flip';

  if (gameId === 'listen-pick') nextListenPickRound();
  else if (gameId === 'balloon-pop') startBalloonPopGame();
  else if (gameId === 'shadow-match') nextShadowRound();
  else if (gameId === 'memory-flip') startMemoryGame();
  else if (gameId === 'count-5') nextCountRound();
}

function showGameWin(msg) {
  stopBalloonTimer();
  addGameStar();
  playSfx('win');
  document.getElementById('gameRoundBadge').textContent = 'Hoàn thành!';
  document.getElementById('gamePromptBanner').textContent = '🎉 Bé giỏi quá! Bé nhận được 1 ngôi sao!';
  const arena = document.getElementById('gameArena');
  arena.innerHTML = `
    <div class="win-box">
      <div class="win-stars">⭐⭐⭐</div>
      <h3>Hoan hô bé yêu!</h3>
      <p>${msg}</p>
      <div class="stage-actions">
        <button class="btn-green" id="btnReplayThisGame" type="button">🔄 Chơi tiếp</button>
        <button class="btn-soft" id="btnGoGamesMenu" type="button">🎮 Chọn trò khác</button>
      </div>
    </div>
  `;
  document.getElementById('btnReplayThisGame').addEventListener('click', () => startGame(currentGameId));
  document.getElementById('btnGoGamesMenu').addEventListener('click', () => {
    document.getElementById('gameStage').hidden = true;
    document.getElementById('gamesMenu').hidden = false;
  });
}

// 1. Nghe & Chạm Hình
function nextListenPickRound() {
  if (gameRound >= gameTotal) {
    showGameWin('Bé đã nghe và chọn đúng cả 5 hình rồi!');
    return;
  }
  gameLocked = false;
  gameRound += 1;
  document.getElementById('gameRoundBadge').textContent = `Câu ${gameRound} / ${gameTotal}`;

  const pool = shuffle(getGameCardPool());
  const choices = pool.slice(0, Math.min(4, pool.length));
  currentTargetCard = choices[Math.floor(Math.random() * choices.length)];

  const targetText = currentTargetCard.vi;
  document.getElementById('gamePromptBanner').textContent = `🔊 Đâu là "${targetText}"? Bé chạm vào hình nhé!`;

  const arena = document.getElementById('gameArena');
  arena.innerHTML = '<div class="quiz-grid-4"></div>';
  const grid = arena.firstElementChild;

  choices.forEach((card) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-card';
    btn.innerHTML = `<img src="${card.img}" alt="" />`;
    btn.addEventListener('click', () => {
      if (gameLocked) return;
      if (card.id === currentTargetCard.id) {
        gameLocked = true;
        btn.classList.add('ok');
        btn.innerHTML += `<span class="choice-lbl">✅ ${targetText}</span>`;
        playSfx('ok');
        setTimeout(() => nextListenPickRound(), 950);
      } else {
        btn.classList.add('bad');
        playSfx('bad');
        setTimeout(() => btn.classList.remove('bad'), 420);
      }
    });
    grid.appendChild(btn);
  });

  speakCard(currentTargetCard);
}

// 2. Đập Bóng Bay
function startBalloonPopGame() {
  const pool = shuffle(getGameCardPool());
  let popped = 0;
  const target = 8;
  document.getElementById('gameRoundBadge').textContent = `0 / ${target} bóng`;
  document.getElementById('gamePromptBanner').textContent = '🎈 Bé chạm làm nổ các quả bóng bay để nghe gọi tên nhé!';

  const arena = document.getElementById('gameArena');
  arena.innerHTML = `
    <div class="balloon-sky" id="balloonSky">
      <div class="balloon-pop-banner" id="balloonNameBanner">Chạm vào bóng bay nào!</div>
    </div>
  `;
  const sky = document.getElementById('balloonSky');
  const banner = document.getElementById('balloonNameBanner');
  let cursor = 0;

  function spawnOne() {
    if (popped >= target) return;
    if (sky.querySelectorAll('.balloon-item:not(.popped)').length >= 4) return;
    const card = pool[cursor % pool.length];
    cursor += 1;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'balloon-item';
    const leftPct = 8 + Math.random() * 68;
    const dur = 5.5 + Math.random() * 2.5;
    const color = BALLOON_COLORS[cursor % BALLOON_COLORS.length];
    btn.style.left = `${leftPct}%`;
    btn.style.animationDuration = `${dur}s`;
    btn.innerHTML = `
      <div class="balloon-bubble" style="background:${color}">
        <img src="${card.img}" alt="" />
      </div>
      <div class="balloon-string"></div>
    `;

    btn.addEventListener('click', () => {
      if (btn.classList.contains('popped')) return;
      btn.classList.add('popped');
      popped += 1;
      playSfx('pop');
      const label = card.vi;
      banner.textContent = `💥 ${label}!`;
      document.getElementById('gameRoundBadge').textContent = `${popped} / ${target} bóng`;
      speakCard(card);
      setTimeout(() => btn.remove(), 220);
      if (popped >= target) {
        stopBalloonTimer();
        setTimeout(() => showGameWin(`Bé đã đập nổ ${target} quả bóng bay thật khéo léo!`), 800);
      }
    });

    btn.addEventListener('animationend', () => btn.remove());
    sky.appendChild(btn);
  }

  spawnOne();
  setTimeout(spawnOne, 650);
  balloonSpawnTimer = setInterval(spawnOne, 1150);
}

// 3. Tìm Bóng Sự Vật
function nextShadowRound() {
  if (gameRound >= gameTotal) {
    showGameWin('Mắt bé thật tinh! Bé tìm đúng cả 5 chiếc bóng!');
    return;
  }
  gameLocked = false;
  gameRound += 1;
  document.getElementById('gameRoundBadge').textContent = `Câu ${gameRound} / ${gameTotal}`;
  document.getElementById('gamePromptBanner').textContent = '🌑 Chiếc bóng đen này là hình nào nhỉ?';

  const pool = shuffle(getGameCardPool());
  const choices = pool.slice(0, Math.min(4, pool.length));
  currentTargetCard = choices[Math.floor(Math.random() * choices.length)];

  const arena = document.getElementById('gameArena');
  arena.innerHTML = `
    <div class="shadow-target-box" id="shadowBox">
      <img src="${currentTargetCard.img}" alt="Chiếc bóng bí ẩn" />
    </div>
    <div class="quiz-grid-4" id="shadowGrid"></div>
  `;
  const grid = document.getElementById('shadowGrid');
  const shadowBox = document.getElementById('shadowBox');

  choices.forEach((card) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-card';
    btn.innerHTML = `<img src="${card.img}" alt="" />`;
    btn.addEventListener('click', () => {
      if (gameLocked) return;
      if (card.id === currentTargetCard.id) {
        gameLocked = true;
        btn.classList.add('ok');
        shadowBox.classList.add('revealed');
        playSfx('ok');
        speakCard(card);
        setTimeout(() => nextShadowRound(), 1100);
      } else {
        btn.classList.add('bad');
        playSfx('bad');
        setTimeout(() => btn.classList.remove('bad'), 420);
      }
    });
    grid.appendChild(btn);
  });
}

// 4. Lật Thẻ Trí Nhớ (4 ô hoặc 6 ô)
function startMemoryGame() {
  document.getElementById('gameRoundBadge').textContent = `${memPairs * 2} ô`;
  document.getElementById('gamePromptBanner').textContent = '🃏 Bé lật 2 ô giống nhau để ghép thành cặp nhé!';

  const pool = shuffle(getGameCardPool()).slice(0, memPairs);
  const deck = shuffle(pool.flatMap((card, idx) => [
    { uid: `${idx}-a`, pair: idx, card, open: false, matched: false },
    { uid: `${idx}-b`, pair: idx, card, open: false, matched: false },
  ]));

  const arena = document.getElementById('gameArena');
  arena.innerHTML = `
    <div class="mem-controls">
      <button class="chip-btn${memPairs === 2 ? ' active' : ''}" data-pairs="2" type="button">🐣 4 ô (Rất dễ)</button>
      <button class="chip-btn${memPairs === 3 ? ' active' : ''}" data-pairs="3" type="button">🌟 6 ô (Vừa sức)</button>
    </div>
    <div class="memory-grid ${memPairs === 2 ? 'cols-2' : 'cols-3'}" id="memGrid"></div>
  `;

  arena.querySelectorAll('[data-pairs]').forEach((b) => {
    b.addEventListener('click', () => {
      memPairs = Number(b.dataset.pairs);
      startMemoryGame();
    });
  });

  const grid = document.getElementById('memGrid');
  let opened = [];
  let lock = false;

  function renderMem() {
    grid.innerHTML = '';
    deck.forEach((cell) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mem-card${cell.open ? ' open' : ''}${cell.matched ? ' matched' : ''}`;
      if (cell.open || cell.matched) {
        btn.innerHTML = `<img src="${cell.card.img}" alt="${cell.card.vi}" />`;
      } else {
        btn.textContent = '?';
      }
      btn.addEventListener('click', () => {
        if (lock || cell.open || cell.matched) return;
        cell.open = true;
        opened.push(cell);
        renderMem();
        speakCard(cell.card);

        if (opened.length === 2) {
          lock = true;
          const [a, b] = opened;
          if (a.pair === b.pair) {
            setTimeout(() => {
              a.matched = true;
              b.matched = true;
              opened = [];
              lock = false;
              playSfx('ok');
              renderMem();
              if (deck.every((c) => c.matched)) {
                setTimeout(() => showGameWin('Bé có trí nhớ siêu tốt! Đã ghép đúng hết các cặp thẻ!'), 650);
              }
            }, 420);
          } else {
            setTimeout(() => {
              a.open = false;
              b.open = false;
              opened = [];
              lock = false;
              playSfx('bad');
              renderMem();
            }, 850);
          }
        }
      });
      grid.appendChild(btn);
    });
  }

  renderMem();
}

// 5. Đếm 1–5 Cùng Bé
function nextCountRound() {
  if (gameRound >= gameTotal) {
    showGameWin('Bé đếm từ 1 đến 5 cực kỳ giỏi!');
    return;
  }
  gameLocked = false;
  gameRound += 1;
  document.getElementById('gameRoundBadge').textContent = `Câu ${gameRound} / ${gameTotal}`;

  const favPool = CATALOG.topics
    .filter((t) => ['trai-cay', 'dong-vat-nuoi', 'do-choi', 'phuong-tien'].includes(t.slug))
    .flatMap((t) => t.cards);
  const objCard = favPool[Math.floor(Math.random() * favPool.length)];
  const answerNum = 1 + Math.floor(Math.random() * 5); // 1..5
  currentTargetCard = null;

  document.getElementById('gamePromptBanner').textContent = `🔢 Có mấy "${objCard.vi}" ở đây? Bé chạm từng hình để đếm rồi chọn số nhé!`;

  const arena = document.getElementById('gameArena');
  arena.innerHTML = `
    <div class="count-stage">
      <div class="count-items-row" id="countObjRow"></div>
      <div class="num-choices-row" id="countNumRow"></div>
    </div>
  `;

  const objRow = document.getElementById('countObjRow');
  let counted = 0;
  for (let i = 0; i < answerNum; i += 1) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'count-obj-btn';
    b.innerHTML = `<img src="${objCard.img}" alt="${objCard.vi}" />`;
    b.addEventListener('click', () => {
      if (b.classList.contains('counted')) return;
      counted += 1;
      b.classList.add('counted');
      b.innerHTML += `<span class="count-badge">${counted}</span>`;
      playSfx('pop');
      const numCard = numberTopic?.cards.find((c) => c.id.endsWith(`:${counted}`));
      if (numCard) speakCard(numCard);
    });
    objRow.appendChild(b);
  }

  const numRow = document.getElementById('countNumRow');
  [1, 2, 3, 4, 5].forEach((n) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'num-btn';
    btn.textContent = String(n);
    btn.addEventListener('click', () => {
      if (gameLocked) return;
      const numCard = numberTopic?.cards.find((c) => c.id.endsWith(`:${n}`));
      if (n === answerNum) {
        gameLocked = true;
        btn.classList.add('ok');
        playSfx('ok');
        if (numCard) speakCard(numCard);
        setTimeout(() => nextCountRound(), 1000);
      } else {
        btn.classList.add('bad');
        playSfx('bad');
        setTimeout(() => btn.classList.remove('bad'), 420);
      }
    });
    numRow.appendChild(btn);
  });
}

// ======================================================
// TAB 3: ÂM THANH QUANH BÉ (4 NHÓM · 88 ÂM THANH)
// ======================================================
let activeSoundGroupKey = CATALOG.soundGroups[0]?.key || 'animals';
let soundMode = 'explore'; // 'explore' | 'quiz'
let soundQuizRound = 0;
let soundQuizTarget = null;
let soundQuizLocked = false;

function getActiveSoundGroup() {
  return CATALOG.soundGroups.find((g) => g.key === activeSoundGroupKey) || CATALOG.soundGroups[0];
}

function renderSoundGroupPills() {
  const wrap = document.getElementById('soundGroupPills');
  wrap.innerHTML = '';
  for (const grp of CATALOG.soundGroups) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip-btn${grp.key === activeSoundGroupKey ? ' active' : ''}`;
    btn.textContent = `${grp.emoji} ${grp.vi} (${grp.items.length})`;
    btn.addEventListener('click', () => {
      stopVoice();
      activeSoundGroupKey = grp.key;
      renderSoundGroupPills();
      if (soundMode === 'explore') renderSoundExploreGrid();
      else startSoundQuiz();
    });
    wrap.appendChild(btn);
  }
}

function renderSoundExploreGrid() {
  const grp = getActiveSoundGroup();
  const grid = document.getElementById('soundExploreGrid');
  grid.innerHTML = '';
  for (const item of grp.items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sound-tile';
    btn.innerHTML = `
      <img src="${item.img}" alt="${item.vi}" loading="lazy" />
      <span>${item.vi}</span>
    `;
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.sound-tile.playing').forEach((el) => el.classList.remove('playing'));
      btn.classList.add('playing');
      markSoundDiscovered(item.id);
      showToast(`🔊 ${item.vi}`);
      await playFile(item.sound);
      btn.classList.remove('playing');
    });
    grid.appendChild(btn);
  }
}

function startSoundQuiz() {
  soundQuizRound = 0;
  nextSoundQuizRound();
}

function nextSoundQuizRound() {
  const grp = getActiveSoundGroup();
  if (soundQuizRound >= 5) {
    addGameStar();
    playSfx('win');
    document.getElementById('soundQuizStatus').textContent = '🎉 Giỏi quá! Bé đã đoán đúng cả 5 âm thanh!';
    document.getElementById('soundQuizChoices').innerHTML = `
      <div class="win-box" style="grid-column:1/-1">
        <div class="win-stars">⭐⭐⭐</div>
        <h3>Tai bé thật thính!</h3>
        <button class="btn-green" id="btnSoundQuizAgain" type="button">🔄 Chơi lại</button>
      </div>
    `;
    document.getElementById('btnSoundQuizAgain').addEventListener('click', startSoundQuiz);
    return;
  }

  soundQuizLocked = false;
  soundQuizRound += 1;
  document.getElementById('soundQuizStatus').textContent = `Nghe xem tiếng gì nhé! (Câu ${soundQuizRound} / 5)`;

  const choices = shuffle(grp.items).slice(0, 4);
  soundQuizTarget = choices[Math.floor(Math.random() * choices.length)];

  const wrap = document.getElementById('soundQuizChoices');
  wrap.innerHTML = '';
  choices.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-card';
    btn.innerHTML = `
      <img src="${item.img}" alt="" />
      <span class="choice-lbl">${item.vi}</span>
    `;
    btn.addEventListener('click', () => {
      if (soundQuizLocked) return;
      if (item.id === soundQuizTarget.id) {
        soundQuizLocked = true;
        btn.classList.add('ok');
        markSoundDiscovered(item.id);
        playSfx('ok');
        setTimeout(() => nextSoundQuizRound(), 950);
      } else {
        btn.classList.add('bad');
        playSfx('bad');
        setTimeout(() => btn.classList.remove('bad'), 420);
      }
    });
    wrap.appendChild(btn);
  });

  playFile(soundQuizTarget.sound);
}

document.getElementById('btnSoundQuizPlay').addEventListener('click', () => {
  if (soundQuizTarget) playFile(soundQuizTarget.sound);
});

document.getElementById('btnSoundExplore').addEventListener('click', () => {
  stopVoice();
  soundMode = 'explore';
  document.getElementById('btnSoundExplore').classList.add('active');
  document.getElementById('btnSoundQuiz').classList.remove('active');
  document.getElementById('soundExploreGrid').hidden = false;
  document.getElementById('soundQuizStage').hidden = true;
  renderSoundExploreGrid();
});

document.getElementById('btnSoundQuiz').addEventListener('click', () => {
  stopVoice();
  soundMode = 'quiz';
  document.getElementById('btnSoundQuiz').classList.add('active');
  document.getElementById('btnSoundExplore').classList.remove('active');
  document.getElementById('soundExploreGrid').hidden = true;
  document.getElementById('soundQuizStage').hidden = false;
  startSoundQuiz();
});

// --- Init ---
updateTopProgress();
renderGroupFilters();
renderTopicGrid();
populateGameTopicSelect();
populateTopicSelect();
setupCardSwipe();
renderSoundGroupPills();
renderSoundExploreGrid();
