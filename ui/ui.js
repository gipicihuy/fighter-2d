/* ===================================================================
   FIGHTER 2D — UI CORE & SCREEN MANAGER
   ui/ui.js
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
      infiniteHp: false,
      infiniteEn: false,
      noTimer: true,
      dummyBehavior: 'idle'
    }
  };

  const UI = {
    active: false,
    paused: false,
    domHud: true,
    locked: false,
    cur: null,
    stack: [],
    screens: {},
    settings: Object.assign({}, DEFAULT_SETTINGS),
    session: Object.assign({}, DEFAULT_SESSION),
    stats: null,

    /* -----------------------------------------------------------------
       Inisialisasi & Storage
       ----------------------------------------------------------------- */
    init() {
      this.loadSettings();
      this.loadSession();
      this.createDOM();
      this.bindGlobalKeys();
      this.applySettingsToEngine();
      this.active = true;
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
      // H6 Audio Bus Gains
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

      // H8 Graphics settings
      if (this.settings.graphics === 'high') {
        global.SCAP = 3;
      } else if (this.settings.graphics === 'medium') {
        global.SCAP = 2;
      } else if (this.settings.graphics === 'low') {
        global.SCAP = 1;
        this.domHud = false;
      } else {
        this.domHud = true;
      }

      if (typeof global.resize === 'function') {
        global.resize();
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

      // Register basic placeholder screens
      const screenIds = [
        'loading', 'press-start', 'main', 'mode', 'character',
        'stage', 'versus', 'battle', 'result', 'settings', 'credits'
      ];

      screenIds.forEach(id => {
        let el = document.getElementById('screen-' + id);
        if (!el) {
          el = document.createElement('div');
          el.id = 'screen-' + id;
          el.className = 'ui-screen';
          el.innerHTML = `<div class="ui-bg-lines"></div>
            <div class="ui-nav-bar">
              <button class="ui-btn is-icon ui-back-btn" aria-label="Kembali">◀ KEMBALI</button>
              <h1 class="ui-screen-title">${id.toUpperCase()}</h1>
              <span class="ui-screen-badge">FASE 1</span>
            </div>
            <div style="margin: auto; text-align: center; z-index: 2;">
              <p style="color: var(--tx-dim);">Layar [${id}] - Fondasi Siap</p>
            </div>`;
          root.appendChild(el);
        }

        const backBtn = el.querySelector('.ui-back-btn');
        if (backBtn) {
          backBtn.onclick = () => this.back();
        }

        this.screens[id] = {
          id,
          el,
          enter(params) { el.classList.add('is-active'); },
          exit() { el.classList.remove('is-active'); }
        };
      });

      // Pause modal overlay
      let pauseModal = document.getElementById('ui-pause-modal');
      if (!pauseModal) {
        pauseModal = document.createElement('div');
        pauseModal.id = 'ui-pause-modal';
        pauseModal.className = 'ui-modal';
        pauseModal.innerHTML = `<div class="ui-modal-card">
          <h2 class="ui-screen-title" style="font-size: 32px; text-align: center;">JEDA PERTANDINGAN</h2>
          <button class="ui-btn is-primary" id="ui-btn-resume">LANJUTKAN</button>
          <button class="ui-btn" id="ui-btn-restart">ULANGI RONDE</button>
          <button class="ui-btn" id="ui-btn-pause-settings">PENGATURAN</button>
          <button class="ui-btn" id="ui-btn-pause-menu">KEMBALI KE MENU</button>
        </div>`;
        root.appendChild(pauseModal);

        const bResume = pauseModal.querySelector('#ui-btn-resume');
        const bRestart = pauseModal.querySelector('#ui-btn-restart');
        const bPauseSettings = pauseModal.querySelector('#ui-btn-pause-settings');
        const bPauseMenu = pauseModal.querySelector('#ui-btn-pause-menu');

        if (bResume) bResume.onclick = () => this.resume();
        if (bRestart) bRestart.onclick = () => this.restartMatch();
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

      if (this.settings.graphics === 'low' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // Simple fade fallback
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
        }, 200);
      }, 180);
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
       Pause, Resume & Flow Hooks (H1, H2, H3)
       ----------------------------------------------------------------- */
    pause() {
      if (this.paused || !global.G || global.G.phase === 'menu' || global.G.phase === 'end') return;
      this.paused = true;
      this.playSfx('cancel');

      if (global.SND && global.SND.ctx && global.SND.ctx.state === 'running') {
        global.SND.ctx.suspend().catch(() => {});
      }

      // Clear input buffers so buttons don't get stuck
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

      // Clear input buffers
      if (global.codes) global.codes.clear();
      if (global.buf) for (const k in global.buf) global.buf[k] = 0;

      this.paused = false;
      this.playSfx('confirm');
    },

    restartMatch() {
      this.resume();
      if (global.G && typeof global.G.begin === 'function') {
        const s = this.session;
        global.G.begin(s.p1, s.cpu, s.level, s.n, s.t);
      }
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
        this.go('main');
      });
    },

    onMatchEnd(winner) {
      // H3 Hook: called when round/match finishes
      if (!this.active) return false;
      this.go('result', { winner });
      return true;
    },

    confirm(title, msg, onOk) {
      const modal = document.getElementById('ui-confirm-modal');
      if (!modal) return;
      document.getElementById('ui-confirm-title').textContent = title;
      document.getElementById('ui-confirm-msg').textContent = msg;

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

      // Auto pause on tab blur / visibility hidden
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

