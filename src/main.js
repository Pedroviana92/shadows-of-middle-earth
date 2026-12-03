import { loadSave, loadSlot, createNewSlot, persistSave } from './engine/save.js';
import { VFXManager } from './engine/particles.js';
import { GameRenderer } from './engine/renderer.js';
import { CombatEngine } from './engine/combat.js';
import { InputManager } from './engine/input.js';
import { GameUI } from './ui/ui.js';
import { sound } from './engine/audio.js';

const canvas = document.getElementById('game-canvas');
const renderer = new GameRenderer(canvas);
const vfx = new VFXManager();
let save = loadSave();

let mode = 'title'; // 'title' | 'hub' | 'run'

function applyActiveSave(nextSave) {
  save = nextSave;
  combat.save = save;
  ui.setSave(save);
  if (window.__LOTR_GAME__) window.__LOTR_GAME__.save = save;
}

function showTitleScreen() {
  if (mode === 'hub' || mode === 'run') {
    persistSave(save);
  }
  mode = 'title';
  combat.enterHub(save.selectedHeroId, save.selectedWeaponId);
  combat.pauseForModal();
  ui.showTitleScreen();
}

function getOnboardingState() {
  if (!save.onboarding || typeof save.onboarding !== 'object') {
    const hasRuns = (save.stats && save.stats.runsAttempted > 0) || false;
    save.onboarding = {
      introSeen: false,
      pickedHero: hasRuns,
      pickedWeapon: hasRuns,
      completed: hasRuns,
    };
  }
  return save.onboarding;
}

function syncOnboardingTarget() {
  if (!combat.state || !combat.state.isHub) return;
  const ob = getOnboardingState();
  const runsAttempted = (save.stats && save.stats.runsAttempted) || 0;
  combat.state.onboardingTarget = !ob.completed
    ? !ob.pickedHero
      ? 'heroes'
      : !ob.pickedWeapon
      ? 'weapons'
      : 'embark'
    : runsAttempted >= 1 && !ob.mirrorGuided
    ? 'mirror'
    : null;
}

function embarkFromHub() {
  const ob = getOnboardingState();
  if (!ob.completed) {
    if (!ob.pickedHero) {
      combat.pauseForModal();
      ui.showToast('Step 1: Choose your Character at the Fellowship Council before entering the rooms!');
      ui.openHubStationModal('heroes');
      return;
    }
    if (!ob.pickedWeapon) {
      combat.pauseForModal();
      ui.showToast('Step 2: Choose your Weapon at the Armory of Rivendell before entering the rooms!');
      ui.openHubStationModal('weapons');
      return;
    }
    ob.completed = true;
    ob.introSeen = true;
    persistSave(save);
  }

  const heroId = save.selectedHeroId;
  const weaponId = save.selectedWeaponId;
  if (!save.unlockedHeroes.includes(heroId)) {
    ui.showToast('Selected hero is locked! Visit the Fellowship Council to choose an unlocked hero.');
    return;
  }
  if (!save.unlockedWeapons.includes(weaponId)) {
    ui.showToast('Selected weapon is locked! Visit the Armory of Rivendell to choose an unlocked weapon.');
    return;
  }
  mode = 'run';
  ui.closeModal();
  sound.playBoon();
  combat.startRun(heroId, weaponId, Boolean(save.oneRingUnlocked && save.equipOneRing));
  ui.showHUD(combat.state.player);
}

function enterRivendellHub() {
  mode = 'hub';
  ui.closeModal();
  combat.enterHub(save.selectedHeroId, save.selectedWeaponId);
  syncOnboardingTarget();
  ui.showHubHUD(combat.state);
  const ob = getOnboardingState();
  if (!ob.introSeen) {
    combat.pauseForModal();
    ui.openPrologueModal();
  } else if (ob.completed && save.stats && save.stats.runsAttempted >= 1 && !ob.mirrorGuided) {
    ui.showToast('✦ Walk Southwest to the Mirror of Galadriel to spend your Mithril on permanent Hero skills!');
  }
}

