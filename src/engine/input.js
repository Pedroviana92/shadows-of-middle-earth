// Unified Keyboard+Mouse & Gamepad (PS5 DualSense / DualShock / Xbox) Input Manager
// Provides seamless live switching, analog twin-stick control, 2D modal navigation & DualSense haptics.

export const CONTROL_SCHEMES = {
  keyboard: {
    mode: 'keyboard',
    isController: false,
    badge: '⌨ Keyboard & Mouse',
    move: 'WASD',
    aim: 'Mouse',
    attack: 'LMB / J',
    attackShort: 'LMB',
    charge: 'Hold LMB',
    special: 'RMB / K',
    specialShort: 'RMB',
    cast: 'Q',
    dash: 'SPACE',
    dashShort: 'SPC',
    interact: 'E',
    ring: 'R',
    pause: 'ESC',
    back: 'ESC',
    confirm: 'Click',
  },
  ps5: {
    mode: 'ps5',
    isController: true,
    badge: '🎮 PS5 DualSense',
    move: 'L-Stick',
    aim: 'R-Stick',
    attack: '□ / R2',
    attackShort: '□/R2',
    charge: 'Hold □ / R2',
    special: '△',
    specialShort: '△',
    cast: '○',
    dash: '✕ / L2',
    dashShort: '✕/L2',
    interact: 'R1',
    ring: 'L1',
    pause: 'OPTIONS',
    back: '○',
    confirm: '✕',
  },
  xbox: {
    mode: 'xbox',
    isController: true,
    badge: '🎮 Gamepad',
    move: 'L-Stick',
    aim: 'R-Stick',
    attack: 'X / RT',
    attackShort: 'X/RT',
    charge: 'Hold X / RT',
    special: 'Y',
    specialShort: 'Y',
    cast: 'B',
    dash: 'A / LT',
    dashShort: 'A/LT',
    interact: 'RB',
    ring: 'LB',
    pause: 'MENU',
    back: 'B',
    confirm: 'A',
  },
};

export function detectControllerType(id = '') {
  const s = String(id).toLowerCase();
  if (s.includes('xbox') || s.includes('xinput') || s.includes('045e')) {
    return 'xbox';
  }
  if (
    s.includes('dualsense') ||
    s.includes('dualshock') ||
    s.includes('playstation') ||
    s.includes('ps5') ||
    s.includes('ps4') ||
    s.includes('sony') ||
    s.includes('054c') ||
    s.includes('wireless controller')
  ) {
    return 'ps5';
  }
  return 'xbox';
}

export function getControlScheme(mode = 'keyboard') {
  return CONTROL_SCHEMES[mode] || CONTROL_SCHEMES.keyboard;
}

export class InputManager {
  constructor({ onModeChange, onToast } = {}) {
    this.activeMode = 'keyboard';
    this.connectedGamepadType = null;
    this.connectedGamepadName = '';
    this.activeGamepadIndex = null;
    this.onModeChange = onModeChange || (() => {});
    this.onToast = onToast || (() => {});

    this.lastMouseX = null;
    this.lastMouseY = null;

    // Edge-detection for standard gamepad buttons
    this.prevButtons = {
      attack: false,
      special: false,
      cast: false,
      dash: false,
      interact: false,
      ring: false,
      pause: false,
      confirm: false,
      back: false,
      l1: false,
      r1: false,
    };

    // Modal navigation repeat timers
    this.navDir = null;
    this.navCooldown = 0;
    this.focusedEl = null;

    this.state = {
      moveX: 0,
      moveY: 0,
      aimX: 0,
      aimY: 0,
      aimActive: false,
      attackHeld: false,
    };

    this.bindConnectionEvents();
  }

  getScheme() {
    return getControlScheme(this.activeMode);
  }

  setMode(nextMode, silent = false) {
    const valid = CONTROL_SCHEMES[nextMode] ? nextMode : 'keyboard';
    if (this.activeMode === valid) return;
    this.activeMode = valid;
    if (valid === 'keyboard') {
      this.clearModalFocus();
    }
    this.onModeChange(this.getScheme(), silent);
  }

  notifyKeyboardActivity() {
    if (this.activeMode !== 'keyboard') {
      this.setMode('keyboard', true);
    }
  }

