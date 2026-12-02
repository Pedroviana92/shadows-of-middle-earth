import { CHARACTERS, getCharacterById } from '../data/characters.js';
import { WEAPONS, WEAPON_GROUPS, getWeaponById, getWeaponAffinity } from '../data/weapons.js';
import { ENEMY_TYPES, MINIBOSS_TYPES, BOSS_DEFINITIONS } from '../data/enemies.js';
import { getHeroMirrorSkills } from '../data/mirror.js';
import { generateBoonChoices, applyBoonChoice, recomputeRunModifiers, EXCLUSIVE_GROUPS } from '../data/boons.js';
import { SHIRE_SHOP } from '../data/hobbits.js';
import {
  persistSave,
  getHeroSkillRank,
  setHeroSkillRank,
  listSaveSlots,
  deleteSlot,
  getActiveSlot,
} from '../engine/save.js';
import { sound } from '../engine/audio.js';
import { getControlScheme } from '../engine/input.js';
import { buildPortraitSVG } from './portraits.js';

export { buildPortraitSVG };

export function buildEmblemSVG(color, symbol) {
  return `<svg width="56" height="56" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <circle cx="32" cy="32" r="28" fill="#111420" stroke="${color}" stroke-width="3"/>
    <circle cx="32" cy="32" r="22" fill="none" stroke="${color}" stroke-opacity="0.4" stroke-width="1.5"/>
    <text x="32" y="40" text-anchor="middle" fill="${color}" font-size="26" font-family="Georgia, serif" font-weight="bold">${symbol}</text>
  </svg>`;
}

export class GameUI {
  constructor({
    save,
    onStartRun,
    onReturnHub,
    onResumeCombat,
    onSelectionChange,
    onOpenHubStationFromBtn,
    onOpenPrologue,
    onOpenControls,
    onRunInteractClick,
    onLoadSlot,
    onNewSlot,
    onOpenTitleScreen,
  }) {
    this.save = save;
    this.onStartRun = onStartRun;
    this.onReturnHub = onReturnHub;
    this.onResumeCombat = onResumeCombat;
    this.onSelectionChange = onSelectionChange;
    this.onOpenHubStationFromBtn = onOpenHubStationFromBtn;
    this.onOpenPrologue = onOpenPrologue;
    this.onOpenControls = onOpenControls;
    this.onRunInteractClick = onRunInteractClick;
    this.onLoadSlot = onLoadSlot;
    this.onNewSlot = onNewSlot;
    this.onOpenTitleScreen = onOpenTitleScreen;

    this.titleScreen = document.getElementById('title-screen');
    this.titlePanel = document.getElementById('title-panel');
    this.hubHud = document.getElementById('hub-hud');
    this.hud = document.getElementById('hud');
    this.modalOverlay = document.getElementById('modal-overlay');
    this.modalBox = document.getElementById('modal-box');
    this.bossIntro = document.getElementById('boss-intro');
    this.celebrationBanner = document.getElementById('celebration-banner');
    this.toastContainer = document.getElementById('toast-container');
    this.interactPrompt = document.getElementById('hub-interact-prompt');
    this.interactPromptKey = document.getElementById('hub-interact-key');
    this.interactPromptText = document.getElementById('hub-interact-text');
    this.runInteractPrompt = document.getElementById('run-interact-prompt');
    this.runInteractKey = document.getElementById('run-interact-key');
    this.runInteractText = document.getElementById('run-interact-text');
    this.onboardingCard = document.getElementById('hub-onboarding-card');
    this.activeWeaponGroup = 'all';
    this.previewHeroId = null;
    this.previewWeaponId = null;
    this.lastNearStationId = null;
    this.controlScheme = getControlScheme('keyboard');
    this.activeStationId = null;
    this.activePauseState = null;
    this.activeSpecialModal = null; // 'prologue' | 'controls' | null
    this.confirmDeleteSlot = null;

    this.bindEvents();
  }

  setSave(nextSave) {
    this.save = nextSave;
    this.previewHeroId = null;
    this.previewWeaponId = null;
  }

  ensureOnboarding() {
    if (!this.save.onboarding || typeof this.save.onboarding !== 'object') {
      const hasRuns = (this.save.stats && this.save.stats.runsAttempted > 0) || false;
      this.save.onboarding = {
        introSeen: false,
        pickedHero: hasRuns,
        pickedWeapon: hasRuns,
        completed: hasRuns,
        mirrorGuided: hasRuns && this.save.stats.runsAttempted > 1,
      };
    }
    if (this.save.onboarding.mirrorGuided === undefined) {
      this.save.onboarding.mirrorGuided = Boolean(this.save.stats && this.save.stats.runsAttempted > 1);
    }
    return this.save.onboarding;
  }

  formatKeycap(label) {
    const cls =
      this.controlScheme.mode === 'ps5'
        ? 'ps5-btn'
        : this.controlScheme.mode === 'xbox'
        ? 'xbox-btn'
        : '';
    return `<kbd class="keycap ${cls}">${label}</kbd>`;
  }

  buildControlsReferenceHTML() {
    const sc = this.controlScheme;
    const badgeCls = sc.mode === 'ps5' ? 'ps5' : sc.mode === 'xbox' ? 'xbox' : '';
    const switchHint = sc.isController
      ? 'Press any key or move your mouse to switch back to Keyboard & Mouse'
      : 'Connect a PS5 DualSense or press any controller button to switch automatically';
    return `
      <div class="controls-reference-box">
        <div class="controls-ref-header">
          <span>COMMANDS &amp; CONTROLS</span>
          <span class="input-mode-badge ${badgeCls}">${sc.badge}</span>
        </div>
        <div class="controls-ref-grid">
          <div class="controls-ref-item"><span>Move</span>${this.formatKeycap(sc.move)}</div>
          <div class="controls-ref-item"><span>Aim</span>${this.formatKeycap(sc.aim)}</div>
          <div class="controls-ref-item"><span>Attack</span>${this.formatKeycap(sc.attack)}</div>
          <div class="controls-ref-item"><span>Charged Strike</span>${this.formatKeycap(sc.charge)}</div>
          <div class="controls-ref-item"><span>Special</span>${this.formatKeycap(sc.special)}</div>
          <div class="controls-ref-item"><span>Cast</span>${this.formatKeycap(sc.cast)}</div>
          <div class="controls-ref-item"><span>Dash</span>${this.formatKeycap(sc.dash)}</div>
          <div class="controls-ref-item"><span>Interact</span>${this.formatKeycap(sc.interact)}</div>
          <div class="controls-ref-item"><span>One Ring</span>${this.formatKeycap(sc.ring)}</div>
          <div class="controls-ref-item"><span>Confirm / Back</span>${this.formatKeycap(`${sc.confirm} / ${sc.back}`)}</div>
        </div>
        <div style="margin-top:8px;font-size:11px;color:var(--muted);">${switchHint}</div>
      </div>
    `;
  }

  setControlScheme(scheme, state = null) {
    this.controlScheme = scheme || getControlScheme('keyboard');
    const sc = this.controlScheme;
    const badgeCls = sc.mode === 'ps5' ? 'ps5' : sc.mode === 'xbox' ? 'xbox' : '';
    const k = (lbl) => this.formatKeycap(lbl);

    // 1. Update Combat Top-Left Commands Bar with crisp keycap badges!
    const hudPill = document.getElementById('hud-controls-pill');
    if (hudPill) {
      const prevRing = document.getElementById('hud-ring-hint');
      const ringHidden = state && state.player
        ? !state.player.hasOneRing
        : prevRing
        ? prevRing.classList.contains('hidden')
        : true;
      hudPill.innerHTML = `
        <span class="input-mode-badge ${badgeCls}" id="hud-input-badge">${sc.badge}</span>
        <span class="cmd-chip">${k(sc.move)} Move</span>
        ${sc.isController ? `<span class="cmd-chip">${k(sc.aim)} Aim</span>` : ''}
        <span class="cmd-chip">${k(sc.attack)} Attack · <b>Hold</b> Charge</span>
        <span class="cmd-chip">${k(sc.special)} Special</span>
        <span class="cmd-chip">${k(sc.cast)} Cast</span>
        <span class="cmd-chip">${k(sc.dash)} Dash</span>
        <span class="cmd-chip">${k(sc.interact)} Interact</span>
        <span id="hud-ring-hint" class="cmd-chip ${ringHidden ? 'hidden ' : ''}ring-gold">${k(sc.ring)} One Ring</span>
      `;
    }

    // 2. Update Rivendell Hub Commands Bar
    const hubPill = document.getElementById('hub-controls-pill');
    if (hubPill) {
      hubPill.innerHTML = `
        <span class="input-mode-badge ${badgeCls}" id="hub-input-badge">${sc.badge}</span>
        <span class="cmd-chip">${k(sc.move)} Walk Courtyard</span>
        <span class="cmd-chip">${k(sc.attack)} Test / <b>Hold</b> Charge</span>
        <span class="cmd-chip">${k(sc.special)} Special</span>
        <span class="cmd-chip">${k(sc.cast)} Cast</span>
        <span class="cmd-chip">${k(sc.dash)} Dash</span>
        <span class="cmd-chip">${k(sc.interact)} Interact at Stations</span>
      `;
    }

    // 3. Update Bottom-Left Ability Slot Badges
    const slotKeys = [
      ['slot-attack', sc.attackShort],
      ['slot-special', sc.specialShort],
      ['slot-cast', sc.cast],
      ['slot-dash', sc.dashShort],
      ['slot-ring', sc.ring],
    ];
    for (const [id, label] of slotKeys) {
      const el = document.querySelector(`#${id} .key`);
      if (el) el.textContent = label;
    }

    // 4. Update Rivendell Hub & In-Run Bottom Interact Prompt Keys
    if (this.interactPromptKey) this.interactPromptKey.textContent = sc.interact;
    if (this.runInteractKey) this.runInteractKey.textContent = sc.interact;

    // 5. Live-refresh open Title Screen, Pause, Controls, Prologue, or Station modal so commands update immediately!
    if (this.titleScreen && !this.titleScreen.classList.contains('hidden')) {
      this.renderTitleScreen();
    }
    if (this.modalOverlay && !this.modalOverlay.classList.contains('hidden')) {
      if (this.activeSpecialModal === 'prologue') {
        this.openPrologueModal();
      } else if (this.activeSpecialModal === 'controls') {
        this.openControlsModal();
      } else if (this.activePauseState && document.getElementById('pause-resume')) {
        this.openPauseModal(this.activePauseState);
      } else if (this.activeStationId) {
        this.openHubStationModal(this.activeStationId);
      }
    }
  }