const ui = new GameUI({
  save,
  onStartRun: () => embarkFromHub(),
  onReturnHub: () => enterRivendellHub(),
  onResumeCombat: () => {
    if (combat.state) combat.state.hitStop = 0;
    combat.paused = false;
    syncOnboardingTarget();
  },
  onSelectionChange: (heroId, weaponId) => {
    if (mode === 'hub' && combat.state && combat.state.isHub) {
      combat.refreshHubLoadout(heroId, weaponId);
      syncOnboardingTarget();
      ui.refreshHubHUD(combat.state);
    }
  },
  onOpenHubStationFromBtn: (stationId) => {
    if (mode !== 'hub') return;
    if (stationId === 'embark') {
      embarkFromHub();
      return;
    }
    combat.pauseForModal();
    ui.openHubStationModal(stationId);
  },
  onOpenPrologue: () => {
    combat.pauseForModal();
    ui.openPrologueModal();
  },
  onOpenControls: () => {
    combat.pauseForModal();
    ui.openControlsModal();
  },
  onRunInteractClick: () => {
    if (mode === 'run' && !combat.paused) {
      combat.tryInteract();
    }
  },
  onLoadSlot: (slotId) => {
    applyActiveSave(loadSlot(slotId));
    sound.playBoon();
    enterRivendellHub();
  },
  onNewSlot: (slotId) => {
    applyActiveSave(createNewSlot(slotId));
    sound.playBoon();
    enterRivendellHub();
  },
  onOpenTitleScreen: () => {
    showTitleScreen();
  },
});

const combat = new CombatEngine({
  vfx,
  save,
  callbacks: {
    onOpenBoon: (giverId, opts) => ui.openBoonModal(giverId, combat.state, opts),
    onOpenHobbit: (npc) => ui.openHobbitModal(npc, combat.state),
    onOpenShop: (npc) => ui.openShopModal(npc, combat.state),
    onOpenHubStation: (stationId) => ui.openHubStationModal(stationId),
    onHubEmbark: () => embarkFromHub(),
    onBossIntro: (def) => ui.showBossIntro(def),
    onCelebration: (cel) => {
      ui.showCelebration(cel);
      input.vibrate(cel && cel.kind === 'boss' ? 240 : 110, 0.4, 0.7);
    },
    onCelebrationEnd: () => ui.hideCelebration(),
    onRunEnd: (victory, state) => ui.openRunSummary(victory, state),
    onToast: (msg) => ui.showToast(msg),
    onRumble: (dur, weak, strong) => input.vibrate(dur, weak, strong),
  },
});

const input = new InputManager({
  onModeChange: (scheme) => {
    combat.setInputMode(scheme.mode);
    ui.setControlScheme(scheme, combat.state);
  },
  onToast: (msg) => ui.showToast(msg),
});

function handleCloseModalAction() {
  if (ui.modalOverlay.classList.contains('hidden')) return;
  if (ui.activeSpecialModal === 'prologue') {
    const ob = getOnboardingState();
    ob.introSeen = true;
    persistSave(save);
    ui.closeModal();
    ui.renderOnboardingChecklist();
    combat.paused = false;
    return;
  }
  if (mode === 'title') {
    ui.closeModal();
    return;
  }
  if (mode === 'hub' || ui.activeSpecialModal === 'controls') {
    ui.closeModal();
    combat.paused = false;
    syncOnboardingTarget();
    return;
  }
  if (document.getElementById('pause-resume') || document.getElementById('shop-close')) {
    ui.closeModal();
    combat.paused = false;
  }
}

function handleTogglePauseAction() {
  if (mode === 'hub') {
    handleCloseModalAction();
    return;
  }
  if (!combat.paused) {
    combat.paused = true;
    ui.openPauseModal(combat.state);
  } else {
    handleCloseModalAction();
  }
}

