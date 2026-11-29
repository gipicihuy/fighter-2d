/* ===================================================================
   FIGHTER 2D — ARCADE NOIR UI SYSTEM
   ui/ui.js
   Screen Manager, Menus, Character Select, Stage, Versus, HUD,
   Pause, Result, Settings, Stats & Training Mode
   =================================================================== */

'use strict';

(function(global) {
  const STORAGE_SETTINGS_KEY = 'fighter2d.settings.v1';
  const STORAGE_SESSION_KEY = 'fighter2d.session.v1';

  const DEFAULT_SETTINGS = {
    masterVol: 100,
    musicVol: 80,
    sfxVol: 90,
    graphics: 'auto', // auto | high | medium | low
    screenShake: 100, // 0 - 100%
    particles: 'normal', // off | low | normal
    touchSize: 'medium', // small | medium | large
    touchOpacity: 72,
    touchHanded: 'right', // right | left
    haptics: true
  };

  const DEFAULT_SESSION = {
    mode: 'single', // single | versus | many | training
    p1: 'default',
    cpu: 'patrick',
    level: 'normal', // easy | normal | hard
    n: 1, // 1 - 10
    t: 1, // 1 - 10
    stage: 'dusk', // dusk | night | dawn
    trainingOpts: {
      infiniteHp: true,
      infiniteEn: true,
      noTimer: true,
      dummyBehavior: 'idle' // idle | block | jump
    }
  };

  const TIPS = [
    'J: Pukulan Ringan · K: Tendangan · L: Serangan Berat',
    'U: Jurus Skill Karakter (Butuh 20 Energi)',
    'I: Jurus Pamungkas ULT (Butuh 50 Energi)',
    'O: Burst Darurat untuk melepaskan diri dari combo musuh',
    'Tekan S / Bawah untuk menangkis serangan lawan',
    'Mode 1 vs Banyak: Petarung mendapat Token Serang & Hyper Armor'
  ];

  /* DOM query & event helpers */
  function q(el, sel) {
    try { return el ? el.querySelector(sel) : null; } catch (_) { return null; }
  }
  function qa(el, sel) {
    try { return el ? el.querySelectorAll(sel) : []; } catch (_) { return []; }
  }
  function on(el, sel, fn) {
    const node = q(el, sel);
    if (node) node.onclick = fn;
  }

  /* -----------------------------------------------------------------
     UI Controller Object
     ----------------------------------------------------------------- */
  const UI = {
    active: false,
    paused: false,
    domHud: true,
    locked: false,
    cur: null,
    curParams: null,
    stack: [],
    screens: {},
    settings: Object.assign({}, DEFAULT_SETTINGS),
    session: Object.assign({}, DEFAULT_SESSION),
    stats: null,
    menuMusicTimer: null,
    tipTimer: null,
    heroAnimReq: null,
    previewAnimReq: null,
    resultAnimReq: null,
    portraitCache: {},

    /* -----------------------------------------------------------------
       Init & Settings
       ----------------------------------------------------------------- */
    init() {
      this.loadSettings();
      this.loadSession();
      this.createDOM();
      this.bindGlobalKeys();
      this.applySettingsToEngine();
      this.active = true;

      // Start on loading screen
      this.go('loading');
    },

    loadSettings() {
      try {
        const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          Object.assign(this.settings, parsed);
        }
      } catch (e) {
        console.warn('Gagal membaca localStorage settings:', e);
      }
    },

    saveSettings() {
      try {
        localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(this.settings));
      } catch (e) {
        console.warn('Gagal menyimpan localStorage settings:', e);
      }
      this.applySettingsToEngine();
    },

    loadSession() {
      try {
        const raw = localStorage.getItem(STORAGE_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          Object.assign(this.session, parsed);
        }
      } catch (e) {}
    },

    saveSession() {
      try {
        localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(this.session));
      } catch (e) {}
    },

    applySettingsToEngine() {
      // Audio Bus Gains (Hook H6)
      if (global.SND) {
        const master = (this.settings.masterVol / 100);
        const music = (this.settings.musicVol / 100);
        const sfx = (this.settings.sfxVol / 100);

        if (global.SND.m && global.SND.m.gain) {
          global.SND.m.gain.value = 0.55 * master;
        }
        if (global.SND.busMusic && global.SND.busMusic.gain) {
          global.SND.busMusic.gain.value = music;
        }
        if (global.SND.busSfx && global.SND.busSfx.gain) {
          global.SND.busSfx.gain.value = sfx;
        }
      }

      // Graphics settings
      if (this.settings.graphics === 'high') {
        global.SCAP = 3;
        this.domHud = true;
      } else if (this.settings.graphics === 'medium') {
        global.SCAP = 2;
        this.domHud = true;
      } else if (this.settings.graphics === 'low') {
        global.SCAP = 1;
        this.domHud = false;
      } else {
        this.domHud = true;
      }

      if (typeof global.resize === 'function') {
        global.resize();
      }

      // Touchpad controls styling
      const pad = document.getElementById('pad');
      if (pad) {
        pad.style.opacity = (this.settings.touchOpacity / 100).toString();
      }
    },

    /* -----------------------------------------------------------------
       DOM Structure Creation
       ----------------------------------------------------------------- */
    createDOM() {
      let root = document.getElementById('ui-root');
      if (!root) {
        root = document.createElement('div');
        root.id = 'ui-root';
        document.body.appendChild(root);
      }

      // Transition wipe element
      let wipe = document.getElementById('ui-wipe');
      if (!wipe) {
        wipe = document.createElement('div');
        wipe.id = 'ui-wipe';
        document.body.appendChild(wipe);
      }

      // In-game DOM HUD element
      let hud = document.getElementById('ui-hud');
      if (!hud) {
        hud = document.createElement('div');
        hud.id = 'ui-hud';
        hud.innerHTML = `
          <div class="ui-hud-top-row">
            <div class="ui-hud-fighter ui-hud-p1-side">
              <div class="ui-hud-meta">
                <canvas class="ui-hud-avatar" id="ui-hud-p1-avatar" width="28" height="28"></canvas>
                <span class="ui-hud-name" id="ui-hud-p1-name">P1</span>
              </div>
              <div class="ui-hud-hp-box">
                <div class="ui-hud-hp-ghost" id="ui-hud-p1-ghost"></div>
                <div class="ui-hud-hp-live" id="ui-hud-p1-live"></div>
              </div>
              <div class="ui-hud-en-box">
                <div class="ui-hud-en-live" id="ui-hud-p1-en"></div>
                <div class="ui-hud-en-seg-20"></div>
                <div class="ui-hud-en-seg-50"></div>
              </div>
            </div>

            <div class="ui-hud-center-box">
              <div class="ui-hud-timer" id="ui-hud-timer">99</div>
              <div class="ui-hud-pips">
                <div class="ui-hud-pip-group" id="ui-hud-p1-pips">
                  <div class="ui-hud-pip"></div>
                  <div class="ui-hud-pip"></div>
                </div>
                <div class="ui-hud-pip-group" id="ui-hud-p2-pips">
                  <div class="ui-hud-pip"></div>
                  <div class="ui-hud-pip"></div>
                </div>
              </div>
            </div>

            <div class="ui-hud-fighter ui-hud-p2-side">
              <div class="ui-hud-meta">
                <canvas class="ui-hud-avatar" id="ui-hud-p2-avatar" width="28" height="28"></canvas>
                <span class="ui-hud-name" id="ui-hud-p2-name">CPU</span>
              </div>
              <div class="ui-hud-hp-box">
                <div class="ui-hud-hp-ghost" id="ui-hud-p2-ghost"></div>
                <div class="ui-hud-hp-live" id="ui-hud-p2-live"></div>
              </div>
              <div class="ui-hud-en-box">
                <div class="ui-hud-en-live" id="ui-hud-p2-en"></div>
                <div class="ui-hud-en-seg-20"></div>
                <div class="ui-hud-en-seg-50"></div>
              </div>
            </div>
          </div>
          <div class="ui-hud-combo-tag" id="ui-hud-combo">COMBO 0</div>
          <div class="ui-hud-enemy-panel" id="ui-hud-enemy-panel" style="display:none;">
            <span>MUSUH:</span> <b id="ui-hud-enemy-count">1/1</b>
          </div>
          <button class="ui-btn is-icon" id="ui-hud-pause-btn" style="position:fixed; top:calc(6px + var(--sa-t)); right:calc(12px + var(--sa-r)); pointer-events:auto; z-index:45;">⏸</button>
        `;
        document.body.appendChild(hud);

        const pBtn = document.getElementById('ui-hud-pause-btn');
        if (pBtn) pBtn.onclick = () => this.pause();
      }

      // Build and register all screens
      this.buildScreens(root);

      // Pause modal overlay
      let pauseModal = document.getElementById('ui-pause-modal');
      if (!pauseModal) {
        pauseModal = document.createElement('div');
        pauseModal.id = 'ui-pause-modal';
        pauseModal.className = 'ui-modal';
        pauseModal.innerHTML = `<div class="ui-modal-card">
          <h2 class="ui-screen-title" style="font-size: 28px; text-align: center; margin:0;">JEDA PERTANDINGAN</h2>
          <button class="ui-btn is-primary" id="ui-btn-resume">LANJUTKAN</button>
          <button class="ui-btn" id="ui-btn-restart">ULANGI RONDE</button>
          <button class="ui-btn" id="ui-btn-char-info">INFO KARAKTER</button>
          <button class="ui-btn" id="ui-btn-pause-settings">PENGATURAN</button>
          <button class="ui-btn" id="ui-btn-pause-menu">KEMBALI KE MENU</button>
        </div>`;
        root.appendChild(pauseModal);

        const bResume = pauseModal.querySelector('#ui-btn-resume');
        const bRestart = pauseModal.querySelector('#ui-btn-restart');
        const bCharInfo = pauseModal.querySelector('#ui-btn-char-info');
        const bPauseSettings = pauseModal.querySelector('#ui-btn-pause-settings');
        const bPauseMenu = pauseModal.querySelector('#ui-btn-pause-menu');

        if (bResume) bResume.onclick = () => this.resume();
        if (bRestart) bRestart.onclick = () => this.restartMatch();
        if (bCharInfo) bCharInfo.onclick = () => this.showCharInfoModal();
        if (bPauseSettings) bPauseSettings.onclick = () => this.openSettings({ from: 'pause' });
        if (bPauseMenu) bPauseMenu.onclick = () => this.backToMenu();
      }

      // Confirm modal overlay
      let confirmModal = document.getElementById('ui-confirm-modal');
      if (!confirmModal) {
        confirmModal = document.createElement('div');
        confirmModal.id = 'ui-confirm-modal';
        confirmModal.className = 'ui-modal';
        confirmModal.innerHTML = `<div class="ui-modal-card">
          <h3 id="ui-confirm-title" style="margin:0; font-size: 18px;">KONFIRMASI</h3>
          <p id="ui-confirm-msg" style="color: var(--tx-dim); font-size: 14px; margin: 0;"></p>
          <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 8px;">
            <button class="ui-btn" id="ui-confirm-cancel">BATAL</button>
            <button class="ui-btn is-primary" id="ui-confirm-ok">YA</button>
          </div>
        </div>`;
        root.appendChild(confirmModal);
      }
    },

    /* -----------------------------------------------------------------
       Screen Builders & Definitions
       ----------------------------------------------------------------- */
    buildScreens(root) {
      const self = this;

      // 1. Loading Screen
      const sLoading = this.createScreenElement(root, 'loading', `
        <div class="ui-bg-lines"></div>
        <h1 class="ui-loading-logo">FIGHTER 2D</h1>
        <div class="ui-loading-tagline">RETRO ARCADE BRAWLER</div>
        <div class="ui-progress-box">
          <div class="ui-progress-track">
            <div class="ui-progress-fill" id="ui-loading-fill"></div>
          </div>
          <div class="ui-progress-meta">
            <span class="ui-progress-status" id="ui-loading-status">MEMUAT DATA...</span>
            <span class="ui-progress-pct" id="ui-loading-pct">0%</span>
          </div>
          <div class="ui-progress-tip" id="ui-loading-tip">Tip: Gunakan tombol U untuk Skill khusus karakter</div>
        </div>
      `);
      this.screens.loading = {
        id: 'loading',
        el: sLoading,
        enter() {
          sLoading.classList.add('is-active');
          let tipIdx = 0;
          self.tipTimer = setInterval(() => {
            tipIdx = (tipIdx + 1) % TIPS.length;
            const tEl = document.getElementById('ui-loading-tip');
            if (tEl) tEl.textContent = TIPS[tipIdx];
          }, 3000);
        },
        exit() {
          sLoading.classList.remove('is-active');
          if (self.tipTimer) { clearInterval(self.tipTimer); self.tipTimer = null; }
        }
      };

      // 2. Press Start Screen
      const sPressStart = this.createScreenElement(root, 'press-start', `
        <div class="ui-bg-lines"></div>
        <h1 class="ui-loading-logo" style="margin-bottom: 24px;">FIGHTER 2D</h1>
        <div class="ui-press-prompt">TEKAN MULAI / SENTUH LAYAR</div>
        <p style="font-size: 12px; color: var(--tx-mute); margin-top: 14px;">Audio akan aktif setelah ditekan</p>
      `);
      sPressStart.onclick = () => {
        if (global.SND) global.SND.init();
        self.playMenuMusic();
        self.go('main');
      };
      this.screens['press-start'] = {
        id: 'press-start',
        el: sPressStart,
        enter() { sPressStart.classList.add('is-active'); },
        exit() { sPressStart.classList.remove('is-active'); }
      };

      // 3. Main Menu Screen
      const sMain = this.createScreenElement(root, 'main', `
        <div class="ui-bg-lines"></div>
        <div class="ui-top-bar">
          <span style="font-family:'RoadRage'; font-size:22px; color:var(--focus); letter-spacing:2px; transform:skew(var(--skew));">FIGHTER 2D</span>
          <div class="ui-top-actions">
            <span style="font-size:11px; color:var(--tx-mute); font-family:monospace;">v1.2.0 • 686e3be</span>
            <button class="ui-btn is-icon" id="ui-main-snd" aria-label="Suara">🔊</button>
            <button class="ui-btn is-icon" id="ui-main-fs" aria-label="Layar Penuh">⛶</button>
          </div>
        </div>

        <div class="ui-main-layout">
          <div class="ui-menu-col">
            <button class="ui-btn ui-menu-item is-primary" id="ui-btn-play">
              <span>BERTANDING</span>
              <span style="font-size:16px;">▶</span>
            </button>
            <button class="ui-btn ui-menu-item" id="ui-btn-training">
              <span>LATIHAN</span>
            </button>
            <button class="ui-btn ui-menu-item is-disabled">
              <span>MODE CERITA</span>
              <span class="ui-menu-badge-disabled">SEGERA</span>
            </button>
            <button class="ui-btn ui-menu-item" id="ui-btn-versus-quick">
              <span>VERSUS 1V1</span>
            </button>
            <button class="ui-btn ui-menu-item" id="ui-btn-settings">
              <span>PENGATURAN</span>
            </button>
            <button class="ui-btn ui-menu-item" id="ui-btn-credits">
              <span>KREDIT</span>
            </button>
          </div>

          <div class="ui-hero-col">
            <div class="ui-hero-stage">
              <div class="ui-hero-aura" id="ui-hero-aura"></div>
              <div class="ui-hero-shadow"></div>
              <canvas id="ui-hero-canvas" width="220" height="220"></canvas>
            </div>
            <div class="ui-hero-meta">
              <div class="ui-hero-name" id="ui-hero-name">CEO SAWIT</div>
              <div class="ui-hero-tagline" id="ui-hero-tagline">Raja Monopoli Perkebunan</div>
            </div>
          </div>
        </div>
      `);

      on(sMain, '#ui-btn-play', () => self.go('mode'));
      on(sMain, '#ui-btn-training', () => {
        self.session.mode = 'training';
        self.go('character');
      });
      on(sMain, '#ui-btn-versus-quick', () => {
        self.session.mode = 'versus';
        self.go('character');
      });
      on(sMain, '#ui-btn-settings', () => self.go('settings', { from: 'main' }));
      on(sMain, '#ui-btn-credits', () => self.go('credits'));

      on(sMain, '#ui-main-snd', () => {
        if (global.SND) {
          global.SND.init();
          global.SND.mute(!global.SND.muted);
          const sndBtn = q(sMain, '#ui-main-snd');
          if (sndBtn) sndBtn.textContent = global.SND.muted ? '🔇' : '🔊';
        }
      });
      on(sMain, '#ui-main-fs', () => {
        if (typeof global.toggleFS === 'function') global.toggleFS();
      });

      this.screens.main = {
        id: 'main',
        el: sMain,
        enter() {
          sMain.classList.add('is-active');
          self.startHeroCarousel();
        },
        exit() {
          sMain.classList.remove('is-active');
          self.stopHeroCarousel();
        }
      };

      // 4. Mode Select Screen
      const sMode = this.createScreenElement(root, 'mode', `
        <div class="ui-bg-lines"></div>
        <div class="ui-nav-bar">
          <button class="ui-btn is-icon ui-back-btn">◀ KEMBALI</button>
          <h1 class="ui-screen-title">PILIH MODE PERTANDINGAN</h1>
          <span class="ui-screen-badge">ARENA</span>
        </div>

        <div class="ui-mode-grid">
          <div class="ui-mode-card" data-mode="single">
            <h2 class="ui-mode-title">SINGLE PLAYER</h2>
            <p class="ui-mode-desc">Pertarungan duel 1 lawan 1 klasik menghadapi kecerdasan bot.</p>
            <span class="ui-mode-badge">Best of 3</span>
          </div>

          <div class="ui-mode-card" data-mode="versus">
            <h2 class="ui-mode-title">VERSUS 1V1</h2>
            <p class="ui-mode-desc">Pilih petarung P1 dan lawan CPU bebas untuk laga unjuk kemampuan.</p>
            <span class="ui-mode-badge">Duel Bebas</span>
          </div>

          <div class="ui-mode-card" data-mode="many">
            <h2 class="ui-mode-title">1 VS BANYAK</h2>
            <p class="ui-mode-desc">Hadapi kerumunan musuh sekaligus dengan mekanik cleave & token serang.</p>
            <span class="ui-mode-badge" id="ui-many-badge">1 vs 3 Musuh</span>
          </div>

          <div class="ui-mode-card" data-mode="training">
            <h2 class="ui-mode-title">LATIHAN</h2>
            <p class="ui-mode-desc">Uji coba jurus dan combo tanpa batas waktu bersama dummy sasaran.</p>
            <span class="ui-mode-badge">Tanpa Timer</span>
          </div>
        </div>

        <div class="ui-mode-options-bar">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:12px; color:var(--tx-dim);">TINGKAT KESULITAN BOT:</span>
            <div class="ui-tab-segmented" id="ui-mode-level-tabs">
              <button class="ui-tab-btn" data-level="easy">MUDAH</button>
              <button class="ui-tab-btn is-active" data-level="normal">NORMAL</button>
              <button class="ui-tab-btn" data-level="hard">SUSAH</button>
            </div>
          </div>

          <div id="ui-many-steppers" style="display:flex; gap:16px; align-items:center;">
            <div class="ui-stepper">
              <span style="font-size:12px; color:var(--tx-dim);">MUSUH:</span>
              <button class="ui-btn ui-stepper-btn" id="ui-btn-n-min">-</button>
              <span class="ui-stepper-val" id="ui-val-n">3</span>
              <button class="ui-btn ui-stepper-btn" id="ui-btn-n-plus">+</button>
            </div>
            <div class="ui-stepper">
              <span style="font-size:12px; color:var(--tx-dim);">TIM:</span>
              <button class="ui-btn ui-stepper-btn" id="ui-btn-t-min">-</button>
              <span class="ui-stepper-val" id="ui-val-t">1</span>
              <button class="ui-btn ui-stepper-btn" id="ui-btn-t-plus">+</button>
            </div>
          </div>
        </div>
      `);

      on(sMode, '.ui-back-btn', () => self.back());

      qa(sMode, '.ui-mode-card').forEach(card => {
        card.onclick = () => {
          self.session.mode = card.getAttribute('data-mode');
          self.saveSession();
          self.go('character');
        };
      });

      qa(sMode, '#ui-mode-level-tabs .ui-tab-btn').forEach(btn => {
        btn.onclick = () => {
          qa(sMode, '#ui-mode-level-tabs .ui-tab-btn').forEach(b => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          self.session.level = btn.getAttribute('data-level');
          self.saveSession();
        };
      });

      const updateSteppers = () => {
        const valN = q(sMode, '#ui-val-n');
        const valT = q(sMode, '#ui-val-t');
        const badge = q(sMode, '#ui-many-badge');
        if (valN) valN.textContent = self.session.n;
        if (valT) valT.textContent = self.session.t;
        if (badge) badge.textContent = `1 vs ${self.session.n} Musuh`;
        self.saveSession();
      };

      on(sMode, '#ui-btn-n-min', (e) => {
        e.stopPropagation();
        self.session.n = Math.max(1, self.session.n - 1);
        updateSteppers();
      });
      on(sMode, '#ui-btn-n-plus', (e) => {
        e.stopPropagation();
        self.session.n = Math.min(10, self.session.n + 1);
        updateSteppers();
      });
      on(sMode, '#ui-btn-t-min', (e) => {
        e.stopPropagation();
        self.session.t = Math.max(1, self.session.t - 1);
        updateSteppers();
      });
      on(sMode, '#ui-btn-t-plus', (e) => {
        e.stopPropagation();
        self.session.t = Math.min(10, self.session.t + 1);
        updateSteppers();
      });

      this.screens.mode = {
        id: 'mode',
        el: sMode,
        enter() {
          sMode.classList.add('is-active');
          updateSteppers();
        },
        exit() { sMode.classList.remove('is-active'); }
      };

      // 5. Character Select Screen
      const sChar = this.createScreenElement(root, 'character', `
        <div class="ui-bg-lines"></div>
        <div class="ui-nav-bar">
          <button class="ui-btn is-icon ui-back-btn">◀ KEMBALI</button>
          <h1 class="ui-screen-title">PILIH PETARUNG</h1>
          <span class="ui-screen-badge" id="ui-cs-mode-badge">SINGLE PLAYER</span>
        </div>

        <div class="ui-cs-layout">
          <div class="ui-cs-grid-col">
            <div class="ui-cs-grid" id="ui-cs-grid"></div>
          </div>

          <div class="ui-cs-detail-col">
            <div class="ui-cs-preview-wrap">
              <canvas id="ui-cs-preview-canvas" width="160" height="180"></canvas>
            </div>
            <div class="ui-cs-info-wrap">
              <div class="ui-cs-head">
                <h2 class="ui-cs-name" id="ui-cs-name">KARAKTER</h2>
                <span class="ui-tier-pill" id="ui-cs-tier">TIER S</span>
              </div>
              <p class="ui-cs-desc" id="ui-cs-desc">Deskripsi petarung...</p>

              <div class="ui-stat-list">
                <div class="ui-stat-item">
                  <span class="ui-stat-lbl">POWER</span>
                  <div class="ui-stat-track"><div class="ui-stat-fill" id="ui-stat-atk"></div></div>
                  <span class="ui-stat-raw" id="ui-raw-atk">x1.0</span>
                </div>
                <div class="ui-stat-item">
                  <span class="ui-stat-lbl">SPEED</span>
                  <div class="ui-stat-track"><div class="ui-stat-fill" id="ui-stat-spd"></div></div>
                  <span class="ui-stat-raw" id="ui-raw-spd">x1.0</span>
                </div>
                <div class="ui-stat-item">
                  <span class="ui-stat-lbl">DEFENSE</span>
                  <div class="ui-stat-track"><div class="ui-stat-fill" id="ui-stat-def"></div></div>
                  <span class="ui-stat-raw" id="ui-raw-def">x1.0</span>
                </div>
              </div>

              <div class="ui-tab-segmented">
                <button class="ui-tab-btn is-active" id="ui-tab-skill">SKILL KHUSUS (U)</button>
                <button class="ui-tab-btn" id="ui-tab-ult">ULTIMATE (I)</button>
              </div>
              <div class="ui-move-card">
                <div class="ui-move-head">
                  <span id="ui-move-name">Jurus</span>
                  <span id="ui-move-cost">20 Energi</span>
                </div>
                <div class="ui-move-desc" id="ui-move-text">Deskripsi jurus...</div>
              </div>
            </div>
          </div>
        </div>

        <div class="ui-cs-bottom-bar">
          <div class="ui-slot-picker">
            <div class="ui-slot-box is-active" id="ui-slot-p1">
              <span style="color:var(--p1); font-weight:bold; font-size:12px;">P1:</span>
              <span id="ui-p1-label" style="font-size:12px;">KARAKTER 1</span>
            </div>
            <span style="font-weight:bold; color:var(--tx-mute); font-size:12px;">VS</span>
            <div class="ui-slot-box" id="ui-slot-cpu">
              <span style="color:var(--cpu); font-weight:bold; font-size:12px;">CPU:</span>
              <span id="ui-cpu-label" style="font-size:12px;">PATRICK</span>
            </div>
          </div>

          <button class="ui-btn is-primary" id="ui-btn-confirm-char" style="padding: 10px 24px;">
            LANJUT KE ARENA ▶
          </button>
        </div>
      `);

      on(sChar, '.ui-back-btn', () => self.back());
      on(sChar, '#ui-btn-confirm-char', () => {
        self.saveSession();
        self.go('stage');
      });

      // Slot picker toggle
      let activeSlot = 'p1';
      on(sChar, '#ui-slot-p1', () => {
        activeSlot = 'p1';
        const p1Box = q(sChar, '#ui-slot-p1');
        const cpuBox = q(sChar, '#ui-slot-cpu');
        if (p1Box) p1Box.classList.add('is-active');
        if (cpuBox) cpuBox.classList.remove('is-active');
      });
      on(sChar, '#ui-slot-cpu', () => {
        activeSlot = 'cpu';
        const p1Box = q(sChar, '#ui-slot-p1');
        const cpuBox = q(sChar, '#ui-slot-cpu');
        if (cpuBox) cpuBox.classList.add('is-active');
        if (p1Box) p1Box.classList.remove('is-active');
      });

      this.screens.character = {
        id: 'character',
        el: sChar,
        activeTab: 'skill',
        enter() {
          sChar.classList.add('is-active');
          const badge = q(sChar, '#ui-cs-mode-badge');
          if (badge) badge.textContent = (self.session.mode || 'single').toUpperCase();
          self.renderCharGrid(sChar, (charId) => {
            if (activeSlot === 'p1') {
              self.session.p1 = charId;
            } else {
              self.session.cpu = charId;
            }
            self.updateCharDetail(sChar, charId);
          });
          self.updateCharDetail(sChar, self.session[activeSlot] || 'default');
        },
        exit() {
          sChar.classList.remove('is-active');
          self.stopCharPreview();
        }
      };

      // 6. Stage Select Screen
      const sStage = this.createScreenElement(root, 'stage', `
        <div class="ui-bg-lines"></div>
        <div class="ui-nav-bar">
          <button class="ui-btn is-icon ui-back-btn">◀ KEMBALI</button>
          <h1 class="ui-screen-title">PILIH ARENA PERTANDINGAN</h1>
          <span class="ui-screen-badge">STAGE</span>
        </div>

        <div class="ui-stage-grid">
          <div class="ui-stage-card is-selected" data-stage="dusk">
            <canvas class="ui-stage-canvas" id="ui-stage-cv-dusk" width="300" height="140"></canvas>
            <div class="ui-stage-info">
              <h2 class="ui-stage-title">METROPOLIS DUSK</h2>
              <p class="ui-stage-desc">Suasana kota metropolitan di waktu senja dengan kilau lampu gedung.</p>
            </div>
          </div>

          <div class="ui-stage-card" data-stage="night">
            <canvas class="ui-stage-canvas" id="ui-stage-cv-night" width="300" height="140"></canvas>
            <div class="ui-stage-info">
              <h2 class="ui-stage-title">CYBER NIGHT</h2>
              <p class="ui-stage-desc">Malam gelap binar neon futuristik berhias langit biru pekat.</p>
            </div>
          </div>

          <div class="ui-stage-card" data-stage="dawn">
            <canvas class="ui-stage-canvas" id="ui-stage-cv-dawn" width="300" height="140"></canvas>
            <div class="ui-stage-info">
              <h2 class="ui-stage-title">CRIMSON DAWN</h2>
              <p class="ui-stage-desc">Semburat merah fajar merekah di cakrawala perkotaan.</p>
            </div>
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end;">
          <button class="ui-btn is-primary" id="ui-btn-confirm-stage" style="padding:10px 28px;">
            SIAP BERTARUNG ▶
          </button>
        </div>
      `);

      on(sStage, '.ui-back-btn', () => self.back());
      qa(sStage, '.ui-stage-card').forEach(card => {
        card.onclick = () => {
          qa(sStage, '.ui-stage-card').forEach(c => c.classList.remove('is-selected'));
          card.classList.add('is-selected');
          self.session.stage = card.getAttribute('data-stage');
          self.saveSession();
        };
      });
      on(sStage, '#ui-btn-confirm-stage', () => {
        self.saveSession();
        if (self.session.mode === 'training') {
          self.startBattle();
        } else {
          self.go('versus');
        }
      });

      this.screens.stage = {
        id: 'stage',
        el: sStage,
        enter() {
          sStage.classList.add('is-active');
          self.renderStagePreviews(sStage);
        },
        exit() { sStage.classList.remove('is-active'); }
      };

      // 7. Versus Screen
      const sVersus = this.createScreenElement(root, 'versus', `
        <div class="ui-vs-side ui-vs-p1" id="ui-vs-p1-box">
          <canvas class="ui-vs-canvas" id="ui-vs-p1-cv" width="180" height="180"></canvas>
          <div class="ui-vs-name" id="ui-vs-p1-name" style="color:var(--p1);">P1</div>
        </div>

        <div class="ui-vs-center">
          <div class="ui-vs-logo" id="ui-vs-logo">VS</div>
          <div class="ui-vs-meta" id="ui-vs-meta">BEST OF 3</div>
        </div>

        <div class="ui-vs-side ui-vs-cpu" id="ui-vs-cpu-box">
          <canvas class="ui-vs-canvas" id="ui-vs-cpu-cv" width="180" height="180"></canvas>
          <div class="ui-vs-name" id="ui-vs-cpu-name" style="color:var(--cpu);">CPU</div>
        </div>

        <div class="ui-vs-skip">Sentuh atau tekan tombol apa saja untuk mulai</div>
      `);

      let vsTimer = null;
      const launchBattle = () => {
        if (vsTimer) { clearTimeout(vsTimer); vsTimer = null; }
        self.stopMenuMusic();
        self.startBattle();
      };

      sVersus.onclick = launchBattle;
      this.screens.versus = {
        id: 'versus',
        el: sVersus,
        enter() {
          sVersus.classList.add('is-active');
          self.setupVersusScreen(sVersus);
          vsTimer = setTimeout(launchBattle, 2200);
        },
        exit() {
          sVersus.classList.remove('is-active');
          if (vsTimer) { clearTimeout(vsTimer); vsTimer = null; }
        }
      };

      // 8. Battle Screen (Transparent container over game canvas)
      const sBattle = this.createScreenElement(root, 'battle', '');
      sBattle.classList.add('is-transparent');
      this.screens.battle = {
        id: 'battle',
        el: sBattle,
        enter() {
          sBattle.classList.add('is-active');
          const hudEl = document.getElementById('ui-hud');
          if (hudEl && self.domHud) hudEl.classList.add('is-active');
          const pad = document.getElementById('pad');
          if (pad) pad.classList.add('show');
        },
        exit() {
          sBattle.classList.remove('is-active');
          const hudEl = document.getElementById('ui-hud');
          if (hudEl) hudEl.classList.remove('is-active');
        }
      };

      // 9. Result Screen
      const sResult = this.createScreenElement(root, 'result', `
        <div class="ui-result-box">
          <h1 class="ui-result-title is-win" id="ui-result-title">VICTORY</h1>
          <div class="ui-result-body">
            <div class="ui-result-anim-wrap">
              <canvas id="ui-result-canvas" width="140" height="140"></canvas>
            </div>
            <div class="ui-result-stats">
              <div class="ui-stat-card">
                <span class="ui-stat-card-lbl">DAMAGE DIBERIKAN</span>
                <span class="ui-stat-card-val" id="ui-res-dmg-dealt">0</span>
              </div>
              <div class="ui-stat-card">
                <span class="ui-stat-card-lbl">DAMAGE DITERIMA</span>
                <span class="ui-stat-card-val" id="ui-res-dmg-taken">0</span>
              </div>
              <div class="ui-stat-card">
                <span class="ui-stat-card-lbl">MAX COMBO</span>
                <span class="ui-stat-card-val" id="ui-res-combo">0</span>
              </div>
              <div class="ui-stat-card">
                <span class="ui-stat-card-lbl">DURASI</span>
                <span class="ui-stat-card-val" id="ui-res-time">00:00</span>
              </div>
              <div class="ui-stat-card">
                <span class="ui-stat-card-lbl">ULT DIGUNAKAN</span>
                <span class="ui-stat-card-val" id="ui-res-ult">0</span>
              </div>
              <div class="ui-stat-card">
                <span class="ui-stat-card-lbl">MUSUH K.O.</span>
                <span class="ui-stat-card-val" id="ui-res-kos">1</span>
              </div>
            </div>
          </div>
          <div class="ui-result-actions">
            <button class="ui-btn is-primary" id="ui-btn-rematch">MAIN LAGI</button>
            <button class="ui-btn" id="ui-btn-change-char">GANTI KARAKTER</button>
            <button class="ui-btn" id="ui-btn-result-menu">MENU UTAMA</button>
          </div>
        </div>
      `);

      on(sResult, '#ui-btn-rematch', () => {
        self.startBattle();
      });
      on(sResult, '#ui-btn-change-char', () => {
        self.go('character');
      });
      on(sResult, '#ui-btn-result-menu', () => {
        self.playMenuMusic();
        self.go('main');
      });

      this.screens.result = {
        id: 'result',
        el: sResult,
        enter(params) {
          sResult.classList.add('is-active');
          self.setupResultScreen(sResult, params);
        },
        exit() {
          sResult.classList.remove('is-active');
          self.stopResultAnim();
        }
      };

      // 10. Settings Screen
      const sSettings = this.createScreenElement(root, 'settings', `
        <div class="ui-bg-lines"></div>
        <div class="ui-nav-bar">
          <button class="ui-btn is-icon ui-back-btn">◀ KEMBALI</button>
          <h1 class="ui-screen-title">PENGATURAN</h1>
          <span class="ui-screen-badge">OPSI</span>
        </div>

        <div class="ui-settings-scroll">
          <div class="ui-setting-group">
            <h3 class="ui-setting-group-title">AUDIO & SUARA</h3>
            <div class="ui-setting-row">
              <span>Master Volume</span>
              <div class="ui-slider-box">
                <input type="range" class="ui-slider" id="ui-set-master" min="0" max="100" value="100">
                <span class="ui-slider-val" id="ui-val-master">100%</span>
              </div>
            </div>
            <div class="ui-setting-row">
              <span>Musik (BGM & Menu)</span>
              <div class="ui-slider-box">
                <input type="range" class="ui-slider" id="ui-set-music" min="0" max="100" value="80">
                <span class="ui-slider-val" id="ui-val-music">80%</span>
              </div>
            </div>
            <div class="ui-setting-row">
              <span>Efek Suara (SFX)</span>
              <div class="ui-slider-box">
                <input type="range" class="ui-slider" id="ui-set-sfx" min="0" max="100" value="90">
                <span class="ui-slider-val" id="ui-val-sfx">90%</span>
                <button class="ui-btn is-icon" id="ui-btn-test-sfx" style="font-size:11px; padding:4px 8px;">TES</button>
              </div>
            </div>
          </div>

          <div class="ui-setting-group">
            <h3 class="ui-setting-group-title">GRAFIS & EFEK</h3>
            <div class="ui-setting-row">
              <span>Kualitas Grafis</span>
              <div class="ui-tab-segmented" id="ui-set-gfx-tabs">
                <button class="ui-tab-btn is-active" data-gfx="auto">AUTO</button>
                <button class="ui-tab-btn" data-gfx="high">TINGGI</button>
                <button class="ui-tab-btn" data-gfx="medium">SEDANG</button>
                <button class="ui-tab-btn" data-gfx="low">RENDAH</button>
              </div>
            </div>
            <div class="ui-setting-row">
              <span>Goncangan Layar (Screen Shake)</span>
              <div class="ui-slider-box">
                <input type="range" class="ui-slider" id="ui-set-shake" min="0" max="100" value="100">
                <span class="ui-slider-val" id="ui-val-shake">100%</span>
              </div>
            </div>
          </div>

          <div class="ui-setting-group">
            <h3 class="ui-setting-group-title">KONTROL KEYBOARD (BAWAAN)</h3>
            <table class="ui-key-table">
              <tr><th>Aksi</th><th>Tombol</th><th>Fungsi</th></tr>
              <tr><td>Gerak Kiri / Kanan</td><td><span class="ui-key-badge">A</span> / <span class="ui-key-badge">D</span></td><td>Navigasi & Jarak</td></tr>
              <tr><td>Lompat / Jongkok</td><td><span class="ui-key-badge">W</span> / <span class="ui-key-badge">S</span></td><td>Melompat / Tangkis</td></tr>
              <tr><td>Pukul / Tendang</td><td><span class="ui-key-badge">J</span> / <span class="ui-key-badge">K</span></td><td>Serangan Ringan</td></tr>
              <tr><td>Serangan Berat</td><td><span class="ui-key-badge">L</span></td><td>Pukulan Keras</td></tr>
              <tr><td>Skill Karakter</td><td><span class="ui-key-badge">U</span></td><td>Jurus Khusus (20 EN)</td></tr>
              <tr><td>Jurus Pamungkas (ULT)</td><td><span class="ui-key-badge">I</span></td><td>Ultimate (50 EN)</td></tr>
              <tr><td>Burst Tangkisan</td><td><span class="ui-key-badge">O</span></td><td>Lepas Combo</td></tr>
            </table>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center;">
          <button class="ui-btn" id="ui-btn-reset-settings">KEMBALIKAN DEFAULT</button>
          <button class="ui-btn is-primary ui-back-btn">SELESAI</button>
        </div>
      `);

      qa(sSettings, '.ui-back-btn').forEach(btn => {
        btn.onclick = () => self.back();
      });

      // Volume sliders
      const bindSlider = (id, prop, valId) => {
        const slider = q(sSettings, id);
        const valEl = q(sSettings, valId);
        if (slider) slider.value = self.settings[prop];
        if (valEl) valEl.textContent = self.settings[prop] + '%';
        if (slider) {
          slider.oninput = () => {
            self.settings[prop] = parseInt(slider.value, 10);
            if (valEl) valEl.textContent = self.settings[prop] + '%';
            self.saveSettings();
          };
        }
      };

      bindSlider('#ui-set-master', 'masterVol', '#ui-val-master');
      bindSlider('#ui-set-music', 'musicVol', '#ui-val-music');
      bindSlider('#ui-set-sfx', 'sfxVol', '#ui-val-sfx');
      bindSlider('#ui-set-shake', 'screenShake', '#ui-val-shake');

      on(sSettings, '#ui-btn-test-sfx', () => self.playSfx('confirm'));

      // Gfx tabs
      qa(sSettings, '#ui-set-gfx-tabs .ui-tab-btn').forEach(btn => {
        btn.onclick = () => {
          qa(sSettings, '#ui-set-gfx-tabs .ui-tab-btn').forEach(b => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          self.settings.graphics = btn.getAttribute('data-gfx');
          self.saveSettings();
        };
      });

      on(sSettings, '#ui-btn-reset-settings', () => {
        Object.assign(self.settings, DEFAULT_SETTINGS);
        self.saveSettings();
        self.go('settings', self.curParams, { back: true });
      });

      this.screens.settings = {
        id: 'settings',
        el: sSettings,
        enter() { sSettings.classList.add('is-active'); },
        exit() { sSettings.classList.remove('is-active'); }
      };

      // 11. Credits Screen
      const sCredits = this.createScreenElement(root, 'credits', `
        <div class="ui-bg-lines"></div>
        <div class="ui-nav-bar">
          <button class="ui-btn is-icon ui-back-btn">◀ KEMBALI</button>
          <h1 class="ui-screen-title">KREDIT & PENGEMBANGAN</h1>
          <span class="ui-screen-badge">INFO</span>
        </div>

        <div class="ui-credits-box">
          <h2 style="font-family:'RoadRage'; font-size:32px; color:var(--focus); letter-spacing:2px; margin:0; transform:skew(var(--skew));">FIGHTER 2D</h2>
          <p>Game pertarungan 2D retro arcade murni dikembangkan dengan teknologi <b>HTML5 Canvas 2D</b> dan sintesis audio prosedural <b>Web Audio API</b> tanpa dependensi eksternal.</p>
          <p><b>Daftar Petarung:</b> KARAKTER 1, PATRICK, CEO SAWIT, HASHIM MA'JUJ, RAJA MADURA, YANG BRO RASAKAN.</p>
          <p>Sprite sheet, atlas animasi, dan seluruh sound effect dirancang khusus untuk proyek ini. Mendukung eksekusi lokal dan lingkungan Termux secara offline.</p>
          <p style="color:var(--tx-mute); font-size:11px; margin-top:8px;">// Dibuat oleh pemilik proyek & tim pengembang.</p>
          <button class="ui-btn is-primary ui-back-btn" style="align-self:flex-start; margin-top:10px;">KEMBALI KE MENU</button>
        </div>
      `);

      qa(sCredits, '.ui-back-btn').forEach(btn => {
        btn.onclick = () => self.back();
      });

      this.screens.credits = {
        id: 'credits',
        el: sCredits,
        enter() { sCredits.classList.add('is-active'); },
        exit() { sCredits.classList.remove('is-active'); }
      };
    },

    createScreenElement(root, id, innerHTML) {
      let el = document.getElementById('screen-' + id);
      if (!el) {
        el = document.createElement('div');
        el.id = 'screen-' + id;
        el.className = 'ui-screen';
        el.innerHTML = innerHTML;
        root.appendChild(el);
      }
      return el;
    },

    /* -----------------------------------------------------------------
       Screen Manager & Slash Wipe Transitions
       ----------------------------------------------------------------- */
    go(id, params, opts) {
      if (this.locked) return;
      const targetScreen = this.screens[id];
      if (!targetScreen) {
        console.warn('Screen tidak ditemukan:', id);
        return;
      }

      const isBack = opts && opts.back;
      if (!isBack && this.cur && this.cur.id !== id) {
        this.stack.push({ id: this.cur.id, params: this.curParams });
      }

      this.locked = true;
      this.playSfx('whoosh');

      const wipeEl = document.getElementById('ui-wipe');
      const performSwitch = () => {
        if (this.cur && typeof this.cur.exit === 'function') {
          this.cur.exit();
        }
        this.cur = targetScreen;
        this.curParams = params;
        if (typeof targetScreen.enter === 'function') {
          targetScreen.enter(params);
        }
      };

      if (!wipeEl || this.settings.graphics === 'low' || (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        performSwitch();
        this.locked = false;
        return;
      }

      wipeEl.className = 'is-wiping-in';
      setTimeout(() => {
        performSwitch();
        wipeEl.className = 'is-wiping-out';
        setTimeout(() => {
          wipeEl.className = '';
          this.locked = false;
        }, 180);
      }, 160);
    },

    back() {
      if (this.locked) return;
      if (this.cur && this.cur.id === 'battle') {
        this.pause();
        return;
      }
      if (this.stack.length > 0) {
        const prev = this.stack.pop();
        this.go(prev.id, prev.params, { back: true });
      } else {
        this.go('main', {}, { back: true });
      }
    },

    /* -----------------------------------------------------------------
       Real Loading Handler
       ----------------------------------------------------------------- */
    reportLoading(pct, text) {
      const fill = document.getElementById('ui-loading-fill');
      const pctEl = document.getElementById('ui-loading-pct');
      const statusEl = document.getElementById('ui-loading-status');
      if (fill) fill.style.width = pct + '%';
      if (pctEl) pctEl.textContent = pct + '%';
      if (statusEl) statusEl.textContent = text;
    },

    onLoaded() {
      this.reportLoading(100, 'SEMUA ASET SIAP');
      setTimeout(() => {
        this.go('press-start');
      }, 350);
    },

    reportError(msg) {
      const statusEl = document.getElementById('ui-loading-status');
      if (statusEl) {
        statusEl.textContent = 'GAGAL MEMUAT: ' + msg;
        statusEl.style.color = 'var(--bad)';
      }
    },

    /* -----------------------------------------------------------------
       Procedural Menu Music (Web Audio API on busMusic)
       ----------------------------------------------------------------- */
    playMenuMusic() {
      if (!global.SND || !global.SND.ctx || this.menuMusicTimer) return;
      try {
        const s = global.SND;
        const bus = s.busMusic || s.m;
        // Ambient progression: Am - F - C - G
        const chords = [
          [220, 261.6, 329.6], // A3, C4, E4
          [174.6, 220, 261.6], // F3, A3, C4
          [130.8, 164.8, 196],   // C3, E3, G3
          [196, 246.9, 293.7]  // G3, B3, D4
        ];
        let idx = 0;
        const playStep = () => {
          if (!this.cur || this.cur.id === 'battle' || this.cur.id === 'versus') {
            this.stopMenuMusic();
            return;
          }
          if (!s.muted && s.ctx && s.ctx.state === 'running') {
            const chord = chords[idx % chords.length];
            idx++;
            chord.forEach(freq => {
              s.tone(freq, freq * 0.998, 1.4, 'triangle', 0.045, 0, bus);
            });
          }
        };
        playStep();
        this.menuMusicTimer = setInterval(playStep, 1500);
      } catch (e) {}
    },

    stopMenuMusic() {
      if (this.menuMusicTimer) {
        clearInterval(this.menuMusicTimer);
        this.menuMusicTimer = null;
      }
    },

    /* -----------------------------------------------------------------
       Hero Canvas Carousel (Main Menu)
       ----------------------------------------------------------------- */
    startHeroCarousel() {
      const cv = document.getElementById('ui-hero-canvas');
      if (!cv || !global.G || !global.G.chars) return;
      const ctx = cv.getContext('2d');
      const charIds = Object.keys(global.G.chars);
      if (!charIds.length) return;

      let cIdx = 0;
      let frame = 0;
      let lastSwap = performance.now();
      let lastFrameT = performance.now();

      const updateHeroMeta = (id) => {
        const meta = global.getCharMeta ? global.getCharMeta(id) : { tagline: 'Petarung Tangguh' };
        const nameEl = document.getElementById('ui-hero-name');
        const tagEl = document.getElementById('ui-hero-tagline');
        const auraEl = document.getElementById('ui-hero-aura');
        if (nameEl) nameEl.textContent = (global.SHORT && global.SHORT[id]) || id.toUpperCase();
        if (tagEl) tagEl.textContent = meta.tagline || '';
        if (auraEl && global.CHARDEF && global.CHARDEF[id] && global.CHARDEF[id].color) {
          auraEl.style.background = `radial-gradient(circle at center, ${global.CHARDEF[id].color}33 0%, transparent 70%)`;
        }
      };

      updateHeroMeta(charIds[cIdx]);

      const loop = (now) => {
        if (!this.cur || this.cur.id !== 'main') return;
        this.heroAnimReq = requestAnimationFrame(loop);

        // Throttle to 30 FPS
        if (now - lastFrameT < 32) return;
        lastFrameT = now;

        // Auto swap every 6s
        if (now - lastSwap > 6000) {
          cIdx = (cIdx + 1) % charIds.length;
          lastSwap = now;
          updateHeroMeta(charIds[cIdx]);
        }

        const ch = global.G.chars[charIds[cIdx]];
        if (!ch || !ch.atlas || !ch.img) return;

        ctx.clearRect(0, 0, cv.width, cv.height);
        const fid = this.animFrameId(ch, ['idle'], frame * 10);
        const hsc = (ch.def && ch.def.sc) || 1;
        const fh = (ch.atlas.frames[fid] && ch.atlas.frames[fid].h) || 100;
        this.drawSpriteFrame(ctx, ch, fid, cv.width / 2, cv.height - 14, Math.min(2.4, (cv.height - 30) / (fh * hsc)) * hsc);
        frame++;
      };
      this.heroAnimReq = requestAnimationFrame(loop);
    },

    stopHeroCarousel() {
      if (this.heroAnimReq) {
        cancelAnimationFrame(this.heroAnimReq);
        this.heroAnimReq = null;
      }
    },

    /* -----------------------------------------------------------------
       Character Select Logic & Runtime Portraits
       ----------------------------------------------------------------- */
    renderCharGrid(container, onSelect) {
      const grid = container.querySelector('#ui-cs-grid');
      if (!grid || !global.G || !global.G.chars) return;
      grid.innerHTML = '';

      const charIds = Object.keys(global.G.chars);
      charIds.forEach(id => {
        const meta = global.getCharMeta ? global.getCharMeta(id) : { tier: 'B' };
        const tile = document.createElement('div');
        tile.className = 'ui-cs-tile';
        if (id === this.session.p1) tile.classList.add('is-p1');
        if (id === this.session.cpu) tile.classList.add('is-cpu');

        const thumb = document.createElement('canvas');
        thumb.className = 'ui-cs-thumb-canvas';
        thumb.width = 60;
        thumb.height = 60;
        this.renderPortraitToCanvas(thumb, id);

        tile.appendChild(thumb);
        tile.insertAdjacentHTML("beforeend", `
          <span class="ui-cs-tile-name">${(global.SHORT && global.SHORT[id]) || id}</span>
          <span class="ui-cs-tile-tier">TIER ${meta.tier || 'B'}</span>
        `);

        tile.onclick = () => {
          this.playSfx('tick');
          container.querySelectorAll('.ui-cs-tile').forEach(t => {
            t.classList.remove('is-p1', 'is-cpu');
          });
          onSelect(id);
          tile.classList.add('is-p1');
        };
        grid.appendChild(tile);
      });
    },

    /* FIX: format atlas asli = animations[nama].frames (array id) + frames[id] = {x,y,w,h,pivot} (bukan fd.frame),
       dan sheet HD memakai atlas.hs (=2) sebagai pengali koordinat sumber. Satu helper dipakai semua layar. */
    animFrameId(ch, names, tick, fps) {
      const an = ch && ch.atlas && ch.atlas.animations;
      if (!an) return null;
      let a = null;
      for (const n of names) { if (an[n] && an[n].frames && an[n].frames.length) { a = an[n]; break; } }
      if (!a) { const k = Object.keys(an)[0]; a = k ? an[k] : null; }
      if (!a || !a.frames || !a.frames.length) return null;
      const f = fps || a.fps || 8;
      return a.frames[Math.floor(tick * f / 60) % a.frames.length];
    },

    // gambar frame dengan titik pijakan (pivot) di (cx, baseY); scale = piksel kanvas per piksel sprite 1x
    drawSpriteFrame(ctx, ch, frameId, cx, baseY, scale, flip) {
      const fd = ch && ch.atlas && ch.atlas.frames && ch.atlas.frames[frameId];
      if (!fd || !ch.img) return false;
      const hs = ch.atlas.hs || 1;
      const pv = fd.pivot || [fd.w / 2, fd.h];
      ctx.save();
      ctx.translate(cx, baseY);
      if (flip) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(ch.img, fd.x * hs, fd.y * hs, fd.w * hs, fd.h * hs, -pv[0] * scale, -pv[1] * scale, fd.w * scale, fd.h * scale);
      ctx.restore();
      return true;
    },

    renderPortraitToCanvas(canvas, charId) {
      if (!canvas || !global.G || !global.G.chars || !global.G.chars[charId]) return;
      const ch = global.G.chars[charId];
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const id = this.animFrameId(ch, ['idle'], 0);
      const fd = id && ch.atlas.frames[id];
      if (!fd || !ch.img) return;
      const hs = ch.atlas.hs || 1;
      // kepala + torso (55% atas), dipas ke kanvas tanpa distorsi, rata atas-tengah
      const srcH = fd.h * 0.55;
      const sc = Math.min(canvas.width / fd.w, canvas.height / srcH);
      const dw = fd.w * sc, dh = srcH * sc;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(ch.img, fd.x * hs, fd.y * hs, fd.w * hs, srcH * hs, (canvas.width - dw) / 2, 0, dw, dh);
    },

    updateCharDetail(container, charId) {
      if (!global.G || !global.G.chars || !global.G.chars[charId]) return;
      const ch = global.G.chars[charId];
      const meta = global.getCharMeta ? global.getCharMeta(charId, ch.def) : { tier: 'B', desc: '' };
      const stats = global.getCharStats ? global.getCharStats(ch.def) : { atkNorm: 0.5, spdNorm: 0.5, defNorm: 0.5, atkRaw: 1, spdRaw: 1, defRaw: 1 };

      const nameEl = q(container, '#ui-cs-name');
      if (nameEl) nameEl.textContent = (global.SHORT && global.SHORT[charId]) || charId.toUpperCase();
      const tierEl = q(container, '#ui-cs-tier');
      if (tierEl) {
        tierEl.textContent = 'TIER ' + (meta.tier || 'B');
        tierEl.className = 'ui-tier-pill ui-tier-' + (meta.tier || 'B');
      }
      const descEl = q(container, '#ui-cs-desc');
      if (descEl) descEl.textContent = meta.desc || '';

      const atkBar = q(container, '#ui-stat-atk');
      const spdBar = q(container, '#ui-stat-spd');
      const defBar = q(container, '#ui-stat-def');
      if (atkBar) atkBar.style.width = (stats.atkNorm * 100) + '%';
      if (spdBar) spdBar.style.width = (stats.spdNorm * 100) + '%';
      if (defBar) defBar.style.width = (stats.defNorm * 100) + '%';

      const rawAtk = q(container, '#ui-raw-atk');
      const rawSpd = q(container, '#ui-raw-spd');
      const rawDef = q(container, '#ui-raw-def');
      if (rawAtk) rawAtk.textContent = 'x' + stats.atkRaw.toFixed(2);
      if (rawSpd) rawSpd.textContent = 'x' + stats.spdRaw.toFixed(2);
      if (rawDef) rawDef.textContent = 'x' + stats.defRaw.toFixed(2);

      const move = meta.skill || { name: 'Skill', text: '', cost: 20 };
      const mName = q(container, '#ui-move-name');
      const mText = q(container, '#ui-move-text');
      const mCost = q(container, '#ui-move-cost');
      if (mName) mName.textContent = move.name || 'Jurus';
      if (mText) mText.textContent = move.text || '';
      if (mCost) mCost.textContent = (move.cost || 20) + ' Energi';

      const p1Lbl = q(container, '#ui-p1-label');
      const cpuLbl = q(container, '#ui-cpu-label');
      if (p1Lbl) p1Lbl.textContent = (global.SHORT && global.SHORT[this.session.p1]) || this.session.p1;
      if (cpuLbl) cpuLbl.textContent = (global.SHORT && global.SHORT[this.session.cpu]) || this.session.cpu;

      this.startCharPreview(charId);
    },

    startCharPreview(charId) {
      this.stopCharPreview();
      const cv = document.getElementById('ui-cs-preview-canvas');
      if (!cv || !global.G || !global.G.chars || !global.G.chars[charId]) return;
      const ctx = cv.getContext('2d');
      const ch = global.G.chars[charId];
      let frame = 0;
      let lastT = performance.now();

      const loop = (now) => {
        if (!this.cur || this.cur.id !== 'character') return;
        this.previewAnimReq = requestAnimationFrame(loop);
        if (now - lastT < 32) return;
        lastT = now;

        ctx.clearRect(0, 0, cv.width, cv.height);
        const fid = this.animFrameId(ch, ['idle'], frame * 10);
        const hsc = (ch.def && ch.def.sc) || 1;
        const fh = (ch.atlas.frames[fid] && ch.atlas.frames[fid].h) || 100;
        this.drawSpriteFrame(ctx, ch, fid, cv.width / 2, cv.height - 10, Math.min(3, (cv.height - 24) / (fh * hsc)) * hsc);
        frame++;
      };
      this.previewAnimReq = requestAnimationFrame(loop);
    },

    stopCharPreview() {
      if (this.previewAnimReq) {
        cancelAnimationFrame(this.previewAnimReq);
        this.previewAnimReq = null;
      }
    },

    /* -----------------------------------------------------------------
       Stage Select Previews
       ----------------------------------------------------------------- */
    renderStagePreviews(container) {
      ['dusk', 'night', 'dawn'].forEach(st => {
        const cv = container.querySelector('#ui-stage-cv-' + st);
        if (!cv) return;
        const ctx = cv.getContext('2d');
        const g = ctx.createLinearGradient(0, 0, 0, cv.height);
        if (st === 'night') {
          g.addColorStop(0, '#060a1a'); g.addColorStop(0.6, '#0e1b3d'); g.addColorStop(1, '#1b2d5a');
        } else if (st === 'dawn') {
          g.addColorStop(0, '#1a0c24'); g.addColorStop(0.6, '#481d38'); g.addColorStop(1, '#ba5a36');
        } else {
          g.addColorStop(0, '#141b3a'); g.addColorStop(0.6, '#5b3a6e'); g.addColorStop(1, '#e8806a');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, cv.width, cv.height);

        // Building silhouettes
        ctx.fillStyle = st === 'night' ? '#0a1128' : st === 'dawn' ? '#2b1227' : '#241c3d';
        ctx.fillRect(20, 40, 50, 100);
        ctx.fillRect(80, 20, 60, 120);
        ctx.fillRect(150, 50, 45, 90);
        ctx.fillRect(210, 30, 70, 110);
      });
    },

    /* -----------------------------------------------------------------
       Versus Screen Setup
       ----------------------------------------------------------------- */
    setupVersusScreen(container) {
      const p1 = this.session.p1 || 'default';
      const cpu = this.session.cpu || 'patrick';

      const p1Name = q(container, '#ui-vs-p1-name');
      const cpuName = q(container, '#ui-vs-cpu-name');
      if (p1Name) p1Name.textContent = (global.SHORT && global.SHORT[p1]) || p1.toUpperCase();
      if (cpuName) cpuName.textContent = (global.SHORT && global.SHORT[cpu]) || cpu.toUpperCase();

      this.renderPortraitToCanvas(q(container, '#ui-vs-p1-cv'), p1);
      this.renderPortraitToCanvas(q(container, '#ui-vs-cpu-cv'), cpu);

      setTimeout(() => {
        const p1Box = q(container, '#ui-vs-p1-box');
        const cpuBox = q(container, '#ui-vs-cpu-box');
        const vsLogo = q(container, '#ui-vs-logo');
        if (p1Box) p1Box.classList.add('is-in');
        if (cpuBox) cpuBox.classList.add('is-in');
        if (vsLogo) vsLogo.classList.add('is-in');
      }, 50);
    },

    /* -----------------------------------------------------------------
       Battle & Result Flow
       ----------------------------------------------------------------- */
    startBattle() {
      const s = this.session;
      this.stats = {
        damageDealt: 0,
        damageTaken: 0,
        maxCombo: 0,
        hits: 0,
        ultCount: 0,
        kos: 0,
        ticks: 0
      };

      if (global.G && typeof global.G.begin === 'function') {
        global.G.begin(s.p1, s.cpu, s.level, s.n, s.t);
      }
      this.renderPortraitToCanvas(document.getElementById('ui-hud-p1-avatar'), s.p1);
      this.renderPortraitToCanvas(document.getElementById('ui-hud-p2-avatar'), s.cpu);
      this.go('battle');
    },

    updateHud(g) {
      if (!g || !g.p1) return;
      const p1 = g.p1;
      const p2 = g.p2;

      // P1 HP & Energy
      const p1HpPct = Math.max(0, p1.hp / global.MAXHP) * 100;
      const p1GhostPct = Math.max(0, p1.hpShow / global.MAXHP) * 100;
      const p1EnPct = Math.max(0, p1.en / global.MAXEN) * 100;

      const p1Live = document.getElementById('ui-hud-p1-live');
      const p1Ghost = document.getElementById('ui-hud-p1-ghost');
      const p1En = document.getElementById('ui-hud-p1-en');
      const p1Name = document.getElementById('ui-hud-p1-name');

      if (p1Live) p1Live.style.width = p1HpPct + '%';
      if (p1Ghost) p1Ghost.style.width = p1GhostPct + '%';
      if (p1En) p1En.style.width = p1EnPct + '%';
      if (p1Name) p1Name.textContent = p1.label || 'P1';

      // CPU HP & Energy
      if (p2) {
        const p2HpPct = Math.max(0, p2.hp / global.MAXHP) * 100;
        const p2GhostPct = Math.max(0, p2.hpShow / global.MAXHP) * 100;
        const p2EnPct = Math.max(0, p2.en / global.MAXEN) * 100;

        const p2Live = document.getElementById('ui-hud-p2-live');
        const p2Ghost = document.getElementById('ui-hud-p2-ghost');
        const p2En = document.getElementById('ui-hud-p2-en');
        const p2Name = document.getElementById('ui-hud-p2-name');

        if (p2Live) p2Live.style.width = p2HpPct + '%';
        if (p2Ghost) p2Ghost.style.width = p2GhostPct + '%';
        if (p2En) p2En.style.width = p2EnPct + '%';
        if (p2Name) p2Name.textContent = p2.label || 'CPU';
      }

      // Timer
      const timerEl = document.getElementById('ui-hud-timer');
      if (timerEl) {
        const sec = Math.ceil(g.timer / 60);
        timerEl.textContent = sec;
        if (sec <= 10) timerEl.classList.add('is-danger');
        else timerEl.classList.remove('is-danger');
      }

      // Round Pips
      for (let i = 0; i < 2; i++) {
        const p1Pip = document.querySelector(`#ui-hud-p1-pips .ui-hud-pip:nth-child(${i+1})`);
        const p2Pip = document.querySelector(`#ui-hud-p2-pips .ui-hud-pip:nth-child(${i+1})`);
        if (p1Pip) {
          if (i < p1.wins) p1Pip.classList.add('is-won');
          else p1Pip.classList.remove('is-won');
        }
        if (p2Pip && p2) {
          if (i < p2.wins) p2Pip.classList.add('is-won');
          else p2Pip.classList.remove('is-won');
        }
      }

      // Combo Display
      const comboEl = document.getElementById('ui-hud-combo');
      if (comboEl) {
        const combo = (p2 && p2.combo > 1) ? p2.combo : (p1 && p1.combo > 1 ? p1.combo : 0);
        if (combo > 1) {
          comboEl.textContent = `COMBO ${combo}`;
          comboEl.classList.add('is-active');
        } else {
          comboEl.classList.remove('is-active');
        }
      }

      // 1 vs Many panel
      if (g.enemies && g.enemies.length > 1) {
        const panel = document.getElementById('ui-hud-enemy-panel');
        const count = document.getElementById('ui-hud-enemy-count');
        if (panel) panel.style.display = 'flex';
        if (count) {
          const alive = g.enemies.filter(e => e.hp > 0).length;
          count.textContent = `${alive}/${g.enemies.length}`;
        }
      }
    },

    setupResultScreen(container, params) {
      const isWin = params && params.winner === global.G.p1;
      const title = q(container, '#ui-result-title');
      if (title) {
        title.textContent = isWin ? 'KAMU MENANG!' : 'KAMU KALAH';
        title.className = 'ui-result-title ' + (isWin ? 'is-win' : 'is-lose');
      }

      const st = this.stats || { damageDealt: 120, damageTaken: 80, maxCombo: 4, hits: 18, ultCount: 1, kos: 1, ticks: 1800 };
      const seconds = Math.floor(st.ticks / 60);
      const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
      const ss = String(seconds % 60).padStart(2, '0');

      const setT = (sel, val) => { const el = q(container, sel); if (el) el.textContent = val; };
      setT('#ui-res-dmg-dealt', Math.round(st.damageDealt));
      setT('#ui-res-dmg-taken', Math.round(st.damageTaken));
      setT('#ui-res-combo', st.maxCombo);
      setT('#ui-res-time', `${mm}:${ss}`);
      setT('#ui-res-ult', st.ultCount);
      setT('#ui-res-kos', st.kos || 1);

      // Winner animation
      const winnerId = isWin ? this.session.p1 : this.session.cpu;
      this.startResultAnim(winnerId);
    },

    startResultAnim(charId) {
      const cv = document.getElementById('ui-result-canvas');
      if (!cv || !global.G || !global.G.chars || !global.G.chars[charId]) return;
      const ctx = cv.getContext('2d');
      const ch = global.G.chars[charId];
      let frame = 0;
      let lastT = performance.now();

      const loop = (now) => {
        if (!this.cur || this.cur.id !== 'result') return;
        this.resultAnimReq = requestAnimationFrame(loop);
        if (now - lastT < 32) return;
        lastT = now;

        ctx.clearRect(0, 0, cv.width, cv.height);
        const fid = this.animFrameId(ch, ['victory', 'win', 'idle'], frame * 6);
        const hsc = (ch.def && ch.def.sc) || 1;
        const fh = (ch.atlas.frames[fid] && ch.atlas.frames[fid].h) || 100;
        this.drawSpriteFrame(ctx, ch, fid, cv.width / 2, cv.height - 4, Math.min(2.6, (cv.height - 12) / (fh * hsc)) * hsc);
        frame++;
      };
      this.resultAnimReq = requestAnimationFrame(loop);
    },

    stopResultAnim() {
      if (this.resultAnimReq) {
        cancelAnimationFrame(this.resultAnimReq);
        this.resultAnimReq = null;
      }
    },

    /* -----------------------------------------------------------------
       Pause, Resume & Flow Hooks (H1, H2, H3)
       ----------------------------------------------------------------- */
    pause() {
      if (this.paused || !global.G || global.G.phase === 'menu' || global.G.phase === 'end') return;
      this.paused = true;
      this.playSfx('cancel');

      if (global.SND && global.SND.ctx && global.SND.ctx.state === 'running') {
        global.SND.ctx.suspend().catch(() => {});
      }

      if (global.codes) global.codes.clear();
      if (global.buf) for (const k in global.buf) global.buf[k] = 0;

      const modal = document.getElementById('ui-pause-modal');
      if (modal) modal.classList.add('is-active');
    },

    resume() {
      if (!this.paused) return;
      const modal = document.getElementById('ui-pause-modal');
      if (modal) modal.classList.remove('is-active');

      if (global.SND && global.SND.ctx && global.SND.ctx.state === 'suspended') {
        global.SND.ctx.resume().catch(() => {});
      }

      if (global.codes) global.codes.clear();
      if (global.buf) for (const k in global.buf) global.buf[k] = 0;

      this.paused = false;
      this.playSfx('confirm');
    },

    restartMatch() {
      this.resume();
      this.startBattle();
    },

    backToMenu() {
      this.confirm('KEMBALI KE MENU', 'Pertandingan saat ini akan dihentikan. Yakin ingin kembali ke Menu Utama?', () => {
        this.resume();
        if (global.G) {
          global.G.phase = 'menu';
          global.G.p1 = null;
          if (global.SND && typeof global.SND.stopKO === 'function') global.SND.stopKO();
          global.G.koFx = null;
          global.G.projs = [];
          global.G.summons = [];
          global.G.fx = [];
        }
        this.playMenuMusic();
        this.go('main');
      });
    },

    showCharInfoModal() {
      const p1 = this.session.p1 || 'default';
      const meta = global.getCharMeta ? global.getCharMeta(p1) : { tagline: '', desc: '' };
      this.confirm(
        ((global.SHORT && global.SHORT[p1]) || p1.toUpperCase()) + ' — ' + (meta.tagline || ''),
        (meta.desc || '') + '\n\n' +
        'Skill (U): ' + ((meta.skill && meta.skill.text) || '') + '\n' +
        'ULT (I): ' + ((meta.ult && meta.ult.text) || ''),
        null
      );
    },

    onMatchEnd(winner) {
      if (!this.active) return false;
      this.go('result', { winner });
      return true;
    },

    confirm(title, msg, onOk) {
      const modal = document.getElementById('ui-confirm-modal');
      if (!modal) return;
      document.getElementById('ui-confirm-title').textContent = title;
      document.getElementById('ui-confirm-msg').innerText = msg;

      const okBtn = document.getElementById('ui-confirm-ok');
      const cancelBtn = document.getElementById('ui-confirm-cancel');

      const cleanup = () => {
        modal.classList.remove('is-active');
        okBtn.onclick = null;
        cancelBtn.onclick = null;
      };

      okBtn.onclick = () => { cleanup(); if (onOk) onOk(); };
      cancelBtn.onclick = () => { cleanup(); };
      modal.classList.add('is-active');
    },

    openSettings(opts) {
      this.go('settings', opts);
    },

    /* -----------------------------------------------------------------
       Procedural UI SFX (H6 integration)
       ----------------------------------------------------------------- */
    playSfx(type) {
      if (!global.SND || !global.SND.ctx || global.SND.muted) return;
      try {
        const s = global.SND;
        const bus = s.busSfx || s.m;
        if (type === 'tick') {
          s.tone(800, 400, 0.04, 'sine', 0.2, 0, bus);
        } else if (type === 'confirm') {
          s.tone(440, 880, 0.08, 'triangle', 0.35, 0, bus);
          s.tone(880, 1320, 0.10, 'triangle', 0.35, 0.06, bus);
        } else if (type === 'cancel') {
          s.tone(660, 330, 0.09, 'triangle', 0.35, 0, bus);
        } else if (type === 'whoosh') {
          s.noise(0.12, 0.25, 1200, 300, 'bandpass', 0, bus);
        } else if (type === 'disabled') {
          s.tone(180, 120, 0.12, 'sawtooth', 0.2, 0, bus);
        }
      } catch (e) {}
    },

    /* -----------------------------------------------------------------
       Global Key Listeners
       ----------------------------------------------------------------- */
    bindGlobalKeys() {
      window.addEventListener('keydown', e => {
        if (e.repeat) return;
        if (e.code === 'Escape' || e.code === 'KeyP') {
          if (global.G && global.G.phase === 'fight') {
            if (this.paused) this.resume();
            else this.pause();
          } else if (this.cur && this.cur.id !== 'main' && this.cur.id !== 'loading') {
            this.back();
          }
        }
      });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden && global.G && global.G.phase === 'fight') {
          this.pause();
        }
      });
      window.addEventListener('blur', () => {
        if (global.G && global.G.phase === 'fight') {
          this.pause();
        }
      });
    }
  };

  global.UI = UI;

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const startUI = () => {
      try {
        const hasAuto = typeof URLSearchParams !== 'undefined' && location.search && new URLSearchParams(location.search).get('auto');
        if (!hasAuto) {
          UI.init();
        }
      } catch (err) {
        console.error('UI init error:', err);
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startUI);
    } else {
      setTimeout(startUI, 0);
    }
  }
})(typeof window !== 'undefined' ? window : this);