  bindEvents() {
    document.querySelectorAll('[data-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const stId = btn.dataset.station;
        if (this.onOpenHubStationFromBtn) this.onOpenHubStationFromBtn(stId);
      });
    });

    if (this.interactPrompt) {
      this.interactPrompt.addEventListener('click', () => {
        if (this.lastNearStationId && this.onOpenHubStationFromBtn) {
          this.onOpenHubStationFromBtn(this.lastNearStationId);
        }
      });
    }

    if (this.runInteractPrompt) {
      this.runInteractPrompt.addEventListener('click', () => {
        if (this.onRunInteractClick) this.onRunInteractClick();
      });
    }

    const hubSavesBtn = document.getElementById('btn-hub-saves');
    if (hubSavesBtn) {
      hubSavesBtn.addEventListener('click', () => {
        if (this.onOpenTitleScreen) this.onOpenTitleScreen();
      });
    }

    const hubStoryBtn = document.getElementById('btn-hub-story');
    if (hubStoryBtn) {
      hubStoryBtn.addEventListener('click', () => {
        if (this.onOpenPrologue) this.onOpenPrologue();
      });
    }

    const hubControlsBtn = document.getElementById('btn-hub-controls');
    const hudControlsBtn = document.getElementById('btn-controls-hud');
    if (hubControlsBtn) {
      hubControlsBtn.addEventListener('click', () => {
        if (this.onOpenControls) this.onOpenControls();
      });
    }
    if (hudControlsBtn) {
      hudControlsBtn.addEventListener('click', () => {
        if (this.onOpenControls) this.onOpenControls();
      });
    }

    const toggleMute = () => {
      const muted = sound.toggleMute();
      const hubBtn = document.getElementById('hub-mute-btn');
      const runBtn = document.getElementById('btn-mute');
      if (hubBtn) hubBtn.textContent = muted ? '🔇' : '🔊';
      if (runBtn) runBtn.textContent = muted ? '🔇' : '🔊';
    };
    const hubMute = document.getElementById('hub-mute-btn');
    const runMute = document.getElementById('btn-mute');
    if (hubMute) hubMute.addEventListener('click', toggleMute);
    if (runMute) runMute.addEventListener('click', toggleMute);
  }

  // ---------------- TITLE SCREEN (NEW GAME / LOAD GAME SAVE SLOTS) ----------------

  formatSlotTime(ts) {
    if (!ts) return 'New Chronicle';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'Played just now';
    if (diffSec < 3600) return `Played ${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `Played ${Math.floor(diffSec / 3600)}h ago`;
    try {
      return `Played ${new Date(ts).toLocaleDateString()}`;
    } catch {
      return 'Saved Chronicle';
    }
  }

  showTitleScreen() {
    this.confirmDeleteSlot = null;
    if (this.hud) this.hud.classList.add('hidden');
    if (this.hubHud) this.hubHud.classList.add('hidden');
    this.closeModal();
    this.hideCelebration();
    if (this.titleScreen) {
      this.titleScreen.classList.remove('hidden');
      this.renderTitleScreen();
    }
  }

  hideTitleScreen() {
    this.confirmDeleteSlot = null;
    if (this.titleScreen) this.titleScreen.classList.add('hidden');
  }

  renderTitleScreen() {
    if (!this.titlePanel) return;
    const slots = listSaveSlots();
    const activeSlotId = getActiveSlot();
    const roman = { 1: 'I', 2: 'II', 3: 'III' };
    const sc = this.controlScheme;
    const badgeCls = sc.mode === 'ps5' ? 'ps5' : sc.mode === 'xbox' ? 'xbox' : '';
    const existingSlots = slots.filter((s) => !s.empty);
    const hasAnySave = existingSlots.length > 0;
    const continueSlot =
      existingSlots.find((s) => s.slotId === activeSlotId) || existingSlots[0] || null;
    const firstEmptySlot = slots.find((s) => s.empty) || null;

    const cardsHtml = slots
      .map((entry) => {
        const num = entry.slotId;
        const label = `CHRONICLE ${roman[num] || num}`;
        const isActive = !entry.empty && num === activeSlotId;
        if (entry.empty) {
          return `
            <div class="save-slot-card empty">
              <div>
                <div class="slot-head">
                  <span>${label}</span>
                  <span class="slot-status-pill empty-pill">EMPTY SLOT</span>
                </div>
                <div class="slot-empty-body">
                  <div class="slot-empty-icon">💍</div>
                  <b>Fresh First-Time Adventure</b><br/>
                  Begin in Rivendell with the Story Prologue, Aragorn, Legolas &amp; Gimli, and guided weapon setup.
                </div>
              </div>
              <div class="slot-actions">
                <button class="primary-cta" data-new-slot="${num}">✦ NEW GAME</button>
              </div>
            </div>
          `;
        }

        const sum = entry.summary;
        const hero = getCharacterById(sum.heroId);
        const weapon = getWeaponById(sum.weaponId);
        const isConfirming = this.confirmDeleteSlot === num;

        return `
          <div class="save-slot-card ${isActive ? 'active-slot' : ''}">
            <div>
              <div class="slot-head">
                <span>${label}</span>
                <span class="slot-status-pill">${isActive ? 'LAST PLAYED' : 'SAVED'}</span>
              </div>
              <div class="slot-hero-row">
                ${buildPortraitSVG(hero)}
                <div>
                  <div class="slot-hero-name">${hero.name}</div>
                  <div class="slot-meta-sub">${weapon.icon} ${weapon.shortName} · ${this.formatSlotTime(sum.lastPlayed)}</div>
                </div>
              </div>
              <div class="slot-stats-grid">
                <div class="slot-stat"><span>Mithril</span><b>◆ ${sum.mithril}</b></div>
                <div class="slot-stat"><span>Bosses</span><b>${sum.bossesDefeated} / 4</b></div>
                <div class="slot-stat"><span>Heroes</span><b>${sum.heroesCount} / 7</b></div>
                <div class="slot-stat"><span>Weapons</span><b>${sum.weaponsCount} / ${WEAPONS.length}</b></div>
              </div>
            </div>
            <div class="slot-actions">
              <button class="primary-cta" data-load-slot="${num}">▶ LOAD GAME</button>
              <button class="danger-btn ${isConfirming ? 'confirming' : ''}" data-delete-slot="${num}">
                ${isConfirming ? 'Confirm?' : '↺ Delete'}
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    this.titlePanel.innerHTML = `
      <div class="title-hero-head">
        <div class="title-eyebrow">THE THIRD AGE OF MIDDLE-EARTH • ACTION ROGUELIKE</div>
        <h1 class="title-main">SHADOWS OF MIDDLE-EARTH</h1>
        <p class="title-tagline">
          ${
            hasAnySave
              ? 'Load an existing Chronicle to continue your quest, or choose an empty slot to begin a brand-new journey from Rivendell.'
              : 'Choose a Chronicle below to begin your quest from Rivendell and halt the return of Sauron.'
          }
        </p>
        <div class="title-top-actions">
          ${
            continueSlot
              ? `<button id="title-quick-continue" class="primary-cta" style="padding:10px 22px;">▶ CONTINUE (CHRONICLE ${roman[continueSlot.slotId]})</button>`
              : ''
          }
          ${
            firstEmptySlot
              ? `<button id="title-quick-new" class="ghost-btn">✦ START NEW GAME (CHRONICLE ${roman[firstEmptySlot.slotId]})</button>`
              : ''
          }
          <button id="title-controls-btn" class="ghost-btn">? Controls</button>
          <span class="input-mode-badge ${badgeCls}">${sc.badge}</span>
        </div>
      </div>

      <div class="save-slots-grid">${cardsHtml}</div>

      <div class="title-footer-note">
        <span>💾 Progress saves automatically in your browser (3 independent Chronicles).</span>
        <span>${sc.isController ? `Navigate with D-Pad / L-Stick · Confirm with ${sc.confirm}` : 'Keyboard + Mouse or PS5 DualSense / Xbox Controller supported'}</span>
      </div>
    `;

    const quickContinue = this.titlePanel.querySelector('#title-quick-continue');
    if (quickContinue && continueSlot) {
      quickContinue.addEventListener('click', () => {
        if (this.onLoadSlot) this.onLoadSlot(continueSlot.slotId);
      });
    }
    const quickNew = this.titlePanel.querySelector('#title-quick-new');
    if (quickNew && firstEmptySlot) {
      quickNew.addEventListener('click', () => {
        if (this.onNewSlot) this.onNewSlot(firstEmptySlot.slotId);
      });
    }
    const ctrlBtn = this.titlePanel.querySelector('#title-controls-btn');
    if (ctrlBtn) {
      ctrlBtn.addEventListener('click', () => {
        if (this.onOpenControls) this.onOpenControls();
      });
    }

    this.titlePanel.querySelectorAll('[data-load-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slotId = Number(btn.dataset.loadSlot);
        if (this.onLoadSlot) this.onLoadSlot(slotId);
      });
    });

    this.titlePanel.querySelectorAll('[data-new-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slotId = Number(btn.dataset.newSlot);
        if (this.onNewSlot) this.onNewSlot(slotId);
      });
    });

    this.titlePanel.querySelectorAll('[data-delete-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slotId = Number(btn.dataset.deleteSlot);
        if (this.confirmDeleteSlot !== slotId) {
          this.confirmDeleteSlot = slotId;
          this.renderTitleScreen();
          return;
        }
        deleteSlot(slotId);
        this.confirmDeleteSlot = null;
        sound.playTone({ freq: 260, endFreq: 160, duration: 0.14, gain: 0.08 });
        this.showToast(`Chronicle ${roman[slotId] || slotId} cleared — ready for a fresh New Game!`);
        this.renderTitleScreen();
      });
    });
  }

  // ---------------- RIVENDELL COURTYARD HUB HUD ----------------

  showHubHUD(state) {
    this.hideTitleScreen();
    this.hud.classList.add('hidden');
    this.modalOverlay.classList.add('hidden');
    this.hideCelebration();
    this.hubHud.classList.remove('hidden');
    // Ensure selected hero & weapon are always valid unlocked choices!
    if (!this.save.unlockedHeroes.includes(this.save.selectedHeroId)) {
      this.save.selectedHeroId = this.save.unlockedHeroes[0] || 'aragorn';
    }
    if (!this.save.unlockedWeapons.includes(this.save.selectedWeaponId)) {
      this.save.selectedWeaponId = this.save.unlockedWeapons[0] || 'sword';
    }
    this.previewHeroId = null;
    this.previewWeaponId = null;
    this.refreshHubHUD(state);
  }

  refreshHubHUD(state) {
    const mithrilEl = document.getElementById('hub-mithril');
    if (mithrilEl) mithrilEl.textContent = this.save.mithril;

    const savesBtn = document.getElementById('btn-hub-saves');
    if (savesBtn) {
      const roman = { 1: 'I', 2: 'II', 3: 'III' };
      const sNum = this.save.slotId || getActiveSlot();
      savesBtn.textContent = `💾 Slot ${roman[sNum] || sNum}`;
    }

    const hero = getCharacterById(this.save.selectedHeroId);
    const weapon = getWeaponById(this.save.selectedWeaponId);
    const aff = getWeaponAffinity(hero, weapon.id);

    const portraitEl = document.getElementById('hub-portrait');
    if (portraitEl) portraitEl.innerHTML = buildPortraitSVG(hero);

    const heroLbl = document.getElementById('hub-hero-label');
    if (heroLbl) heroLbl.textContent = `${hero.name} • ${weapon.shortName}`;

    const subLbl = document.getElementById('hub-weapon-sub');
    if (subLbl) {
      subLbl.style.color = aff.color;
      subLbl.textContent = aff.label;
    }

    const statsRow = document.getElementById('hub-stats-row');
    if (statsRow) {
      const hp = state && state.player ? state.player.maxHp : hero.stats.maxHp;
      const dmg = Math.round(weapon.stats.attackDamage * aff.dmgMult);
      const crit = Math.round((hero.stats.critChance + weapon.stats.critChance) * 100);
      const defs = state && state.player ? state.player.deathDefiances : 0;
      const ringTag = this.save.oneRingUnlocked && this.save.equipOneRing ? ' • 💍 Ring' : '';
      statsRow.innerHTML = `<span>HP <b>${hp}</b></span><span>DMG <b>${dmg}</b></span><span>CRIT <b>${crit}%</b></span>${
        defs > 0 ? `<span><b>${'🔥'.repeat(defs)}</b></span>` : ''
      }${ringTag ? `<span style="color:#fde047;"><b>${ringTag}</b></span>` : ''}`;
    }

    this.renderOnboardingChecklist();
  }

  renderOnboardingChecklist() {
    if (!this.onboardingCard) return;
    const ob = this.ensureOnboarding();
    const runsAttempted = (this.save.stats && this.save.stats.runsAttempted) || 0;

    // Post-First-Run Guidance: direct the player straight to the Mirror of Galadriel (Southwest)!
    if (ob.completed) {
      if (runsAttempted >= 1 && !ob.mirrorGuided) {
        this.onboardingCard.classList.remove('hidden');
        this.onboardingCard.innerHTML = `
          <div class="onboard-title" style="color:#7dd3fc;">✦ SHRINE OF PERMANENT SKILLS UNLOCKED</div>
          <div class="onboard-sub">Well fought! Spend your <b>◆ ${this.save.mithril} Mithril</b> at the <b>Mirror of Galadriel (Southwest)</b> to permanently strengthen your Hero for future runs:</div>
          <div class="onboard-steps">
            <button class="onboard-step active" data-onboard-station="mirror" style="border-color:#7dd3fc;background:rgba(56,189,248,0.16);">
              <span>✦ <b>Visit the Mirror of Galadriel</b> (Southwest Courtyard)</span>
              <span class="onboard-step-tag" style="color:#7dd3fc;">UPGRADE ➔</span>
            </button>
          </div>
        `;
        this.onboardingCard.querySelectorAll('[data-onboard-station]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const stId = btn.dataset.onboardStation;
            if (this.onOpenHubStationFromBtn) this.onOpenHubStationFromBtn(stId);
          });
        });
        return;
      }
      this.onboardingCard.classList.add('hidden');
      return;
    }

    const hero = getCharacterById(this.save.selectedHeroId);
    const weapon = getWeaponById(this.save.selectedWeaponId);
    const step1Done = Boolean(ob.pickedHero);
    const step2Done = Boolean(ob.pickedWeapon);
    const readyToEmbark = step1Done && step2Done;

    this.onboardingCard.classList.remove('hidden');
    this.onboardingCard.innerHTML = `
      <div class="onboard-title">✦ PREPARE TO HALT SAURON'S RETURN</div>
      <div class="onboard-sub">Before entering the dungeon rooms, choose your <b>Hero</b> and <b>Weapon</b> in Rivendell:</div>
      <div class="onboard-steps">
        <button class="onboard-step ${step1Done ? 'done' : 'active'}" data-onboard-station="heroes">
          <span>${step1Done ? '✓' : '1.'} <b>${step1Done ? `Hero: ${hero.name}` : 'Pick Your Character'}</b> (Fellowship Council · West)</span>
          <span class="onboard-step-tag">${step1Done ? 'DONE' : 'GO ➔'}</span>
        </button>
        <button class="onboard-step ${step2Done ? 'done' : step1Done ? 'active' : ''}" data-onboard-station="weapons">
          <span>${step2Done ? '✓' : '2.'} <b>${step2Done ? `Weapon: ${weapon.shortName}` : 'Pick Your Weapon'}</b> (Armory · East)</span>
          <span class="onboard-step-tag">${step2Done ? 'DONE' : 'GO ➔'}</span>
        </button>
        <button class="onboard-step ${readyToEmbark ? 'active' : ''}" data-onboard-station="embark">
          <span>3. <b>Embark Into the Rooms</b> (Northern Gates)</span>
          <span class="onboard-step-tag">${readyToEmbark ? 'READY ➔' : 'LOCKED'}</span>
        </button>
      </div>
    `;

    this.onboardingCard.querySelectorAll('[data-onboard-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const stId = btn.dataset.onboardStation;
        if (this.onOpenHubStationFromBtn) this.onOpenHubStationFromBtn(stId);
      });
    });
  }

  // ---------------- PROLOGUE STORY & FULL CONTROLS GUIDE MODALS ----------------

  openPrologueModal() {
    const ob = this.ensureOnboarding();
    this.activeSpecialModal = 'prologue';
    this.activeStationId = null;
    this.activePauseState = null;
    this.modalOverlay.classList.remove('hidden');
    this.modalBox.classList.add('station-modal');
    this.modalBox.scrollTop = 0;

    const sc = this.controlScheme;
    const k = (lbl) => this.formatKeycap(lbl);

    this.modalBox.innerHTML = `
      <div class="modal-header" style="margin-bottom:14px;">
        ${buildEmblemSVG('#fde047', '💍')}
        <div>
          <div class="eyebrow" style="color:#fde047;">THE THIRD AGE OF MIDDLE-EARTH • COUNCIL OF ELROND</div>
          <h2>THE SHADOW RISES ANEW</h2>
          <p class="modal-quote">“The world is changed. I feel it in the water. I feel it in the earth. Much that once was is lost...”</p>
        </div>
      </div>

      <div class="prologue-lead">
        Three thousand years after Isildur cut the <b>One Ring</b> from the Dark Lord's hand, <b>Sauron</b> stirs once more behind the Black Gate of Mordor.
        His malice spreads across Middle-earth — waking ancient creatures in the deep places of the world, poisoning the hearts of the mighty, and marshaling armies of shadow so that he may reclaim the Ring and return in full terrible form.<br/><br/>
        <b>Your Quest:</b> From the sanctuary of <b>Rivendell</b>, you must embark through four perilous realms of dungeon rooms, uncover hidden relics, and defeat the shadowed guardians barring the road to Mount Doom before Sauron's return consumes Middle-earth. Should you fall in battle, Rivendell will recall you — spend earned <b>Mithril Shards</b> at the <b>Mirror of Galadriel</b> to grow stronger for the next attempt.
      </div>

      <div class="saga-grid">
        <div class="saga-card">
          <h4>Act I · Mines of Moria &amp; Amon Hen</h4>
          <p>Delve into the shadow-choked Dwarven halls of Khazad-dûm, navigate ancient corridors and crypts, and confront an unexpected trial at the edge of the Great River.</p>
        </div>
        <div class="saga-card">
          <h4>Act II · Weathertop (Amon Sûl)</h4>
          <p>Ascend the windswept watchtower ruins of the North where restless shadows and spectral dread gather beneath a cold moon.</p>
        </div>
        <div class="saga-card">
          <h4>Act III · Isengard (Orthanc)</h4>
          <p>Breach the iron foundries and siege-yards of the Ring of Isengard, where smoke, fire, and dark sorcery forge an army of war.</p>
        </div>
        <div class="saga-card">
          <h4>Act IV · Mordor (Mount Doom)</h4>
          <p>Cross the volcanic ash-plains of Gorgoroth to the shadow of Barad-dûr and halt the Dark Lord's return once and for all.</p>
        </div>
      </div>

      <div class="prologue-prep-box">
        <h4>BEFORE YOU ENTER THE ROOMS — PREPARE IN RIVENDELL</h4>
        <div class="prep-steps-row">
          <div class="prep-step-pill"><b>1. Pick Your Character</b>Walk West to the <i>Fellowship Council</i> to choose your hero (Aragorn, Legolas, Gimli &amp; unlock more!).</div>
          <div class="prep-step-pill"><b>2. Pick Your Weapon</b>Walk East to the <i>Armory of Rivendell</i> to pick your arm — and test combos on the Training Dummy!</div>
          <div class="prep-step-pill"><b>3. Embark Through the Gates</b>Walk North to the <i>Gates of Rivendell</i> to enter the chambers and stop Sauron's return!</div>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:9px;background:rgba(10,14,24,0.86);border:1px solid rgba(255,255,255,0.1);margin-bottom:14px;font-size:12px;color:#e2e8f0;">
        <span class="cmd-chip">${k(sc.move)} Move</span>
        <span class="cmd-chip">${k(sc.attack)} Attack · <b>Hold</b> Charge</span>
        <span class="cmd-chip">${k(sc.special)} Special</span>
        <span class="cmd-chip">${k(sc.cast)} Cast</span>
        <span class="cmd-chip">${k(sc.dash)} Dash</span>
        <span class="cmd-chip">${k(sc.interact)} Interact</span>
      </div>

      <div class="modal-actions">
        <button id="prologue-controls-btn" class="ghost-btn">? Full Controls Guide</button>
        <button id="prologue-enter-btn" class="primary-cta">${ob.introSeen ? 'RETURN TO RIVENDELL ➔' : 'BEGIN PREPARATION IN RIVENDELL ➔'}</button>
      </div>
    `;

    this.modalBox.querySelector('#prologue-controls-btn').addEventListener('click', () => {
      this.openControlsModal();
    });
    this.modalBox.querySelector('#prologue-enter-btn').addEventListener('click', () => {
      ob.introSeen = true;
      persistSave(this.save);
      this.closeModal();
      this.renderOnboardingChecklist();
      if (this.onResumeCombat) this.onResumeCombat();
    });
  }

  openControlsModal() {
    this.activeSpecialModal = 'controls';
    this.activeStationId = null;
    this.activePauseState = null;
    this.modalOverlay.classList.remove('hidden');
    this.modalBox.classList.add('station-modal');
    this.modalBox.scrollTop = 0;

    const sc = this.controlScheme;
    const badgeCls = sc.mode === 'ps5' ? 'ps5' : sc.mode === 'xbox' ? 'xbox' : '';
    const k = (lbl) => this.formatKeycap(lbl);

    this.modalBox.innerHTML = `
      <div class="station-modal-bar">
        <div>
          <div class="eyebrow" style="color:#fde047;">HOW TO PLAY • ADAPTIVE COMMANDS</div>
          <h2 style="font-family:var(--font-display);color:var(--gold-bright);">Controls &amp; Combat Guide</h2>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="input-mode-badge ${badgeCls}">${sc.badge}</span>
          <button id="controls-close-btn" class="primary-cta" style="padding:8px 16px;font-size:12px;">Close (${sc.back})</button>
        </div>
      </div>

      <div class="controls-guide-sections">
        <div class="controls-guide-card">
          <h4>MOVEMENT &amp; EVASION</h4>
          <div class="guide-row">
            <div><b>Move Character</b><small>Explore corridors, caverns &amp; Rivendell Courtyard</small></div>
            ${k(sc.move)}
          </div>
          <div class="guide-row">
            <div><b>Aim Attacks</b><small>${sc.isController ? 'Twin-stick aim, or auto-aims toward foes when tapping attack' : 'Point cursor in any 360° direction'}</small></div>
            ${k(sc.aim)}
          </div>
          <div class="guide-row">
            <div><b>Dash / Dodge</b><small>Grants brief invulnerability &amp; glides safely over lava/hazards</small></div>
            ${k(sc.dash)}
          </div>
        </div>

        <div class="controls-guide-card">
          <h4>COMBAT &amp; WEAPON SKILLS</h4>
          <div class="guide-row">
            <div><b>Primary Attack</b><small>Tap rapidly for fast 3-hit combos</small></div>
            ${k(sc.attack)}
          </div>
          <div class="guide-row">
            <div><b>Charged Strike</b><small>HOLD until the golden circle fills &amp; release for massive damage!</small></div>
            ${k(sc.charge)}
          </div>
          <div class="guide-row">
            <div><b>Weapon Special</b><small>Heavy cleave, lunge, shockwave or volley unique to each arm</small></div>
            ${k(sc.special)}
          </div>
          <div class="guide-row">
            <div><b>Arcane Cast</b><small>Ranged spell or thrown ability — great for distant foes</small></div>
            ${k(sc.cast)}
          </div>
        </div>

        <div class="controls-guide-card">
          <h4>EXPLORATION &amp; MENUS</h4>
          <div class="guide-row">
            <div><b>Interact</b><small>Open Rivendell stations, exit doors, hidden caches &amp; Hobbit aid</small></div>
            ${k(sc.interact)}
          </div>
          <div class="guide-row">
            <div><b>The One Ring</b><small>Unlock by defeating Sauron — turn unseen for +120% Crit Power</small></div>
            ${k(sc.ring)}
          </div>
          <div class="guide-row">
            <div><b>Pause / Menus</b><small>Confirm (${sc.confirm}) · Back (${sc.back}) · Pause (${sc.pause})</small></div>
            ${k(sc.pause)}
          </div>
        </div>
      </div>

      <div style="font-size:12px;color:#cbd5e1;padding:10px 12px;border-radius:8px;background:rgba(15,23,42,0.75);border:1px solid rgba(148,163,184,0.22);">
        💡 <b>Automatic Device Switching:</b> Play with <b>Keyboard + Mouse</b> or connect a <b>PlayStation 5 DualSense / Xbox controller</b> via Bluetooth or USB-C — pressing any button automatically switches every on-screen command!
      </div>
    `;

    this.modalBox.querySelector('#controls-close-btn').addEventListener('click', () => {
      this.closeModal();
      if (this.onResumeCombat) this.onResumeCombat();
    });
  }

  updateHubHUD(state) {
    if (!state || !state.isHub || !state.hubStations) return;
    const nearSt = state.hubStations.find((st) => st.near);
    if (nearSt) {
      this.lastNearStationId = nearSt.id;
      this.interactPrompt.classList.remove('hidden');
      this.interactPromptText.textContent = `${nearSt.label} — ${nearSt.actionLabel}`;
    } else {
      this.lastNearStationId = null;
      this.interactPrompt.classList.add('hidden');
    }
  }

  // ---------------- RIVENDELL STATION MODALS ----------------

  openHubStationModal(stationId) {
    this.activeStationId = stationId;
    this.activePauseState = null;
    this.modalOverlay.classList.remove('hidden');
    this.modalBox.classList.add('station-modal');

    if (stationId === 'heroes') this.renderHeroesStationModal();
    else if (stationId === 'weapons') this.renderWeaponsStationModal();
    else if (stationId === 'mirror') this.renderMirrorStationModal();
    else if (stationId === 'one_ring') this.renderOneRingStationModal();
    else if (stationId === 'codex') this.renderCodexStationModal();
  }

  closeStationModal() {
    this.closeModal();
    if (this.onResumeCombat) this.onResumeCombat();
  }

  renderHeroesStationModal() {
    const viewHeroId = this.previewHeroId || this.save.selectedHeroId;
    const active = getCharacterById(viewHeroId);
    const heroUnlocked = this.save.unlockedHeroes.includes(active.id);
    const activeWeapon = getWeaponById(this.save.selectedWeaponId);
    const affinity = getWeaponAffinity(active, activeWeapon.id);

    this.modalBox.innerHTML = `
      <div class="station-modal-bar">
        <div>
          <div class="eyebrow">RIVENDELL • FELLOWSHIP COUNCIL</div>
          <h2 style="font-family:var(--font-display);color:var(--gold-bright);">Choose Your Hero (${this.save.unlockedHeroes.length} / ${CHARACTERS.length} Unlocked)</h2>
        </div>
        <div style="display:flex;gap:8px;">
          <button id="jump-armory-btn" class="ghost-btn">🗡 Visit Armory</button>
          <button id="station-close-btn" class="primary-cta" style="padding:8px 16px;font-size:12px;">Return to Courtyard (${this.controlScheme.back})</button>
        </div>
      </div>
      <div class="hero-layout">
        <div id="modal-hero-grid" class="hero-grid"></div>
        <aside class="hero-detail">
          <div class="detail-header">
            ${buildPortraitSVG(active)}
            <div>
              <h2>${active.name}</h2>
              <div class="detail-weapon">✦ ${active.passiveName}: <span style="color:#cbd5e1;font-weight:400;">${active.passiveDesc}</span></div>
            </div>
          </div>
          <p class="detail-lore">${active.lore}</p>
          ${heroUnlocked ? '' : `<div class="lock-badge" style="font-size:12px;padding:6px 10px;">🔒 ${active.unlockHint}</div>`}
          <div class="stat-chips">
            <div class="stat-chip"><span>Base HP</span><b>${active.stats.maxHp}</b></div>
            <div class="stat-chip"><span>Move Speed</span><b>${active.stats.moveSpeed}</b></div>
            <div class="stat-chip"><span>Base Crit</span><b>${Math.round(active.stats.critChance * 100)}%</b></div>
          </div>
          <div class="kit-list">
            <div class="kit-item"><b>Current Equipped Arm:</b> ${activeWeapon.icon} ${activeWeapon.name} — <span style="color:${affinity.color};">${affinity.label}</span></div>
            <div class="kit-item"><b>Signature Weapons:</b> ${(active.signatureWeapons || []).map((id) => getWeaponById(id).shortName).join(', ')}</div>
            <div class="kit-item"><b>Tip:</b> Walk east in Rivendell to the <b>Armory Rack</b> to swap between all 14 weapons, or test combos on the <b>Training Dummy</b>!</div>
          </div>
        </aside>
      </div>
    `;

    const grid = this.modalBox.querySelector('#modal-hero-grid');
    for (const c of CHARACTERS) {
      const unlocked = this.save.unlockedHeroes.includes(c.id);
      const selected = (this.previewHeroId || this.save.selectedHeroId) === c.id;
      const equipped = this.save.selectedHeroId === c.id;
      const card = document.createElement('button');
      card.className = `hero-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        ${buildPortraitSVG(c)}
        <h3>${c.name}${equipped ? ' ✓' : ''}</h3>
        <div class="hero-sub">${c.title.split('•')[0].trim()}</div>
        ${unlocked ? '' : `<div class="lock-badge">🔒 Locked</div>`}
      `;
      card.addEventListener('click', () => {
        if (unlocked) {
          this.previewHeroId = null;
          this.save.selectedHeroId = c.id;
          this.ensureOnboarding().pickedHero = true;
          if (!this.save.unlockedWeapons.includes(this.save.selectedWeaponId)) {
            this.save.selectedWeaponId = this.save.unlockedWeapons[0] || 'sword';
          }
          persistSave(this.save);
          sound.playTone({ freq: 520, endFreq: 740, duration: 0.08, gain: 0.07 });
          if (this.onSelectionChange) {
            this.onSelectionChange(this.save.selectedHeroId, this.save.selectedWeaponId);
          }
        } else {
          // Inspect locked hero without breaking active equipped loadout!
          this.previewHeroId = c.id;
          sound.playTone({ freq: 240, endFreq: 190, duration: 0.07, gain: 0.05 });
        }
        this.renderHeroesStationModal();
      });
      grid.appendChild(card);
    }

    this.modalBox.querySelector('#jump-armory-btn').addEventListener('click', () => {
      this.ensureOnboarding().pickedHero = true;
      persistSave(this.save);
      if (this.onSelectionChange) this.onSelectionChange(this.save.selectedHeroId, this.save.selectedWeaponId);
      this.activeStationId = 'weapons';
      this.renderWeaponsStationModal();
    });
    this.modalBox.querySelector('#station-close-btn').addEventListener('click', () => {
      this.ensureOnboarding().pickedHero = true;
      persistSave(this.save);
      if (this.onSelectionChange) this.onSelectionChange(this.save.selectedHeroId, this.save.selectedWeaponId);
      this.closeStationModal();
    });
  }

  renderWeaponsStationModal() {
    const activeHero = getCharacterById(this.save.selectedHeroId);
    const viewWeaponId = this.previewWeaponId || this.save.selectedWeaponId;
    const activeWeapon = getWeaponById(viewWeaponId);
    const weaponUnlocked = this.save.unlockedWeapons.includes(activeWeapon.id);
    const affinity = getWeaponAffinity(activeHero, activeWeapon.id);

    this.modalBox.innerHTML = `
      <div class="station-modal-bar">
        <div>
          <div class="eyebrow">RIVENDELL • ARMORY OF THE LAST HOMELY HOUSE</div>
          <h2 style="font-family:var(--font-display);color:var(--gold-bright);">Choose Weapon for ${activeHero.name} (${this.save.unlockedWeapons.length} / ${WEAPONS.length} Unlocked)</h2>
        </div>
        <div style="display:flex;gap:8px;">
          <button id="jump-heroes-btn" class="ghost-btn">⚔ Change Hero</button>
          <button id="station-close-btn" class="primary-cta" style="padding:8px 16px;font-size:12px;">Test in Courtyard (${this.controlScheme.back})</button>
        </div>
      </div>

      <div class="weapon-filter-row" id="modal-weapon-filters"></div>
      <div class="armory-grid-large" id="modal-weapon-grid"></div>

      <div class="hero-detail">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px;">
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);font-size:18px;">${activeWeapon.icon} ${activeWeapon.name} <span style="font-size:12px;color:var(--muted);font-family:var(--font-body);">(${activeWeapon.category})</span></h3>
          <span style="color:${affinity.color};font-weight:700;font-size:12.5px;">${affinity.label}</span>
        </div>
        ${
          weaponUnlocked
            ? ''
            : `<div class="lock-badge" style="font-size:12px;padding:6px 10px;margin-bottom:10px;">🔒 ${activeWeapon.unlockHint}</div>`
        }
        <div class="stat-chips" style="margin-bottom:10px;">
          <div class="stat-chip"><span>Attack DMG</span><b>${Math.round(activeWeapon.stats.attackDamage * affinity.dmgMult)}</b></div>
          <div class="stat-chip"><span>Special DMG</span><b>${Math.round(activeWeapon.stats.specialDamage * affinity.dmgMult)}</b></div>
          <div class="stat-chip"><span>Weapon Crit</span><b>+${Math.round(activeWeapon.stats.critChance * 100)}%</b></div>
        </div>
        <div class="kit-list">
          <div class="kit-item"><b>Attack (${this.controlScheme.attack}) — ${activeWeapon.attackName}:</b> ${activeWeapon.attackStyle} &nbsp;<span style="color:#fde047;">(${this.controlScheme.charge} for Charged Strike!)</span></div>
          <div class="kit-item"><b>Special (${this.controlScheme.special}) — ${activeWeapon.specialName}:</b> ${activeWeapon.specialDesc}</div>
          <div class="kit-item"><b>Cast (${this.controlScheme.cast}) — ${activeWeapon.castName}:</b> ${activeWeapon.castDesc}</div>
        </div>
      </div>
    `;

    const filterRow = this.modalBox.querySelector('#modal-weapon-filters');
    for (const grp of WEAPON_GROUPS) {
      const pill = document.createElement('button');
      pill.className = `filter-pill ${this.activeWeaponGroup === grp.id ? 'active' : ''}`;
      pill.textContent = grp.label;
      pill.addEventListener('click', () => {
        this.activeWeaponGroup = grp.id;
        this.renderWeaponsStationModal();
      });
      filterRow.appendChild(pill);
    }

    const wGrid = this.modalBox.querySelector('#modal-weapon-grid');
    const filtered =
      this.activeWeaponGroup === 'all'
        ? WEAPONS
        : WEAPONS.filter((w) => w.group === this.activeWeaponGroup);

    for (const w of filtered) {
      const unlocked = this.save.unlockedWeapons.includes(w.id);
      const selected = (this.previewWeaponId || this.save.selectedWeaponId) === w.id;
      const equipped = this.save.selectedWeaponId === w.id;
      const wAff = getWeaponAffinity(activeHero, w.id);
      const affShort = wAff.tier === 'signature' ? '★ Best Fit' : wAff.tier === 'good' ? '✦ Good Fit' : 'Standard';

      const card = document.createElement('button');
      card.className = `armory-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="armory-card-top"><span>${w.icon} ${w.shortName}${equipped ? ' ✓' : ''}</span></div>
        <div class="armory-card-cat">${w.category}</div>
        <div style="font-size:11px;font-weight:700;color:${unlocked ? wAff.color : '#fca5a5'};">${unlocked ? affShort : '🔒 Boss Unlock'}</div>
      `;
      card.addEventListener('click', () => {
        if (unlocked) {
          this.previewWeaponId = null;
          this.save.selectedWeaponId = w.id;
          this.ensureOnboarding().pickedWeapon = true;
          persistSave(this.save);
          sound.playTone({ freq: 580, endFreq: 860, duration: 0.08, gain: 0.07 });
          if (this.onSelectionChange) {
            this.onSelectionChange(this.save.selectedHeroId, this.save.selectedWeaponId);
          }
        } else {
          this.previewWeaponId = w.id;
          sound.playTone({ freq: 240, endFreq: 190, duration: 0.07, gain: 0.05 });
        }
        this.renderWeaponsStationModal();
      });
      wGrid.appendChild(card);
    }

    this.modalBox.querySelector('#jump-heroes-btn').addEventListener('click', () => {
      this.ensureOnboarding().pickedWeapon = true;
      persistSave(this.save);
      if (this.onSelectionChange) this.onSelectionChange(this.save.selectedHeroId, this.save.selectedWeaponId);
      this.activeStationId = 'heroes';
      this.renderHeroesStationModal();
    });
    this.modalBox.querySelector('#station-close-btn').addEventListener('click', () => {
      this.ensureOnboarding().pickedWeapon = true;
      persistSave(this.save);
      if (this.onSelectionChange) this.onSelectionChange(this.save.selectedHeroId, this.save.selectedWeaponId);
      this.closeStationModal();
    });
  }

  renderMirrorStationModal() {
    const ob = this.ensureOnboarding();
    if (!ob.mirrorGuided && this.save.stats && this.save.stats.runsAttempted >= 1) {
      ob.mirrorGuided = true;
      persistSave(this.save);
      this.renderOnboardingChecklist();
    }
    const activeHero = getCharacterById(this.save.selectedHeroId);
    const heroUnlocked = this.save.unlockedHeroes.includes(activeHero.id);
    const skills = getHeroMirrorSkills(activeHero.id);

    this.modalBox.innerHTML = `
      <div class="station-modal-bar">
        <div>
          <div class="eyebrow" style="color:#7dd3fc;">RIVENDELL • MIRROR OF GALADRIEL</div>
          <h2 style="font-family:var(--font-display);color:var(--gold-bright);">Permanent Hero Blessings &nbsp;<span style="font-size:15px;color:#7dd3fc;">(◆ ${this.save.mithril} Mithril)</span></h2>
        </div>
        <button id="station-close-btn" class="primary-cta" style="padding:8px 16px;font-size:12px;">Return to Courtyard (${this.controlScheme.back})</button>
      </div>
      <div class="mirror-intro" style="margin-bottom:10px;">
        <p>Each hero has their own unique <b>Mirror of Galadriel</b> skill tree. Spend <b>Mithril Shards</b> to permanently empower the chosen companion.</p>
      </div>
      <div id="modal-mirror-hero-bar" class="mirror-hero-bar"></div>
      <div class="mirror-hero-banner">
        ${buildPortraitSVG(activeHero)}
        <div>
          <h3>${activeHero.name}’s Mirror Skills ${heroUnlocked ? '' : '<span class="lock-badge" style="margin-left:8px;">🔒 Locked Hero</span>'}</h3>
          <p>${activeHero.title} — ${activeHero.passiveDesc}</p>
        </div>
      </div>
      <div id="modal-mirror-grid" class="mirror-grid"></div>
    `;

    const heroBar = this.modalBox.querySelector('#modal-mirror-hero-bar');
    for (const c of CHARACTERS) {
      const unlocked = this.save.unlockedHeroes.includes(c.id);
      const pill = document.createElement('button');
      pill.className = `mirror-hero-pill ${c.id === activeHero.id ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
      pill.innerHTML = `${buildPortraitSVG(c)}<span>${c.name}${unlocked ? '' : ' 🔒'}</span>`;
      pill.addEventListener('click', () => {
        this.save.selectedHeroId = c.id;
        persistSave(this.save);
        if (this.onSelectionChange) {
          this.onSelectionChange(this.save.selectedHeroId, this.save.selectedWeaponId);
        }
        this.renderMirrorStationModal();
      });
      heroBar.appendChild(pill);
    }

    const grid = this.modalBox.querySelector('#modal-mirror-grid');
    for (const skill of skills) {
      const rank = getHeroSkillRank(this.save, activeHero.id, skill.id);
      const maxed = rank >= skill.maxRank;
      const cost = skill.baseCost + rank * skill.costStep;
      const canBuy = heroUnlocked && !maxed && this.save.mithril >= cost;

      const card = document.createElement('div');
      card.className = 'mirror-card';
      card.innerHTML = `
        <div>
          <h4>${skill.name}</h4>
          <p>${skill.desc}</p>
          <div class="mirror-rank">Rank ${rank} / ${skill.maxRank}</div>
        </div>
        <button class="ghost-btn" ${canBuy ? '' : 'disabled'}>
          ${!heroUnlocked ? '🔒' : maxed ? 'MAX' : `◆ ${cost}`}
        </button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        if (!canBuy) return;
        this.save.mithril -= cost;
        setHeroSkillRank(this.save, activeHero.id, skill.id, rank + 1);
        persistSave(this.save);
        sound.playBoon();
        if (this.onSelectionChange) {
          this.onSelectionChange(this.save.selectedHeroId, this.save.selectedWeaponId);
        }
        this.renderMirrorStationModal();
      });
      grid.appendChild(card);
    }

    this.modalBox.querySelector('#station-close-btn').addEventListener('click', () => this.closeStationModal());
  }

  renderOneRingStationModal() {
    const unlocked = Boolean(this.save.oneRingUnlocked);
    const on = Boolean(this.save.equipOneRing);

    this.modalBox.innerHTML = `
      <div class="station-modal-bar">
        <div>
          <div class="eyebrow" style="color:#fde047;">RIVENDELL • PEDESTAL OF THE ONE RING</div>
          <h2 style="font-family:var(--font-display);color:var(--gold-bright);">The Ruling Ring of Sauron</h2>
        </div>
        <button id="station-close-btn" class="primary-cta" style="padding:8px 16px;font-size:12px;">Return to Courtyard (${this.controlScheme.back})</button>
      </div>
      <div class="one-ring-shrine-box">
        <div class="one-ring-emblem">💍</div>
        <p style="max-width:560px;color:#e2e8f0;line-height:1.55;">
          <i>“One Ring to rule them all, One Ring to find them…”</i><br/>
          When slipped onto your finger in combat (<b>Press ${this.controlScheme.ring}</b>), you enter the Unseen World for <b>6 seconds</b>: enemies lose sight of you, movement surges, and all strikes gain <b>+120% Power &amp; guaranteed Critical Hits</b> — at the cost of steadily draining your life force.
        </p>
        ${
          unlocked
            ? `<button id="modal-toggle-ring-btn" class="ring-toggle-btn ${on ? '' : 'off'}" style="padding:12px 24px;font-size:14px;">
                💍 ${on ? `CARRYING THE ONE RING (Press ${this.controlScheme.ring} in Runs)` : 'SEALED IN RIVENDELL (Select to Carry)'}
              </button>`
            : `<div class="lock-badge" style="font-size:13px;padding:10px 18px;">🔒 SEALED — Vanquish Sauron in Mordor (Act IV) to claim The One Ring for future runs.</div>`
        }
      </div>
    `;

    const toggleBtn = this.modalBox.querySelector('#modal-toggle-ring-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        this.save.equipOneRing = !this.save.equipOneRing;
        persistSave(this.save);
        sound.playOneRing(this.save.equipOneRing);
        if (this.onSelectionChange) {
          this.onSelectionChange(this.save.selectedHeroId, this.save.selectedWeaponId);
        }
        this.renderOneRingStationModal();
      });
    }

    this.modalBox.querySelector('#station-close-btn').addEventListener('click', () => this.closeStationModal());
  }

  renderCodexStationModal() {
    const b = this.save.defeatedBosses || {};
    const st = this.save.stats || { runsAttempted: 0, runsCleared: 0 };
    const enc = this.save.encountered || { bosses: [], enemies: [], miniBosses: [] };
    const seenBosses = new Set([...(enc.bosses || []), ...Object.keys(b).filter((k) => b[k])]);
    const seenEnemies = new Set(enc.enemies || []);
    const seenMiniBosses = new Set(enc.miniBosses || []);

    const bossEntries = [
      {
        id: 'boromir',
        act: 'Act I',
        realm: 'Mines of Moria & Amon Hen',
        title: 'Corrupted Boromir (Amon Hen)',
        desc: 'Ensnared by the Ring’s temptation, Boromir hunts Frodo & Sam across Amon Hen! Protect both Hobbits at all costs while breaking his Uruk-hai ambush.',
        rewards: 'Unlocks Boromir, Blade & Shield, and Twin Blades!',
      },
      {
        id: 'nazgul',
        act: 'Act II',
        realm: 'Weathertop (Amon Sûl)',
        title: 'The Nazgûl (Weathertop)',
        desc: 'Starts as 1 Ringwraith and manifests up to 3 identical Nazgûl with separate life bars — only ONE is real!',
        rewards: 'Unlocks Lothlórien Greatbow & Battle-Axe!',
      },
      {
        id: 'saruman',
        act: 'Act III',
        realm: 'Ring of Isengard (Orthanc)',
        title: 'Saruman the White (Isengard)',
        desc: 'Raises immune Orthanc barriers, summons Orcs & Uruk-hai, and unleashes Storm Frenzy.',
        rewards: 'Unlocks Gandalf, Rohirrim Sabre, Explosive Bow, Wizard Staff & War-Spear!',
      },
      {
        id: 'sauron',
        act: 'Act IV',
        realm: 'Mordor (Mount Doom)',
        title: 'Sauron, The Dark Lord (Mordor)',
        desc: 'Wields the Great Mace, Lidless Eye, and slips on THE ONE RING to turn invisible for devastating ambushes!',
        rewards: 'Unlocks Galadriel, Isildur, Greatsword, Star-Glass, War-Hammer & The One Ring!',
      },
    ];

    const bossCardsHtml = bossEntries
      .map((entry) => {
        const defeated = Boolean(b[entry.id]);
        const seen = seenBosses.has(entry.id);
        if (!seen) {
          return `
            <div class="boss-tracker-card boss-unseen">
              <h4>${entry.act} Guardian: ??? <span class="badge-unseen">UNSEEN</span></h4>
              <p>An unknown guardian awaits beyond <b>${entry.realm}</b>. Confront this foe in battle to uncover its entry in Elrond’s Chronicle.</p>
            </div>
          `;
        }
        return `
          <div class="boss-tracker-card">
            <h4>${entry.act} Boss: ${entry.title} <span class="${defeated ? 'badge-done' : 'badge-seen'}">${defeated ? '✓ VANQUISHED' : 'ENCOUNTERED'}</span></h4>
            <p>${entry.desc} ${defeated ? `<b>${entry.rewards}</b>` : `<span style="color:#fde047;">Defeat this guardian to claim new heroes &amp; arms!</span>`}</p>
          </div>
        `;
      })
      .join('');

    const totalFoes = Object.keys(ENEMY_TYPES).length + Object.keys(MINIBOSS_TYPES).length;
    const discoveredCards = [];

    for (const mbId of seenMiniBosses) {
      const mb = MINIBOSS_TYPES[mbId];
      if (!mb) continue;
      discoveredCards.push(`
        <div class="bestiary-chip miniboss-chip">
          <span class="bestiary-dot" style="background:${mb.accent || '#fbbf24'};"></span>
          <div>
            <div class="bestiary-name">👑 ${mb.name} <span class="bestiary-tag tag-mb">MINI-BOSS</span></div>
            <div class="bestiary-meta">${mb.subtitle} · HP ${mb.hp}</div>
          </div>
        </div>
      `);
    }

    for (const eId of seenEnemies) {
      const en = ENEMY_TYPES[eId];
      if (!en) continue;
      const role = en.preferredDist ? 'Ranged / Caster' : en.armor > 0 ? 'Armored Bruiser' : 'Skirmisher';
      discoveredCards.push(`
        <div class="bestiary-chip">
          <span class="bestiary-dot" style="background:${en.accent || en.color};"></span>
          <div>
            <div class="bestiary-name">${en.name}</div>
            <div class="bestiary-meta">${role} · HP ${en.hp}${en.armor > 0 ? ` · Armor ${en.armor}` : ''}</div>
          </div>
        </div>
      `);
    }

    const discoveredCount = discoveredCards.length;
    const undiscoveredCount = Math.max(0, totalFoes - discoveredCount);
    const bestiaryHtml =
      discoveredCount > 0
        ? `<div class="bestiary-grid">${discoveredCards.join('')}</div>
           ${undiscoveredCount > 0 ? `<div class="bestiary-mystery">…and ${undiscoveredCount} undiscovered creature${undiscoveredCount === 1 ? '' : 's'} still lurking in the shadows of Middle-earth.</div>` : '<div class="bestiary-mystery" style="color:#4ade80;">✦ Complete Bestiary! You have encountered every foe in Middle-earth.</div>'}`
        : `<div class="bestiary-empty">No foes encountered yet. Embark through the Northern Gates into the Mines of Moria — every enemy, Mini-Boss, and Guardian you face will be chronicled here without spoilers.</div>`;

    this.modalBox.innerHTML = `
      <div class="station-modal-bar">
        <div>
          <div class="eyebrow" style="color:#f472b6;">RIVENDELL • ELROND'S CHRONICLE &amp; BESTIARY</div>
          <h2 style="font-family:var(--font-display);color:var(--gold-bright);">Guardians &amp; Foes Encountered (${seenBosses.size} / 4 Guardians · ${discoveredCount} / ${totalFoes} Foes)</h2>
        </div>
        <button id="station-close-btn" class="primary-cta" style="padding:8px 16px;font-size:12px;">Return to Courtyard (${this.controlScheme.back})</button>
      </div>
      <div class="codex-content">
        <div>
          <div class="codex-section-title">REALM GUARDIANS (${seenBosses.size} / 4 DISCOVERED)</div>
          ${bossCardsHtml}
          <div class="codex-section-title" style="margin-top:14px;">FOES &amp; MINI-BOSSES ENCOUNTERED (${discoveredCount} / ${totalFoes})</div>
          ${bestiaryHtml}
        </div>
        <div class="hero-detail">
          <h3 style="font-family:var(--font-display);color:var(--gold-bright);">Chronicle of Runs</h3>
          <div class="stat-chips" style="grid-template-columns:1fr 1fr;">
            <div class="stat-chip"><span>Runs Attempted</span><b>${st.runsAttempted}</b></div>
            <div class="stat-chip"><span>Campaign Victories</span><b>${st.runsCleared}</b></div>
            <div class="stat-chip"><span>Heroes Unlocked</span><b>${this.save.unlockedHeroes.length} / 7</b></div>
            <div class="stat-chip"><span>Weapons Unlocked</span><b>${this.save.unlockedWeapons.length} / ${WEAPONS.length}</b></div>
          </div>
          <div class="kit-item"><b>History of the Shadow:</b> Three millennia after the War of the Last Alliance, Sauron's spirit stirs behind the Black Gate of Mordor. Only by cleaving through four perilous realms can the Fellowship halt his return.</div>
          <div class="kit-item"><b>Rivendell Courtyard:</b> Visit the <b>Fellowship Council</b> (West) to pick a Hero, the <b>Armory</b> (East) to pick a Weapon, and the <b>Mirror of Galadriel</b> (Southwest) to spend Mithril Shards before stepping through the <b>Northern Gates</b>!</div>
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
            <button id="codex-replay-prologue" class="ghost-btn">📖 Replay Story Prologue</button>
          </div>
          <div style="margin-top:12px;">${this.buildControlsReferenceHTML()}</div>
        </div>
      </div>
    `;

    this.modalBox.querySelector('#codex-replay-prologue').addEventListener('click', () => this.openPrologueModal());
    this.modalBox.querySelector('#station-close-btn').addEventListener('click', () => this.closeStationModal());
  }

  // ---------------- IN-RUN HUD ----------------

  showHUD(player) {
    this.hubHud.classList.add('hidden');
    this.hud.classList.remove('hidden');
    document.getElementById('hud-portrait').innerHTML = buildPortraitSVG(player.character);
    document.getElementById('hud-hero-name').textContent = `${player.character.name} • ${player.weapon.shortName}`;
    const ringSlot = document.getElementById('slot-ring');
    const ringHint = document.getElementById('hud-ring-hint');
    if (player.hasOneRing) {
      ringSlot.classList.remove('hidden');
      ringHint.classList.remove('hidden');
    } else {
      ringSlot.classList.add('hidden');
      ringHint.classList.add('hidden');
    }
    this.setControlScheme(this.controlScheme, { player });
  }

  updateHUD(state) {
    const { player, biome, gold, mithrilEarned, bossShared, boonsCollected } = state;

    const roomName = state.layout ? ` • ${state.layout.label}` : '';
    document.getElementById('hud-biome').textContent = `ACT ${biome.actNumber} • ${biome.shortName.toUpperCase()}`;
    document.getElementById('hud-chamber').textContent = state.isBossRoom
      ? `BOSS CHAMBER${roomName}`
      : state.isBonusRoom
      ? `Bonus Sanctuary (${state.combatWinsInAct} / 3 Combats Cleared)`
      : `Combat ${Math.min(3, state.combatWinsInAct + 1)} / 3${roomName}`;
    document.getElementById('hud-gold').textContent = gold;
    document.getElementById('hud-mithril').textContent = mithrilEarned;

    const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    const shPct = Math.max(0, Math.min(100, (player.shield / player.maxHp) * 100));
    document.getElementById('hud-hp-fill').style.width = `${hpPct}%`;
    document.getElementById('hud-shield-fill').style.width = `${shPct}%`;
    document.getElementById('hud-hp-text').textContent =
      player.shield > 0
        ? `${Math.ceil(player.hp)} / ${player.maxHp} (+${Math.ceil(player.shield)})`
        : `${Math.ceil(player.hp)} / ${player.maxHp}`;

    document.getElementById('hud-defiances').textContent = '🔥'.repeat(player.deathDefiances);

    this.setCooldownOverlay('slot-special', player.specialCd, player.weapon.stats.specialCooldown);
    this.setCooldownOverlay('slot-cast', player.castCd, player.weapon.stats.castCooldown * state.mods.castCdMult);
    this.setCooldownOverlay('slot-dash', player.dashCd, player.character.stats.dashCooldown * state.mods.dashCdMult);

    if (player.hasOneRing) {
      const ringEl = document.getElementById('slot-ring');
      ringEl.classList.toggle('active', player.ringActive);
      if (player.ringActive) {
        this.setCooldownOverlay('slot-ring', player.ringMaxDuration - player.ringTimer, player.ringMaxDuration);
      } else {
        this.setCooldownOverlay('slot-ring', player.ringCooldown, player.ringMaxCooldown);
      }
    }

    const bossHud = document.getElementById('boss-hud');
    const singleBar = document.getElementById('boss-single-bar');
    const multiBars = document.getElementById('boss-multi-bars');
    const allyBars = document.getElementById('boss-ally-bars');

    if (bossShared && bossShared.hp > 0) {
      bossHud.classList.remove('hidden');
      const ringTag = bossShared.sauronRingActive ? ' • 💍 ONE RING ACTIVE!' : '';
      const immuneTag = bossShared.immune ? ' • 🛡️ IMMUNE (SLAY MINIONS!)' : bossShared.frenzy ? ' • 🔥 FRENZY' : '';

      if (bossShared.bossId === 'nazgul' && bossShared.nazgulBars && bossShared.nazgulBars.length > 1) {
        singleBar.classList.add('hidden');
        multiBars.classList.remove('hidden');
        document.getElementById('boss-name').textContent = `THE NAZGÛL (${bossShared.nazgulBars.length} WRAITHS)`;
        document.getElementById('boss-subtitle').textContent = bossShared.immune
          ? '🛡️ IMMUNE — Defeat the summoned Barrow-Wights!'
          : bossShared.frenzy
          ? '🔥 WRAITH FRENZY — Only ONE is real!'
          : 'Only ONE is real — find the true Ringwraith!';
        multiBars.innerHTML = bossShared.nazgulBars
          .map((bar, idx) => {
            const pct = Math.max(0, Math.min(100, (bar.hp / bar.maxHp) * 100));
            return `
              <div class="nazgul-bar-card">
                <div class="nazgul-bar-label"><span>NAZGÛL ${idx + 1}</span><span>${bossShared.immune ? '🛡️' : '?'}</span></div>
                <div class="nazgul-bar-track"><div class="nazgul-bar-fill" style="width:${pct}%;${bossShared.immune ? 'background:linear-gradient(90deg,#0284c7,#7dd3fc);' : ''}"></div></div>
              </div>
            `;
          })
          .join('');
      } else {
        singleBar.classList.remove('hidden');
        multiBars.classList.add('hidden');
        document.getElementById('boss-name').textContent = bossShared.name;
        document.getElementById('boss-subtitle').textContent = bossShared.subtitle + ringTag + immuneTag;
        const barFill = document.getElementById('boss-bar-fill');
        barFill.style.width = `${Math.max(0, (bossShared.hp / bossShared.maxHp) * 100)}%`;
        barFill.style.background = bossShared.sauronRingActive
          ? 'linear-gradient(90deg, #b45309, #fbbf24, #fef08a)'
          : bossShared.immune
          ? 'linear-gradient(90deg, #0284c7, #7dd3fc)'
          : bossShared.frenzy
          ? 'linear-gradient(90deg, #b91c1c, #f97316, #fde047)'
          : 'linear-gradient(90deg, #991b1b, #ef4444, #f97316)';
        document.getElementById('boss-hp-text').textContent = bossShared.sauronRingActive
          ? `💍 ONE RING — ${Math.ceil(bossShared.hp)} / ${bossShared.maxHp}`
          : bossShared.immune
          ? `🛡️ IMMUNE — ${Math.ceil(bossShared.hp)} / ${bossShared.maxHp}`
          : `${Math.ceil(bossShared.hp)} / ${bossShared.maxHp}`;
      }

      if (state.protectedAllies && state.protectedAllies.length > 0) {
        allyBars.classList.remove('hidden');
        allyBars.innerHTML = state.protectedAllies
          .map((ally) => {
            const pct = Math.max(0, Math.min(100, (ally.hp / ally.maxHp) * 100));
            return `
              <div class="ally-bar-card">
                <div class="ally-bar-label"><span>🛡 PROTECT ${ally.name.toUpperCase()}</span><span>${Math.ceil(ally.hp)} / ${ally.maxHp}</span></div>
                <div class="ally-bar-track"><div class="ally-bar-fill" style="width:${pct}%"></div></div>
              </div>
            `;
          })
          .join('');
      } else {
        allyBars.classList.add('hidden');
      }
    } else if (state.isMiniBossRoom && state.miniBossRef && !state.miniBossRef.dead) {
      const mb = state.miniBossRef;
      bossHud.classList.remove('hidden');
      singleBar.classList.remove('hidden');
      multiBars.classList.add('hidden');
      allyBars.classList.add('hidden');
      document.getElementById('boss-name').textContent = `👑 ${mb.name.toUpperCase()}`;
      document.getElementById('boss-subtitle').textContent = `${mb.subtitle} • Defeat for Noldor Forge Reward!`;
      const barFill = document.getElementById('boss-bar-fill');
      barFill.style.width = `${Math.max(0, (mb.hp / mb.maxHp) * 100)}%`;
      barFill.style.background = 'linear-gradient(90deg, #9a3412, #f59e0b, #fde047)';
      const armorTxt = mb.armor > 0 ? ` (🛡 ${Math.ceil(mb.armor)} Armor)` : '';
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(mb.hp)} / ${mb.maxHp}${armorTxt}`;
    } else {
      bossHud.classList.add('hidden');
      allyBars.classList.add('hidden');
    }

    const boonWrap = document.getElementById('hud-boons');
    const sig = boonsCollected.map((b) => b.name).join('|');
    if (boonWrap.dataset.sig !== sig) {
      boonWrap.dataset.sig = sig;
      boonWrap.innerHTML = boonsCollected
        .map((b) => `<span class="boon-pill" style="border-color:${b.color};color:${b.color};">${b.name}</span>`)
        .join('');
    }

    // Clear bottom-center contextual Interact prompt during runs (Doors, Hidden Caches, Hobbits!)
    if (this.runInteractPrompt && this.runInteractText) {
      let promptLabel = null;
      if (state.hobbitNpc && !state.hobbitNpc.used && state.hobbitNpc.near) {
        promptLabel = `Speak with ${state.hobbitNpc.name}`;
      } else if (state.hiddenProps) {
        const nearProp = state.hiddenProps.find((hp) => !hp.opened && hp.near);
        if (nearProp) {
          promptLabel = nearProp.breakable ? `Search / Smash ${nearProp.label}` : `Search ${nearProp.label}`;
        }
      }
      if (!promptLabel && state.roomCleared && state.doors) {
        const nearDoor = state.doors.find((d) => d.hovered);
        if (nearDoor) promptLabel = `Enter: ${nearDoor.label}`;
      }
      if (promptLabel) {
        this.runInteractPrompt.classList.remove('hidden');
        this.runInteractText.textContent = promptLabel;
      } else {
        this.runInteractPrompt.classList.add('hidden');
      }
    }
  }

  setCooldownOverlay(slotId, remaining, total) {
    const el = document.querySelector(`#${slotId} .cd-overlay`);
    if (!el) return;
    const pct = total > 0 ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0;
    el.style.height = `${pct}%`;
  }

  // ---------------- IN-RUN MODALS ----------------

  openBoonModal(giverId, state, options = {}) {
    this.hideCelebration();
    const { giver, choices, isMiniBossReward, isBossReward } = generateBoonChoices(
      giverId,
      state.rarityBonus,
      state.player,
      state.ownedSkills || {},
      options
    );
    this.modalOverlay.classList.remove('hidden');
    this.modalBox.classList.add('station-modal');
    this.modalBox.scrollTop = 0;

    const ownedList = Object.values(state.ownedSkills || {});
    const exclusiveSummary = Object.values(EXCLUSIVE_GROUPS)
      .map((grp) => {
        const held = ownedList.find((e) => e.def.exclusiveGroup === grp.id);
        return `<span class="slot-tracker-pill ${held ? 'filled' : ''}"><b>${grp.label}:</b> ${
          held ? `${held.def.name}${held.def.maxRank > 1 ? ` (Lv.${held.rank})` : ''}` : 'Empty'
        }</span>`;
      })
      .join('');

    const isSpecial = isMiniBossReward || isBossReward;
    const headerTitle = isBossReward
      ? `🏆 BOSS TRIUMPH • ${giver.name.toUpperCase()}`
      : isMiniBossReward
      ? `👑 NOLDOR FORGE & ${giver.name.toUpperCase()}`
      : giver.name;
    const headerEyebrow = isBossReward
      ? `BOSS VICTORY REWARD • RARE+ GUARANTEED FOR ${state.player.character.name.toUpperCase()} (${state.player.weapon.shortName.toUpperCase()})`
      : isMiniBossReward
      ? `MINI-BOSS SUPERIOR REWARD • RARE+ GUARANTEED FOR ${state.player.character.name.toUpperCase()} (${state.player.weapon.shortName.toUpperCase()})`
      : `${giver.epithet.toUpperCase()} • TAILORED FOR ${state.player.character.name.toUpperCase()} (${state.player.weapon.shortName.toUpperCase()})`;

    this.modalBox.innerHTML = `
      <div class="modal-header">
        ${buildEmblemSVG(isSpecial ? '#fbbf24' : giver.color, isBossReward ? '🏆' : isMiniBossReward ? '⚒' : '★')}
        <div>
          <div class="eyebrow" style="color:${isSpecial ? '#fde047' : giver.color};">${headerEyebrow}</div>
          <h2>${headerTitle}</h2>
          <p class="modal-quote">${isSpecial ? '“Master-crafted in the ancient forges of Eregion — reshape your weapon and strike down the Shadow!”' : giver.quote}</p>
        </div>
      </div>
      <div class="choice-grid" id="boon-choices"></div>
      <div class="active-slots-bar">
        <div class="active-slots-title">ACTIVE EXCLUSIVE SLOTS (CANNOT COMBINE TWO OF THE SAME TYPE):</div>
        <div class="active-slots-row">${exclusiveSummary}</div>
      </div>
    `;

    let picked = false;
    const grid = this.modalBox.querySelector('#boon-choices');
    for (const c of choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `choice-card ${c.isUpgrade ? 'upgrade-card' : ''} ${c.conflictWith ? 'conflict-card' : ''} ${
        c.exclusiveGroup === 'weapon_moveset' ? 'moveset-card' : ''
      }`;
      btn.style.borderColor = c.conflictWith ? '#f97316' : c.isUpgrade ? '#4ade80' : c.rarity.color;

      let statusBanner = '';
      if (c.isUpgrade) {
        statusBanner = `<div class="skill-banner banner-upgrade">⬆ UPGRADE EXISTING SKILL (Lv.${c.currentRank} → Lv.${c.nextRank})</div>`;
      } else if (c.exclusiveGroup === 'weapon_moveset') {
        statusBanner = `<div class="skill-banner banner-moveset">⚒ WEAPON MOVESET TRANSFORMATION</div>`;
      } else if (c.sameFamilyOwned) {
        statusBanner = `<div class="skill-banner banner-synergy">✦ ENHANCES ${c.familyLabel.toUpperCase()} (Stacks with ${c.sameFamilyOwned})</div>`;
      }

      let conflictBanner = '';
      if (c.conflictWith) {
        conflictBanner = `<div class="skill-banner banner-conflict">⚠ INCOMPATIBLE WITH "${c.conflictWith}" — Picking this REPLACES it!</div>`;
      } else if (c.exclusiveMeta && !c.isUpgrade) {
        conflictBanner = `<div class="skill-banner banner-exclusive">🔒 EXCLUSIVE (${c.exclusiveMeta.label}) — Cannot use with: ${c.incompatibleList.join(', ')}</div>`;
      }

      btn.innerHTML = `
        <span class="choice-tag" style="color:${c.rarity.color};">${c.rarity.label} • ${c.slot.toUpperCase()}</span>
        ${statusBanner}
        <h3>${c.name}</h3>
        <p>${c.desc}</p>
        ${conflictBanner}
      `;
      btn.addEventListener('click', () => {
        if (picked) return;
        picked = true;
        const res = applyBoonChoice(state, c);
        sound.playBoon();
        if (res.replacedName) {
          this.showToast(`Replaced "${res.replacedName}" with "${c.name}"!`);
        } else if (c.exclusiveGroup === 'weapon_moveset') {
          this.showToast(`⚒ Weapon Moveset Transformed: ${c.name}!`);
        } else if (res.newRank > 1) {
          this.showToast(`⬆ Upgraded ${c.name} to Lv.${res.newRank}!`);
        }
        this.closeModal();
        this.onResumeCombat();
      });
      grid.appendChild(btn);
    }
  }

  openHobbitModal(npc, state) {
    const enc = npc.encounter;
    this.modalOverlay.classList.remove('hidden');
    this.modalBox.classList.remove('station-modal');

    this.modalBox.innerHTML = `
      <div class="modal-header">
        ${buildEmblemSVG(enc.color, '❧')}
        <div>
          <div class="eyebrow" style="color:${enc.color};">${enc.title.toUpperCase()}</div>
          <h2>${enc.name}</h2>
          <p class="modal-quote">${enc.quote}</p>
        </div>
      </div>
      <div class="choice-grid" id="hobbit-choices"></div>
    `;

    const grid = this.modalBox.querySelector('#hobbit-choices');
    for (const offer of enc.offers) {
      const btn = document.createElement('button');
      btn.className = 'choice-card';
      btn.innerHTML = `
        <span class="choice-tag" style="color:${enc.color};">${offer.tag}</span>
        <h3>${offer.name}</h3>
        <p>${offer.desc}</p>
      `;
      btn.addEventListener('click', () => {
        const prevMax = state.player.maxHp;
        offer.apply(state.player, state.baseMods || state.mods, state);
        if (state.player.maxHp !== prevMax) {
          state.baseMaxHp = (state.baseMaxHp || prevMax) + (state.player.maxHp - prevMax);
        }
        recomputeRunModifiers(state);
        npc.used = true;
        sound.playBoon();
        this.closeModal();
        this.onResumeCombat();
      });
      grid.appendChild(btn);
    }
  }

  openShopModal(npc, state) {
    this.modalOverlay.classList.remove('hidden');
    this.modalBox.classList.remove('station-modal');
    const boughtIds = npc.boughtIds || (npc.boughtIds = new Set());

    const render = () => {
      this.modalBox.innerHTML = `
        <div class="modal-header">
          ${buildEmblemSVG(SHIRE_SHOP.color, '⚖')}
          <div>
            <div class="eyebrow" style="color:${SHIRE_SHOP.color};">${SHIRE_SHOP.title.toUpperCase()} • SILVER PENNIES: ◉ ${state.gold}</div>
            <h2>${SHIRE_SHOP.name}</h2>
            <p class="modal-quote">${SHIRE_SHOP.quote}</p>
          </div>
        </div>
        <div class="choice-grid" id="shop-choices"></div>
        <div class="modal-actions">
          <button id="shop-close" class="primary-cta">LEAVE CART ➔</button>
        </div>
      `;

      const grid = this.modalBox.querySelector('#shop-choices');
      for (const item of SHIRE_SHOP.items) {
        const owned = boughtIds.has(item.id);
        const canAfford = !owned && state.gold >= item.cost;
        const btn = document.createElement('button');
        btn.className = 'choice-card';
        btn.disabled = !canAfford;
        btn.innerHTML = `
          <span class="choice-tag" style="color:${SHIRE_SHOP.color};">${owned ? 'PURCHASED' : 'SHIRE SUPPLY'}</span>
          <h3>${item.name}</h3>
          <p>${item.desc}</p>
          <div class="choice-cost">${owned ? '✓ Taken' : `◉ ${item.cost} Silver Pennies`}</div>
        `;
        btn.addEventListener('click', () => {
          if (!canAfford) return;
          state.gold -= item.cost;
          const prevMax = state.player.maxHp;
          item.apply(state.player, state.baseMods || state.mods, state);
          if (state.player.maxHp !== prevMax) {
            state.baseMaxHp = (state.baseMaxHp || prevMax) + (state.player.maxHp - prevMax);
          }
          recomputeRunModifiers(state);
          boughtIds.add(item.id);
          sound.playBoon();
          render();
        });
        grid.appendChild(btn);
      }

      this.modalBox.querySelector('#shop-close').addEventListener('click', () => {
        this.closeModal();
        this.onResumeCombat();
      });
    };

    render();
  }

  openPauseModal(state) {
    this.activePauseState = state;
    this.activeStationId = null;
    this.modalOverlay.classList.remove('hidden');
    this.modalBox.classList.remove('station-modal');
    this.modalBox.innerHTML = `
      <div class="modal-header">
        ${buildEmblemSVG('#f4d06f', '⚔')}
        <div>
          <div class="eyebrow">PAUSED</div>
          <h2>${state.player.character.name} • ${state.player.weapon.name}</h2>
          <p class="modal-quote">${state.biome.name} — Chamber ${state.chamber}/${state.biome.chambers}</p>
        </div>
      </div>
      <div class="kit-list" style="margin-bottom:14px;">
        <div class="kit-item"><b>Boons Active:</b> ${state.boonsCollected.map((b) => b.name).join(', ') || 'None yet'}</div>
        <div class="kit-item"><b>Foes Slain:</b> ${state.kills} &nbsp;|&nbsp; <b>Mithril Earned:</b> ◆ ${state.mithrilEarned}</div>
      </div>
      ${this.buildControlsReferenceHTML()}
      <div class="modal-actions">
        <button id="pause-hub" class="ghost-btn">Retreat to Rivendell (Keep Mithril)</button>
        <button id="pause-resume" class="primary-cta">RESUME BATTLE (${this.controlScheme.back})</button>
      </div>
    `;
    this.modalBox.querySelector('#pause-resume').addEventListener('click', () => {
      this.closeModal();
      this.onResumeCombat();
    });
    this.modalBox.querySelector('#pause-hub').addEventListener('click', () => {
      if (!state.mithrilBanked) {
        this.save.mithril += state.mithrilEarned;
        state.mithrilBanked = true;
      }
      persistSave(this.save);
      this.closeModal();
      this.onReturnHub();
    });
  }

  openRunSummary(victory, state) {
    this.hideCelebration();
    persistSave(this.save);
    this.modalOverlay.classList.remove('hidden');
    this.modalBox.classList.remove('station-modal');
    const title = victory ? 'MORDOR VANQUISHED!' : state.defeatReason ? 'THE FELLOWSHIP BROKE' : 'FALLEN IN BATTLE';
    const sub = victory
      ? 'Sauron has fallen and light returns to Middle-earth!'
      : state.defeatReason || `Fell at ${state.biome.name} (Combat ${Math.min(3, state.combatWinsInAct + 1)}/3)`;

    const unlockHtml =
      state.newUnlocks.length > 0
        ? `<div class="kit-item" style="border-color:#fde047;background:rgba(251,191,36,0.12);margin-bottom:14px;">
            <b>NEW UNLOCKS:</b><br/>${state.newUnlocks.map((u) => `✦ ${u}`).join('<br/>')}
          </div>`
        : '';

    const mirrorTipHtml =
      !this.ensureOnboarding().mirrorGuided
        ? `<div class="kit-item" style="border-color:#7dd3fc;background:rgba(56,189,248,0.14);margin-bottom:14px;">
            <b>✦ SHRINE OF SKILLS IN RIVENDELL:</b> Return to Rivendell and visit the <b>Mirror of Galadriel (Southwest)</b> to spend your <b>◆ ${this.save.mithril} Mithril</b> on permanent Hero upgrades!
          </div>`
        : '';

    this.modalBox.innerHTML = `
      <div class="modal-header">
        ${buildEmblemSVG(victory ? '#fde047' : '#ef4444', victory ? '♛' : '☠')}
        <div>
          <div class="eyebrow" style="color:${victory ? '#fde047' : '#f87171'};">${victory ? 'VICTORY' : 'RETURN TO RIVENDELL'}</div>
          <h2>${title}</h2>
          <p class="modal-quote">${sub}</p>
        </div>
      </div>
      ${unlockHtml}
      ${mirrorTipHtml}
      <div class="stat-chips" style="margin-bottom:16px;">
        <div class="stat-chip"><span>Hero &amp; Arm</span><b>${state.player.character.name} (${state.player.weapon.shortName})</b></div>
        <div class="stat-chip"><span>Foes Slain</span><b>${state.kills}</b></div>
        <div class="stat-chip"><span>Mithril Gained</span><b>◆ ${state.mithrilEarned}</b></div>
      </div>
      <div class="modal-actions">
        <button id="summary-hub" class="primary-cta">RETURN TO RIVENDELL ➔</button>
      </div>
    `;

    this.modalBox.querySelector('#summary-hub').addEventListener('click', () => {
      this.closeModal();
      this.onReturnHub();
    });
  }

  closeModal() {
    this.activeStationId = null;
    this.activePauseState = null;
    this.activeSpecialModal = null;
    this.modalOverlay.classList.add('hidden');
    this.modalBox.classList.remove('station-modal');
  }

  showCelebration(cel) {
    if (!this.celebrationBanner) return;
    const inner = document.getElementById('celebration-inner');
    const crest = document.getElementById('celebration-crest');
    const eyebrow = document.getElementById('celebration-eyebrow');
    const title = document.getElementById('celebration-title');
    const sub = document.getElementById('celebration-subtitle');
    const rewards = document.getElementById('celebration-rewards');

    const isBoss = cel.type === 'boss_victory';
    const isMb = cel.type === 'miniboss_clear';

    inner.className = `celebration-inner ${isBoss ? 'celebration-boss' : isMb ? 'celebration-miniboss' : 'celebration-room'}`;
    crest.textContent = isBoss ? '🏆' : isMb ? '👑' : '✦';
    eyebrow.textContent = cel.eyebrow || '';
    title.textContent = cel.title || 'CHAMBER CLEARED!';
    sub.textContent = cel.subtitle || '';

    const chips = [];
    if (cel.mithril > 0) {
      chips.push(`<span class="cel-chip cel-mithril">◆ +${cel.mithril} Mithril Shards</span>`);
    }
    if (cel.unlocks && cel.unlocks.length > 0) {
      for (const u of cel.unlocks) {
        chips.push(`<span class="cel-chip cel-unlock">✦ ${u}</span>`);
      }
    }
    rewards.innerHTML = chips.join('');

    // Restart CSS entrance animation cleanly
    this.celebrationBanner.classList.remove('hidden');
    inner.style.animation = 'none';
    void inner.offsetWidth;
    inner.style.animation = '';
  }

  hideCelebration() {
    if (this.celebrationBanner) {
      this.celebrationBanner.classList.add('hidden');
    }
  }

  showBossIntro(def) {
    document.getElementById('boss-intro-sub').textContent = def.subtitle;
    document.getElementById('boss-intro-title').textContent = def.name;
    document.getElementById('boss-intro-quote').textContent = def.quote;
    this.bossIntro.classList.remove('hidden');
    clearTimeout(this._bossTimer);
    this._bossTimer = setTimeout(() => {
      this.bossIntro.classList.add('hidden');
    }, 2650);
  }

  showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }
}