function setupInputs() {
  window.addEventListener('resize', () => renderer.resize());
  renderer.resize();

  // Safari, Firefox & Chrome AudioContext unlock on any direct user gesture
  const unlockAudio = () => sound.unlock();
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('mousedown', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });

  // Prevent stuck movement/charge when alt-tabbing or losing window focus in Safari/Chrome/Firefox
  const releaseAllInputs = () => {
    combat.keys.clear();
    if (combat.mouse.leftDown) {
      combat.mouse.leftDown = false;
      combat.releaseAttackHold();
    }
  };
  window.addEventListener('blur', releaseAllInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAllInputs();
  });

  // Prevent HUD buttons from keeping focus so pressing SPACE to Dash never re-clicks Mute/Controls in Firefox/Safari!
  document.addEventListener('click', (e) => {
    const btn = e.target && typeof e.target.closest === 'function' ? e.target.closest('button') : null;
    if (btn && !btn.closest('#modal-box') && !btn.closest('#title-panel')) {
      btn.blur();
    }
  });

  window.addEventListener('keydown', (e) => {
    sound.unlock();
    input.notifyKeyboardActivity();
    combat.keys.add(e.code);

    if (e.code === 'Escape') {
      handleTogglePauseAction();
      return;
    }

    if (combat.paused) return;

    // Prevent arrow keys & Space from scrolling or clicking focused UI buttons during gameplay in Safari/Firefox
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }

    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      combat.tryDash();
    } else if (e.code === 'KeyJ' && !e.repeat) {
      combat.beginAttackHold();
    } else if (e.code === 'KeyK') {
      combat.trySpecial();
    } else if (e.code === 'KeyQ') {
      combat.tryCast();
    } else if (e.code === 'KeyR') {
      combat.toggleOneRing();
    } else if (e.code === 'KeyE') {
      combat.tryInteract();
    }
  });

  window.addEventListener('keyup', (e) => {
    combat.keys.delete(e.code);
    if (e.code === 'KeyJ') {
      combat.releaseAttackHold();
    }
  });

  const getCanvasCoords = (e) => {
    const rect = canvas.getBoundingClientRect();
    return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
  };

  canvas.addEventListener('mousemove', (e) => {
    const { sx, sy } = getCanvasCoords(e);
    input.notifyMouseActivity(sx, sy, false);
    combat.mouse.sx = sx;
    combat.mouse.sy = sy;
  });

  canvas.addEventListener('mousedown', (e) => {
    const { sx, sy } = getCanvasCoords(e);
    input.notifyMouseActivity(sx, sy, true);
    if (combat.paused) return;
    combat.mouse.sx = sx;
    combat.mouse.sy = sy;
    if (e.button === 0) {
      combat.mouse.leftDown = true;
      combat.beginAttackHold();
    } else if (e.button === 2) {
      combat.trySpecial();
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      combat.mouse.leftDown = false;
      combat.releaseAttackHold();
    }
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  document.getElementById('btn-pause').addEventListener('click', () => {
    if (mode === 'run' && !combat.paused) {
      combat.paused = true;
      ui.openPauseModal(combat.state);
    }
  });

  window.addEventListener('beforeunload', () => {
    if (mode !== 'title') persistSave(save);
  });
}

window.__LOTR_GAME__ = { combat, save, ui, input, showTitleScreen, enterRivendellHub, embarkFromHub };

setupInputs();
ui.setControlScheme(input.getScheme(), combat.state);
showTitleScreen();

let lastTime = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  try {
    const modalOpen = mode === 'title' || !ui.modalOverlay.classList.contains('hidden');
    input.poll(dt, {
      combat,
      ui,
      mode,
      modalOpen,
      onTogglePause: handleTogglePauseAction,
      onCloseModal: handleCloseModalAction,
    });
    combat.setGamepadState(input.state);

    if (combat.state) {
      if (mode !== 'title') {
        combat.update(dt, renderer);
      }
      renderer.render(combat.state, dt);
      if (mode === 'run') {
        ui.updateHUD(combat.state);
      } else if (mode === 'hub') {
        ui.updateHubHUD(combat.state);
      }
    }
  } catch (err) {
    console.error('Game loop error:', err);
  }
}
requestAnimationFrame(loop);