  notifyMouseActivity(sx, sy, isClick = false) {
    if (isClick) {
      this.lastMouseX = sx;
      this.lastMouseY = sy;
      if (this.activeMode !== 'keyboard') this.setMode('keyboard', true);
      return;
    }
    if (this.lastMouseX === null || this.lastMouseY === null) {
      this.lastMouseX = sx;
      this.lastMouseY = sy;
      return;
    }
    const moved = Math.hypot(sx - this.lastMouseX, sy - this.lastMouseY);
    if (moved > 14) {
      this.lastMouseX = sx;
      this.lastMouseY = sy;
      if (this.activeMode !== 'keyboard') this.setMode('keyboard', true);
    }
  }

  bindConnectionEvents() {
    if (typeof window === 'undefined' || !window.addEventListener) return;

    window.addEventListener('gamepadconnected', (e) => {
      const gp = e.gamepad;
      if (!gp) return;
      const type = detectControllerType(gp.id);
      this.connectedGamepadType = type;
      this.connectedGamepadName = gp.id || (type === 'ps5' ? 'PS5 DualSense' : 'Gamepad');
      this.activeGamepadIndex = gp.index;
      this.setMode(type, false);
      const label = type === 'ps5' ? 'PS5 DualSense' : 'Gamepad';
      this.onToast(`🎮 ${label} connected! Prompts switched automatically.`);
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      if (e.gamepad && e.gamepad.index === this.activeGamepadIndex) {
        this.activeGamepadIndex = null;
      }
      const remaining = this.getActiveGamepad();
      if (!remaining) {
        this.connectedGamepadType = null;
        this.connectedGamepadName = '';
        this.state.moveX = 0;
        this.state.moveY = 0;
        this.state.aimX = 0;
        this.state.aimY = 0;
        this.state.aimActive = false;
        this.state.attackHeld = false;
        if (this.activeMode !== 'keyboard') {
          this.setMode('keyboard', false);
          this.onToast('⌨ Controller disconnected — switched to Keyboard & Mouse.');
        }
      }
    });
  }

  getActiveGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }
    const pads = navigator.getGamepads() || [];
    if (this.activeGamepadIndex !== null && pads[this.activeGamepadIndex] && pads[this.activeGamepadIndex].connected) {
      return pads[this.activeGamepadIndex];
    }
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        this.activeGamepadIndex = pads[i].index;
        this.connectedGamepadType = detectControllerType(pads[i].id);
        this.connectedGamepadName = pads[i].id || '';
        return pads[i];
      }
    }
    return null;
  }

  isButtonPressed(gp, idx, threshold = 0.35) {
    const b = gp && gp.buttons && gp.buttons[idx];
    if (!b) return false;
    return Boolean(b.pressed || (typeof b.value === 'number' && b.value > threshold));
  }

  vibrate(durationMs = 70, weakMagnitude = 0.25, strongMagnitude = 0.45) {
    if (!this.getScheme().isController) return;
    const gp = this.getActiveGamepad();
    if (!gp) return;
    const weak = Math.max(0, Math.min(1, weakMagnitude));
    const strong = Math.max(0, Math.min(1, strongMagnitude));
    try {
      // Chrome / Edge / Safari 17+ dual-rumble actuator
      if (gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
        gp.vibrationActuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs,
          weakMagnitude: weak,
          strongMagnitude: strong,
        });
      } else if (gp.hapticActuators && gp.hapticActuators[0] && typeof gp.hapticActuators[0].pulse === 'function') {
        // Mozilla Firefox legacy hapticActuators API
        gp.hapticActuators[0].pulse(Math.max(weak, strong), durationMs);
      }
    } catch {
      // Ignore browsers/devices without haptic support
    }
  }

  // Decode Firefox/Linux raw HID DualSense/DualShock HAT-switch D-Pad axis (axes[9])
  decodeHatDpad(hatVal) {
    if (typeof hatVal !== 'number' || Math.abs(hatVal) > 1.05) {
      return { up: false, down: false, left: false, right: false };
    }
    // Standard USB HID 8-way hat mapped to [-1.0 .. +1.0]:
    // -1.0 = N, -0.71 = NE, -0.43 = E, -0.14 = SE, +0.14 = S, +0.43 = SW, +0.71 = W, +1.0 = NW
    const up = hatVal <= -0.65 || hatVal >= 0.92;
    const right = hatVal >= -0.8 && hatVal <= -0.05;
    const down = hatVal >= -0.22 && hatVal <= 0.5;
    const left = hatVal >= 0.35 && hatVal <= 1.05;
    return { up, down, left, right };
  }

  // Called once per frame from main loop
  poll(dt, { combat, ui, mode, modalOpen, onTogglePause, onCloseModal }) {
    const gp = this.getActiveGamepad();
    if (!gp) {
      this.state.moveX = 0;
      this.state.moveY = 0;
      this.state.aimX = 0;
      this.state.aimY = 0;
      this.state.aimActive = false;
      if (this.state.attackHeld) {
        this.state.attackHeld = false;
        if (combat) combat.releaseAttackHold();
      }
      return;
    }

    const padType = detectControllerType(gp.id);
    const isRawFirefoxPS = padType === 'ps5' && gp.mapping !== 'standard';
    this.connectedGamepadType = padType;
    this.connectedGamepadName = gp.id || '';

    // Read Left Stick (move) + D-Pad fallback (supports both W3C standard & Firefox raw HID HAT switch!)
    let lx = gp.axes[0] || 0;
    let ly = gp.axes[1] || 0;
    const lMag = Math.hypot(lx, ly);
    if (lMag < 0.18) {
      lx = 0;
      ly = 0;
    } else {
      const scaled = Math.min(1, (lMag - 0.18) / (1 - 0.18));
      lx = (lx / lMag) * scaled;
      ly = (ly / lMag) * scaled;
    }

    let dpadUp = this.isButtonPressed(gp, 12);
    let dpadDown = this.isButtonPressed(gp, 13);
    let dpadLeft = this.isButtonPressed(gp, 14);
    let dpadRight = this.isButtonPressed(gp, 15);
    if (isRawFirefoxPS && gp.axes && gp.axes.length >= 10 && !dpadUp && !dpadDown && !dpadLeft && !dpadRight) {
      const hat = this.decodeHatDpad(gp.axes[9]);
      dpadUp = hat.up;
      dpadDown = hat.down;
      dpadLeft = hat.left;
      dpadRight = hat.right;
    }

    if (!modalOpen && lx === 0 && ly === 0 && (dpadUp || dpadDown || dpadLeft || dpadRight)) {
      lx = (dpadRight ? 1 : 0) - (dpadLeft ? 1 : 0);
      ly = (dpadDown ? 1 : 0) - (dpadUp ? 1 : 0);
      const dm = Math.hypot(lx, ly);
      if (dm > 0) {
        lx /= dm;
        ly /= dm;
      }
    }

    // Read Right Stick (twin-stick aiming)
    // On Firefox raw HID DualSense (macOS/Linux), Right Stick Y is often on axes[5] while axes[3]/[4] are L2/R2 triggers!
    let rx = gp.axes[2] || 0;
    let ry = isRawFirefoxPS && gp.axes.length >= 6 ? gp.axes[5] || 0 : gp.axes[3] || 0;
    const rMag = Math.hypot(rx, ry);
    const aimActive = rMag >= 0.24;
    if (!aimActive) {
      rx = 0;
      ry = 0;
    } else {
      rx /= rMag;
      ry /= rMag;
    }

    // W3C Standard mapping (Chrome, Edge, Safari, Windows Firefox) vs Firefox macOS/Linux Raw HID DualSense mapping!
    // Standard: 0=Cross(✕), 1=Circle(○), 2=Square(□), 3=Triangle(△), 4=L1, 5=R1, 6=L2, 7=R2, 9=Options
    // Raw PS5:  0=Square(□), 1=Cross(✕), 2=Circle(○), 3=Triangle(△), 4=L1, 5=R1, 6=L2, 7=R2, 9=Options
    const cross = this.isButtonPressed(gp, isRawFirefoxPS ? 1 : 0);
    const circle = this.isButtonPressed(gp, isRawFirefoxPS ? 2 : 1);
    const square = this.isButtonPressed(gp, isRawFirefoxPS ? 0 : 2);
    const triangle = this.isButtonPressed(gp, 3);
    const l1 = this.isButtonPressed(gp, 4);
    const r1 = this.isButtonPressed(gp, 5);
    const l2AxisPressed = isRawFirefoxPS && gp.axes.length >= 5 && typeof gp.axes[3] === 'number' && gp.axes[3] > -0.25 && gp.axes[3] !== 0;
    const r2AxisPressed = isRawFirefoxPS && gp.axes.length >= 5 && typeof gp.axes[4] === 'number' && gp.axes[4] > -0.25 && gp.axes[4] !== 0;
    const l2 = this.isButtonPressed(gp, 6, 0.35) || l2AxisPressed;
    const r2 = this.isButtonPressed(gp, 7, 0.35) || r2AxisPressed;
    const options = this.isButtonPressed(gp, 9);

    const attackBtn = square || r2;
    const dashBtn = cross || l2;
    const specialBtn = triangle;
    const castBtn = circle;
    const interactBtn = r1;
    const ringBtn = l1;
    const pauseBtn = options;

    // Detect any controller input to switch active scheme immediately
    const anyInput =
      lMag > 0.28 ||
      rMag > 0.28 ||
      cross ||
      circle ||
      square ||
      triangle ||
      l1 ||
      r1 ||
      l2 ||
      r2 ||
      options ||
      dpadUp ||
      dpadDown ||
      dpadLeft ||
      dpadRight;

    if (anyInput && this.activeMode !== padType) {
      this.setMode(padType, true);
    }

    // Pause / Options toggle (always active)
    if (pauseBtn && !this.prevButtons.pause) {
      if (onTogglePause) onTogglePause();
    }

    // ---------------- MODAL NAVIGATION MODE ----------------
    if (modalOpen) {
      this.state.moveX = 0;
      this.state.moveY = 0;
      this.state.aimX = 0;
      this.state.aimY = 0;
      this.state.aimActive = false;
      if (this.state.attackHeld) {
        this.state.attackHeld = false;
        if (combat) combat.releaseAttackHold();
      }

      if (this.getScheme().isController) {
        this.ensureModalFocus(ui);

        // Determine directional intent from D-Pad or Left Stick
        let dir = null;
        if (dpadUp || ly < -0.55) dir = 'up';
        else if (dpadDown || ly > 0.55) dir = 'down';
        else if (dpadLeft || lx < -0.55) dir = 'left';
        else if (dpadRight || lx > 0.55) dir = 'right';

        if (dir) {
          if (dir !== this.navDir) {
            this.moveModalFocus(ui, dir);
            this.navDir = dir;
            this.navCooldown = 0.26;
          } else {
            this.navCooldown -= dt;
            if (this.navCooldown <= 0) {
              this.moveModalFocus(ui, dir);
              this.navCooldown = 0.13;
            }
          }
        } else {
          this.navDir = null;
          this.navCooldown = 0;
        }

        // Cross (✕ / A) clicks the focused button/card
        if (cross && !this.prevButtons.confirm) {
          this.activateModalFocus(ui);
        }

        // Circle (○ / B) closes closeable modals
        if (circle && !this.prevButtons.back) {
          if (onCloseModal) onCloseModal();
        }
      }

      this.syncPrevButtons({
        attack: attackBtn,
        special: specialBtn,
        cast: castBtn,
        dash: dashBtn,
        interact: interactBtn,
        ring: ringBtn,
        pause: pauseBtn,
        confirm: cross,
        back: circle,
        l1,
        r1,
      });
      return;
    }

    // ---------------- LIVE COMBAT / RIVENDELL HUB MODE ----------------
    this.clearModalFocus();
    this.state.moveX = lx;
    this.state.moveY = ly;
    this.state.aimX = rx;
    this.state.aimY = ry;
    this.state.aimActive = aimActive;
    this.state.attackHeld = attackBtn;

    if (combat && !combat.paused) {
      if (attackBtn && !this.prevButtons.attack) {
        combat.beginAttackHold();
      } else if (!attackBtn && this.prevButtons.attack) {
        combat.releaseAttackHold();
      }

      if (specialBtn && !this.prevButtons.special) {
        combat.trySpecial();
      }

      if (castBtn && !this.prevButtons.cast) {
        combat.tryCast();
      }

      if (dashBtn && !this.prevButtons.dash) {
        combat.tryDash();
      }

      if (interactBtn && !this.prevButtons.interact) {
        combat.tryInteract();
      }

      if (ringBtn && !this.prevButtons.ring) {
        combat.toggleOneRing();
      }
    }

    this.syncPrevButtons({
      attack: attackBtn,
      special: specialBtn,
      cast: castBtn,
      dash: dashBtn,
      interact: interactBtn,
      ring: ringBtn,
      pause: pauseBtn,
      confirm: cross,
      back: circle,
      l1,
      r1,
    });
  }

  syncPrevButtons(next) {
    Object.assign(this.prevButtons, next);
  }

  // ---------------- 2D SPATIAL MODAL FOCUS NAVIGATION ----------------

  getFocusableButtons(ui) {
    if (!ui) return [];
    const modalVisible =
      ui.modalOverlay && ui.modalOverlay.classList && !ui.modalOverlay.classList.contains('hidden');
    const container =
      modalVisible
        ? ui.modalBox
        : ui.titleScreen && ui.titleScreen.classList && !ui.titleScreen.classList.contains('hidden')
        ? ui.titlePanel || ui.titleScreen
        : ui.modalBox;
    if (!container || typeof container.querySelectorAll !== 'function') return [];
    const list = Array.from(container.querySelectorAll('button:not([disabled])'));
    return list.filter((el) => {
      if (el.classList && el.classList.contains('hidden')) return false;
      if (typeof el.getBoundingClientRect === 'function') {
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return false;
      }
      return true;
    });
  }

  clearModalFocus() {
    if (this.focusedEl && this.focusedEl.classList) {
      this.focusedEl.classList.remove('gp-focus');
    }
    this.focusedEl = null;
  }

  setModalFocus(el) {
    this.clearModalFocus();
    if (!el) return;
    this.focusedEl = el;
    if (el.classList) el.classList.add('gp-focus');
    if (typeof el.scrollIntoView === 'function') {
      try {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } catch {
        el.scrollIntoView(false);
      }
    }
  }

  ensureModalFocus(ui) {
    const buttons = this.getFocusableButtons(ui);
    if (buttons.length === 0) {
      this.clearModalFocus();
      return;
    }
    if (!this.focusedEl || !buttons.includes(this.focusedEl)) {
      // Prefer primary choice cards or resume CTA on open
      const preferred =
        buttons.find((b) => b.classList && (b.classList.contains('choice-card') || b.id === 'pause-resume' || b.id === 'summary-hub')) ||
        buttons[0];
      this.setModalFocus(preferred);
    }
  }

  moveModalFocus(ui, dir) {
    const buttons = this.getFocusableButtons(ui);
    if (buttons.length === 0) return;
    this.ensureModalFocus(ui);
    const cur = this.focusedEl;
    if (!cur || buttons.length === 1) return;

    const hasRects = typeof cur.getBoundingClientRect === 'function' && cur.getBoundingClientRect().width > 0;
    if (!hasRects) {
      // Headless / fallback linear navigation
      const idx = buttons.indexOf(cur);
      const step = dir === 'right' || dir === 'down' ? 1 : -1;
      const nextIdx = (idx + step + buttons.length) % buttons.length;
      this.setModalFocus(buttons[nextIdx]);
      return;
    }

    const cr = cur.getBoundingClientRect();
    const cx = cr.left + cr.width * 0.5;
    const cy = cr.top + cr.height * 0.5;

    let best = null;
    let bestScore = Infinity;

    for (const b of buttons) {
      if (b === cur) continue;
      const r = b.getBoundingClientRect();
      const bx = r.left + r.width * 0.5;
      const by = r.top + r.height * 0.5;
      const dx = bx - cx;
      const dy = by - cy;

      if (dir === 'left' && dx >= -6) continue;
      if (dir === 'right' && dx <= 6) continue;
      if (dir === 'up' && dy >= -6) continue;
      if (dir === 'down' && dy <= 6) continue;

      const primary = dir === 'left' || dir === 'right' ? Math.abs(dx) : Math.abs(dy);
      const secondary = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
      const score = primary + secondary * 2.2;
      if (score < bestScore) {
        bestScore = score;
        best = b;
      }
    }

    if (best) {
      this.setModalFocus(best);
    } else {
      // Wrap around smoothly if at edge
      const idx = buttons.indexOf(cur);
      const step = dir === 'right' || dir === 'down' ? 1 : -1;
      this.setModalFocus(buttons[(idx + step + buttons.length) % buttons.length]);
    }
  }

  activateModalFocus(ui) {
    this.ensureModalFocus(ui);
    if (this.focusedEl && typeof this.focusedEl.click === 'function') {
      this.focusedEl.click();
    }
  }
}
