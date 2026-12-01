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
    haptics: true,
    dmgNumbers: 'full', // off | simple | full
    healMode: 'full', // off | recoverable | full
    healDrops: true,
    hpBarMode: 'auto', // off | auto | all
    hpNumbers: true,
    debugOverlay: false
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
    'Mode 1 vs Banyak: Karakter mendapat Token Serang & Hyper Armor'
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

      // Combat Overhaul settings sync
      if (global.COMBAT) {
        if (global.COMBAT.dmgNumbers) global.COMBAT.dmgNumbers.mode = this.settings.dmgNumbers || 'full';
        if (global.COMBAT.heal) {
          global.COMBAT.heal.mode = this.settings.healMode || 'full';
          if (global.COMBAT.heal.drops) global.COMBAT.heal.drops.enabled = this.settings.healDrops !== false;
        }
        if (global.COMBAT.hpBar) {
          global.COMBAT.hpBar.mode = this.settings.hpBarMode || 'auto';
          global.COMBAT.hpBar.number = this.settings.hpNumbers !== false;
        }
        if (global.COMBAT.debug) global.COMBAT.debug.show = !!this.settings.debugOverlay;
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
                <div class="ui-hud-medkit" id="ui-hud-p1-medkit" title="Medkit: pulihkan HP. Tekan H">
                  <svg class="ui-med-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2h4v4h4v4h-4v4H6v-4H2V6h4z" fill="currentColor"/></svg>
                  <span class="ui-med-lbl">MEDKIT</span>
                  <span class="ui-med-pips" id="ui-hud-p1-medpips"><i class="on"></i><i class="on"></i><i class="on"></i></span>
                  <span class="ui-med-st" id="ui-hud-p1-medst">SIAP</span>
                  <kbd class="ui-med-key" id="ui-hud-p1-medkey">H</kbd>
                </div>
              </div>
              <div class="ui-hud-hp-box">
                <div class="ui-hud-hp-ghost" id="ui-hud-p1-ghost"></div>
                <div class="ui-hud-hp-rec" id="ui-hud-p1-rec"></div>
                <div class="ui-hud-hp-live" id="ui-hud-p1-live"></div>
                <span class="ui-hud-hp-num" id="ui-hud-p1-hpnum">100 / 100</span>
              </div>
              <div class="ui-hud-en-row">
                <span class="ui-hud-en-lbl">ENERGI</span>
                <div class="ui-hud-en-box">
                  <div class="ui-hud-en-live" id="ui-hud-p1-en"></div>
                  <div class="ui-hud-en-seg-20" title="Skill (20)"><svg viewBox="0 0 12 12"><path d="M6 1c.5 2.4 3 3.6 3 6.5a3.2 3.2 0 0 1-6.4 0c0-1.3.6-2.2 1.3-2.8 0 1.1.5 1.7 1 1.9-.3-2.2.2-4 1.1-5.6z" fill="currentColor"/></svg></div>
                  <div class="ui-hud-en-seg-50" title="ULT (50)"><svg viewBox="0 0 12 12"><polygon points="7,1 2.5,6.8 5.8,6.8 5,11 9.8,5 6.5,5" fill="currentColor"/></svg></div>
                </div>
                <span class="ui-hud-en-st" id="ui-hud-p1-ennum">25</span>
              </div>
              <div class="ui-hud-gm-row" id="ui-hud-p1-gmrow" style="display:none;">
                <span class="ui-hud-gm-lbl">GUARD</span>
                <div class="ui-hud-gm-box"><div class="ui-hud-gm-live" id="ui-hud-p1-gm"></div></div>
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
                <div class="ui-hud-hp-rec" id="ui-hud-p2-rec"></div>
                <div class="ui-hud-hp-live" id="ui-hud-p2-live"></div>
                <span class="ui-hud-hp-num" id="ui-hud-p2-hpnum">100 / 100</span>
              </div>
              <div class="ui-hud-en-row">
                <span class="ui-hud-en-lbl">ENERGI</span>
                <div class="ui-hud-en-box">
                  <div class="ui-hud-en-live" id="ui-hud-p2-en"></div>
                  <div class="ui-hud-en-seg-20" title="Skill (20)"><svg viewBox="0 0 12 12"><path d="M6 1c.5 2.4 3 3.6 3 6.5a3.2 3.2 0 0 1-6.4 0c0-1.3.6-2.2 1.3-2.8 0 1.1.5 1.7 1 1.9-.3-2.2.2-4 1.1-5.6z" fill="currentColor"/></svg></div>
                  <div class="ui-hud-en-seg-50" title="ULT (50)"><svg viewBox="0 0 12 12"><polygon points="7,1 2.5,6.8 5.8,6.8 5,11 9.8,5 6.5,5" fill="currentColor"/></svg></div>
                </div>
                <span class="ui-hud-en-st" id="ui-hud-p2-ennum">25</span>
              </div>
              <div class="ui-hud-gm-row" id="ui-hud-p2-gmrow" style="display:none;">
                <span class="ui-hud-gm-lbl">GUARD</span>
                <div class="ui-hud-gm-box"><div class="ui-hud-gm-live" id="ui-hud-p2-gm"></div></div>
              </div>
            </div>
          </div>
          <div class="ui-hud-combo-tag" id="ui-hud-combo">COMBO 0</div>
          <div class="ui-hud-enemy-panel" id="ui-hud-enemy-panel" style="display:none;">
            <span>MUSUH:</span> <b id="ui-hud-enemy-count">1/1</b>
          </div>
          <button class="ui-btn is-icon" id="ui-hud-pause-btn" aria-label="Jeda" title="Jeda (Esc / P)" style="position:fixed; top:calc(6px + var(--sa-t)); right:calc(10px + var(--sa-r)); width:38px; height:38px; padding:0; justify-content:center; pointer-events:auto; z-index:45;">⏸</button>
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

      // 3. Main Menu Screen (AAA Fighting Game Asymmetrical Layout — Deduplicated)
      const sMain = this.createScreenElement(root, 'main', `
        <div class="mm-base" aria-hidden="true"></div>
        <div class="mm-plane" aria-hidden="true">
          <svg class="mm-svg-land" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
            <defs>
              <pattern id="mm-hatch-pat" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(14)">
                <line x1="0" y1="0" x2="0" y2="18" stroke="#3A3A38" stroke-width="1" stroke-opacity="0.22"/>
              </pattern>
              <clipPath id="mm-plane-clip">
                <polygon points="700,0 1920,0 1920,1080 440,1080"/>
              </clipPath>
            </defs>
            <polygon points="700,0 1920,0 1920,1080 440,1080" fill="#141414"/>
            <rect x="440" y="0" width="1480" height="1080" fill="url(#mm-hatch-pat)" clip-path="url(#mm-plane-clip)"/>
          </svg>
          <svg class="mm-svg-port" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
            <defs>
              <pattern id="mm-hatch-pat-p" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(14)">
                <line x1="0" y1="0" x2="0" y2="18" stroke="#3A3A38" stroke-width="1" stroke-opacity="0.22"/>
              </pattern>
              <clipPath id="mm-plane-clip-p">
                <polygon points="0,520 1080,360 1080,1920 0,1920"/>
              </clipPath>
            </defs>
            <polygon points="0,520 1080,360 1080,1920 0,1920" fill="#141414"/>
            <rect x="0" y="360" width="1080" height="1560" fill="url(#mm-hatch-pat-p)" clip-path="url(#mm-plane-clip-p)"/>
          </svg>
        </div>

        <div class="mm-slab" aria-hidden="true">
          <svg class="mm-svg-land" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
            <polygon class="mm-slab-main" points="1180,0 1470,0 1200,1080 910,1080" fill="#FFD54A"/>
            <polygon class="mm-slab-stripe" points="1500,0 1526,0 1256,1080 1230,1080" fill="#F5F5F0"/>
          </svg>
          <svg class="mm-svg-port" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
            <polygon class="mm-slab-main" points="0,430 1080,270 1080,420 0,580" fill="#FFD54A"/>
            <polygon class="mm-slab-stripe" points="0,600 1080,440 1080,466 0,626" fill="#F5F5F0"/>
          </svg>
        </div>

        <div class="mm-hero-wrap" aria-hidden="true">
          <div id="ui-hero-aura" style="display:none;"></div>
          <canvas id="ui-hero-canvas"></canvas>
          <div class="mm-swap-wipe" id="mm-swap-wipe"></div>
        </div>

        <div class="mm-plate" aria-hidden="true">
          <svg class="mm-svg-land" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
            <polygon points="0,930 1920,830 1920,1080 0,1080" fill="#050505"/>
            <line x1="0" y1="930" x2="1920" y2="830" stroke="#FFD54A" stroke-width="4"/>
          </svg>
          <svg class="mm-svg-port" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
            <polygon points="0,840 1080,790 1080,1920 0,1920" fill="#050505"/>
            <line x1="0" y1="840" x2="1080" y2="790" stroke="#FFD54A" stroke-width="4"/>
          </svg>
        </div>

        <div class="mm-edge-fade" aria-hidden="true"></div>

        <div class="mm-info" id="mm-info">
          <div class="mm-tier-pill" id="ui-hero-tier">TIER S</div>
          <div class="ui-hero-name" id="ui-hero-name">CEO SAWIT</div>
          <div class="ui-hero-tagline" id="ui-hero-tagline">Raja Monopoli Perkebunan</div>
          <div class="mm-indicators" id="ui-hero-indicators" role="tablist" aria-label="Pilih Karakter Showcase"></div>
        </div>

        <div class="mm-left">
          <div class="mm-logo">
            <div class="mm-logo-row">
              <span class="mm-logo-fighter">FIGHTER</span><span class="mm-logo-2d">2D</span>
            </div>
            <div class="mm-logo-bar"><span class="mm-logo-cap"></span></div>
          </div>

          <nav class="mm-menu-list" aria-label="Menu Utama">
            <button class="fx-btn mm-btn is-selected" id="ui-btn-play" data-idx="0">
              <span>BERTANDING</span>
            </button>
            <button class="fx-btn mm-btn is-disabled" aria-disabled="true" tabindex="-1">
              <span>MODE CERITA</span>
              <span class="mm-badge-disabled">SEGERA</span>
            </button>
            <button class="fx-btn mm-btn" id="ui-btn-settings" data-idx="1">
              <span>PENGATURAN</span>
            </button>
            <button class="fx-btn mm-btn" id="ui-btn-credits" data-idx="2">
              <span>KREDIT</span>
            </button>
          </nav>

          <div class="mm-footer-hint" id="mm-footer-hint" aria-hidden="true">↑↓ PILIH · ENTER OK</div>
        </div>

        <div class="ui-top-bar">
          <div class="ui-top-actions">
            <span class="mm-version">v1.2.0</span>
            <button class="mm-util-btn" id="ui-main-snd" aria-label="Suara">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
            </button>
            <button class="mm-util-btn" id="ui-main-fs" aria-label="Layar Penuh">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
            </button>
          </div>
        </div>
      `);

      on(sMain, '#ui-btn-play', () => { self.playSfx('confirm'); self.go('mode'); });
      on(sMain, '#ui-btn-settings', () => { self.playSfx('confirm'); self.go('settings', { from: 'main' }); });
      on(sMain, '#ui-btn-credits', () => { self.playSfx('confirm'); self.go('credits'); });

      const updateSndIcon = () => {
        const sndBtn = q(sMain, '#ui-main-snd');
        if (!sndBtn) return;
        const muted = !!(global.SND && global.SND.muted);
        sndBtn.innerHTML = muted
          ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>'
          : '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>';
      };

      on(sMain, '#ui-main-snd', () => {
        if (global.SND) {
          global.SND.init();
          global.SND.mute(!global.SND.muted);
          updateSndIcon();
        }
      });
      on(sMain, '#ui-main-fs', () => {
        if (typeof global.toggleFS === 'function') global.toggleFS();
      });

      // Menu hover / focus SFX (throttled 80ms) & selection sync
      let lastTickT = 0;
      const playTickThrottled = () => {
        const now = performance.now();
        if (now - lastTickT > 80) {
          lastTickT = now;
          self.playSfx('tick');
        }
      };

      const menuBtns = Array.prototype.slice.call(qa(sMain, '.mm-btn:not(.is-disabled)'));
      let selIdx = 0;
      const setSelected = (idx, withTick) => {
        if (!menuBtns.length) return;
        selIdx = (idx + menuBtns.length) % menuBtns.length;
        menuBtns.forEach((b, i) => {
          if (i === selIdx) b.classList.add('is-selected');
          else b.classList.remove('is-selected');
        });
        if (withTick) playTickThrottled();
      };

      menuBtns.forEach((btn, i) => {
        btn.addEventListener('pointerenter', () => {
          if (selIdx !== i) setSelected(i, true);
        });
        btn.addEventListener('focus', () => {
          if (selIdx !== i) setSelected(i, true);
        });
      });

      let mainKeyHandler = null;
      this.screens.main = {
        id: 'main',
        el: sMain,
        enter() {
          sMain.classList.remove('mm-exiting');
          sMain.classList.add('is-active');
          updateSndIcon();
          setSelected(selIdx, false);

          const triggerEnter = () => {
            if (!sMain.classList.contains('is-active')) return;
            sMain.classList.add('mm-entered');
          };
          if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
            Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 300))]).then(triggerEnter);
          } else {
            triggerEnter();
          }

          mainKeyHandler = (e) => {
            if (!self.cur || self.cur.id !== 'main' || self.locked) return;
            if (e.code === 'ArrowDown') {
              e.preventDefault();
              sMain.classList.add('mm-kbd-active');
              setSelected(selIdx + 1, true);
            } else if (e.code === 'ArrowUp') {
              e.preventDefault();
              sMain.classList.add('mm-kbd-active');
              setSelected(selIdx - 1, true);
            } else if (e.code === 'Enter' || e.code === 'Space') {
              if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('mm-util-btn')) return;
              e.preventDefault();
              if (menuBtns[selIdx]) menuBtns[selIdx].click();
            }
          };
          window.addEventListener('keydown', mainKeyHandler);
          self.startHeroCarousel();
        },
        exit() {
          sMain.classList.add('mm-exiting');
          sMain.classList.remove('is-active', 'mm-entered', 'mm-kbd-active');
          if (mainKeyHandler) {
            window.removeEventListener('keydown', mainKeyHandler);
            mainKeyHandler = null;
          }
          self.stopHeroCarousel();
        }
      };

      // 4. Mode Select Screen (Left 4-row list + Right contextual detail panel)
      const MODE_META = {
        single: {
          title: 'SINGLE PLAYER',
          desc: 'Pertarungan duel 1 lawan 1 klasik menghadapi kecerdasan bot.',
          showLevel: true,
          showMany: false
        },
        versus: {
          title: 'VERSUS 1V1',
          desc: 'Pilih karakter P1 dan lawan CPU bebas untuk laga unjuk kemampuan.',
          showLevel: true,
          showMany: false
        },
        many: {
          title: '1 VS BANYAK',
          desc: 'Hadapi kerumunan musuh sekaligus dengan mekanik cleave & token serang.',
          showLevel: true,
          showMany: true
        },
        training: {
          title: 'LATIHAN',
          desc: 'Uji coba jurus dan combo tanpa batas waktu bersama dummy sasaran.',
          showLevel: false,
          showMany: false
        }
      };

      const sMode = this.createScreenElement(root, 'mode', `
        <div class="md-base" aria-hidden="true"></div>
        <div class="md-plane" aria-hidden="true">
          <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
            <polygon points="700,0 1920,0 1920,1080 440,1080" fill="#141414"/>
            <polygon points="700,0 756,0 496,1080 440,1080" fill="#FFD54A"/>
          </svg>
        </div>
        <div class="md-plate" aria-hidden="true">
          <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
            <polygon points="0,930 1920,830 1920,1080 0,1080" fill="#050505"/>
            <line x1="0" y1="930" x2="1920" y2="830" stroke="#FFD54A" stroke-width="4"/>
          </svg>
        </div>

        <header class="md-top-bar">
          <button class="fx-btn-back ui-back-btn"><span><i class="ico ico-prev" aria-hidden="true"></i>KEMBALI</span></button>
          <div class="md-title-wrap">
            <h1 class="md-title">PILIH MODE</h1>
            <div class="md-title-bar"></div>
          </div>
        </header>

        <div class="md-layout">
          <nav class="md-list-col" aria-label="Daftar Mode Pertandingan">
            <button class="fx-btn md-mode-btn" data-mode="single">
              <span>SINGLE PLAYER</span>
              <span class="md-format-pill">Best of 3</span>
            </button>
            <button class="fx-btn md-mode-btn" data-mode="versus">
              <span>VERSUS 1V1</span>
              <span class="md-format-pill">Duel Bebas</span>
            </button>
            <button class="fx-btn md-mode-btn" data-mode="many">
              <span>1 VS BANYAK</span>
              <span class="md-format-pill" id="ui-many-badge">1 vs 3 Musuh</span>
            </button>
            <button class="fx-btn md-mode-btn" data-mode="training">
              <span>LATIHAN</span>
              <span class="md-format-pill">Tanpa Timer</span>
            </button>
          </nav>

          <section class="md-detail-col" aria-live="polite">
            <div class="md-detail-inner" id="md-detail-inner">
              <h2 class="md-detail-name" id="md-detail-name">SINGLE PLAYER</h2>
              <div class="md-detail-bar"></div>
              <p class="md-detail-desc" id="md-detail-desc">Pertarungan duel 1 lawan 1 klasik menghadapi kecerdasan bot.</p>

              <div class="md-options-wrap">
                <div class="md-opt-block" id="ui-mode-level-wrap">
                  <span class="md-opt-label">KESULITAN BOT</span>
                  <div class="md-seg-group" id="ui-mode-level-tabs">
                    <button class="md-seg-btn" data-level="easy"><span>MUDAH</span></button>
                    <button class="md-seg-btn is-active" data-level="normal"><span>NORMAL</span></button>
                    <button class="md-seg-btn" data-level="hard"><span>SUSAH</span></button>
                  </div>
                </div>

                <div class="md-opt-block md-steppers-row" id="ui-many-steppers">
                  <div class="md-stepper-box">
                    <span class="md-opt-label">MUSUH</span>
                    <div class="md-stepper-ctrl">
                      <button class="md-step-btn" id="ui-btn-n-min" aria-label="Kurangi musuh"><span>−</span></button>
                      <span class="md-step-val" id="ui-val-n">3</span>
                      <button class="md-step-btn" id="ui-btn-n-plus" aria-label="Tambah musuh"><span>+</span></button>
                    </div>
                  </div>
                  <div class="md-stepper-box">
                    <span class="md-opt-label">TIM</span>
                    <div class="md-stepper-ctrl">
                      <button class="md-step-btn" id="ui-btn-t-min" aria-label="Kurangi tim"><span>−</span></button>
                      <span class="md-step-val" id="ui-val-t">1</span>
                      <button class="md-step-btn" id="ui-btn-t-plus" aria-label="Tambah tim"><span>+</span></button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="md-action-row">
              <button class="fx-btn md-next-btn" id="ui-btn-mode-next">
                <span>LANJUT<i class="ico ico-next" aria-hidden="true"></i></span>
              </button>
            </div>
          </section>
        </div>
      `);

      on(sMode, '.ui-back-btn', () => { self.playSfx('cancel'); self.back(); });

      const modeBtns = Array.prototype.slice.call(qa(sMode, '.md-mode-btn'));
      const modeKeys = ['single', 'versus', 'many', 'training'];
      let selectedMode = modeKeys.indexOf(self.session.mode) !== -1 ? self.session.mode : 'single';
      let modeTickT = 0;
      let fadeTimer = null;

      const playModeTick = () => {
        const now = performance.now();
        if (now - modeTickT > 80) {
          modeTickT = now;
          self.playSfx('tick');
        }
      };

      const renderModeDetail = (modeId, animate) => {
        const meta = MODE_META[modeId] || MODE_META.single;
        const inner = q(sMode, '#md-detail-inner');
        const applyContent = () => {
          const nameEl = q(sMode, '#md-detail-name');
          const descEl = q(sMode, '#md-detail-desc');
          const lvlWrap = q(sMode, '#ui-mode-level-wrap');
          const manyWrap = q(sMode, '#ui-many-steppers');
          if (nameEl) nameEl.textContent = meta.title;
          if (descEl) descEl.textContent = meta.desc;
          if (lvlWrap) lvlWrap.style.display = meta.showLevel ? '' : 'none';
          if (manyWrap) manyWrap.style.display = meta.showMany ? '' : 'none';
        };

        if (animate && inner) {
          inner.classList.add('md-fading');
          if (fadeTimer) clearTimeout(fadeTimer);
          fadeTimer = setTimeout(() => {
            applyContent();
            inner.classList.remove('md-fading');
          }, 80);
        } else {
          applyContent();
        }
      };

      const selectMode = (modeId, withTick, animate) => {
        if (!MODE_META[modeId]) modeId = 'single';
        const changed = selectedMode !== modeId;
        selectedMode = modeId;
        modeBtns.forEach(b => {
          b.classList.toggle('is-selected', b.getAttribute('data-mode') === modeId);
        });
        if (changed || !animate) renderModeDetail(modeId, animate && changed);
        if (withTick && changed) playModeTick();
      };

      const confirmMode = () => {
        self.playSfx('confirm');
        self.session.mode = selectedMode;
        self.saveSession();
        self.go('character');
      };

      modeBtns.forEach(btn => {
        const m = btn.getAttribute('data-mode');
        btn.addEventListener('pointerenter', () => {
          selectMode(m, true, true);
        });
        btn.addEventListener('focus', () => {
          selectMode(m, true, true);
        });
        btn.onclick = () => {
          if (selectedMode === m) {
            // Second click confirms on desktop; on touch tap selects first (user can tap LANJUT or tap again)
            if (btn._tappedOnce) {
              confirmMode();
            } else {
              btn._tappedOnce = true;
              setTimeout(() => { btn._tappedOnce = false; }, 600);
            }
          } else {
            selectMode(m, true, true);
            btn._tappedOnce = true;
            setTimeout(() => { btn._tappedOnce = false; }, 600);
          }
        };
        btn.ondblclick = () => {
          selectMode(m, false, false);
          confirmMode();
        };
      });

      on(sMode, '#ui-btn-mode-next', confirmMode);

      // Level tabs
      const syncLevelTabs = () => {
        qa(sMode, '#ui-mode-level-tabs .md-seg-btn').forEach(b => {
          b.classList.toggle('is-active', b.getAttribute('data-level') === self.session.level);
        });
      };
      qa(sMode, '#ui-mode-level-tabs .md-seg-btn').forEach(btn => {
        btn.onclick = () => {
          self.playSfx('tick');
          self.session.level = btn.getAttribute('data-level');
          syncLevelTabs();
          self.saveSession();
        };
      });

      // Steppers for 1 vs many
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
        self.playSfx('tick');
        self.session.n = Math.max(1, self.session.n - 1);
        updateSteppers();
      });
      on(sMode, '#ui-btn-n-plus', (e) => {
        e.stopPropagation();
        self.playSfx('tick');
        self.session.n = Math.min(10, self.session.n + 1);
        updateSteppers();
      });
      on(sMode, '#ui-btn-t-min', (e) => {
        e.stopPropagation();
        self.playSfx('tick');
        self.session.t = Math.max(1, self.session.t - 1);
        updateSteppers();
      });
      on(sMode, '#ui-btn-t-plus', (e) => {
        e.stopPropagation();
        self.playSfx('tick');
        self.session.t = Math.min(10, self.session.t + 1);
        updateSteppers();
      });

      let modeKeyHandler = null;
      this.screens.mode = {
        id: 'mode',
        el: sMode,
        enter() {
          sMode.classList.remove('md-exiting');
          sMode.classList.add('is-active');
          selectedMode = MODE_META[self.session.mode] ? self.session.mode : 'single';
          selectMode(selectedMode, false, false);
          syncLevelTabs();
          updateSteppers();

          const triggerEnter = () => {
            if (!sMode.classList.contains('is-active')) return;
            sMode.classList.add('md-entered');
          };
          if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
            Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 200))]).then(triggerEnter);
          } else {
            triggerEnter();
          }

          modeKeyHandler = (e) => {
            if (!self.cur || self.cur.id !== 'mode' || self.locked) return;
            if (e.code === 'ArrowDown') {
              e.preventDefault();
              const idx = modeKeys.indexOf(selectedMode);
              selectMode(modeKeys[(idx + 1) % modeKeys.length], true, true);
            } else if (e.code === 'ArrowUp') {
              e.preventDefault();
              const idx = modeKeys.indexOf(selectedMode);
              selectMode(modeKeys[(idx - 1 + modeKeys.length) % modeKeys.length], true, true);
            } else if (e.code === 'Enter') {
              e.preventDefault();
              confirmMode();
            } else if (e.code === 'Backspace') {
              e.preventDefault();
              self.playSfx('cancel');
              self.back();
            }
          };
          window.addEventListener('keydown', modeKeyHandler);
        },
        exit() {
          sMode.classList.add('md-exiting');
          sMode.classList.remove('is-active', 'md-entered');
          if (fadeTimer) { clearTimeout(fadeTimer); fadeTimer = null; }
          if (modeKeyHandler) {
            window.removeEventListener('keydown', modeKeyHandler);
            modeKeyHandler = null;
          }
        }
      };

      // 5. Character Select Screen (AAA Roster Select with Large Splash)
      const sChar = this.createScreenElement(root, 'character', `
        <div class="cs-base" aria-hidden="true"></div>
        <div class="cs-plane" aria-hidden="true">
          <svg class="cs-svg-land" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
            <polygon points="0,0 1120,0 860,1080 0,1080" fill="#141414"/>
          </svg>
          <svg class="cs-svg-port" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
            <polygon points="0,0 1080,0 1080,680 0,840" fill="#141414"/>
          </svg>
        </div>
        <div class="cs-slab" aria-hidden="true">
          <svg class="cs-svg-land" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
            <polygon class="cs-slab-main" points="390,0 680,0 410,1080 120,1080" fill="#FFD54A"/>
            <polygon class="cs-slab-stripe" points="710,0 736,0 466,1080 440,1080" fill="#F5F5F0"/>
          </svg>
          <svg class="cs-svg-port" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
            <polygon class="cs-slab-main" points="0,410 1080,250 1080,400 0,560" fill="#FFD54A"/>
            <polygon class="cs-slab-stripe" points="0,580 1080,420 1080,446 0,606" fill="#F5F5F0"/>
          </svg>
        </div>
        <div class="cs-plate" aria-hidden="true">
          <svg class="cs-svg-land" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
            <polygon points="0,810 1920,760 1920,1080 0,1080" fill="#050505"/>
            <line x1="0" y1="810" x2="1920" y2="760" stroke="#FFD54A" stroke-width="4"/>
          </svg>
          <svg class="cs-svg-port" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice">
            <polygon points="0,780 1080,730 1080,1920 0,1920" fill="#050505"/>
            <line x1="0" y1="780" x2="1080" y2="730" stroke="#FFD54A" stroke-width="4"/>
          </svg>
        </div>

        <header class="fx-top-bar cs-top-bar">
          <button class="fx-btn-back ui-back-btn"><span><i class="ico ico-prev" aria-hidden="true"></i>KEMBALI</span></button>
          <div class="fx-title-wrap">
            <div class="cs-title-row">
              <h1 class="fx-title">PILIH KARAKTER</h1>
              <span class="cs-mode-sub" id="ui-cs-mode-badge">SINGLE PLAYER</span>
            </div>
            <div class="fx-title-bar"></div>
          </div>
        </header>

        <div class="cs-main">
          <div class="cs-splash-col" aria-hidden="true">
            <canvas id="ui-cs-preview-canvas"></canvas>
            <div class="cs-swap-wipe" id="cs-swap-wipe"></div>
          </div>

          <section class="cs-info-col" aria-live="polite">
            <div class="cs-info-inner" id="cs-info-inner">
              <div class="cs-head-meta">
                <span class="fx-tier-pill" id="ui-cs-tier">TIER S</span>
              </div>
              <h2 class="cs-name" id="ui-cs-name">KARAKTER</h2>
              <div class="cs-tagline" id="ui-cs-tagline">Karakter Tangguh</div>
              <p class="cs-desc" id="ui-cs-desc">Deskripsi karakter...</p>

              <div class="cs-stats">
                <div class="cs-stat-row">
                  <span class="cs-stat-lbl">POWER</span>
                  <div class="fx-seg-bar" id="ui-stat-atk"></div>
                </div>
                <div class="cs-stat-row">
                  <span class="cs-stat-lbl">SPEED</span>
                  <div class="fx-seg-bar" id="ui-stat-spd"></div>
                </div>
                <div class="cs-stat-row">
                  <span class="cs-stat-lbl">DEFENSE</span>
                  <div class="fx-seg-bar" id="ui-stat-def"></div>
                </div>
              </div>

              <div class="cs-moves">
                <div class="cs-move-row" data-move="skill">
                  <span class="cs-keycap">U</span>
                  <div class="cs-move-body">
                    <div class="cs-move-top">
                      <span class="cs-move-name" id="ui-move-name">Skill</span>
                      <span class="cs-move-cost" id="ui-move-cost" data-tone="skill" role="img" aria-label="Butuh 20 energi" title="Butuh 20 energi"></span>
                    </div>
                    <div class="cs-move-desc" id="ui-move-text">Deskripsi jurus...</div>
                  </div>
                </div>
                <div class="cs-move-row" data-move="ult">
                  <span class="cs-keycap">I</span>
                  <div class="cs-move-body">
                    <div class="cs-move-top">
                      <span class="cs-move-name" id="ui-ult-name">Ultimate</span>
                      <span class="cs-move-cost" id="ui-ult-cost" data-tone="ult" role="img" aria-label="Butuh 50 energi" title="Butuh 50 energi"></span>
                    </div>
                    <div class="cs-move-desc" id="ui-ult-text">Deskripsi ultimate...</div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <footer class="cs-bottom-bar">
          <div class="cs-slots">
            <button class="fx-slot-chip is-active" id="ui-slot-p1" type="button">
              <span class="cs-slot-tag is-p1">P1</span>
              <span class="cs-slot-val" id="ui-p1-label">KARAKTER 1</span>
            </button>
            <button class="fx-slot-chip" id="ui-slot-cpu" type="button">
              <span class="cs-slot-tag is-cpu">CPU</span>
              <span class="cs-slot-val" id="ui-cpu-label">PATRICK</span>
            </button>
          </div>

          <div class="cs-roster-wrap">
            <div class="cs-roster" id="ui-cs-grid" role="listbox" aria-label="Daftar Karakter"></div>
          </div>

          <div class="cs-confirm-wrap">
            <button class="fx-btn fx-btn-primary cs-next-btn" id="ui-btn-confirm-char" type="button">
              <span>LANJUT KE ARENA<i class="ico ico-next" aria-hidden="true"></i></span>
            </button>
            <div class="cs-kbd-hint" aria-hidden="true">←→ PILIH · TAB GANTI SLOT · ENTER OK</div>
          </div>
        </footer>
      `);

      on(sChar, '.ui-back-btn', () => { self.playSfx('cancel'); self.back(); });
      on(sChar, '#ui-btn-confirm-char', () => {
        self.playSfx('confirm');
        self.saveSession();
        self.go('stage');
      });

      // Portrait mobile: tap move row to expand/collapse description
      qa(sChar, '.cs-move-row').forEach(row => {
        row.onclick = () => {
          row.classList.toggle('is-expanded');
        };
      });

      let activeSlot = 'p1';
      let focusedChar = self.session.p1 || 'default';
      let cpuPickedThisSession = false;
      let csTickT = 0;

      const playCsTick = () => {
        const now = performance.now();
        if (now - csTickT > 80) {
          csTickT = now;
          self.playSfx('tick');
        }
      };

      const setActiveSlot = (slot, withTick) => {
        activeSlot = slot;
        const p1Box = q(sChar, '#ui-slot-p1');
        const cpuBox = q(sChar, '#ui-slot-cpu');
        if (p1Box) p1Box.classList.toggle('is-active', slot === 'p1');
        if (cpuBox) cpuBox.classList.toggle('is-active', slot === 'cpu');
        if (withTick) playCsTick();
        const targetChar = self.session[slot] || focusedChar;
        if (targetChar && targetChar !== focusedChar) {
          focusChar(targetChar, false);
        }
      };

      const syncRosterMarkers = () => {
        const tiles = qa(sChar, '.cs-tile');
        tiles.forEach(t => {
          const cid = t.getAttribute('data-char');
          t.classList.toggle('is-p1', cid === self.session.p1);
          t.classList.toggle('is-cpu', cid === self.session.cpu);
          t.classList.toggle('is-focused', cid === focusedChar);
          t.setAttribute('aria-selected', cid === focusedChar ? 'true' : 'false');
        });
      };

      const focusChar = (charId, withTick) => {
        if (!charId || !global.G || !global.G.chars || !global.G.chars[charId]) return;
        const changed = focusedChar !== charId;
        focusedChar = charId;
        syncRosterMarkers();
        if (changed) {
          if (withTick) playCsTick();
          self.updateCharDetail(sChar, charId, true);
        }
        const activeTile = q(sChar, `.cs-tile[data-char="${charId}"]`);
        if (activeTile && typeof activeTile.scrollIntoView === 'function') {
          try { activeTile.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (_) {}
        }
      };

      const selectCharForSlot = (charId) => {
        if (!charId || !global.G || !global.G.chars || !global.G.chars[charId]) return;
        self.playSfx('confirm');
        if (activeSlot === 'p1') {
          self.session.p1 = charId;
        } else {
          self.session.cpu = charId;
          cpuPickedThisSession = true;
        }
        self.saveSession();
        focusedChar = charId;
        syncRosterMarkers();
        self.updateCharDetail(sChar, charId, false);

        const slotBtn = q(sChar, activeSlot === 'p1' ? '#ui-slot-p1' : '#ui-slot-cpu');
        if (slotBtn) {
          slotBtn.classList.remove('is-pop');
          void slotBtn.offsetWidth;
          slotBtn.classList.add('is-pop');
        }

        // Auto-advance P1 -> CPU once per visit if CPU not yet picked
        if (activeSlot === 'p1' && !cpuPickedThisSession) {
          setTimeout(() => {
            if (self.cur && self.cur.id === 'character' && activeSlot === 'p1') {
              setActiveSlot('cpu', false);
            }
          }, 180);
        }
      };

      on(sChar, '#ui-slot-p1', () => setActiveSlot('p1', true));
      on(sChar, '#ui-slot-cpu', () => setActiveSlot('cpu', true));

      let charKeyHandler = null;
      this.screens.character = {
        id: 'character',
        el: sChar,
        enter() {
          sChar.classList.remove('cs-exiting');
          sChar.classList.add('is-active');
          cpuPickedThisSession = false;
          activeSlot = 'p1';
          setActiveSlot('p1', false);

          const mMeta = MODE_META[self.session.mode] || MODE_META.single;
          const badge = q(sChar, '#ui-cs-mode-badge');
          if (badge) badge.textContent = mMeta.title;

          focusedChar = self.session.p1 || (global.G && global.G.chars && Object.keys(global.G.chars)[0]) || 'default';

          self.renderCharGrid(sChar, selectCharForSlot, (cid) => focusChar(cid, true));
          syncRosterMarkers();
          self.updateCharDetail(sChar, focusedChar, false);

          const triggerEnter = () => {
            if (!sChar.classList.contains('is-active')) return;
            sChar.classList.add('cs-entered');
          };
          if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
            Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 200))]).then(triggerEnter);
          } else {
            triggerEnter();
          }

          charKeyHandler = (e) => {
            if (!self.cur || self.cur.id !== 'character' || self.locked) return;
            const ids = (global.G && global.G.chars) ? Object.keys(global.G.chars) : [];
            if (!ids.length) return;
            const curIdx = Math.max(0, ids.indexOf(focusedChar));

            if (e.code === 'ArrowRight' || e.code === 'ArrowDown') {
              e.preventDefault();
              focusChar(ids[(curIdx + 1) % ids.length], true);
            } else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') {
              e.preventDefault();
              focusChar(ids[(curIdx - 1 + ids.length) % ids.length], true);
            } else if (e.code === 'Tab') {
              e.preventDefault();
              setActiveSlot(activeSlot === 'p1' ? 'cpu' : 'p1', true);
            } else if (e.code === 'Enter' || e.code === 'Space') {
              if (document.activeElement && document.activeElement.id === 'ui-btn-confirm-char') return;
              e.preventDefault();
              if (e.code === 'Enter' && focusedChar === self.session[activeSlot] && (activeSlot === 'cpu' || cpuPickedThisSession)) {
                self.playSfx('confirm');
                self.saveSession();
                self.go('stage');
              } else {
                selectCharForSlot(focusedChar);
              }
            } else if (e.code === 'Backspace') {
              e.preventDefault();
              self.playSfx('cancel');
              self.back();
            }
          };
          window.addEventListener('keydown', charKeyHandler);
        },
        exit() {
          sChar.classList.add('cs-exiting');
          sChar.classList.remove('is-active', 'cs-entered');
          if (self._csInfoTimer) { clearTimeout(self._csInfoTimer); self._csInfoTimer = null; }
          const infoInner = q(sChar, '#cs-info-inner');
          if (infoInner) infoInner.classList.remove('cs-fading');
          if (charKeyHandler) {
            window.removeEventListener('keydown', charKeyHandler);
            charKeyHandler = null;
          }
          self.stopCharPreview();
        }
      };

      // 6. Stage Select Screen
      const sStage = this.createScreenElement(root, 'stage', `
        <div class="ui-bg-lines"></div>
        <div class="ui-nav-bar">
          <button class="ui-btn is-icon ui-back-btn"><i class="ico ico-prev" aria-hidden="true"></i>KEMBALI</button>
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
            SIAP BERTARUNG<i class="ico ico-next" aria-hidden="true"></i>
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
          <button class="ui-btn is-icon ui-back-btn"><i class="ico ico-prev" aria-hidden="true"></i>KEMBALI</button>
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
            <h3 class="ui-setting-group-title">PERTARUNGAN & HEAL</h3>
            <div class="ui-setting-row">
              <span>Angka Damage</span>
              <div class="ui-tab-segmented" id="ui-set-dmg-tabs">
                <button class="ui-tab-btn" data-dmg="off">MATI</button>
                <button class="ui-tab-btn" data-dmg="simple">SEDERHANA</button>
                <button class="ui-tab-btn is-active" data-dmg="full">LENGKAP</button>
              </div>
            </div>
            <div class="ui-setting-row">
              <span>Sistem Heal</span>
              <div class="ui-tab-segmented" id="ui-set-heal-tabs">
                <button class="ui-tab-btn" data-heal="off">MATI</button>
                <button class="ui-tab-btn" data-heal="recoverable">RECOVERABLE</button>
                <button class="ui-tab-btn is-active" data-heal="full">PENUH</button>
              </div>
            </div>
            <div class="ui-setting-row">
              <span>Item Pemulih (Mode Pasukan)</span>
              <div class="ui-tab-segmented" id="ui-set-drop-tabs">
                <button class="ui-tab-btn" data-drop="off">MATI</button>
                <button class="ui-tab-btn is-active" data-drop="on">HIDUP</button>
              </div>
            </div>
            <div class="ui-setting-row">
              <span>Health Bar di Atas Karakter</span>
              <div class="ui-tab-segmented" id="ui-set-hpbar-tabs">
                <button class="ui-tab-btn" data-hpbar="off">MATI</button>
                <button class="ui-tab-btn is-active" data-hpbar="auto">RINGKAS</button>
                <button class="ui-tab-btn" data-hpbar="all">SEMUA</button>
              </div>
            </div>
            <div class="ui-setting-row">
              <span>Angka HP &amp; Energi</span>
              <div class="ui-tab-segmented" id="ui-set-hpnum-tabs">
                <button class="ui-tab-btn" data-hpnum="off">MATI</button>
                <button class="ui-tab-btn is-active" data-hpnum="on">HIDUP</button>
              </div>
            </div>
            <div class="ui-setting-row">
              <span>Overlay Debug (F3)</span>
              <div class="ui-tab-segmented" id="ui-set-dbg-tabs">
                <button class="ui-tab-btn is-active" data-dbg="off">MATI</button>
                <button class="ui-tab-btn" data-dbg="on">HIDUP</button>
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
              <tr><td>Tangkap (Throw)</td><td><span class="ui-key-badge">G</span> / <span class="ui-key-badge">J+K</span></td><td>Tembus Blok</td></tr>
              <tr><td>Medkit (Heal)</td><td><span class="ui-key-badge">H</span></td><td>+30 HP +12 regen (3×/ronde)</td></tr>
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

      const bindTabs = (sel, attr, prop, mapVal) => {
        qa(sSettings, sel + ' .ui-tab-btn').forEach(btn => {
          const v = mapVal ? mapVal(btn.getAttribute(attr)) : btn.getAttribute(attr);
          btn.classList.toggle('is-active', self.settings[prop] === v);
          btn.onclick = () => {
            qa(sSettings, sel + ' .ui-tab-btn').forEach(b => b.classList.remove('is-active'));
            btn.classList.add('is-active');
            self.settings[prop] = v;
            self.saveSettings();
          };
        });
      };
      bindTabs('#ui-set-dmg-tabs', 'data-dmg', 'dmgNumbers');
      bindTabs('#ui-set-heal-tabs', 'data-heal', 'healMode');
      bindTabs('#ui-set-drop-tabs', 'data-drop', 'healDrops', v => v === 'on');
      bindTabs('#ui-set-hpbar-tabs', 'data-hpbar', 'hpBarMode');
      bindTabs('#ui-set-hpnum-tabs', 'data-hpnum', 'hpNumbers', v => v === 'on');
      bindTabs('#ui-set-dbg-tabs', 'data-dbg', 'debugOverlay', v => v === 'on');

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
          <button class="ui-btn is-icon ui-back-btn"><i class="ico ico-prev" aria-hidden="true"></i>KEMBALI</button>
          <h1 class="ui-screen-title">KREDIT & PENGEMBANGAN</h1>
          <span class="ui-screen-badge">INFO</span>
        </div>

        <div class="ui-credits-box">
          <h2 style="font-family:'RoadRage'; font-size:32px; color:var(--focus); letter-spacing:2px; margin:0; transform:skew(var(--skew));">FIGHTER 2D</h2>
          <p>Game pertarungan 2D retro arcade murni dikembangkan dengan teknologi <b>HTML5 Canvas 2D</b> dan sintesis audio prosedural <b>Web Audio API</b> tanpa dependensi eksternal.</p>
          <p><b>Daftar Karakter:</b> KARAKTER 1, PATRICK, CEO SAWIT, HASHIM MA'JUJ, RAJA MADURA, YANG BRO RASAKAN.</p>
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
       Hero Canvas Carousel (Main Menu AAA Showcase)
       ----------------------------------------------------------------- */
    startHeroCarousel() {
      this.stopHeroCarousel();
      const sMain = document.getElementById('screen-main');
      const cv = document.getElementById('ui-hero-canvas');
      if (!sMain || !cv || !global.G || !global.G.chars) return;
      const ctx = cv.getContext('2d');
      const charIds = Object.keys(global.G.chars);
      if (!charIds.length) return;

      const wrap = cv.parentElement;
      const infoEl = document.getElementById('mm-info');
      const indEl = document.getElementById('ui-hero-indicators');
      const wipeEl = document.getElementById('mm-swap-wipe');
      const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const silCache = new Map();
      let cw = 800, chPx = 600, dpr = 1, vw = 1280, vh = 720;

      const measureCanvas = () => {
        vw = window.innerWidth || 1280;
        vh = window.innerHeight || 720;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        cw = (wrap && wrap.clientWidth) || vw;
        chPx = (wrap && wrap.clientHeight) || vh;
        if (cw < 10) cw = vw;
        if (chPx < 10) chPx = vh;
        cv.width = Math.round(cw * dpr);
        cv.height = Math.round(chPx * dpr);
      };

      measureCanvas();
      let ro = null;
      if (typeof ResizeObserver !== 'undefined' && wrap) {
        ro = new ResizeObserver(measureCanvas);
        ro.observe(wrap);
      }
      window.addEventListener('resize', measureCanvas);

      let cIdx = 0;
      let tickCount = 0;
      let flashFrames = 6;
      let lastSwap = performance.now();
      let lastFrameT = performance.now();
      let indPaused = false;
      let swapping = false;
      let swapTimer1 = null, swapTimer2 = null, swapTimer3 = null;

      // Build clickable character indicators
      if (indEl) {
        indEl.innerHTML = '';
        charIds.forEach((id, i) => {
          const b = document.createElement('button');
          b.className = 'mm-ind-bar' + (i === 0 ? ' is-active' : '');
          b.setAttribute('role', 'tab');
          b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
          b.setAttribute('aria-label', (global.SHORT && global.SHORT[id]) || id);
          b.onclick = () => {
            if (i !== cIdx) swapTo(i);
          };
          indEl.appendChild(b);
        });
      }

      const onIndEnter = () => { indPaused = true; };
      const onIndLeave = () => { indPaused = false; lastSwap = performance.now(); };
      if (indEl) {
        indEl.addEventListener('pointerenter', onIndEnter);
        indEl.addEventListener('pointerleave', onIndLeave);
      }

      const updateIndicators = (activeIdx) => {
        if (!indEl) return;
        const bars = indEl.children;
        for (let i = 0; i < bars.length; i++) {
          const isAct = i === activeIdx;
          bars[i].classList.toggle('is-active', isAct);
          bars[i].setAttribute('aria-selected', isAct ? 'true' : 'false');
        }
      };

      const updateHeroMeta = (id) => {
        const meta = global.getCharMeta ? global.getCharMeta(id) : { tier: 'B', tagline: 'Karakter Tangguh' };
        const name = (global.SHORT && global.SHORT[id]) || id.toUpperCase();
        const nameEl = document.getElementById('ui-hero-name');
        const tagEl = document.getElementById('ui-hero-tagline');
        const tierEl = document.getElementById('ui-hero-tier');
        const auraEl = document.getElementById('ui-hero-aura');

        if (nameEl) nameEl.textContent = name;
        if (tagEl) tagEl.textContent = meta.tagline || '';
        if (tierEl) tierEl.textContent = 'TIER ' + (meta.tier || 'B');
        if (auraEl) auraEl.style.display = 'none';
      };

      const swapTo = (nextIdx) => {
        if (swapping) return;
        swapping = true;
        lastSwap = performance.now();

        if (reducedMotion) {
          cIdx = nextIdx % charIds.length;
          updateIndicators(cIdx);
          updateHeroMeta(charIds[cIdx]);
          flashFrames = 0;
          swapping = false;
          return;
        }

        cv.classList.add('mm-hero-out');
        if (infoEl) infoEl.classList.add('mm-fade');

        swapTimer1 = setTimeout(() => {
          if (wipeEl) wipeEl.classList.add('is-active');
          cIdx = nextIdx % charIds.length;
          tickCount = 0;
          flashFrames = 6;
          updateIndicators(cIdx);
          updateHeroMeta(charIds[cIdx]);

          cv.classList.remove('mm-hero-out');
          cv.classList.add('mm-hero-in');
          if (infoEl) infoEl.classList.remove('mm-fade');

          swapTimer2 = setTimeout(() => {
            if (wipeEl) wipeEl.classList.remove('is-active');
          }, 120);

          swapTimer3 = setTimeout(() => {
            cv.classList.remove('mm-hero-in');
            swapping = false;
          }, 240);
        }, 180);
      };

      updateIndicators(cIdx);
      updateHeroMeta(charIds[cIdx]);

      // Pointer parallax (desktop >= 1100px with fine pointer only)
      let pTargetX = 0, pTargetY = 0, pCurX = 0, pCurY = 0;
      let parallaxReq = null;
      const canParallax = !reducedMotion && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer:fine)').matches;
      const onPointerMove = (e) => {
        if (!canParallax || vw < 1100) return;
        pTargetX = ((e.clientX / vw) - 0.5) * 2;
        pTargetY = ((e.clientY / vh) - 0.5) * 2;
      };
      if (canParallax) {
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        const pLoop = () => {
          if (!this.cur || this.cur.id !== 'main') return;
          parallaxReq = requestAnimationFrame(pLoop);
          if (vw < 1100) {
            if (pCurX !== 0 || pCurY !== 0) {
              pCurX = 0; pCurY = 0;
              sMain.style.setProperty('--px', '0px');
              sMain.style.setProperty('--py', '0px');
            }
            return;
          }
          pCurX += (pTargetX * 6 - pCurX) * 0.12;
          pCurY += (pTargetY * 6 - pCurY) * 0.12;
          sMain.style.setProperty('--px', pCurX.toFixed(2) + 'px');
          sMain.style.setProperty('--py', pCurY.toFixed(2) + 'px');
        };
        parallaxReq = requestAnimationFrame(pLoop);
      }

      const loop = (now) => {
        if (!this.cur || this.cur.id !== 'main') return;
        this.heroAnimReq = requestAnimationFrame(loop);
        if (typeof document !== 'undefined' && document.hidden) return;

        // Throttle to 30 FPS
        if (now - lastFrameT < 32) return;
        lastFrameT = now;

        // Auto swap every 6s unless pointer is over indicators
        if (!indPaused && !swapping && now - lastSwap > 6000 && charIds.length > 1) {
          swapTo((cIdx + 1) % charIds.length);
        }

        const charId = charIds[cIdx];
        const ch = global.G.chars[charId];
        if (!ch || !ch.atlas || !ch.img) return;

        // Compute responsive sprite target size & position
        let targetH, cx, baseY;
        if (vw >= 600 && vh > vw) {
          // Tablet portrait
          targetH = vh * 0.36;
          cx = cw * 0.62;
          baseY = chPx * 0.42;
        } else if (vw < 600 && vh > vw) {
          // Mobile portrait
          targetH = vh * 0.34;
          cx = cw * 0.50;
          baseY = chPx * 0.39;
        } else if (vh <= 480) {
          // Mobile landscape
          targetH = vh * 0.62;
          cx = cw * 0.72;
          baseY = chPx * 0.86;
        } else if (vw >= 760 && vw < 1100) {
          // Tablet landscape
          targetH = vh * 0.66;
          cx = cw * 0.68;
          baseY = chPx * 0.88;
        } else {
          // Desktop
          targetH = vh * 0.72;
          cx = cw * 0.64;
          baseY = chPx * 0.88;
        }

        // Use atlas fps (idle animation runs at 2 ticks per 30fps frame -> 60fps equivalent)
        const fid = this.animFrameId(ch, ['idle'], tickCount * 2);
        const idle0 = this.animFrameId(ch, ['idle'], 0) || fid;
        const fdRef = (idle0 && ch.atlas.frames[idle0]) || (fid && ch.atlas.frames[fid]);
        const fd = fid && ch.atlas.frames[fid];
        if (!fd || !fdRef) return;

        const fh = fdRef.h || 100;
        const scale = Math.max(0.5, Math.min(7, Math.round((targetH / fh) * 4) / 4));

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, chPx);
        ctx.imageSmoothingEnabled = false;

        this.drawSplash(ctx, ch, charId, fid, {
          cx,
          baseY,
          scale,
          flash: flashFrames > 0 && !reducedMotion,
          cache: silCache
        });
        if (flashFrames > 0 && !reducedMotion) flashFrames--;

        tickCount++;
      };
      this.heroAnimReq = requestAnimationFrame(loop);

      this._heroCleanup = () => {
        if (this.heroAnimReq) { cancelAnimationFrame(this.heroAnimReq); this.heroAnimReq = null; }
        if (parallaxReq) { cancelAnimationFrame(parallaxReq); parallaxReq = null; }
        if (ro) { ro.disconnect(); ro = null; }
        window.removeEventListener('resize', measureCanvas);
        if (canParallax) window.removeEventListener('pointermove', onPointerMove);
        if (indEl) {
          indEl.removeEventListener('pointerenter', onIndEnter);
          indEl.removeEventListener('pointerleave', onIndLeave);
        }
        if (swapTimer1) clearTimeout(swapTimer1);
        if (swapTimer2) clearTimeout(swapTimer2);
        if (swapTimer3) clearTimeout(swapTimer3);
        silCache.clear();
        cv.classList.remove('mm-hero-out', 'mm-hero-in');
        if (wipeEl) wipeEl.classList.remove('is-active');
        if (infoEl) infoEl.classList.remove('mm-fade');
        sMain.style.removeProperty('--px');
        sMain.style.removeProperty('--py');
      };
    },

    stopHeroCarousel() {
      if (this._heroCleanup) {
        this._heroCleanup();
        this._heroCleanup = null;
      }
      if (this.heroAnimReq) {
        cancelAnimationFrame(this.heroAnimReq);
        this.heroAnimReq = null;
      }
    },

    /* -----------------------------------------------------------------
       Character Select Logic, Runtime Portraits & Shared Splash
       ----------------------------------------------------------------- */
    renderCharGrid(container, onSelect, onHover) {
      const grid = container.querySelector('#ui-cs-grid');
      if (!grid || !global.G || !global.G.chars) return;
      grid.innerHTML = '';

      const canHover = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
      const charIds = Object.keys(global.G.chars);
      charIds.forEach(id => {
        const meta = global.getCharMeta ? global.getCharMeta(id) : { tier: 'B' };
        const shortName = (global.SHORT && global.SHORT[id]) || id.toUpperCase();
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'cs-tile';
        tile.setAttribute('data-char', id);
        tile.setAttribute('role', 'option');
        tile.setAttribute('aria-label', `${shortName}, Tier ${meta.tier || 'B'}`);
        if (id === this.session.p1) tile.classList.add('is-p1');
        if (id === this.session.cpu) tile.classList.add('is-cpu');

        const thumb = document.createElement('canvas');
        thumb.className = 'cs-thumb-canvas';
        thumb.width = 84;
        thumb.height = 84;
        this.renderPortraitToCanvas(thumb, id);

        const box = document.createElement('div');
        box.className = 'cs-tile-box';
        box.appendChild(thumb);
        box.insertAdjacentHTML('beforeend',
          `<span class="cs-mark cs-mark-p1" aria-hidden="true">P1</span>` +
          `<span class="cs-mark cs-mark-cpu" aria-hidden="true">CPU</span>`
        );

        const nameSpan = document.createElement('span');
        nameSpan.className = 'cs-tile-name';
        nameSpan.textContent = shortName;

        tile.appendChild(box);
        tile.appendChild(nameSpan);

        if (canHover && typeof onHover === 'function') {
          tile.addEventListener('pointerenter', () => onHover(id));
        }
        tile.onclick = () => {
          if (typeof onSelect === 'function') onSelect(id);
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

    getSplashSilhouette(cache, ch, charId, fid, color) {
      const key = charId + ':' + fid + ':' + color;
      if (cache && cache.has(key)) return cache.get(key);
      const fd = ch && ch.atlas && ch.atlas.frames && ch.atlas.frames[fid];
      if (!fd || !ch.img) return null;
      const hs = ch.atlas.hs || 1;
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.round(fd.w * hs));
      off.height = Math.max(1, Math.round(fd.h * hs));
      const octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;
      octx.drawImage(ch.img, fd.x * hs, fd.y * hs, fd.w * hs, fd.h * hs, 0, 0, off.width, off.height);
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = color;
      octx.fillRect(0, 0, off.width, off.height);
      if (cache) cache.set(key, off);
      return off;
    },

    // Helper splash bersama Main Menu & Pilih Karakter: bayangan hitam keras + rim light kuning + sprite asli (atau hit-flash putih)
    drawSplash(ctx, ch, charId, frameId, opts) {
      const fd = ch && ch.atlas && ch.atlas.frames && ch.atlas.frames[frameId];
      if (!fd || !ch.img) return false;
      const cx = opts.cx, baseY = opts.baseY, scale = opts.scale, cache = opts.cache;
      const pv = fd.pivot || [fd.w / 2, fd.h];
      const drawSil = (sil, dx, dy) => {
        if (!sil) return;
        ctx.drawImage(sil, 0, 0, sil.width, sil.height, dx - pv[0] * scale, dy - pv[1] * scale, fd.w * scale, fd.h * scale);
      };

      if (opts.flash) {
        drawSil(this.getSplashSilhouette(cache, ch, charId, frameId, '#FFFFFF'), cx, baseY);
        return true;
      }

      // Hard drop shadow (-10px, +8px) * scale at 60% opacity
      const bSil = this.getSplashSilhouette(cache, ch, charId, frameId, '#050505');
      if (bSil) {
        ctx.save();
        ctx.globalAlpha = 0.6;
        drawSil(bSil, cx - 10 * scale, baseY + 8 * scale);
        ctx.restore();
      }

      // Hard yellow rim light (+4px, -4px) * scale
      const ySil = this.getSplashSilhouette(cache, ch, charId, frameId, '#FFD54A');
      drawSil(ySil, cx + 4 * scale, baseY - 4 * scale);

      return this.drawSpriteFrame(ctx, ch, frameId, cx, baseY, scale);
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

    // Biaya energi jurus: ikon petir + angka + bar 10 pip (1 pip = 10 energi dari total 100), bukan teks "NN ENERGI"
    renderCost(el, cost) {
      if (!el) return;
      const max = (global.MAXEN || 100);
      const pips = Math.max(1, Math.min(10, Math.round((cost / max) * 10)));
      if (!el.querySelector('.cs-cost-pips')) {
        el.innerHTML =
          '<svg class="cs-cost-bolt" viewBox="0 0 12 16" aria-hidden="true"><path d="M7.4 0 0.6 9.2h4.3L3.9 16l7.5-9.6H7L7.4 0z"/></svg>' +
          '<b class="cs-cost-num"></b>' +
          '<span class="cs-cost-pips" aria-hidden="true">' + '<i></i>'.repeat(10) + '</span>';
      }
      el.querySelector('.cs-cost-num').textContent = cost;
      const dots = el.querySelectorAll('.cs-cost-pips i');
      for (let i = 0; i < dots.length; i++) dots[i].classList.toggle('is-on', i < pips);
      el.setAttribute('aria-label', 'Butuh ' + cost + ' energi');
      el.title = 'Butuh ' + cost + ' energi';
    },

    renderSegBar(el, norm) {
      if (!el) return;
      const filled = Math.max(1, Math.min(10, Math.round((norm || 0) * 10)));
      if (!el.children || el.children.length !== 10) {
        el.innerHTML = '';
        for (let i = 0; i < 10; i++) {
          const seg = document.createElement('span');
          seg.className = 'fx-seg';
          seg.style.transitionDelay = (i * 25) + 'ms';
          el.appendChild(seg);
        }
      }
      for (let i = 0; i < 10; i++) {
        el.children[i].classList.toggle('is-filled', i < filled);
      }
    },

    updateCharDetail(container, charId, animate) {
      if (!global.G || !global.G.chars || !global.G.chars[charId]) return;
      const ch = global.G.chars[charId];
      const meta = global.getCharMeta ? global.getCharMeta(charId, ch.def) : { tier: 'B', tagline: '', desc: '' };
      const stats = global.getCharStats ? global.getCharStats(ch.def) : { atkNorm: 0.5, spdNorm: 0.5, defNorm: 0.5 };
      const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const applyInfo = () => {
        const nameEl = q(container, '#ui-cs-name');
        if (nameEl) nameEl.textContent = (global.SHORT && global.SHORT[charId]) || charId.toUpperCase();
        const tierEl = q(container, '#ui-cs-tier');
        if (tierEl) tierEl.textContent = 'TIER ' + (meta.tier || 'B');
        const tagEl = q(container, '#ui-cs-tagline');
        if (tagEl) tagEl.textContent = meta.tagline || 'KARAKTER TANGGUH';
        const descEl = q(container, '#ui-cs-desc');
        if (descEl) descEl.textContent = meta.desc || '';

        this.renderSegBar(q(container, '#ui-stat-atk'), stats.atkNorm);
        this.renderSegBar(q(container, '#ui-stat-spd'), stats.spdNorm);
        this.renderSegBar(q(container, '#ui-stat-def'), stats.defNorm);

        const skill = meta.skill || { name: 'Skill Khusus', text: 'Jurus khusus karakter.', cost: 20 };
        const ult = meta.ult || { name: 'Ultimate', text: 'Jurus pamungkas karakter.', cost: 50 };
        const mName = q(container, '#ui-move-name');
        const mText = q(container, '#ui-move-text');
        const mCost = q(container, '#ui-move-cost');
        if (mName) mName.textContent = skill.name || 'Skill';
        if (mText) mText.textContent = skill.text || '';
        this.renderCost(mCost, skill.cost || 20);

        const uName = q(container, '#ui-ult-name');
        const uText = q(container, '#ui-ult-text');
        const uCost = q(container, '#ui-ult-cost');
        if (uName) uName.textContent = ult.name || 'Ultimate';
        if (uText) uText.textContent = ult.text || '';
        this.renderCost(uCost, ult.cost || (global.ULTC || 50));
      };

      const p1Lbl = q(container, '#ui-p1-label');
      const cpuLbl = q(container, '#ui-cpu-label');
      if (p1Lbl) p1Lbl.textContent = (global.SHORT && global.SHORT[this.session.p1]) || this.session.p1;
      if (cpuLbl) cpuLbl.textContent = (global.SHORT && global.SHORT[this.session.cpu]) || this.session.cpu;

      const inner = q(container, '#cs-info-inner');
      if (this._csInfoTimer) { clearTimeout(this._csInfoTimer); this._csInfoTimer = null; }
      // Panel info (tier, statistik, jurus) HARUS selalu terlihat lagi: class fade dicopot di semua jalur
      // (termasuk saat timer fade lama dibatalkan oleh pemanggilan tanpa animasi, atau applyInfo error)
      const reveal = () => { if (inner) inner.classList.remove('cs-fading'); };
      if (animate && inner && !reducedMotion) {
        inner.classList.add('cs-fading');
        this._csInfoTimer = setTimeout(() => {
          this._csInfoTimer = null;
          try { applyInfo(); } finally { reveal(); }
        }, 80);
      } else {
        try { applyInfo(); } finally { reveal(); }
      }

      this.startCharPreview(charId, animate);
    },

    startCharPreview(charId, animate) {
      const cv = document.getElementById('ui-cs-preview-canvas');
      if (!cv || !global.G || !global.G.chars || !global.G.chars[charId]) return;
      const wipeEl = document.getElementById('cs-swap-wipe');
      const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Reuse running preview loop when swapping characters for smooth transition
      if (this._csPreviewCtrl && this._csPreviewCtrl.cv === cv) {
        this._csPreviewCtrl.swapTo(charId, animate && !reducedMotion);
        return;
      }

      this.stopCharPreview();
      const ctx = cv.getContext('2d');
      const wrap = cv.parentElement;
      const silCache = new Map();
      let cw = 600, chPx = 500, dpr = 1, vw = 1280, vh = 720;

      const measure = () => {
        vw = window.innerWidth || 1280;
        vh = window.innerHeight || 720;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        cw = (wrap && wrap.clientWidth) || (vw * 0.56);
        chPx = (wrap && wrap.clientHeight) || (vh * 0.72);
        if (cw < 10) cw = vw * 0.56;
        if (chPx < 10) chPx = vh * 0.72;
        cv.width = Math.round(cw * dpr);
        cv.height = Math.round(chPx * dpr);
      };
      measure();
      let ro = null;
      if (typeof ResizeObserver !== 'undefined' && wrap) {
        ro = new ResizeObserver(measure);
        ro.observe(wrap);
      }
      window.addEventListener('resize', measure);

      let activeCharId = charId;
      let tickCount = 0;
      let flashFrames = 6;
      let lastT = performance.now();
      let t1 = null, t2 = null, t3 = null;

      const swapTo = (nextId, doAnim) => {
        if (t1) clearTimeout(t1);
        if (t2) clearTimeout(t2);
        if (t3) clearTimeout(t3);
        if (!doAnim) {
          activeCharId = nextId;
          tickCount = 0;
          flashFrames = reducedMotion ? 0 : 6;
          return;
        }
        cv.classList.add('cs-hero-out');
        t1 = setTimeout(() => {
          if (wipeEl) wipeEl.classList.add('is-active');
          activeCharId = nextId;
          tickCount = 0;
          flashFrames = 6;
          cv.classList.remove('cs-hero-out');
          cv.classList.add('cs-hero-in');
          t2 = setTimeout(() => {
            if (wipeEl) wipeEl.classList.remove('is-active');
          }, 100);
          t3 = setTimeout(() => {
            cv.classList.remove('cs-hero-in');
          }, 220);
        }, 160);
      };

      const loop = (now) => {
        if (!this.cur || this.cur.id !== 'character') return;
        this.previewAnimReq = requestAnimationFrame(loop);
        if (typeof document !== 'undefined' && document.hidden) return;
        if (now - lastT < 32) return;
        lastT = now;

        const ch = global.G.chars[activeCharId];
        if (!ch || !ch.atlas || !ch.img) return;

        let targetH, cx, baseY;
        if (vh > vw) {
          // Portrait
          targetH = vh * 0.30;
          cx = cw * 0.50;
          baseY = chPx * 0.92;
        } else if (vh <= 480) {
          // Mobile landscape
          targetH = vh * 0.56;
          cx = cw * 0.52;
          baseY = chPx * 0.94;
        } else {
          // Desktop & Tablet landscape
          targetH = vh * 0.62;
          cx = cw * 0.52;
          baseY = chPx * 0.94;
        }

        const fid = this.animFrameId(ch, ['idle'], tickCount * 2);
        const idle0 = this.animFrameId(ch, ['idle'], 0) || fid;
        const fdRef = (idle0 && ch.atlas.frames[idle0]) || (fid && ch.atlas.frames[fid]);
        if (!fid || !fdRef) return;

        const fh = fdRef.h || 100;
        const scale = Math.max(0.5, Math.min(7, Math.round((targetH / fh) * 4) / 4));

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, chPx);
        ctx.imageSmoothingEnabled = false;

        this.drawSplash(ctx, ch, activeCharId, fid, {
          cx,
          baseY,
          scale,
          flash: flashFrames > 0 && !reducedMotion,
          cache: silCache
        });
        if (flashFrames > 0 && !reducedMotion) flashFrames--;

        tickCount++;
      };
      this.previewAnimReq = requestAnimationFrame(loop);

      this._csPreviewCtrl = {
        cv,
        swapTo,
        cleanup: () => {
          if (this.previewAnimReq) { cancelAnimationFrame(this.previewAnimReq); this.previewAnimReq = null; }
          if (ro) { ro.disconnect(); ro = null; }
          window.removeEventListener('resize', measure);
          if (t1) clearTimeout(t1);
          if (t2) clearTimeout(t2);
          if (t3) clearTimeout(t3);
          silCache.clear();
          cv.classList.remove('cs-hero-out', 'cs-hero-in');
          if (wipeEl) wipeEl.classList.remove('is-active');
        }
      };
    },

    stopCharPreview() {
      if (this._csInfoTimer) {
        clearTimeout(this._csInfoTimer);
        this._csInfoTimer = null;
      }
      if (this._csPreviewCtrl) {
        this._csPreviewCtrl.cleanup();
        this._csPreviewCtrl = null;
      }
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

      // Jumlah musuh/tim hanya berlaku di mode "1 VS BANYAK". Mode lain (single, versus, latihan) selalu duel 1v1,
      // walau session.n / session.t masih tersimpan dari pengaturan mode Banyak sebelumnya.
      const isMany = s.mode === 'many';
      const enemyN = isMany ? Math.max(1, Math.min(10, s.n | 0 || 1)) : 1;
      const teamT = isMany ? Math.max(1, Math.min(10, s.t | 0 || 1)) : 1;
      if (global.G && typeof global.G.begin === 'function') {
        // Latihan = tanpa batas waktu (opsi noTimer default aktif); mode lain selalu pakai timer ronde
        const noTimer = s.mode === 'training' && !(s.trainingOpts && s.trainingOpts.noTimer === false);
        global.G.begin(s.p1, s.cpu, s.level, enemyN, teamT, { noTimer });
      }
      this.renderPortraitToCanvas(document.getElementById('ui-hud-p1-avatar'), s.p1);
      this.renderPortraitToCanvas(document.getElementById('ui-hud-p2-avatar'), s.cpu);
      this.go('battle');
    },

    fitHudName(el) {
      const key = el.textContent + '|' + (el.parentElement ? el.parentElement.clientWidth : 0) + '|' + window.innerWidth;
      if (el._fitKey === key) return;
      el._fitKey = key;
      el.style.fontSize = '';
      let fs = parseFloat(getComputedStyle(el).fontSize) || 14;
      while (el.scrollWidth > el.clientWidth + 0.5 && fs > 7) { fs -= 0.5; el.style.fontSize = fs + 'px'; }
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
      const p1Rec = document.getElementById('ui-hud-p1-rec');
      const p1En = document.getElementById('ui-hud-p1-en');
      const p1Name = document.getElementById('ui-hud-p1-name');

      if (p1Live) {
        p1Live.style.width = p1HpPct + '%';
        p1Live.className = 'ui-hud-hp-live' + (p1HpPct <= 25 ? ' is-low' : (p1HpPct <= 50 ? ' is-mid' : ''));
      }
      if (p1Ghost) p1Ghost.style.width = p1GhostPct + '%';
      if (p1Rec) {
        const p1RecPct = (global.COMBAT && global.COMBAT.heal && global.COMBAT.heal.mode !== 'off' && p1.recHp > 0.5)
          ? Math.min(100, Math.max(0, (p1.hp + p1.recHp) / global.MAXHP) * 100) : 0;
        p1Rec.style.width = p1RecPct + '%';
      }
      const updEnergy = (f, barEl, stEl, gmRow, gmBar) => {
        if (barEl) {
          barEl.style.width = Math.max(0, (f.en / global.MAXEN) * 100) + '%';
          barEl.className = 'ui-hud-en-live ' + (f.en >= global.ULTC ? 'is-ult' : (f.en >= 20 ? 'is-skill' : 'is-low'));
        }
        if (stEl) {
          const stTxt = f.en >= global.ULTC ? 'ULT SIAP!' : (f.en >= 20 ? 'SKILL SIAP' : String(Math.floor(f.en)));
          if (stEl.textContent !== stTxt) stEl.textContent = stTxt;
          stEl.className = 'ui-hud-en-st ' + (f.en >= global.ULTC ? 'is-ult' : (f.en >= 20 ? 'is-skill' : 'is-low'));
        }
        if (gmRow && gmBar) {
          const showGm = f.gm < 99 || f.state === 'block';
          gmRow.style.display = showGm ? 'flex' : 'none';
          if (showGm) gmBar.style.width = Math.max(0, Math.min(100, f.gm)) + '%';
        }
      };
      const showNum = !(global.COMBAT && global.COMBAT.hpBar && global.COMBAT.hpBar.number === false);
      const p1HpNum = document.getElementById('ui-hud-p1-hpnum');
      const p1EnNum = document.getElementById('ui-hud-p1-ennum');
      const p1Med = document.getElementById('ui-hud-p1-medkit');
      if (p1HpNum) {
        p1HpNum.style.display = showNum ? '' : 'none';
        if (showNum) {
          const n = p1.hp <= 0 ? 0 : Math.max(1, Math.ceil(p1.hpNumShow || p1.hp));
          p1HpNum.textContent = `${n} / ${global.MAXHP}`;
        }
      }
      updEnergy(p1, p1En, p1EnNum, document.getElementById('ui-hud-p1-gmrow'), document.getElementById('ui-hud-p1-gm'));
      if (p1Med) {
        const fullHeal = global.COMBAT && global.COMBAT.heal && global.COMBAT.heal.mode === 'full';
        p1Med.style.display = fullHeal ? '' : 'none';
        if (fullHeal) {
          const rem = Math.max(0, p1.medkitCharges || 0);
          const maxC = (global.COMBAT.heal.medkit && global.COMBAT.heal.medkit.charges) || 3;
          const pipsEl = document.getElementById('ui-hud-p1-medpips');
          const stEl = document.getElementById('ui-hud-p1-medst');
          const keyEl = document.getElementById('ui-hud-p1-medkey');
          if (pipsEl) {
            const dots = pipsEl.children;
            for (let i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i < rem);
          }
          if (keyEl) {
            const isTouch = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer:coarse)').matches;
            keyEl.style.display = isTouch ? 'none' : '';
          }
          const rdy = global.HealSys && global.HealSys.canChannel(p1);
          let stText = 'SIAP', stCls = 'is-ready';
          if (p1.state === 'heal') { stText = 'MENGOBATI…'; stCls = 'is-cast'; }
          else if (rem <= 0) { stText = 'HABIS'; stCls = 'is-empty'; }
          else if (p1.healCd > 0) { stText = `COOLDOWN ${Math.ceil(p1.healCd / 60)}d`; stCls = 'is-cd'; }
          else if (p1.hp >= global.MAXHP * ((global.COMBAT.heal.medkit && global.COMBAT.heal.medkit.maxHpToUse) || 0.9)) { stText = 'HP PENUH'; stCls = 'is-full'; }
          if (stEl && stEl.textContent !== stText) stEl.textContent = stText;
          p1Med.className = 'ui-hud-medkit ' + stCls + (rdy && p1.hp < 40 ? ' is-low' : '');
        }
      }
      if (p1Name) { p1Name.textContent = p1.label || 'P1'; this.fitHudName(p1Name); }

      // CPU HP & Energy
      if (p2) {
        const p2HpPct = Math.max(0, p2.hp / global.MAXHP) * 100;
        const p2GhostPct = Math.max(0, p2.hpShow / global.MAXHP) * 100;
        const p2EnPct = Math.max(0, p2.en / global.MAXEN) * 100;

        const p2Live = document.getElementById('ui-hud-p2-live');
        const p2Ghost = document.getElementById('ui-hud-p2-ghost');
        const p2Rec = document.getElementById('ui-hud-p2-rec');
        const p2En = document.getElementById('ui-hud-p2-en');
        const p2Name = document.getElementById('ui-hud-p2-name');
        const p2HpNum = document.getElementById('ui-hud-p2-hpnum');
        const p2EnNum = document.getElementById('ui-hud-p2-ennum');
        if (p2HpNum) {
          p2HpNum.style.display = showNum ? '' : 'none';
          if (showNum) {
            const n2 = p2.hp <= 0 ? 0 : Math.max(1, Math.ceil(p2.hpNumShow || p2.hp));
            p2HpNum.textContent = `${n2} / ${global.MAXHP}`;
          }
        }

        if (p2Live) {
          p2Live.style.width = p2HpPct + '%';
          p2Live.className = 'ui-hud-hp-live' + (p2HpPct <= 25 ? ' is-low' : (p2HpPct <= 50 ? ' is-mid' : ''));
        }
        if (p2Ghost) p2Ghost.style.width = p2GhostPct + '%';
        if (p2Rec) {
          const p2RecPct = (global.COMBAT && global.COMBAT.heal && global.COMBAT.heal.mode !== 'off' && p2.recHp > 0.5)
            ? Math.min(100, Math.max(0, (p2.hp + p2.recHp) / global.MAXHP) * 100) : 0;
          p2Rec.style.width = p2RecPct + '%';
        }
        updEnergy(p2, p2En, p2EnNum, document.getElementById('ui-hud-p2-gmrow'), document.getElementById('ui-hud-p2-gm'));
        if (p2Name) { p2Name.textContent = p2.label || 'CPU'; this.fitHudName(p2Name); }
      }

      // Timer
      const timerEl = document.getElementById('ui-hud-timer');
      if (timerEl) {
        if (g.noTimer) {
          // Waktu tak terbatas: tampilkan ikon infinity (SVG), bukan angka
          if (timerEl.dataset.inf !== '1') {
            timerEl.dataset.inf = '1';
            timerEl.classList.add('is-infinite');
            timerEl.setAttribute('aria-label', 'Waktu tak terbatas');
            timerEl.innerHTML = '<svg class="ui-hud-inf" viewBox="0 0 48 24" aria-hidden="true"><path d="M24 12C20 6 16 4 12 4a8 8 0 0 0 0 16c4 0 8-2 12-8s8-8 12-8a8 8 0 0 1 0 16c-4 0-8-2-12-8z"/></svg>';
          }
          timerEl.classList.remove('is-danger');
        } else {
          if (timerEl.dataset.inf === '1') {
            timerEl.dataset.inf = '';
            timerEl.classList.remove('is-infinite');
            timerEl.removeAttribute('aria-label');
          }
          const sec = Math.ceil(g.timer / 60);
          timerEl.textContent = sec;
          if (sec <= 10) timerEl.classList.add('is-danger');
          else timerEl.classList.remove('is-danger');
        }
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
