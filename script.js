(() => {
  'use strict';

  // --- Constants ---
  const ROUND_SECONDS = 60;
  const COMBO_WINDOW_MS = 1200;
  const CRIT_CHANCE = 0.12;
  const CRIT_BONUS = 5;
  const BEST_SCORE_KEY = 'friend_punch_best_score_v1';
  const COMIC_WORDS = ['POW!', 'BAM!', 'WHAM!', 'SMASH!', 'CRACK!', 'BOOM!', 'KAPOW!'];
  const WEAPONS = {
    glove: { emoji: '🥊', words: ['POW!', 'BAM!', 'KO!', 'SMASH!'] },
    slipper: { emoji: '🩴', words: ['THWACK!', 'CHAPPAL!', 'SLAP!', 'OOF!'] },
    fish: { emoji: '🐟', words: ['SPLASH!', 'SLAP!', 'FISHY!', 'WET!'] },
    pan: { emoji: '🍳', words: ['CLANG!', 'BONK!', 'DING!', 'OUCH!'] },
    chicken: { emoji: '🐔', words: ['SQUEAK!', 'BAWK!', 'HONK!', 'SQUAWK!'] }
  };
  const FUNNY_QUOTES = [
    'Bro why?! 😭',
    'Not the face!!',
    'My hair!! 💇',
    'Okay I’m sorry!!',
    'Is that a slipper?! 🩴',
    'I’ll pay you back!',
    'Tell my mom I tried',
    'Why am I still smiling',
    '10/10 form tho',
    'Please I have work tomorrow'
  ];

  // --- DOM Elements ---
  const gameShell = document.getElementById('game-shell');
  const arena = document.getElementById('arena');
  const fxCanvas = document.getElementById('fx-canvas');
  const ctx = fxCanvas.getContext('2d');

  const timerDisplay = document.getElementById('timer-display');
  const timerCard = document.getElementById('timer-card');
  const scoreDisplay = document.getElementById('score-display');
  const comboDisplay = document.getElementById('combo-display');
  const comboCard = document.getElementById('combo-card');
  const bestDisplay = document.getElementById('best-display');
  const stagePill = document.getElementById('stage-pill');

  const targetWrapper = document.getElementById('target-wrapper');
  const friendPhoto = document.getElementById('friend-photo');
  const damageLayer = document.getElementById('damage-layer');
  const gloveLeft = document.getElementById('glove-left');
  const gloveRight = document.getElementById('glove-right');
  const popupsLayer = document.getElementById('popups-layer');

  const punchBtn = document.getElementById('punch-btn');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const pauseIcon = document.getElementById('pause-icon');
  const resumeBtn = document.getElementById('resume-btn');
  const pauseOverlay = document.getElementById('pause-overlay');

  const uploadBtn = document.getElementById('upload-btn');
  const photoInput = document.getElementById('photo-input');
  const muteBtn = document.getElementById('mute-btn');
  const muteIcon = document.getElementById('mute-icon');
  const fullscreenBtn = document.getElementById('fullscreen-btn');
  const modeSelect = document.getElementById('mode-select');
  const targetStage = document.getElementById('target-stage');
  const speechBubble = document.getElementById('speech-bubble');
  const weaponBtns = document.querySelectorAll('.weapon-btn');

  const gameoverModal = document.getElementById('gameover-modal');
  const newRecordBadge = document.getElementById('new-record-badge');
  const performanceMsg = document.getElementById('performance-msg');
  const finalPunches = document.getElementById('final-punches');
  const finalCombo = document.getElementById('final-combo');
  const finalBest = document.getElementById('final-best');
  const playAgainBtn = document.getElementById('play-again-btn');
  const shareBtn = document.getElementById('share-btn');
  const toastEl = document.getElementById('toast');

  // --- Game State ---
  let state = 'idle'; // 'idle' | 'playing' | 'paused' | 'ended'
  let timeLeft = ROUND_SECONDS;
  let score = 0;
  let punchesCount = 0;
  let combo = 0;
  let highestCombo = 0;
  let bestScore = loadBestScore();
  let isMuted = false;
  let nextGloveLeft = true;
  let timerInterval = null;
  let comboTimeout = null;
  let lastPunchTime = 0;
  let toastTimeout = null;
  let speechTimeout = null;
  let currentObjectUrl = null;
  let gameMode = 'arcade'; // 'arcade' | 'zen' | 'ninja'
  let currentWeapon = 'glove';
  let ninjaTargets = [];
  let ninjaSpawnInterval = null;
  let ninjaAnimId = null;

  const gameOverAudio = new Audio('assets/Ommala Daiiiexplore ringtone fp.mp3.mpeg');
  gameOverAudio.preload = 'auto';

  // --- Web Audio API Synthesizer ---
  const SoundFX = (() => {
    let audioCtx = null;

    function ensureContext() {
      if (isMuted) return null;
      if (!audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function playPunch() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;

      // Low thud
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.1);

      // Slap noise burst
      const bufferSize = ac.sampleRate * 0.06;
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ac.createBufferSource();
      noise.buffer = buffer;
      const noiseGain = ac.createGain();
      noiseGain.gain.setValueAtTime(0.25, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.06);
      noise.connect(noiseGain);
      noiseGain.connect(ac.destination);
      noise.start(now);
    }

    function playCritical() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(35, now + 0.22);
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.24);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    function playCombo() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    function playTick() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(780, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.05);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    function playGameOver() {
      if (isMuted) return;
      try {
        gameOverAudio.currentTime = 0;
        gameOverAudio.play().catch(() => {});
      } catch {
        // Ignore playback errors
      }
    }

    function playWeaponHit(weapon) {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;

      if (weapon === 'pan') {
        // Metallic clang
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.18);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.22);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.22);
        return;
      }

      if (weapon === 'chicken') {
        // Rubber chicken squeak
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(750, now);
        osc.frequency.linearRampToValueAtTime(1150, now + 0.06);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.18);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.19);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.19);
        return;
      }

      playPunch();
    }

    return { playPunch, playWeaponHit, playCritical, playCombo, playTick, playGameOver };
  })();

  // --- Canvas Particle System ---
  const particles = [];
  let animFrameId = null;

  function resizeCanvas() {
    const rect = arena.getBoundingClientRect();
    fxCanvas.width = rect.width;
    fxCanvas.height = rect.height;
  }

  function spawnParticles(x, y, isCrit) {
    const count = isCrit ? 22 : 10;
    const colors = isCrit
      ? ['#ffd000', '#ff2a3c', '#ffffff', '#ff7a00']
      : ['#ffd000', '#ff7a00', '#ffffff'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (isCrit ? 4 : 2.5) + Math.random() * (isCrit ? 8 : 5);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: (isCrit ? 4 : 3) + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: 0.025 + Math.random() * 0.02
      });
    }

    if (!animFrameId) {
      animFrameId = requestAnimationFrame(renderParticles);
    }
  }

  function renderParticles() {
    ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25; // gravity
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    if (particles.length > 0) {
      animFrameId = requestAnimationFrame(renderParticles);
    } else {
      animFrameId = null;
    }
  }

  // --- Helpers ---
  function loadBestScore() {
    try {
      const saved = parseInt(localStorage.getItem(BEST_SCORE_KEY), 10);
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch {
      return 0;
    }
  }

  function saveBestScore(val) {
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(val));
    } catch {
      // Ignore storage quota errors
    }
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2400);
  }

  function getPerformanceMessage(total) {
    if (total <= 20) return 'Warm-up specialist!';
    if (total <= 50) return 'Amateur boxer!';
    if (total <= 100) return 'Dangerous opponent!';
    if (total <= 150) return 'Professional puncher!';
    return 'Absolute punching machine!';
  }

  function updateDamageStage() {
    damageLayer.classList.remove('stage-2', 'stage-3', 'stage-4');
    if (punchesCount >= 80) {
      damageLayer.classList.add('stage-4');
      stagePill.textContent = 'STAGE 4 · TOTAL KO!';
    } else if (punchesCount >= 40) {
      damageLayer.classList.add('stage-3');
      stagePill.textContent = 'STAGE 3 · BRUISED & DIZZY';
    } else if (punchesCount >= 15) {
      damageLayer.classList.add('stage-2');
      stagePill.textContent = 'STAGE 2 · FEELING IT';
    } else {
      stagePill.textContent = 'STAGE 1 · FRESH';
    }
  }

  function updateHUD() {
    timerDisplay.textContent = gameMode === 'zen' ? '∞' : String(timeLeft);
    scoreDisplay.textContent = String(score);
    comboDisplay.textContent = `${combo}x`;
    bestDisplay.textContent = String(bestScore);

    timerCard.classList.toggle('urgent', gameMode !== 'zen' && state === 'playing' && timeLeft <= 10);
    comboCard.classList.toggle('active', combo >= 5);
  }

  // --- Game Lifecycle ---
  function spawnHitGlove(clientX, clientY) {
    const rect = arena.getBoundingClientRect();
    const gloveEl = document.createElement('div');
    gloveEl.className = 'hit-glove';
    gloveEl.textContent = WEAPONS[currentWeapon].emoji;
    gloveEl.style.left = `${clientX - rect.left}px`;
    gloveEl.style.top = `${clientY - rect.top}px`;
    arena.appendChild(gloveEl);
    setTimeout(() => gloveEl.remove(), 250);
  }

  function clearNinjaTargets() {
    clearInterval(ninjaSpawnInterval);
    ninjaSpawnInterval = null;
    if (ninjaAnimId) {
      cancelAnimationFrame(ninjaAnimId);
      ninjaAnimId = null;
    }
    ninjaTargets.forEach((t) => t.el.remove());
    ninjaTargets = [];
  }

  function spawnNinjaTarget() {
    if (state !== 'playing' || gameMode !== 'ninja') return;
    const rect = arena.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'ninja-target';
    const img = document.createElement('img');
    img.src = friendPhoto.src;
    img.alt = 'Flying friend target';
    el.appendChild(img);

    const startX = 40 + Math.random() * Math.max(80, rect.width - 140);
    const startY = rect.height + 20;
    const vx = (Math.random() - 0.5) * 4.5;
    const vy = -(11 + Math.random() * 4.5);

    const targetObj = {
      el,
      x: startX,
      y: startY,
      vx,
      vy,
      rot: 0,
      vRot: (Math.random() - 0.5) * 8
    };

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (state !== 'playing') return;
      el.remove();
      ninjaTargets = ninjaTargets.filter((t) => t !== targetObj);
      spawnHitGlove(e.clientX, e.clientY);
      registerPunch(e.clientX, e.clientY);
    });

    arena.appendChild(el);
    ninjaTargets.push(targetObj);
  }

  function updateNinjaTargets() {
    if (state === 'playing' && gameMode === 'ninja') {
      const rect = arena.getBoundingClientRect();
      for (let i = ninjaTargets.length - 1; i >= 0; i--) {
        const t = ninjaTargets[i];
        t.x += t.vx;
        t.y += t.vy;
        t.vy += 0.28; // gravity
        t.rot += t.vRot;
        t.el.style.transform = `translate(${t.x}px, ${t.y}px) rotate(${t.rot}deg)`;

        if (t.y > rect.height + 120) {
          t.el.remove();
          ninjaTargets.splice(i, 1);
        }
      }
    }
    if (gameMode === 'ninja' && (state === 'playing' || state === 'paused')) {
      ninjaAnimId = requestAnimationFrame(updateNinjaTargets);
    } else {
      ninjaAnimId = null;
    }
  }

  function startGame() {
    clearInterval(timerInterval);
    clearTimeout(comboTimeout);
    clearNinjaTargets();
    gameOverAudio.pause();
    gameOverAudio.currentTime = 0;

    state = 'playing';
    timeLeft = ROUND_SECONDS;
    score = 0;
    punchesCount = 0;
    combo = 0;
    highestCombo = 0;

    targetStage.classList.toggle('hidden', gameMode === 'ninja');
    stagePill.classList.toggle('hidden', gameMode === 'ninja');

    gameoverModal.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    pauseBtn.disabled = false;
    pauseIcon.textContent = '⏸️';
    startBtn.textContent = 'IN PROGRESS';
    startBtn.disabled = true;

    updateDamageStage();
    updateHUD();

    if (gameMode === 'ninja') {
      spawnNinjaTarget();
      ninjaSpawnInterval = setInterval(spawnNinjaTarget, 750);
      ninjaAnimId = requestAnimationFrame(updateNinjaTargets);
    }

    if (gameMode !== 'zen') {
      timerInterval = setInterval(() => {
        if (state !== 'playing') return;
        timeLeft -= 1;
        if (timeLeft <= 10 && timeLeft > 0) {
          SoundFX.playTick();
        }
        updateHUD();

        if (timeLeft <= 0) {
          endGame();
        }
      }, 1000);
    }
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      pauseOverlay.classList.remove('hidden');
      pauseIcon.textContent = '▶️';
    } else if (state === 'paused') {
      state = 'playing';
      pauseOverlay.classList.add('hidden');
      pauseIcon.textContent = '⏸️';
    }
  }

  function restartGame() {
    startGame();
  }

  function endGame() {
    state = 'ended';
    clearInterval(timerInterval);
    clearTimeout(comboTimeout);
    clearNinjaTargets();

    pauseBtn.disabled = true;
    startBtn.textContent = 'START GAME';
    startBtn.disabled = false;

    const isNewRecord = score > bestScore;
    if (isNewRecord) {
      bestScore = score;
      saveBestScore(bestScore);
    }
    updateHUD();

    newRecordBadge.classList.toggle('hidden', !isNewRecord);
    performanceMsg.textContent = getPerformanceMessage(punchesCount);
    finalPunches.textContent = String(punchesCount);
    finalCombo.textContent = `${highestCombo}x`;
    finalBest.textContent = String(bestScore);

    SoundFX.playGameOver();
    gameoverModal.classList.remove('hidden');
  }

  // --- Punch Action ---
  function registerPunch(clientX, clientY) {
    const now = performance.now();
    if (now - lastPunchTime < 45) return; // Prevent unintended double-fire
    lastPunchTime = now;

    if (state === 'idle') {
      startGame();
    }
    if (state !== 'playing') return;

    const isCrit = Math.random() < CRIT_CHANCE;
    const points = isCrit ? 1 + CRIT_BONUS : 1;

    punchesCount += 1;
    score += points;
    combo += 1;
    if (combo > highestCombo) highestCombo = combo;

    clearTimeout(comboTimeout);
    comboTimeout = setTimeout(() => {
      combo = 0;
      updateHUD();
    }, COMBO_WINDOW_MS);

    if (score > bestScore) {
      bestScore = score;
      saveBestScore(bestScore);
    }

    // Audio
    if (isCrit) {
      SoundFX.playCritical();
    } else {
      SoundFX.playWeaponHit(currentWeapon);
      if (combo > 0 && combo % 10 === 0) {
        SoundFX.playCombo();
      }
    }

    // Glove / Weapon animation
    const weaponEmoji = WEAPONS[currentWeapon].emoji;
    gloveLeft.textContent = weaponEmoji;
    gloveRight.textContent = weaponEmoji;
    const glove = nextGloveLeft ? gloveLeft : gloveRight;
    nextGloveLeft = !nextGloveLeft;
    glove.classList.remove('punching');
    void glove.offsetWidth;
    glove.classList.add('punching');

    // Face reaction & flash
    targetWrapper.classList.remove('hit-left', 'hit-right', 'hit-crit', 'hit-flash');
    void targetWrapper.offsetWidth;
    if (isCrit) {
      targetWrapper.classList.add('hit-crit', 'hit-flash');
    } else {
      targetWrapper.classList.add(nextGloveLeft ? 'hit-left' : 'hit-right', 'hit-flash');
    }
    setTimeout(() => {
      targetWrapper.classList.remove('hit-left', 'hit-right', 'hit-crit', 'hit-flash');
    }, 110);

    // Screen shake
    gameShell.classList.remove('shake-light', 'shake-heavy');
    void gameShell.offsetWidth;
    gameShell.classList.add(isCrit ? 'shake-heavy' : 'shake-light');

    // Particles
    const arenaRect = arena.getBoundingClientRect();
    let px = arenaRect.width / 2;
    let py = arenaRect.height / 2;
    if (typeof clientX === 'number' && typeof clientY === 'number') {
      px = clientX - arenaRect.left;
      py = clientY - arenaRect.top;
    }
    spawnParticles(px, py, isCrit);

    // Comic popup
    spawnComicPopup(isCrit);

    // Funny speech bubble every 6 punches or on critical
    if (isCrit || punchesCount % 6 === 0) {
      showSpeechBubble();
    }

    updateDamageStage();
    updateHUD();
  }

  function showSpeechBubble() {
    const quote = FUNNY_QUOTES[Math.floor(Math.random() * FUNNY_QUOTES.length)];
    speechBubble.textContent = quote;
    speechBubble.classList.remove('hidden');
    clearTimeout(speechTimeout);
    speechTimeout = setTimeout(() => {
      speechBubble.classList.add('hidden');
    }, 1800);
  }

  function spawnComicPopup(isCrit) {
    const el = document.createElement('div');
    el.className = isCrit ? 'comic-popup crit' : 'comic-popup';
    const words = WEAPONS[currentWeapon].words || COMIC_WORDS;
    el.textContent = isCrit
      ? `CRITICAL +${1 + CRIT_BONUS}!`
      : words[Math.floor(Math.random() * words.length)];

    const leftPct = 25 + Math.random() * 50;
    const topPct = 20 + Math.random() * 50;
    el.style.left = `${leftPct}%`;
    el.style.top = `${topPct}%`;

    popupsLayer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 560);
  }

  // --- Photo Upload ---
  uploadBtn.addEventListener('click', () => photoInput.click());

  photoInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      showToast('Please upload a JPG, PNG, or WEBP image.');
      photoInput.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast('Image too large (max 10MB).');
      photoInput.value = '';
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => {
      if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = nextUrl;
      friendPhoto.src = nextUrl;
      showToast('Friend photo loaded! Ready to punch!');
    };
    probe.onerror = () => {
      URL.revokeObjectURL(nextUrl);
      showToast('Could not load that image. Try another.');
    };
    probe.src = nextUrl;
  });

  // --- Input Bindings ---
  targetWrapper.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    registerPunch(e.clientX, e.clientY);
  });

  punchBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    punchBtn.classList.add('pressed');
    const rect = targetWrapper.getBoundingClientRect();
    registerPunch(rect.left + rect.width / 2, rect.top + rect.height / 2);
  });

  window.addEventListener('pointerup', () => {
    punchBtn.classList.remove('pressed');
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      if (e.repeat) return;
      if (document.activeElement && document.activeElement.tagName === 'BUTTON' && document.activeElement !== punchBtn) {
        return;
      }
      e.preventDefault();
      punchBtn.classList.add('pressed');
      const rect = targetWrapper.getBoundingClientRect();
      registerPunch(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      punchBtn.classList.remove('pressed');
    }
  });

  startBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', restartGame);
  pauseBtn.addEventListener('click', togglePause);
  resumeBtn.addEventListener('click', togglePause);
  playAgainBtn.addEventListener('click', startGame);

  muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteIcon.textContent = isMuted ? '🔇' : '🔊';
    muteBtn.setAttribute('aria-pressed', String(isMuted));
    showToast(isMuted ? 'Sound muted' : 'Sound enabled');
  });

  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {
        showToast('Fullscreen not supported here');
      });
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  shareBtn.addEventListener('click', async () => {
    const shareText = `I scored ${score} points (${punchesCount} punches, ${highestCombo}x max combo) in FRIEND PUNCH! 🥊`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'FRIEND PUNCH', text: shareText });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('Score copied to clipboard!');
    } catch {
      showToast(shareText);
    }
  });

  window.addEventListener('resize', resizeCanvas);

  // Weapon selector
  weaponBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      weaponBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentWeapon = btn.dataset.weapon;
      showToast(`Equipped: ${btn.textContent.trim()}`);
    });
  });

  // Game Mode Selector
  modeSelect.addEventListener('change', () => {
    gameMode = modeSelect.value;
    const labels = {
      arcade: '60s Arcade Mode!',
      zen: 'Stress-Free Zen Mode! No timer.',
      ninja: 'Fruit Ninja Mode! Punch flying faces!'
    };
    showToast(labels[gameMode] || 'Mode changed!');
    startGame();
  });

  // --- Init ---
  resizeCanvas();
  updateHUD();
})();
