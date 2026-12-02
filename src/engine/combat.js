import { getCharacterById } from '../data/characters.js';
import { getWeaponById, getWeaponAffinity } from '../data/weapons.js';
import { getHeroMirrorSkills } from '../data/mirror.js';
import { BIOMES, ROOM_LAYOUTS, RIVENDELL_BIOME } from '../data/biomes.js';
import { ENEMY_TYPES, MINIBOSS_TYPES, BOSS_DEFINITIONS, pickMiniBossForAct } from '../data/enemies.js';
import { BOON_GIVERS, createDefaultModifiers, recomputeRunModifiers } from '../data/boons.js';
import { HOBBIT_ENCOUNTERS, SHIRE_SHOP } from '../data/hobbits.js';
import { ARENA, BOSS_ARENA, HUB_ARENA, clampToArena } from './renderer.js';
import { getControlScheme } from './input.js';
import { sound } from './audio.js';
import { unlockBossRewards, getHeroSkillRank, persistSave, recordEncounter } from './save.js';

function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function angleBetween(x1, y1, x2, y2) {
  return Math.atan2(y2 - y1, x2 - x1);
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Smooth Circle-vs-AABB corridor wall sliding collision
function resolveWallCollision(x, y, radius, walls) {
  let rx = x;
  let ry = y;
  let hit = false;
  if (!walls || walls.length === 0) return { x: rx, y: ry, hit: false };

  for (let pass = 0; pass < 2; pass++) {
    for (const w of walls) {
      const halfW = w.w * 0.5;
      const halfH = w.h * 0.5;
      const minX = w.x - halfW;
      const maxX = w.x + halfW;
      const minY = w.y - halfH;
      const maxY = w.y + halfH;

      const closestX = Math.max(minX, Math.min(rx, maxX));
      const closestY = Math.max(minY, Math.min(ry, maxY));
      const dx = rx - closestX;
      const dy = ry - closestY;
      const dSq = dx * dx + dy * dy;

      if (dSq < radius * radius) {
        hit = true;
        if (dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const overlap = radius - d;
          rx += (dx / d) * overlap;
          ry += (dy / d) * overlap;
        } else {
          const penLeft = Math.abs(rx - minX);
          const penRight = Math.abs(maxX - rx);
          const penTop = Math.abs(ry - minY);
          const penBottom = Math.abs(maxY - ry);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) rx = minX - radius;
          else if (minPen === penRight) rx = maxX + radius;
          else if (minPen === penTop) ry = minY - radius;
          else ry = maxY + radius;
        }
      }
    }
  }
  return { x: rx, y: ry, hit };
}

function pointHitsWalls(x, y, radius, walls) {
  if (!walls || walls.length === 0) return false;
  for (const w of walls) {
    const halfW = w.w * 0.5;
    const halfH = w.h * 0.5;
    const closestX = Math.max(w.x - halfW, Math.min(x, w.x + halfW));
    const closestY = Math.max(w.y - halfH, Math.min(y, w.y + halfH));
    const dx = x - closestX;
    const dy = y - closestY;
    if (dx * dx + dy * dy < radius * radius) return true;
  }
  return false;
}

export class CombatEngine {
  constructor({ vfx, save, callbacks }) {
    this.vfx = vfx;
    this.save = save;
    this.callbacks = callbacks;
    this.state = null;
    this.keys = new Set();
    this.mouse = { sx: 0, sy: 0, wx: 0, wy: 0, leftDown: false };
    this.inputMode = 'keyboard';
    this.gamepad = {
      moveX: 0,
      moveY: 0,
      aimX: 0,
      aimY: 0,
      aimActive: false,
      attackHeld: false,
    };
    this.paused = false;
  }

  setInputMode(mode) {
    this.inputMode = mode || 'keyboard';
    if (this.state) this.state.inputMode = this.inputMode;
  }

  setGamepadState(gpState) {
    if (!gpState) return;
    this.gamepad.moveX = gpState.moveX || 0;
    this.gamepad.moveY = gpState.moveY || 0;
    this.gamepad.aimX = gpState.aimX || 0;
    this.gamepad.aimY = gpState.aimY || 0;
    this.gamepad.aimActive = Boolean(gpState.aimActive);
    this.gamepad.attackHeld = Boolean(gpState.attackHeld);
  }

  triggerRumble(durationMs, weak, strong) {
    if (this.callbacks && typeof this.callbacks.onRumble === 'function') {
      this.callbacks.onRumble(durationMs, weak, strong);
    }
  }

  // Hades-style soft target magnetism when attacking on controller without pushing the Right Stick
  autoAimControllerTarget() {
    if (this.inputMode === 'keyboard' || this.gamepad.aimActive || !this.state) return;
    const s = this.state;
    const p = s.player;
    let best = null;
    let bestScore = Infinity;
    for (const e of s.enemies || []) {
      if (e.dead || e.invisible) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d > 420) continue;
      const ang = angleBetween(p.x, p.y, e.x, e.y);
      const diff = Math.abs(Math.atan2(Math.sin(ang - p.aimAngle), Math.cos(ang - p.aimAngle)));
      const score = d * (1 + diff * 0.45);
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    if (best) {
      p.aimAngle = angleBetween(p.x, p.y, best.x, best.y);
      this.mouse.wx = best.x;
      this.mouse.wy = best.y;
    }
  }

  buildLoadout(heroId, weaponId = 'sword', useOneRing = false) {
    const character = getCharacterById(heroId);
    const weapon = getWeaponById(weaponId || character.defaultWeaponId || 'sword');
    const affinity = getWeaponAffinity(character, weapon.id);
    const mods = createDefaultModifiers();

    // Apply THIS character's specific Mirror of Galadriel upgrades!
    const mirrorCtx = {
      mods,
      bonusHp: 0,
      deathDefiances: 0,
      startGold: 25,
      rarityBonus: 0,
    };
    const heroSkills = getHeroMirrorSkills(character.id);
    for (const skill of heroSkills) {
      const rank = getHeroSkillRank(this.save, character.id, skill.id);
      if (rank > 0) {
        skill.apply(rank, mirrorCtx);
      }
    }

    if (character.id === 'gandalf') {
      mods.castCdMult *= 0.85;
    }

    const maxHp = character.stats.maxHp + mirrorCtx.bonusHp;
    return { character, weapon, affinity, mods, mirrorCtx, maxHp };
  }

  enterHub(heroId, weaponId = 'sword') {
    const useOneRing = Boolean(this.save.oneRingUnlocked && this.save.equipOneRing);
    const { character, weapon, affinity, mods, mirrorCtx, maxHp } = this.buildLoadout(heroId, weaponId, useOneRing);

    const player = {
      character,
      weapon,
      affinity,
      x: 0,
      y: 65,
      vx: 0,
      vy: 0,
      radius: 22,
      aimAngle: -Math.PI / 2,
      hp: maxHp,
      maxHp,
      shield: mods.roomShield,
      deathDefiances: mirrorCtx.deathDefiances,
      comboStep: 0,
      comboResetTimer: 0,
      attackCd: 0,
      attackAnim: 0,
      isCharging: false,
      chargeTime: 0,
      chargeRequired: 0.52,
      chargeReady: false,
      chargeReadyPinged: false,
      specialCd: 0,
      castCd: 0,
      dashCd: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: 0,
      dashStrikeWindow: 0,
      invulnTimer: 0,
      furyTimer: 0,
      hasOneRing: useOneRing,
      ringActive: false,
      ringTimer: 0,
      ringMaxDuration: 6.0,
      ringCooldown: 0,
      ringMaxCooldown: 13.0,
      ringDrainAccum: 0,
    };

    const dummy = {
      id: 'rivendell_training_dummy',
      typeId: 'training_dummy',
      name: 'Orc Training Dummy',
      isBoss: false,
      isDummy: true,
      x: 195,
      y: 85,
      vx: 0,
      vy: 0,
      radius: 23,
      hp: 9999,
      maxHp: 9999,
      armor: 0,
      maxArmor: 0,
      speed: 0,
      damage: 0,
      color: '#b48a5a',
      accent: '#fde047',
      angle: Math.PI,
      state: 'idle',
      hitFlash: 0,
      chillTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      stunTimer: 0,
      wobble: 0,
      hitCount: 0,
      dead: false,
      seed: 1.4,
    };

    this.state = {
      isHub: true,
      inputMode: this.inputMode,
      bounds: HUB_ARENA,
      actIndex: 0,
      chamber: 0,
      combatWinsInAct: 0,
      isBonusRoom: false,
      biome: RIVENDELL_BIOME,
      oneRingUnlocked: Boolean(this.save.oneRingUnlocked),
      equipOneRing: Boolean(this.save.equipOneRing),
      player,
      mods,
      boonsCollected: [],
      rarityBonus: mirrorCtx.rarityBonus,
      gold: mirrorCtx.startGold,
      mithrilEarned: 0,
      mithrilBanked: false,
      kills: 0,
      newUnlocks: [],
      enemies: [dummy],
      projectiles: [],
      pillars: [
        { x: -245, y: -245, radius: 24, height: 84, style: 'column' },
        { x: 245, y: -245, radius: 24, height: 84, style: 'column' },
      ],
      braziers: [
        { x: -125, y: -300 },
        { x: 125, y: -300 },
        { x: -490, y: -115 },
        { x: 490, y: -115 },
        { x: -440, y: 245 },
        { x: 440, y: 245 },
      ],
      hubTrees: [
        { x: -535, y: -195, scale: 1.05 },
        { x: 535, y: -195, scale: 1.05 },
        { x: -555, y: 125, scale: 0.96 },
        { x: 555, y: 125, scale: 0.96 },
        { x: -200, y: -335, scale: 0.88 },
        { x: 200, y: -335, scale: 0.88 },
      ],
      hubStations: [
        {
          id: 'embark',
          x: 0,
          y: -330,
          icon: '➔',
          label: 'Gates of Rivendell',
          actionLabel: 'Begin Journey to Mordor',
          color: '#fbbf24',
          near: false,
        },
        {
          id: 'heroes',
          x: -360,
          y: -40,
          icon: '⚔',
          label: 'Fellowship Council',
          actionLabel: 'Select Hero',
          color: '#34d399',
          near: false,
        },
        {
          id: 'weapons',
          x: 360,
          y: -40,
          icon: '🗡',
          label: 'Armory of Rivendell',
          actionLabel: 'Choose Weapon',
          color: '#f59e0b',
          near: false,
        },
        {
          id: 'mirror',
          x: -330,
          y: 210,
          icon: '✦',
          label: 'Mirror of Galadriel',
          actionLabel: 'Upgrade Hero Skills',
          color: '#7dd3fc',
          near: false,
        },
        {
          id: 'one_ring',
          x: 330,
          y: 210,
          icon: '💍',
          label: 'Pedestal of the Ring',
          actionLabel: 'Inspect One Ring',
          color: '#fde047',
          near: false,
        },
        {
          id: 'codex',
          x: 0,
          y: 270,
          icon: '📜',
          label: "Elrond's Chronicle",
          actionLabel: 'Quest & Bosses',
          color: '#f472b6',
          near: false,
        },
      ],
      hazards: [],
      barrels: [],
      treasures: [],
      decor: [
        { x: -165, y: -330, type: 'banner', color: '#f4d06f' },
        { x: 165, y: -330, type: 'banner', color: '#f4d06f' },
      ],
      protectedAllies: [],
      defeatReason: null,
      sauronRingAnim: null,
      layout: { id: 'rivendell', label: 'Rivendell Courtyard', floorPattern: 'rivendell_mosaic' },
      pendingWave2: null,
      wave2Triggered: false,
      hazardTickTimer: 0,
      doors: [],
      pickups: [],
      portals: [],
      hobbitNpc: null,
      roomCleared: false,
      rewardClaimed: false,
      currentReward: null,
      isBossRoom: false,
      bossShared: null,
      nazgulShiftTimer: 9.0,
      nazgulRespawnTimer: 0,
      hitStop: 0,
      shake: 0,
      damageFlash: 0,
      ringActive: false,
      vfx: this.vfx,
      elapsed: 0,
    };

    this.paused = false;
    this.vfx.clearCombat();
    this.vfx.seedAmbient(1800, 1200, RIVENDELL_BIOME.palette.particleColor, 55);
    sound.startAmbient('hub');
  }

  refreshHubLoadout(heroId, weaponId) {
    if (!this.state || !this.state.isHub) return;
    const s = this.state;
    const p = s.player;
    const useOneRing = Boolean(this.save.oneRingUnlocked && this.save.equipOneRing);
    const { character, weapon, affinity, mods, mirrorCtx, maxHp } = this.buildLoadout(heroId, weaponId, useOneRing);

    p.character = character;
    p.weapon = weapon;
    p.affinity = affinity;
    p.maxHp = maxHp;
    p.hp = maxHp;
    p.shield = mods.roomShield;
    p.deathDefiances = mirrorCtx.deathDefiances;
    p.hasOneRing = useOneRing;
    s.mods = mods;
    s.oneRingUnlocked = Boolean(this.save.oneRingUnlocked);
    s.equipOneRing = Boolean(this.save.equipOneRing);

    this.vfx.spawnShockwave(p.x, p.y, 78, weapon.glow || '#fde047', 0.34, 4.5);
    this.vfx.spawnBurst(p.x, p.y - 18, weapon.glow || '#fde047', 16, 140, 3.6, 0.4);
  }

  getNearHubStation() {
    if (!this.state || !this.state.isHub || !this.state.hubStations) return null;
    const p = this.state.player;
    let best = null;
    let bestDist = 112;
    for (const st of this.state.hubStations) {
      const d = dist(p.x, p.y, st.x, st.y);
      if (d < bestDist) {
        bestDist = d;
        best = st;
      }
    }
    return best;
  }

  startRun(heroId, weaponId = 'sword', useOneRing = false) {
    const { character, weapon, affinity, mods, mirrorCtx, maxHp } = this.buildLoadout(heroId, weaponId, useOneRing);

    const player = {
      character,
      weapon,
      affinity,
      x: 0,
      y: 200,
      vx: 0,
      vy: 0,
      radius: 22,
      aimAngle: -Math.PI / 2,
      hp: maxHp,
      maxHp,
      shield: mods.roomShield,
      deathDefiances: mirrorCtx.deathDefiances,
      comboStep: 0,
      comboResetTimer: 0,
      attackCd: 0,
      attackAnim: 0,
      isCharging: false,
      chargeTime: 0,
      chargeRequired: 0.52,
      chargeReady: false,
      chargeReadyPinged: false,
      specialCd: 0,
      castCd: 0,
      dashCd: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: 0,
      dashStrikeWindow: 0,
      invulnTimer: 0,
      furyTimer: 0,
      hasOneRing: Boolean(this.save.oneRingUnlocked && useOneRing),
      ringActive: false,
      ringTimer: 0,
      ringMaxDuration: 6.0,
      ringCooldown: 0,
      ringMaxCooldown: 13.0,
      ringDrainAccum: 0,
    };

    this.save.stats.runsAttempted += 1;

    this.state = {
      isHub: false,
      inputMode: this.inputMode,
      bounds: ARENA,
      actIndex: 0,
      chamber: 1,
      combatWinsInAct: 0,
      miniBossSeenInAct: false,
      isMiniBossRoom: false,
      miniBossRef: null,
      isBonusRoom: false,
      biome: BIOMES[0],
      player,
      baseMods: { ...mods },
      baseMaxHp: maxHp,
      appliedBonusDefiances: 0,
      ownedSkills: {},
      mods,
      boonsCollected: [],
      rarityBonus: mirrorCtx.rarityBonus,
      gold: mirrorCtx.startGold,
      mithrilEarned: 0,
      mithrilBanked: false,
      kills: 0,
      newUnlocks: [],
      enemies: [],
      projectiles: [],
      walls: [],
      pillars: [],
      braziers: [],
      hazards: [],
      barrels: [],
      treasures: [],
      hiddenProps: [],
      decor: [],
      protectedAllies: [],
      defeatReason: null,
      sauronRingAnim: null,
      celebration: null,
      layout: null,
      pendingWave2: null,
      wave2Triggered: false,
      hazardTickTimer: 0,
      doors: [],
      pickups: [],
      portals: [],
      hobbitNpc: null,
      roomCleared: false,
      rewardClaimed: false,
      currentReward: null,
      isBossRoom: false,
      bossShared: null,
      nazgulShiftTimer: 10.5,
      nazgulRespawnTimer: 0,
      hitStop: 0,
      shake: 0,
      damageFlash: 0,
      ringActive: false,
      vfx: this.vfx,
      elapsed: 0,
    };

    this.paused = false;
    this.enterChamber(0, 1, { type: 'boon', giverId: this.randomGiverId() });
  }

  randomGiverId() {
    const keys = Object.keys(BOON_GIVERS);
    return keys[Math.floor(Math.random() * keys.length)];
  }

  enterChamber(actIndex, chamber, rewardInfo) {
    const s = this.state;
    const isNewAct = actIndex !== s.actIndex || (chamber === 1 && s.combatWinsInAct >= 3);
    if (isNewAct) {
      s.combatWinsInAct = 0;
      s.miniBossSeenInAct = false;
    }
    s.actIndex = actIndex;
    s.chamber = chamber;
    s.biome = BIOMES[actIndex];
    const isBonus = Boolean(rewardInfo && (rewardInfo.type === 'hobbit' || rewardInfo.type === 'shop'));
    s.isBonusRoom = isBonus;
    s.isMiniBossRoom = false;
    s.miniBossRef = null;
    // Boss chamber triggers strictly from the Boss door (unlocked only after 3 combat wins in the Act!)
    s.isBossRoom = Boolean(rewardInfo && rewardInfo.type === 'boss');
    // Sprawling Children-of-Morta-scale dungeon for combat rooms; focused colosseum for Boss & Hobbit rooms!
    s.bounds = s.isBossRoom || isBonus ? BOSS_ARENA : ARENA;
    s.exploredCells = new Set();
    s.enemies = [];
    s.projectiles = [];
    s.pickups = [];
    s.portals = [];
    s.doors = [];
    s.protectedAllies = [];
    s.sauronRingAnim = null;
    s.celebration = null;
    s.defeatReason = null;
    s.hobbitNpc = null;
    s.roomCleared = false;
    s.rewardClaimed = false;
    s.currentReward = rewardInfo || { type: 'boon', giverId: this.randomGiverId() };
    s.bossShared = null;
    s.nazgulShiftTimer = 9.0;
    s.nazgulRespawnTimer = 0;
    s.pendingWave2 = null;
    s.pendingWaves = [];
    s.waveNumber = 1;
    s.totalWaves = 1;
    s.wave2Triggered = false;
    s.allyWarnCooldown = 0;
    s.hazardTickTimer = 0;
    s.hitStop = 0;
    s.shake = 0;

    if (actIndex + 1 > this.save.stats.bestActReached) {
      this.save.stats.bestActReached = actIndex + 1;
    }

    // Spawn player in the southern entrance cavern of the sprawling dungeon!
    s.player.x = 0;
    s.player.y = s.bounds.ry - 165;
    s.player.vx = 0;
    s.player.vy = 0;
    const startCx = Math.floor(s.player.x / 200);
    const startCy = Math.floor(s.player.y / 200);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        s.exploredCells.add(`${startCx + dx},${startCy + dy}`);
      }
    }
    s.player.isCharging = false;
    s.player.chargeTime = 0;
    s.player.chargeReady = false;
    s.player.shield = Math.max(s.player.shield, s.mods.roomShield);

    this.vfx.clearCombat();
    this.vfx.seedAmbient(s.bounds.rx * 2.2, s.bounds.ry * 2.2, s.biome.palette.particleColor, 85);
    const musicTrack = isBonus ? 'hobbit' : s.isBossRoom ? 'boss' : s.biome.id;
    sound.startAmbient(musicTrack);

    // Pick distinct layout per combat room (1..3) so every combat chamber in an Act looks unique!
    const layoutSlot = isBonus ? 1 : s.combatWinsInAct > 0 ? Math.min(3, s.combatWinsInAct + 1) : chamber;
    this.buildArenaProps(s.biome, s.isBossRoom, layoutSlot);

    if (s.isBossRoom) {
      this.spawnBoss(s.biome.bossId);
    } else if (isBonus) {
      this.spawnHobbitRoom(rewardInfo.type);
    } else {
      this.spawnCombatWave();
    }
  }

  findSafeSpawn(x, y, radius = 26) {
    const s = this.state;
    const bounds = s.bounds || ARENA;
    let pos = clampToArena(x, y, radius + 24, bounds);
    if (s.walls && s.walls.length > 0) {
      const res = resolveWallCollision(pos.x, pos.y, radius + 14, s.walls);
      pos = clampToArena(res.x, res.y, radius + 20, bounds);
    }
    for (const pil of s.pillars || []) {
      const dx = pos.x - pil.x;
      const dy = pos.y - pil.y;
      const d = Math.hypot(dx, dy);
      const minD = radius + pil.radius + 10;
      if (d < minD && d > 0.001) {
        pos.x = pil.x + (dx / d) * minD;
        pos.y = pil.y + (dy / d) * minD;
      }
    }
    return clampToArena(pos.x, pos.y, radius + 20, bounds);
  }

  buildArenaProps(biome, isBossRoom, chamber = 1) {
    const s = this.state;
    const layoutId = isBossRoom
      ? biome.bossLayout
      : biome.layouts[(chamber - 1) % biome.layouts.length];
    const layout = ROOM_LAYOUTS[layoutId] || ROOM_LAYOUTS.moria_narrow_halls;

    s.layout = layout;
    s.walls = (layout.walls || []).map((w) => ({ ...w }));
    s.pillars = layout.pillars.map((p) => ({ ...p }));
    s.braziers = layout.braziers.map((b) => ({ ...b }));
    s.hazards = (layout.hazards || []).map((h) => ({ ...h }));
    s.decor = (layout.decor || []).map((d) => ({ ...d }));
    s.barrels = (layout.barrels || []).map((bar, idx) => ({
      id: `bar_${chamber}_${idx}`,
      ...bar,
      radius: 17,
      hp: 18,
      hitFlash: 0,
      exploded: false,
    }));

    // Keep legacy treasures empty when hiddenSpots exist; spawn RANDOMIZED hidden interactive environment props!
    s.treasures = [];
    s.hiddenProps = [];
    if (!isBossRoom) {
      const spots = [...(layout.hiddenSpots || [])];
      // Shuffle candidate hidden alcoves/corners
      for (let i = spots.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [spots[i], spots[j]] = [spots[j], spots[i]];
      }
      const count = Math.min(spots.length, 2 + (Math.random() < 0.45 ? 1 : 0));
      const propTypes = [
        { type: 'cracked_wall', label: 'Cracked Masonry', breakable: true },
        { type: 'dwarven_chest', label: 'Dusty Relic Chest', breakable: false },
        { type: 'fallen_pack', label: 'Fallen Ranger Pack', breakable: false },
        { type: 'ancient_sarcophagus', label: 'Sealed Sarcophagus', breakable: false },
        { type: 'supply_crate', label: 'Hidden Supply Crate', breakable: true },
      ];
      const lootPool = ['lembas', 'mithril_cache', 'miruvor_draught', 'gold_stash', 'ambush_relic'];

      for (let k = 0; k < count; k++) {
        const pt = this.findSafeSpawn(spots[k].x, spots[k].y, 24);
        const pDef = propTypes[Math.floor(Math.random() * propTypes.length)];
        const loot = lootPool[Math.floor(Math.random() * lootPool.length)];
        s.hiddenProps.push({
          id: `hidden_${chamber}_${k}`,
          x: pt.x,
          y: pt.y,
          radius: 22,
          type: pDef.type,
          label: pDef.label,
          breakable: pDef.breakable,
          hp: pDef.breakable ? 28 : 999,
          hitFlash: 0,
          loot,
          opened: false,
          near: false,
          discovered: false,
        });
      }
    }
  }

  openHiddenProp(prop) {
    if (!prop || prop.opened) return;
    prop.opened = true;
    const s = this.state;
    const p = s.player;
    sound.playBoon();
    this.vfx.spawnBurst(prop.x, prop.y - 10, '#fde047', 20, 175, 4);

    if (prop.loot === 'lembas') {
      const heal = 24;
      p.hp = Math.min(p.maxHp, p.hp + heal);
      this.vfx.spawnText(prop.x, prop.y - 28, `Hidden Lembas! +${heal} HP`, '#86efac', 16, true);
    } else if (prop.loot === 'mithril_cache') {
      const mAmt = 4 + s.actIndex * 2;
      const gAmt = 24 + s.actIndex * 6;
      s.mithrilEarned += mAmt;
      s.gold += gAmt;
      this.vfx.spawnText(prop.x, prop.y - 28, `Hidden Mithril! +${mAmt} ◆ & +${gAmt}g`, '#7dd3fc', 16, true);
    } else if (prop.loot === 'miruvor_draught') {
      p.shield += 26;
      p.furyTimer = Math.max(p.furyTimer, 5.0);
      this.vfx.spawnText(prop.x, prop.y - 28, 'Secret Miruvor! +26 Shield & Fury', '#fde047', 16, true);
    } else if (prop.loot === 'gold_stash') {
      const gAmt = 45 + s.actIndex * 12;
      s.gold += gAmt;
      this.vfx.spawnText(prop.x, prop.y - 28, `Dwarven Coin Hoard! +${gAmt}g`, '#facc15', 16, true);
    } else if (prop.loot === 'ambush_relic') {
      // Risky Dungeon Trap/Ambush with rich reward!
      const mAmt = 7 + s.actIndex * 3;
      s.mithrilEarned += mAmt;
      s.gold += 35;
      this.vfx.spawnText(prop.x, prop.y - 32, `CURSED RELIC! +${mAmt} ◆ (AMBUSH!)`, '#f87171', 16, true);
      const ambType = s.actIndex === 0 ? 'orc' : s.actIndex === 1 ? 'barrow_wight' : s.actIndex === 2 ? 'uruk_hai' : 'morgul_stalker';
      for (let i = 0; i < 2; i++) {
        const sp = this.findSafeSpawn(prop.x + (i === 0 ? -45 : 45), prop.y + 30, 22);
        const en = this.createEnemy(ambType, sp.x, sp.y, 0.9 + s.actIndex * 0.1);
        en.alerted = true;
        s.enemies.push(en);
      }
      this.callbacks.onToast('An ambush sprang from the hidden cache — claim the cursed Mithril!');
    }
  }

  damageHiddenProp(prop, dmg) {
    if (!prop || prop.opened || !prop.breakable) return;
    prop.hp -= dmg;
    prop.hitFlash = 0.14;
    prop.discovered = true;
    sound.playHit(false);
    this.vfx.spawnBurst(prop.x, prop.y - 10, '#cbd5e1', 6, 120, 3);
    if (prop.hp <= 0) {
      this.openHiddenProp(prop);
    }
  }

  spawnHobbitRoom(type) {
    const s = this.state;
    if (type === 'shop') {
      s.hobbitNpc = {
        id: SHIRE_SHOP.id,
        name: SHIRE_SHOP.name,
        color: SHIRE_SHOP.color,
        type: 'shop',
        x: 0,
        y: -40,
        used: false,
        near: false,
      };
    } else {
      const enc = HOBBIT_ENCOUNTERS[Math.floor(Math.random() * HOBBIT_ENCOUNTERS.length)];
      s.hobbitNpc = {
        id: enc.id,
        name: enc.name,
        color: enc.color,
        type: 'hobbit',
        encounter: enc,
        x: 0,
        y: -40,
        used: false,
        near: false,
      };
    }
    s.roomCleared = true;
    this.createExitDoors();
  }

  createMiniBoss(def, x, y, hpScale = 1) {
    recordEncounter(this.save, 'miniBosses', def.id);
    const scaledRadius = Math.round(def.radius * 1.14);
    const pos = this.findSafeSpawn(x, y, scaledRadius);
    return {
      id: `${def.id}_${Math.random().toString(36).slice(2, 8)}`,
      typeId: def.visualType || 'olog_hai',
      miniBossId: def.id,
      name: def.name,
      subtitle: def.subtitle,
      isBoss: false,
      isMiniBoss: true,
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      radius: scaledRadius,
      hp: Math.round(def.hp * hpScale),
      maxHp: Math.round(def.hp * hpScale),
      armor: Math.round(def.armor * hpScale),
      maxArmor: Math.round(def.armor * hpScale),
      speed: def.speed,
      damage: def.damage,
      attacks: def.attacks || ['shockwave_ring', 'charge'],
      preferredDist: def.preferredDist || 0,
      attackRange: def.attackRange,
      meleeRange: def.meleeRange || 88,
      attackWindup: def.attackWindup,
      attackCooldown: def.attackCooldown,
      projectileSpeed: def.projectileSpeed || 440,
      color: def.color,
      accent: def.accent,
      goldDrop: def.goldDrop,
      mithrilReward: def.mithrilReward || 20,
      summonType: def.summonType || 'orc',
      summonedHalfHp: false,
      angle: 0,
      state: 'chase',
      stateTimer: 0.45,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeFlipTimer: 1.4,
      currentAttack: null,
      windupTargetX: 0,
      windupTargetY: 0,
      hitFlash: 0,
      stunTimer: 0,
      chillTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      dead: false,
      alerted: true,
      seed: Math.random() * 10,
    };
  }

  spawnCombatWave(forceMiniBoss = false) {
    const s = this.state;
    const waves = s.biome.waves;
    const waveIdx = Math.min(waves.length - 1, s.combatWinsInAct);
    const waveDef = waves[waveIdx];
    const hpScale = 1 + s.actIndex * 0.16 + s.combatWinsInAct * 0.11;

    // Distinct open cavern/chamber zones across the huge dungeon!
    const zones =
      (s.layout && s.layout.enemyZones && s.layout.enemyZones.length > 0)
        ? s.layout.enemyZones
        : [
            { cx: 0, cy: 140, r: 220 },
            { cx: -920, cy: 180, r: 200 },
            { cx: 920, cy: 180, r: 200 },
            { cx: -860, cy: -520, r: 190 },
            { cx: 860, cy: -520, r: 190 },
            { cx: 0, cy: -680, r: 220 },
          ];

    // Random Tolkien Mini-Boss encounter (~42% chance on Combat 2+, or guaranteed on Combat 3 if not yet seen in Act!)
    const triggerMiniBoss =
      forceMiniBoss ||
      (!s.miniBossSeenInAct &&
        ((s.combatWinsInAct === 1 && Math.random() < 0.48) ||
          (s.combatWinsInAct >= 2) ||
          (s.combatWinsInAct === 0 && Math.random() < 0.22)));

    if (triggerMiniBoss) {
      s.miniBossSeenInAct = true;
      s.isMiniBossRoom = true;
      const mbDef = pickMiniBossForAct(s.actIndex);
      // Place Mini-Boss deep inside the dungeon's northern / central cavern so you explore corridors to reach it!
      const mbZone = zones[zones.length - 1] || { cx: 0, cy: -620 };
      const mb = this.createMiniBoss(mbDef, mbZone.cx, mbZone.cy, 1 + s.actIndex * 0.08);
      mb.alerted = false;
      s.miniBossRef = mb;
      s.enemies.push(mb);
      this.vfx.spawnShockwave(mb.x, mb.y, 120, mb.accent || '#fbbf24', 0.55, 7);

      // Escort guards patrolling the corridors & outer caverns leading up to the Mini-Boss!
      const escorts = waveDef.wave1.slice(0, Math.min(6, waveDef.wave1.length));
      escorts.forEach((typeId, idx) => {
        const z = zones[idx % zones.length];
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * (z.r || 160) * 0.65;
        const pos = this.findSafeSpawn(z.cx + Math.cos(ang) * rad, z.cy + Math.sin(ang) * rad, 28);
        const enemy = this.createEnemy(typeId, pos.x, pos.y, hpScale);
        enemy.alerted = dist(pos.x, pos.y, s.player.x, s.player.y) < 480;
        s.enemies.push(enemy);
      });

      s.pendingWaves = waveDef.wave2 ? [waveDef.wave2.slice(0, 3 + s.actIndex)] : [];
      if (waveDef.wave3 && s.actIndex >= 2) {
        s.pendingWaves.push(waveDef.wave3.slice(0, 3 + s.actIndex));
      }
      s.pendingWave2 = s.pendingWaves[0] || null;
      s.waveNumber = 1;
      s.totalWaves = 1 + s.pendingWaves.length;
      s.wave2Triggered = false;
      sound.playBossScreech();
      this.callbacks.onBossIntro({
        name: mbDef.name.toUpperCase(),
        subtitle: mbDef.subtitle,
        quote: 'Explore the dungeon caverns & vanquish this elite foe for a Noldor Forge!',
      });
      this.callbacks.onToast(`⚠ MINI-BOSS LURKS AHEAD: ${mbDef.name}! Explore the corridors to find it!`);
      return;
    }

    // Populate EVERY distinct open cavern chamber across the huge dungeon (escalating from Act I -> Act IV!)
    const extraSpawns = s.actIndex >= 3 ? waveDef.wave1.slice(0, 4) : s.actIndex >= 2 ? waveDef.wave1.slice(0, 3) : waveDef.wave1.slice(0, 2);
    const fullWave1 = [...waveDef.wave1, ...extraSpawns];
    fullWave1.forEach((typeId, idx) => {
      const z = zones[idx % zones.length];
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * (z.r || 180) * 0.72;
      const pos = this.findSafeSpawn(z.cx + Math.cos(ang) * rad, z.cy + Math.sin(ang) * rad, 28);
      const enemy = this.createEnemy(typeId, pos.x, pos.y, hpScale);
      // Enemies guard their own cavern until you walk down the corridor into sight!
      enemy.alerted = dist(pos.x, pos.y, s.player.x, s.player.y) < 480;
      s.enemies.push(enemy);
      this.vfx.spawnShockwave(pos.x, pos.y, 48, s.biome.palette.brazierColor, 0.35);
    });

    s.pendingWaves = [];
    if (waveDef.wave2 && waveDef.wave2.length > 0) s.pendingWaves.push([...waveDef.wave2]);
    if (waveDef.wave3 && waveDef.wave3.length > 0) s.pendingWaves.push([...waveDef.wave3]);
    if (waveDef.wave4 && waveDef.wave4.length > 0) s.pendingWaves.push([...waveDef.wave4]);
    s.pendingWave2 = s.pendingWaves[0] || null;
    s.waveNumber = 1;
    s.totalWaves = 1 + s.pendingWaves.length;
    s.wave2Triggered = false;
  }

  triggerWave2Reinforcements() {
    const s = this.state;
    const nextWave =
      s.pendingWaves && s.pendingWaves.length > 0
        ? s.pendingWaves.shift()
        : !s.wave2Triggered && s.pendingWave2 && s.pendingWave2.length > 0
        ? s.pendingWave2
        : null;
    if (!nextWave || nextWave.length === 0) return;

    s.waveNumber = (s.waveNumber || 1) + 1;
    s.pendingWave2 = s.pendingWaves && s.pendingWaves.length > 0 ? s.pendingWaves[0] : null;
    s.wave2Triggered = !s.pendingWave2;

    const hpScale = 1 + s.actIndex * 0.16 + s.combatWinsInAct * 0.11;
    sound.playBossScreech();
    const waveMsg =
      s.actIndex >= 3
        ? `🔥 WAVE ${s.waveNumber} / ${s.totalWaves} — Mordor's Shadow Host Surges!`
        : s.actIndex >= 2
        ? `⚔ WAVE ${s.waveNumber} / ${s.totalWaves} — Reinforcements of Isengard!`
        : `⚔ WAVE ${s.waveNumber} / ${s.totalWaves} — Enemy Reinforcements incoming!`;
    this.callbacks.onToast(waveMsg);

    nextWave.forEach((typeId, idx) => {
      const ang = (idx / nextWave.length) * Math.PI * 2 + Math.random() * 0.6;
      const pos = this.findSafeSpawn(
        s.player.x + Math.cos(ang) * (270 + Math.random() * 140),
        s.player.y + Math.sin(ang) * (210 + Math.random() * 110),
        28
      );
      s.portals.push({
        x: pos.x,
        y: pos.y,
        timer: 0.8 + idx * 0.09,
        duration: 0.8 + idx * 0.09,
        color: s.biome.palette.brazierColor,
        enemyType: typeId,
        hpScale,
      });
    });
  }

  createEnemy(typeId, x, y, hpScale = 1) {
    const def = ENEMY_TYPES[typeId] || ENEMY_TYPES.orc;
    recordEncounter(this.save, 'enemies', def.id);
    return {
      id: `${typeId}_${Math.random().toString(36).slice(2, 8)}`,
      typeId,
      name: def.name,
      isBoss: false,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: Math.round(def.radius * 1.15),
      hp: Math.round(def.hp * hpScale),
      maxHp: Math.round(def.hp * hpScale),
      armor: Math.round(def.armor * hpScale),
      maxArmor: Math.round(def.armor * hpScale),
      speed: def.speed,
      damage: def.damage,
      attacks: def.attacks || ['melee'],
      preferredDist: def.preferredDist || 0,
      attackRange: def.attackRange,
      meleeRange: def.meleeRange || 68,
      attackWindup: def.attackWindup,
      attackCooldown: def.attackCooldown,
      projectileSpeed: def.projectileSpeed || 400,
      color: def.color,
      accent: def.accent,
      goldDrop: def.goldDrop,
      angle: 0,
      state: 'chase',
      stateTimer: 0.35 + Math.random() * 0.55,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeFlipTimer: 1.5 + Math.random() * 2.0,
      currentAttack: null,
      windupTargetX: 0,
      windupTargetY: 0,
      hitFlash: 0,
      stunTimer: 0,
      chillTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      seed: Math.random() * 10,
      alerted: true,
      dead: false,
    };
  }

  spawnBoss(bossId) {
    const s = this.state;
    const def = BOSS_DEFINITIONS[bossId];
    if (recordEncounter(this.save, 'bosses', bossId)) {
      persistSave(this.save);
    }

    s.bossShared = {
      bossId,
      name: def.name,
      subtitle: def.subtitle,
      hp: def.maxHp,
      maxHp: def.maxHp,
      phase: 1,
      immune: false,
      immuneTimer: 0,
      immuneStagesDone: new Set(),
      ringStagesDone: new Set(),
      frenzy: false,
      phaseLabel: '',
      sauronRingActive: false,
      nazgulCount: bossId === 'nazgul' ? 1 : 0,
      nazgulBars: [],
    };

    const boss = this.createBossEntity(bossId, 0, -210, { isRealNazgul: bossId === 'nazgul', roleIndex: 0 });
    s.enemies.push(boss);

    // Boss 1 (Corrupted Boromir at Amon Hen): spawn Frodo & Sam + immediate Orc/Uruk hunters!
    if (bossId === 'boromir') {
      boss.summonCooldown = 9.5;
      s.protectedAllies = [
        {
          id: 'frodo',
          name: 'Frodo',
          x: -240,
          y: 280,
          vx: 0,
          vy: 0,
          radius: 17,
          hp: 215,
          maxHp: 215,
          speed: 162,
          invulnTimer: 0,
          hitFlash: 0,
          attackCd: 0.6,
          attackAnim: 0,
          attackAngle: 0,
          attackDamage: 7,
          color: '#355c35',
          hair: '#4a2e18',
          dead: false,
        },
        {
          id: 'sam',
          name: 'Sam',
          x: 240,
          y: 280,
          vx: 0,
          vy: 0,
          radius: 17,
          hp: 240,
          maxHp: 240,
          speed: 158,
          invulnTimer: 0,
          hitFlash: 0,
          attackCd: 0.6,
          attackAnim: 0,
          attackAngle: 0,
          attackDamage: 6,
          color: '#5c4b2c',
          hair: '#784824',
          dead: false,
        },
      ];
      // Spawn initial raiding Orcs & Uruk-hai immediately hunting Frodo & Sam!
      const starters = [
        { type: 'orc', x: -340, y: -40 },
        { type: 'orc', x: 340, y: -40 },
        { type: 'uruk_hai', x: 0, y: -90 },
      ];
      for (const st of starters) {
        const pos = this.findSafeSpawn(st.x, st.y, 26);
        const hunter = this.createEnemy(st.type, pos.x, pos.y, 0.85);
        hunter.alerted = true;
        hunter.huntHobbits = true;
        s.enemies.push(hunter);
      }
      this.callbacks.onToast('PROTECT FRODO & SAM! Orcs & Boromir are hunting the Hobbits — peel them off!');
    }

    if (bossId === 'nazgul') {
      this.syncNazgulBars(false);
    }

    sound.playBossScreech();
    this.vfx.spawnShockwave(0, -210, 150, def.glow, 0.55);
    this.callbacks.onBossIntro(def);
  }

  createBossEntity(bossId, x, y, extra = {}) {
    const def = BOSS_DEFINITIONS[bossId];
    const isDecoy = bossId === 'nazgul' && !extra.isRealNazgul;
    const maxHp = isDecoy ? Math.round(def.maxHp * 0.55) : def.maxHp;
    const startHp = extra.startHp !== undefined ? Math.min(maxHp, extra.startHp) : maxHp;

    return {
      id: `boss_${bossId}_${Math.random().toString(36).slice(2, 7)}`,
      typeId: bossId,
      bossId,
      name: def.name,
      isBoss: true,
      isRealNazgul: Boolean(extra.isRealNazgul),
      roleIndex: extra.roleIndex || 0,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: Math.round(def.radius * 1.14),
      hp: startHp,
      maxHp,
      armor: 0,
      maxArmor: 0,
      speed: def.speed,
      damage: bossId === 'sauron' ? 30 : bossId === 'saruman' ? 24 : bossId === 'boromir' ? 18 : isDecoy ? 16 : 20,
      color: def.color,
      accent: def.accent,
      glow: def.glow,
      angle: Math.PI / 2,
      state: 'chase',
      stateTimer: 1.0 + (extra.roleIndex || 0) * 0.45,
      attackPattern: extra.roleIndex || 0,
      summonCooldown: 7.5,
      tauntTimer: 0,
      targetAllyId: null,
      // Sauron One Ring invisibility state
      ringState: null, // null | 'casting' | 'invisible' | 'ambush_windup'
      ringTimer: 0,
      ringFootprintTimer: 0,
      ringRepeatCooldown: 16.0,
      invisible: false,
      windupTargetX: 0,
      windupTargetY: 0,
      hitFlash: 0,
      stunTimer: 0,
      chillTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      phaseAlpha: 1,
      seed: Math.random() * 10,
      alerted: true,
      dead: false,
    };
  }

  // Keep Nazgûl top HUD bars synced & optionally shuffled so the player cannot track which bar is real!
  syncNazgulBars(shuffle = false) {
    const s = this.state;
    if (!s.bossShared || s.bossShared.bossId !== 'nazgul') return;
    const alive = s.enemies.filter((e) => !e.dead && e.isBoss && e.bossId === 'nazgul');
    s.bossShared.nazgulCount = alive.length;

    const existingOrder = s.bossShared.nazgulBars.map((b) => b.id);
    let ordered = [...alive];
    if (shuffle) {
      for (let i = ordered.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
      }
    } else if (existingOrder.length > 0) {
      ordered.sort((a, b) => {
        const ia = existingOrder.indexOf(a.id);
        const ib = existingOrder.indexOf(b.id);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });
    }

    s.bossShared.nazgulBars = ordered.map((w) => ({
      id: w.id,
      hp: w.hp,
      maxHp: w.maxHp,
    }));
  }

  // Confusing Shadow Shift: all active Nazgûl vanish into mist and swap arena positions + HUD bar order!
  performNazgulShadowShift() {
    const s = this.state;
    const alive = s.enemies.filter((e) => !e.dead && e.isBoss && e.bossId === 'nazgul');
    if (alive.length < 2) return;

    sound.playShadowShift();
    s.shake = Math.max(s.shake, 9);

    const anchorSpots = [
      { x: -380, y: -195 },
      { x: 380, y: -195 },
      { x: 0, y: -265 },
      { x: -340, y: 165 },
      { x: 340, y: 165 },
    ];
    // Shuffle candidate spots
    for (let i = anchorSpots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [anchorSpots[i], anchorSpots[j]] = [anchorSpots[j], anchorSpots[i]];
    }

    alive.forEach((w, idx) => {
      this.vfx.spawnBurst(w.x, w.y, '#42f5d1', 16, 170, 4.5, 0.45);
      this.vfx.spawnShockwave(w.x, w.y, 90, '#42f5d1', 0.35);
      const spot = anchorSpots[idx % anchorSpots.length];
      w.x = spot.x + (Math.random() - 0.5) * 40;
      w.y = spot.y + (Math.random() - 0.5) * 30;
      w.vx = 0;
      w.vy = 0;
      w.state = 'chase';
      w.stateTimer = 0.9 + idx * 0.35;
      w.phaseAlpha = 0.25;
      this.vfx.spawnShockwave(w.x, w.y, 95, '#42f5d1', 0.4);
    });

    this.syncNazgulBars(true);
    this.callbacks.onToast('Veil of the Nine! The Nazgûl shift in the shadows — which one is real?!');
  }

  createExitDoors() {
    const s = this.state;
    const bounds = s.bounds || ARENA;

    if (s.isBossRoom) {
      if (s.actIndex < BIOMES.length - 1) {
        const nextBiome = BIOMES[s.actIndex + 1];
        s.doors = [
          {
            x: 0,
            y: -bounds.ry + 6,
            color: '#fbbf24',
            icon: '✦',
            label: `Journey to ${nextBiome.shortName}`,
            hovered: false,
            action: { nextAct: true },
          },
        ];
      }
      return;
    }

    // Player MUST clear at least 3 combat rooms in this Act before facing the Boss!
    // Hobbit Aid and Merry & Pippin's Shop are bonus rooms and NEVER reduce the 3 required combat rooms.
    if (s.combatWinsInAct >= 3) {
      const bossDef = BOSS_DEFINITIONS[s.biome.bossId];
      const seenBoss =
        Boolean(this.save && this.save.defeatedBosses && this.save.defeatedBosses[s.biome.bossId]) ||
        Boolean(this.save && this.save.encountered && Array.isArray(this.save.encountered.bosses) && this.save.encountered.bosses.includes(s.biome.bossId));
      s.doors = [
        {
          x: 0,
          y: -bounds.ry + 6,
          color: '#ef4444',
          icon: '☠',
          label: seenBoss ? `BOSS: ${bossDef.name}` : `BOSS CHAMBER • ${s.biome.shortName}`,
          hovered: false,
          action: { type: 'boss' },
        },
      ];
      return;
    }

    const giverA = BOON_GIVERS[this.randomGiverId()];
    let giverBId = this.randomGiverId();
    while (giverBId === giverA.id) giverBId = this.randomGiverId();
    const giverB = BOON_GIVERS[giverBId];

    // If currently in a Bonus Room (Hobbit/Shop), both exit doors lead into the next Combat Chamber!
    let rightDoor;
    if (!s.isBonusRoom && s.combatWinsInAct === 1) {
      rightDoor = {
        x: 155,
        y: -bounds.ry + 6,
        color: '#93db70',
        icon: '❧',
        label: 'Hobbit Camp (Bonus Aid)',
        hovered: false,
        action: { type: 'hobbit' },
      };
    } else if (!s.isBonusRoom && s.combatWinsInAct === 2) {
      rightDoor = {
        x: 155,
        y: -bounds.ry + 6,
        color: '#f7a959',
        icon: '⚖',
        label: 'Merry & Pippin (Bonus Shop)',
        hovered: false,
        action: { type: 'shop' },
      };
    } else {
      rightDoor = {
        x: 155,
        y: -bounds.ry + 6,
        color: giverB.color,
        icon: '★',
        label: `Combat • ${giverB.name.split(',')[0]}`,
        hovered: false,
        action: { type: 'boon', giverId: giverB.id },
      };
    }

    s.doors = [
      {
        x: -155,
        y: -bounds.ry + 6,
        color: giverA.color,
        icon: '★',
        label: `Combat • ${giverA.name.split(',')[0]}`,
        hovered: false,
        action: { type: 'boon', giverId: giverA.id },
      },
      rightDoor,
    ];
  }

  // ---------------- INPUT ACTIONS ----------------

  tryDash() {
    if (this.paused || !this.state) return;
    const p = this.state.player;
    const m = this.state.mods;
    if (p.dashCd > 0 || p.dashTimer > 0) return;

    let dx = 0;
    let dy = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    if (dx === 0 && dy === 0 && (Math.abs(this.gamepad.moveX) > 0.15 || Math.abs(this.gamepad.moveY) > 0.15)) {
      dx = this.gamepad.moveX;
      dy = this.gamepad.moveY;
    }

    if (dx === 0 && dy === 0) {
      dx = Math.cos(p.aimAngle);
      dy = Math.sin(p.aimAngle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    p.dashDirX = dx;
    p.dashDirY = dy;
    p.dashTimer = 0.16;
    p.invulnTimer = Math.max(p.invulnTimer, 0.24);
    p.dashCd = p.character.stats.dashCooldown * m.dashCdMult;
    p.dashStrikeWindow = 1.5;

    sound.playDash();
    this.vfx.spawnAfterimage(p.x, p.y, p.weapon.glow || p.character.palette.glow, p.radius);

    if (m.dashNovaDmg > 0) {
      this.vfx.spawnShockwave(p.x, p.y, 115, m.dashNovaColor, 0.3);
      for (const e of this.state.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(p.x, p.y, e.x, e.y) < 115 + e.radius) {
          this.damageEnemy(e, m.dashNovaDmg, { source: 'dash', color: m.dashNovaColor, knockback: 180 });
        }
      }
    }
  }

  // Hold-to-Charge Attack system:
  // Tap LMB/J for instant fast combo; HOLD LMB/J until charged (~0.5s) and RELEASE for a devastating Charged Attack!
  beginAttackHold() {
    if (this.paused || !this.state) return;
    this.autoAimControllerTarget();
    const p = this.state.player;
    this.tryAttack();
    p.isCharging = true;
    p.chargeTime = 0;
    p.chargeReady = false;
    p.chargeReadyPinged = false;
  }

  releaseAttackHold() {
    if (!this.state) return;
    const p = this.state.player;
    if (p.isCharging && p.chargeReady && !this.paused) {
      this.autoAimControllerTarget();
      this.performChargedAttack();
      this.triggerRumble(110, 0.35, 0.65);
    }
    p.isCharging = false;
    p.chargeTime = 0;
    p.chargeReady = false;
    p.chargeReadyPinged = false;
  }

  performChargedAttack() {
    const s = this.state;
    const p = s.player;
    const m = s.mods;
    const wStats = p.weapon.stats;
    const aff = p.affinity;
    const ringBonus = p.ringActive ? 2.2 : 1.0;
    const furyBonus = p.furyTimer > 0 ? 1.35 : 1.0;
    const baseDmg = wStats.attackDamage * aff.dmgMult * m.attackDmgMult * m.chargeDmgMult * ringBonus * furyBonus;

    p.attackAnim = 0.28;
    p.attackCd = 0.22;
    const grp = p.weapon.group;
    const wType = p.weapon.weaponType;

    this.vfx.spawnText(p.x, p.y - 42, 'CHARGED!', '#fde047', 16, true);
    s.shake = Math.max(s.shake, 9);

    if (grp === 'bows') {
      sound.playBow();
      sound.playBossSlam();
      if (wType === 'fire_shortbow') {
        // Charged Explosive Triple-Spread!
        for (let i = -1; i <= 1; i++) {
          this.spawnPlayerProjectile({
            x: p.x + Math.cos(p.aimAngle) * 20,
            y: p.y + Math.sin(p.aimAngle) * 20,
            angle: p.aimAngle + i * 0.14,
            speed: 780,
            damage: baseDmg * 1.45,
            color: '#ff491c',
            shape: 'arrow',
            pierce: 1,
            explosiveRadius: 112,
            radius: 13,
            life: 0.9,
          });
        }
      } else {
        // Hyper-velocity Golden Powershot piercing 6 foes!
        this.spawnPlayerProjectile({
          x: p.x + Math.cos(p.aimAngle) * 20,
          y: p.y + Math.sin(p.aimAngle) * 20,
          angle: p.aimAngle,
          speed: 980,
          damage: baseDmg * 2.35,
          color: '#fde047',
          shape: 'arrow',
          pierce: 6,
          knockback: 310,
          radius: 15,
          life: 0.95,
        });
        this.vfx.spawnShockwave(p.x, p.y, 75, '#fde047', 0.25, 4);
      }
    } else if (grp === 'magic') {
      // Charged Starfall / Secret Fire Comet OR Istari Conduit Barrage (5-orb volley)!
      sound.playMagic(true);
      sound.playBossSlam();
      if (m.weaponMoveset === 'magic_barrage') {
        for (let k = -2; k <= 2; k++) {
          this.spawnPlayerProjectile({
            x: p.x + Math.cos(p.aimAngle + k * 0.16) * 20,
            y: p.y + Math.sin(p.aimAngle + k * 0.16) * 20,
            angle: p.aimAngle + k * 0.16,
            speed: 650,
            damage: baseDmg * 0.85,
            color: '#9be8ff',
            shape: 'orb',
            homing: true,
            pierce: 1,
            explosiveRadius: 85,
            radius: 13,
            life: 0.95,
          });
        }
      } else {
        this.spawnPlayerProjectile({
          x: p.x + Math.cos(p.aimAngle) * 22,
          y: p.y + Math.sin(p.aimAngle) * 22,
          angle: p.aimAngle,
          speed: 620,
          damage: baseDmg * 2.15,
          color: wType === 'starlight' ? '#a6f0ff' : '#ffe082',
          shape: 'orb',
          pierce: 1,
          explosiveRadius: 142,
          applyChill: wType === 'starlight',
          radius: 18,
          life: 1.0,
        });
      }
    } else if (grp === 'swords') {
      sound.playSlash(true);
      if (m.weaponMoveset === 'sword_lunge') {
        const rawEnd = clampToArena(p.x + Math.cos(p.aimAngle) * 140, p.y + Math.sin(p.aimAngle) * 140, p.radius, s.bounds || ARENA);
        const end = resolveWallCollision(rawEnd.x, rawEnd.y, p.radius, s.walls);
        this.vfx.spawnAfterimage(p.x, p.y, '#fde047', p.radius);
        p.x = end.x;
        p.y = end.y;
        p.invulnTimer = Math.max(p.invulnTimer, 0.25);
        this.performMeleeArc(p.aimAngle, 148, 2.2, baseDmg * 2.25, '#fde047', 250, { forceCrit: true, armorShredBonus: 0.8 });
      } else if (wType === 'scimitar') {
        // Triple Golden Crescent Wave Barrage!
        this.performMeleeArc(p.aimAngle, 130, 2.4, baseDmg * 1.75, '#fde047', 210, { forceCrit: true });
        for (let i = -1; i <= 1; i++) {
          this.spawnPlayerProjectile({
            x: p.x + Math.cos(p.aimAngle) * 22,
            y: p.y + Math.sin(p.aimAngle) * 22,
            angle: p.aimAngle + i * 0.22,
            speed: 600,
            damage: baseDmg * 1.1,
            color: '#fde047',
            shape: 'crescent',
            pierce: 4,
            radius: 18,
            life: 0.65,
          });
        }
      } else {
        // Colossal 360° Blazing Sword Spin-Slash!
        const rad = wType === 'greatsword' ? 154 : 136;
        this.vfx.spawnSlash(p.x, p.y, p.aimAngle, rad, Math.PI * 1.95, '#fde047', 0.26, 15);
        this.vfx.spawnShockwave(p.x, p.y, rad, '#fde047', 0.35, 6);
        for (const e of s.enemies) {
          if (this.paused) return;
          if (!e.dead && dist(p.x, p.y, e.x, e.y) <= rad + e.radius) {
            this.damageEnemy(e, baseDmg * 2.1, { source: 'attack', color: '#fde047', knockback: 260, forceCrit: true });
          }
        }
      }
    } else {
      // Heavy weapons: Earthshaker Slam or Piercing Spear Dash!
      sound.playBossSlam();
      if (wType === 'spear') {
        const rawEnd = clampToArena(p.x + Math.cos(p.aimAngle) * 195, p.y + Math.sin(p.aimAngle) * 195, p.radius, s.bounds || ARENA);
        const end = resolveWallCollision(rawEnd.x, rawEnd.y, p.radius, s.walls);
        this.vfx.spawnLightning(p.x, p.y, end.x, end.y, '#7dd3fc', 0.28);
        p.x = end.x;
        p.y = end.y;
        p.invulnTimer = Math.max(p.invulnTimer, 0.26);
        this.performMeleeArc(p.aimAngle, 165, 1.3, baseDmg * 2.25, '#7dd3fc', 290, { forceCrit: true, armorShredBonus: 0.8 });
      } else {
        const rad = 162;
        this.vfx.spawnShockwave(p.x, p.y, rad, '#ff9654', 0.42, 9);
        this.vfx.spawnBurst(p.x, p.y, '#ff9654', 24, 250, 5);
        for (const e of s.enemies) {
          if (this.paused) return;
          if (!e.dead && dist(p.x, p.y, e.x, e.y) <= rad + e.radius) {
            this.damageEnemy(e, baseDmg * 2.25, {
              source: 'attack',
              color: '#ff9654',
              knockback: 320,
              stun: 1.0,
              armorShredBonus: 1.0,
              forceCrit: true,
            });
          }
        }
      }
    }
  }

  tryAttack() {
    if (this.paused || !this.state) return;
    const s = this.state;
    const p = s.player;
    const m = s.mods;
    if (p.attackCd > 0) return;

    const wStats = p.weapon.stats;
    const aff = p.affinity;
    const ringBonus = p.ringActive ? 2.1 : 1.0;
    const ringSpeed = p.ringActive ? 1.42 : 1.0;
    const furyBonus = p.furyTimer > 0 ? 1.3 : 1.0;
    const dashBonus = p.dashStrikeWindow > 0 && m.dashStrikeBonus > 0 ? 1 + m.dashStrikeBonus : 1.0;
    if (p.dashStrikeWindow > 0 && m.dashStrikeBonus > 0) p.dashStrikeWindow = 0;

    const baseDmg = wStats.attackDamage * aff.dmgMult * m.attackDmgMult * ringBonus * furyBonus * dashBonus;
    const cd = 0.36 / (wStats.attackSpeed * aff.spdMult * m.attackSpeedMult * ringSpeed);
    p.attackCd = cd;
    p.attackAnim = 0.2;
    p.comboStep = (p.comboStep + 1) % 3;
    p.comboResetTimer = 1.1;

    const wType = p.weapon.weaponType;
    const mv = m.weaponMoveset;

    if (wType === 'bow' || wType === 'greatbow' || wType === 'fire_shortbow') {
      sound.playBow();
      if (wType === 'greatbow') sound.playSlash(true);
      const isRail = mv === 'bow_rail';
      const isFan = mv === 'bow_fan';
      const isTwin = mv === 'bow_twin';
      const spd = (wType === 'greatbow' ? 880 : wType === 'fire_shortbow' ? 680 : 700) * (isRail ? 1.35 : 1.0);
      const basePierce = (wType === 'greatbow' ? 4 : p.comboStep === 2 && wType === 'bow' ? 2 : 1) + (isRail ? 3 : 0);
      const col = p.ringActive ? '#fde047' : wType === 'fire_shortbow' ? '#ff7024' : wType === 'greatbow' ? '#fde047' : p.weapon.glow;

      if (isFan) {
        const count = 3 + (wType === 'fire_shortbow' ? 1 : 0);
        for (let k = 0; k < count; k++) {
          const ang = p.aimAngle + (k - (count - 1) / 2) * 0.19;
          this.spawnPlayerProjectile({
            x: p.x + Math.cos(ang) * 18,
            y: p.y + Math.sin(ang) * 18,
            angle: ang,
            speed: spd,
            damage: baseDmg * 0.68,
            color: col,
            shape: 'arrow',
            pierce: basePierce,
            radius: 9,
            life: 0.85,
          });
        }
      } else if (isTwin) {
        const perpX = -Math.sin(p.aimAngle) * 10;
        const perpY = Math.cos(p.aimAngle) * 10;
        for (const side of [-1, 1]) {
          this.spawnPlayerProjectile({
            x: p.x + Math.cos(p.aimAngle) * 18 + perpX * side,
            y: p.y + Math.sin(p.aimAngle) * 18 + perpY * side,
            angle: p.aimAngle,
            speed: spd,
            damage: baseDmg * 0.62,
            color: col,
            shape: 'arrow',
            pierce: basePierce,
            radius: 9,
            life: 0.85,
          });
        }
      } else {
        const totalArrows = (wType === 'fire_shortbow' ? 2 : 1) + (m.bonusProjectiles || 0);
        for (let k = 0; k < totalArrows; k++) {
          const spread = totalArrows > 1 ? (k - (totalArrows - 1) / 2) * 0.1 : 0;
          this.spawnPlayerProjectile({
            x: p.x + Math.cos(p.aimAngle + spread) * 18,
            y: p.y + Math.sin(p.aimAngle + spread) * 18,
            angle: p.aimAngle + spread,
            speed: spd,
            damage: baseDmg * (p.comboStep === 2 ? 1.28 : 1.0),
            color: isRail ? '#fef08a' : col,
            shape: 'arrow',
            pierce: basePierce,
            knockback: wType === 'greatbow' ? 230 : 90,
            explosiveRadius: isRail ? 88 : 0,
            radius: wType === 'greatbow' || isRail ? 12 : 9,
            life: 0.9,
          });
        }
      }
    } else if (wType === 'wand' || wType === 'starlight' || (wType === 'staff_sword' && p.comboStep === 1)) {
      sound.playMagic(wType === 'starlight');
      const isTri = mv === 'magic_tribolt';
      const isNova = mv === 'magic_nova';
      const bolts = isTri ? 3 : 1 + (m.bonusProjectiles || 0);
      const col = p.ringActive ? '#fde047' : wType === 'starlight' ? '#9ee8ff' : wType === 'staff_sword' ? '#ffd87a' : '#ffae42';
      for (let k = 0; k < bolts; k++) {
        const spread = bolts > 1 ? (k - (bolts - 1) / 2) * (isTri ? 0.2 : 0.14) : 0;
        this.spawnPlayerProjectile({
          x: p.x + Math.cos(p.aimAngle + spread) * 18,
          y: p.y + Math.sin(p.aimAngle + spread) * 18,
          angle: p.aimAngle + spread,
          speed: wType === 'starlight' ? 580 : 550,
          damage: baseDmg * (isTri ? 0.66 : p.comboStep === 2 ? 1.25 : 1.0),
          color: col,
          shape: 'orb',
          homing: wType === 'wand' || isTri,
          pierce: wType === 'starlight' ? 2 : 1,
          explosiveRadius: isNova ? 96 : 0,
          applyChill: wType === 'starlight',
          radius: 11,
          life: 0.94,
        });
      }
    } else if (wType === 'staff_sword') {
      sound.playSlash(false);
      this.performMeleeArc(p.aimAngle, 98, 1.9, baseDmg * 1.12, '#ffe082', 145);
      if (mv === 'magic_nova') {
        this.vfx.spawnShockwave(p.x + Math.cos(p.aimAngle) * 58, p.y + Math.sin(p.aimAngle) * 58, 92, '#ffe082', 0.3, 5);
      }
    } else if (wType === 'twin_daggers' || wType === 'scimitar' || wType === 'sword' || wType === 'shield_sword' || wType === 'greatsword') {
      const isFinisher = p.comboStep === 2;
      sound.playSlash(wType === 'greatsword' || isFinisher);

      const isWhirl = mv === 'sword_whirlwind';
      const isLunge = mv === 'sword_lunge' && isFinisher;
      const isWaves = mv === 'sword_waves';

      if (isLunge) {
        const rawEnd = clampToArena(p.x + Math.cos(p.aimAngle) * 110, p.y + Math.sin(p.aimAngle) * 110, p.radius, s.bounds || ARENA);
        const end = resolveWallCollision(rawEnd.x, rawEnd.y, p.radius, s.walls);
        this.vfx.spawnAfterimage(p.x, p.y, '#fde047', p.radius);
        p.x = end.x;
        p.y = end.y;
        p.invulnTimer = Math.max(p.invulnTimer, 0.2);
      } else {
        const stepRaw = clampToArena(p.x + Math.cos(p.aimAngle) * 13, p.y + Math.sin(p.aimAngle) * 13, p.radius, s.bounds || ARENA);
        const step = resolveWallCollision(stepRaw.x, stepRaw.y, p.radius, s.walls);
        p.x = step.x;
        p.y = step.y;
      }

      const baseRange = wType === 'twin_daggers' ? (isFinisher ? 90 : 78) : wType === 'scimitar' ? 102 : wStats.attackRange * (isFinisher ? 1.16 : 1.0);
      const range = baseRange * (isWhirl ? 1.18 : 1.0);
      const spread = isWhirl ? Math.PI * 1.96 : wType === 'greatsword' ? 2.3 : isFinisher ? 2.15 : 1.65;
      const dmg = baseDmg * (isFinisher ? 1.35 : 1.0);
      const kb = isFinisher ? 185 : 115;
      const col = p.ringActive ? '#fde047' : p.weapon.glow;

      this.performMeleeArc(p.aimAngle, range, spread, dmg, col, kb, isLunge ? { forceCrit: true, armorShredBonus: 0.4 } : {});

      if (isWaves || (wType === 'scimitar' && p.comboStep >= 1)) {
        this.spawnPlayerProjectile({
          x: p.x + Math.cos(p.aimAngle) * 24,
          y: p.y + Math.sin(p.aimAngle) * 24,
          angle: p.aimAngle,
          speed: 560,
          damage: baseDmg * (isWaves ? 0.62 : 0.7),
          color: col,
          shape: 'crescent',
          pierce: 3,
          radius: 16,
          life: 0.56,
        });
      }
    } else {
      // Heavy arms: axe, hammer, spear
      const isFinisher = p.comboStep === 2;
      if (wType === 'spear') sound.playSlash(false);
      else sound.playAxe();

      const isVortex = mv === 'heavy_vortex';
      const isTremor = mv === 'heavy_tremor';
      const isBoomerang = mv === 'heavy_boomerang' && p.comboStep === 1;

      const baseRange = wType === 'spear' ? 152 : wType === 'hammer' ? 104 : wStats.attackRange * (isFinisher ? 1.15 : 1.0);
      const range = baseRange * (isVortex ? 1.32 : 1.0);
      const spread = wType === 'spear' ? (isVortex ? 1.25 : 0.72) : 2.25;
      const col = p.ringActive ? '#fde047' : p.weapon.glow;
      const kb = isVortex ? -220 : wType === 'hammer' ? 255 : 220;

      this.performMeleeArc(
        p.aimAngle,
        range,
        spread,
        baseDmg * (isFinisher ? 1.3 : 1.0),
        col,
        kb,
        wType === 'hammer' ? { armorShredBonus: 0.6 } : {}
      );

      if (isTremor || wType === 'hammer') {
        const tx = p.x + Math.cos(p.aimAngle) * 76;
        const ty = p.y + Math.sin(p.aimAngle) * 76;
        const rad = isTremor ? 112 : 82;
        this.vfx.spawnShockwave(tx, ty, rad, col, 0.3, 6);
        s.shake = Math.max(s.shake, 6);
        for (const e of s.enemies) {
          if (this.paused) return;
          if (!e.dead && dist(tx, ty, e.x, e.y) <= rad + e.radius) {
            this.damageEnemy(e, baseDmg * 0.45, { source: 'attack', color: col, knockback: 160, armorShredBonus: 0.45 });
          }
        }
      }

      if (isBoomerang) {
        this.spawnPlayerProjectile({
          x: p.x + Math.cos(p.aimAngle) * 22,
          y: p.y + Math.sin(p.aimAngle) * 22,
          angle: p.aimAngle,
          speed: 590,
          damage: baseDmg * 0.85,
          color: col,
          shape: 'axe',
          pierce: 5,
          boomerang: true,
          radius: 15,
          life: 0.95,
        });
      }
    }
  }

  trySpecial() {
    if (this.paused || !this.state) return;
    const s = this.state;
    const p = s.player;
    const m = s.mods;
    if (p.specialCd > 0) return;
    this.autoAimControllerTarget();

    const wStats = p.weapon.stats;
    const aff = p.affinity;
    const ringBonus = p.ringActive ? 2.2 : 1.0;
    const furyBonus = p.furyTimer > 0 ? 1.35 : 1.0;
    const dmg = wStats.specialDamage * aff.dmgMult * m.specialDmgMult * ringBonus * furyBonus;
    p.specialCd = wStats.specialCooldown;
    p.attackAnim = 0.25;

    const wType = p.weapon.weaponType;

    if (wType === 'sword') {
      sound.playSlash(true);
      const end = clampToArena(p.x + Math.cos(p.aimAngle) * 135, p.y + Math.sin(p.aimAngle) * 135, p.radius, s.bounds || ARENA);
      this.vfx.spawnAfterimage(p.x, p.y, '#ffd27d', p.radius);
      p.x = end.x;
      p.y = end.y;
      p.invulnTimer = Math.max(p.invulnTimer, 0.22);
      this.performMeleeArc(p.aimAngle, 128, 1.9, dmg, '#ffd27d', 240, { armorShredBonus: 0.75 });
      s.shake = Math.max(s.shake, 7);
    } else if (wType === 'wand') {
      sound.playMagic(false);
      this.vfx.spawnShockwave(p.x, p.y, 165, '#ffae42', 0.4, 7);
      this.vfx.spawnBurst(p.x, p.y, '#ffae42', 20, 220, 4.5);
      s.shake = Math.max(s.shake, 8);
      for (const e of s.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 165 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'special', color: '#ffae42', knockback: 280 });
        }
      }
    } else if (wType === 'bow') {
      sound.playBow();
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile({
          x: p.x,
          y: p.y,
          angle: p.aimAngle + i * 0.16,
          speed: 700,
          damage: dmg,
          color: '#86efac',
          shape: 'arrow',
          pierce: 1,
          radius: 9,
          life: 0.8,
        });
      }
      const back = clampToArena(p.x - Math.cos(p.aimAngle) * 65, p.y - Math.sin(p.aimAngle) * 65, p.radius, s.bounds || ARENA);
      p.x = back.x;
      p.y = back.y;
      p.invulnTimer = Math.max(p.invulnTimer, 0.2);
    } else if (wType === 'axe') {
      sound.playBossSlam();
      const target = clampToArena(p.x + Math.cos(p.aimAngle) * 95, p.y + Math.sin(p.aimAngle) * 95, p.radius, s.bounds || ARENA);
      p.x = target.x;
      p.y = target.y;
      this.vfx.spawnShockwave(p.x, p.y, 152, '#ff9654', 0.38, 7);
      this.vfx.spawnBurst(p.x, p.y, '#ff9654', 18, 220, 5);
      s.shake = Math.max(s.shake, 10);
      for (const e of s.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 152 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'special', color: '#ff9654', knockback: 270, stun: 1.1 });
        }
      }
    } else if (wType === 'staff_sword') {
      sound.playBossSlam();
      sound.playMagic(false);
      this.vfx.spawnShockwave(p.x, p.y, 198, '#ffe082', 0.45, 9);
      this.vfx.spawnBurst(p.x, p.y, '#ffe082', 26, 260, 5);
      this.vfx.spawnText(p.x, p.y - 36, 'FLAME OF ANOR!', '#ffe082', 16, true);
      s.shake = Math.max(s.shake, 11);
      for (const e of s.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 198 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'special', color: '#ffe082', knockback: 340, stun: 0.75 });
        }
      }
    } else if (wType === 'starlight') {
      sound.playMagic(true);
      const d = Math.min(260, dist(p.x, p.y, this.mouse.wx, this.mouse.wy));
      const tx = p.x + Math.cos(p.aimAngle) * Math.max(90, d);
      const ty = p.y + Math.sin(p.aimAngle) * Math.max(90, d);
      this.vfx.spawnShockwave(tx, ty, 142, '#b8f4ff', 0.42, 7);
      this.vfx.spawnBurst(tx, ty, '#b8f4ff', 22, 220, 4.5);
      s.shake = Math.max(s.shake, 7);
      for (const e of s.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(tx, ty, e.x, e.y) <= 142 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'special', color: '#b8f4ff', knockback: 180, chill: 3.0 });
        }
      }
    } else if (wType === 'shield_sword') {
      sound.playShieldBash();
      p.invulnTimer = Math.max(p.invulnTimer, 0.36);
      const startX = p.x;
      const startY = p.y;
      const end = clampToArena(p.x + Math.cos(p.aimAngle) * 168, p.y + Math.sin(p.aimAngle) * 168, p.radius, s.bounds || ARENA);
      this.vfx.spawnAfterimage(startX, startY, '#f2c76e', p.radius);
      p.x = end.x;
      p.y = end.y;
      this.vfx.spawnShockwave(p.x, p.y, 115, '#f2c76e', 0.3, 6);
      s.shake = Math.max(s.shake, 8);
      for (const e of s.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 118 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'special', color: '#f2c76e', knockback: 320, stun: 0.95 });
        }
      }
    } else if (wType === 'greatsword') {
      sound.playSlash(true);
      const end = clampToArena(p.x + Math.cos(p.aimAngle) * 172, p.y + Math.sin(p.aimAngle) * 172, p.radius, s.bounds || ARENA);
      this.vfx.spawnLightning(p.x, p.y, end.x, end.y, '#62f2b0', 0.25);
      p.x = end.x;
      p.y = end.y;
      p.invulnTimer = Math.max(p.invulnTimer, 0.25);
      this.vfx.spawnSlash(p.x, p.y, p.aimAngle, 125, 2.5, '#62f2b0', 0.22, 13);
      for (const e of s.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 128 + e.radius) {
          const execute = e.hp / e.maxHp < 0.45 ? 1.65 : 1.0;
          this.damageEnemy(e, dmg * execute, { source: 'special', color: '#62f2b0', knockback: 180, forceCrit: execute > 1 });
        }
      }
    } else if (wType === 'twin_daggers') {
      // Whirling Cyclone forward 360° spin!
      sound.playSlash(true);
      const end = clampToArena(p.x + Math.cos(p.aimAngle) * 115, p.y + Math.sin(p.aimAngle) * 115, p.radius, s.bounds || ARENA);
      this.vfx.spawnAfterimage(p.x, p.y, '#6ee7b7', p.radius);
      p.x = end.x;
      p.y = end.y;
      p.invulnTimer = Math.max(p.invulnTimer, 0.22);
      this.vfx.spawnSlash(p.x, p.y, p.aimAngle, 110, Math.PI * 1.95, '#6ee7b7', 0.24, 12);
      this.vfx.spawnShockwave(p.x, p.y, 115, '#6ee7b7', 0.3, 5);
      for (const e of s.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 116 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'special', color: '#6ee7b7', knockback: 150 });
        }
      }
    } else if (wType === 'scimitar') {
      // Charge of the Rohirrim sweeping dash-slash!
      sound.playSlash(true);
      const sx = p.x;
      const sy = p.y;
      const end = clampToArena(p.x + Math.cos(p.aimAngle) * 168, p.y + Math.sin(p.aimAngle) * 168, p.radius, s.bounds || ARENA);
      this.vfx.spawnAfterimage(sx, sy, '#fbbf24', p.radius);
      this.vfx.spawnAfterimage((sx + end.x) * 0.5, (sy + end.y) * 0.5, '#fbbf24', p.radius);
      p.x = end.x;
      p.y = end.y;
      p.invulnTimer = Math.max(p.invulnTimer, 0.26);
      this.performMeleeArc(p.aimAngle, 134, 2.35, dmg, '#fbbf24', 240);
      this.vfx.spawnShockwave(p.x, p.y, 115, '#fbbf24', 0.34, 6);
      s.shake = Math.max(s.shake, 8);
    } else if (wType === 'greatbow') {
      // Arrow Rain of Lórien: 5 starlight arrow AoE strikes around aim point!
      sound.playBow();
      sound.playMagic(true);
      const d = Math.min(310, dist(p.x, p.y, this.mouse.wx, this.mouse.wy));
      const cx = p.x + Math.cos(p.aimAngle) * Math.max(100, d);
      const cy = p.y + Math.sin(p.aimAngle) * Math.max(100, d);
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 + Math.random() * 0.5;
        const rad = k === 0 ? 0 : 58;
        const tx = cx + Math.cos(ang) * rad;
        const ty = cy + Math.sin(ang) * rad;
        this.vfx.spawnShockwave(tx, ty, 78, '#fde047', 0.38, 5);
        this.vfx.spawnBurst(tx, ty, '#fde047', 10, 170, 3.8);
        for (const e of s.enemies) {
          if (this.paused) return;
          if (!e.dead && dist(tx, ty, e.x, e.y) <= 78 + e.radius) {
            this.damageEnemy(e, dmg, { source: 'special', color: '#fde047', knockback: 90 });
          }
        }
      }
      s.shake = Math.max(s.shake, 7);
    } else if (wType === 'fire_shortbow') {
      // Smaug-Bane Black Arrow: huge flaming explosive arrow!
      sound.playBow();
      sound.playMagic(false);
      this.spawnPlayerProjectile({
        x: p.x + Math.cos(p.aimAngle) * 20,
        y: p.y + Math.sin(p.aimAngle) * 20,
        angle: p.aimAngle,
        speed: 740,
        damage: dmg,
        color: '#ff491c',
        shape: 'arrow',
        pierce: 1,
        explosiveRadius: 136,
        radius: 13,
        life: 0.9,
      });
    } else if (wType === 'spear') {
      // Skewer Throw: blazing piercing spear exploding at end!
      sound.playSlash(true);
      this.spawnPlayerProjectile({
        x: p.x + Math.cos(p.aimAngle) * 22,
        y: p.y + Math.sin(p.aimAngle) * 22,
        angle: p.aimAngle,
        speed: 800,
        damage: dmg,
        color: '#7dd3fc',
        shape: 'spear',
        pierce: 5,
        explosiveRadius: 95,
        radius: 13,
        life: 0.65,
      });
    } else if (wType === 'hammer') {
      // Khazad-dûm Quake: massive seismic slam + stun + armor shred!
      sound.playBossSlam();
      this.vfx.spawnShockwave(p.x, p.y, 195, '#f97316', 0.45, 9);
      this.vfx.spawnShockwave(p.x, p.y, 130, '#fde047', 0.34, 6);
      this.vfx.spawnBurst(p.x, p.y, '#f97316', 26, 260, 5);
      s.shake = Math.max(s.shake, 13);
      for (const e of s.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 195 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'special', color: '#f97316', knockback: 310, stun: 1.25, armorShredBonus: 0.85 });
        }
      }
    }
  }

  tryCast() {
    if (this.paused || !this.state) return;
    const s = this.state;
    const p = s.player;
    const m = s.mods;
    if (p.castCd > 0) return;
    this.autoAimControllerTarget();

    const wStats = p.weapon.stats;
    const aff = p.affinity;
    const ringBonus = p.ringActive ? 2.2 : 1.0;
    const dmg = wStats.castDamage * aff.dmgMult * m.castDmgMult * ringBonus;
    p.castCd = wStats.castCooldown * m.castCdMult;

    const wType = p.weapon.weaponType;

    if (wType === 'sword') {
      sound.playBow();
      for (let i = -1; i <= 1; i++) {
        this.spawnPlayerProjectile({
          x: p.x,
          y: p.y,
          angle: p.aimAngle + i * 0.14,
          speed: 720,
          damage: dmg,
          color: '#dce8f5',
          shape: 'arrow',
          pierce: 1,
          radius: 8,
          life: 0.75,
        });
      }
    } else if (wType === 'bow') {
      sound.playSlash(false);
      this.vfx.spawnSlash(p.x, p.y, p.aimAngle, 96, Math.PI * 1.9, '#86efac', 0.22, 11);
      for (const e of s.enemies) {
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 104 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'cast', color: '#86efac', knockback: 260 });
        }
      }
    } else if (wType === 'axe') {
      sound.playAxe();
      this.spawnPlayerProjectile({
        x: p.x,
        y: p.y,
        angle: p.aimAngle,
        speed: 520,
        damage: dmg,
        color: '#d49a47',
        shape: 'axe',
        pierce: 6,
        boomerang: true,
        radius: 15,
        life: 1.1,
      });
    } else if (wType === 'wand' || wType === 'staff_sword') {
      sound.playMagic(true);
      const maxTargets = wType === 'staff_sword' ? 5 : 4;
      const targets = s.enemies
        .filter((e) => !e.dead && dist(p.x, p.y, e.x, e.y) < 400)
        .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))
        .slice(0, maxTargets);
      let prevX = p.x;
      let prevY = p.y;
      for (const t of targets) {
        if (this.paused) return;
        this.vfx.spawnLightning(prevX, prevY, t.x, t.y, '#9be8ff', 0.28);
        this.damageEnemy(t, dmg, { source: 'cast', color: '#9be8ff', stun: 0.45 });
        prevX = t.x;
        prevY = t.y;
      }
      if (targets.length === 0) {
        this.vfx.spawnLightning(p.x, p.y, p.x + Math.cos(p.aimAngle) * 200, p.y + Math.sin(p.aimAngle) * 200, '#9be8ff', 0.25);
      }
    } else if (wType === 'starlight') {
      sound.playMagic(true);
      this.vfx.spawnShockwave(p.x, p.y, 240, '#a6f0ff', 0.5, 6);
      p.hp = Math.min(p.maxHp, p.hp + 12);
      this.vfx.spawnText(p.x, p.y - 30, '+12 HP', '#86efac', 15);
      for (const e of s.enemies) {
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 240 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'cast', color: '#a6f0ff', chill: 4.0 });
        }
      }
    } else if (wType === 'shield_sword') {
      sound.playHorn();
      p.furyTimer = 4.5;
      this.vfx.spawnShockwave(p.x, p.y, 260, '#f2c76e', 0.48, 8);
      this.vfx.spawnText(p.x, p.y - 40, 'HORN OF GONDOR!', '#fde047', 16, true);
      for (const e of s.enemies) {
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 260 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'cast', color: '#f2c76e', knockback: 220, stun: 1.0 });
        }
      }
    } else if (wType === 'greatsword') {
      sound.playMagic(true);
      for (let i = 0; i < 4; i++) {
        this.spawnPlayerProjectile({
          x: p.x,
          y: p.y,
          angle: p.aimAngle + (i - 1.5) * 0.35,
          speed: 450,
          damage: dmg * 0.75,
          color: '#62f2b0',
          shape: 'orb',
          homing: true,
          pierce: 1,
          radius: 10,
          life: 1.4,
        });
      }
    } else if (wType === 'twin_daggers') {
      // Shadowstep Backstab: blink behind nearest enemy + guaranteed crit!
      const nearest = s.enemies
        .filter((e) => !e.dead && dist(p.x, p.y, e.x, e.y) <= 360)
        .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))[0];
      sound.playDash();
      if (nearest) {
        const ang = angleBetween(p.x, p.y, nearest.x, nearest.y);
        const behind = clampToArena(nearest.x + Math.cos(ang) * 44, nearest.y + Math.sin(ang) * 44, p.radius, s.bounds || ARENA);
        this.vfx.spawnAfterimage(p.x, p.y, '#6ee7b7', p.radius);
        p.x = behind.x;
        p.y = behind.y;
        p.invulnTimer = Math.max(p.invulnTimer, 0.28);
        this.vfx.spawnSlash(p.x, p.y, ang + Math.PI, 84, 2.0, '#6ee7b7', 0.2, 11);
        this.damageEnemy(nearest, dmg, { source: 'cast', color: '#6ee7b7', forceCrit: true, knockback: 140 });
      } else {
        this.performMeleeArc(p.aimAngle, 92, 2.2, dmg, '#6ee7b7', 120);
      }
    } else if (wType === 'scimitar') {
      // Eorlingas Javelin piercing throw!
      sound.playBow();
      this.spawnPlayerProjectile({
        x: p.x + Math.cos(p.aimAngle) * 18,
        y: p.y + Math.sin(p.aimAngle) * 18,
        angle: p.aimAngle,
        speed: 820,
        damage: dmg,
        color: '#fde047',
        shape: 'spear',
        pierce: 4,
        radius: 11,
        life: 0.78,
      });
    } else if (wType === 'greatbow') {
      // Gale-Force Shaft massive knockback arrow!
      sound.playBow();
      sound.playBossSlam();
      this.spawnPlayerProjectile({
        x: p.x + Math.cos(p.aimAngle) * 18,
        y: p.y + Math.sin(p.aimAngle) * 18,
        angle: p.aimAngle,
        speed: 820,
        damage: dmg,
        color: '#bae6fd',
        shape: 'arrow',
        pierce: 5,
        knockback: 380,
        radius: 15,
        life: 0.85,
      });
    } else if (wType === 'fire_shortbow') {
      // Blazing Caltrop Snare + back-vault!
      sound.playBossSlam();
      const ox = p.x;
      const oy = p.y;
      this.vfx.spawnShockwave(ox, oy, 132, '#ff7024', 0.4, 7);
      this.vfx.spawnBurst(ox, oy, '#ff7024', 22, 210, 4.5);
      const back = clampToArena(p.x - Math.cos(p.aimAngle) * 95, p.y - Math.sin(p.aimAngle) * 95, p.radius, s.bounds || ARENA);
      p.x = back.x;
      p.y = back.y;
      p.invulnTimer = Math.max(p.invulnTimer, 0.25);
      for (const e of s.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(ox, oy, e.x, e.y) <= 132 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'cast', color: '#ff7024', knockback: 220, stun: 0.5 });
        }
      }
    } else if (wType === 'spear') {
      // Halberd Whirlwind 360° snow-bright sweep!
      sound.playSlash(true);
      this.vfx.spawnSlash(p.x, p.y, p.aimAngle, 140, Math.PI * 1.95, '#7dd3fc', 0.25, 13);
      this.vfx.spawnShockwave(p.x, p.y, 142, '#7dd3fc', 0.35, 6);
      for (const e of s.enemies) {
        if (this.paused) return;
        if (!e.dead && dist(p.x, p.y, e.x, e.y) <= 142 + e.radius) {
          this.damageEnemy(e, dmg, { source: 'cast', color: '#7dd3fc', knockback: 300, chill: 2.2 });
        }
      }
    } else if (wType === 'hammer') {
      // Molten Anvil Toss: spinning explosive hammer!
      sound.playAxe();
      this.spawnPlayerProjectile({
        x: p.x + Math.cos(p.aimAngle) * 18,
        y: p.y + Math.sin(p.aimAngle) * 18,
        angle: p.aimAngle,
        speed: 560,
        damage: dmg,
        color: '#f97316',
        shape: 'axe',
        pierce: 1,
        explosiveRadius: 128,
        radius: 15,
        life: 0.85,
      });
    }
  }

  toggleOneRing() {
    if (this.paused || !this.state) return;
    const p = this.state.player;
    if (!p.hasOneRing) return;

    if (p.ringActive) {
      this.deactivateOneRing();
      return;
    }

    if (p.ringCooldown > 0) {
      this.vfx.spawnText(p.x, p.y - 34, 'Ring recharging...', '#fbbf24', 13);
      return;
    }

    if (p.hp <= 4) {
      this.vfx.spawnText(p.x, p.y - 34, 'Too weak to bear the Ring!', '#ef4444', 14);
      return;
    }

    p.ringActive = true;
    p.ringTimer = p.ringMaxDuration;
    this.state.ringActive = true;
    sound.playOneRing(true);
    this.vfx.spawnShockwave(p.x, p.y, 140, '#fbbf24', 0.4, 5);
    this.vfx.spawnText(p.x, p.y - 44, 'THE ONE RING!', '#fde047', 18, true);
  }

  deactivateOneRing() {
    const p = this.state.player;
    if (!p.ringActive) return;
    p.ringActive = false;
    this.state.ringActive = false;
    p.ringCooldown = p.ringMaxCooldown;
    sound.playOneRing(false);
    this.vfx.spawnBurst(p.x, p.y, '#fbbf24', 14, 150, 4);
  }

  pauseForModal() {
    this.paused = true;
    this.mouse.leftDown = false;
    this.keys.clear();
    if (this.state && this.state.player) {
      this.state.player.isCharging = false;
      this.state.player.chargeTime = 0;
      this.state.player.chargeReady = false;
    }
  }

  tryInteract() {
    if (this.paused || !this.state) return;
    const s = this.state;
    const p = s.player;

    if (s.isHub && s.hubStations) {
      const nearSt = this.getNearHubStation();
      if (nearSt) {
        if (nearSt.id === 'embark') {
          if (this.callbacks.onHubEmbark) this.callbacks.onHubEmbark();
        } else {
          this.pauseForModal();
          if (this.callbacks.onOpenHubStation) this.callbacks.onOpenHubStation(nearSt.id);
        }
      }
      return;
    }

    if (s.hobbitNpc && !s.hobbitNpc.used && dist(p.x, p.y, s.hobbitNpc.x, s.hobbitNpc.y) < 88) {
      this.pauseForModal();
      if (s.hobbitNpc.type === 'shop') {
        this.callbacks.onOpenShop(s.hobbitNpc);
      } else {
        this.callbacks.onOpenHobbit(s.hobbitNpc);
      }
      return;
    }

    // Interact with hidden dungeon environment caches (chests, sarcophagi, packs, cracked walls!)
    if (s.hiddenProps) {
      for (const prop of s.hiddenProps) {
        if (!prop.opened && dist(p.x, p.y, prop.x, prop.y) < 82) {
          this.openHiddenProp(prop);
          return;
        }
      }
    }

    if (s.roomCleared) {
      for (const d of s.doors) {
        if (dist(p.x, p.y, d.x, d.y + 15) < 78) {
          // If player reaches door before room-clear celebration finishes, open their skill reward first so they never miss it!
          if (s.celebration && !s.celebration.done && s.celebration.pendingAction) {
            this.finishCelebrationNow();
            return;
          }
          this.enterDoor(d);
          return;
        }
      }
    }
  }

  enterDoor(door) {
    const s = this.state;
    sound.playDash();
    if (door.action.nextAct) {
      this.enterChamber(s.actIndex + 1, 1, { type: 'boon', giverId: this.randomGiverId() });
    } else {
      this.enterChamber(s.actIndex, s.chamber + 1, door.action);
    }
  }

  performMeleeArc(angle, range, spread, damage, color, knockback = 130, opts = {}) {
    const s = this.state;
    const p = s.player;
    this.vfx.spawnSlash(p.x, p.y, angle, range, spread, color, 0.17, 11);

    // Also allow melee swings to detonate explosive barrels/crystals!
    if (s.barrels) {
      for (const bar of s.barrels) {
        if (bar.exploded) continue;
        const bd = dist(p.x, p.y, bar.x, bar.y);
        if (bd <= range + bar.radius) {
          const angB = angleBetween(p.x, p.y, bar.x, bar.y);
          if (Math.abs(normalizeAngle(angB - angle)) <= spread * 0.6 || bd < p.radius + bar.radius + 12) {
            this.damageBarrel(bar, damage);
          }
        }
      }
    }

    // Also allow melee swings to smash cracked masonry / hidden supply crates!
    if (s.hiddenProps) {
      for (const prop of s.hiddenProps) {
        if (prop.opened || !prop.breakable) continue;
        const pd = dist(p.x, p.y, prop.x, prop.y);
        if (pd <= range + prop.radius) {
          const angP = angleBetween(p.x, p.y, prop.x, prop.y);
          if (Math.abs(normalizeAngle(angP - angle)) <= spread * 0.62 || pd < p.radius + prop.radius + 14) {
            this.damageHiddenProp(prop, damage);
          }
        }
      }
    }

    for (const e of s.enemies) {
      if (this.paused) return;
      if (e.dead) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d <= range + e.radius) {
        const angToE = angleBetween(p.x, p.y, e.x, e.y);
        const diff = Math.abs(normalizeAngle(angToE - angle));
        if (diff <= spread * 0.56 || d < p.radius + e.radius + 14) {
          this.damageEnemy(e, damage, { source: 'attack', color, knockback, ...opts });
          if (this.paused) return;
        }
      }
    }
  }

  damageBarrel(bar, dmg) {
    if (bar.exploded) return;
    bar.hp -= dmg;
    bar.hitFlash = 0.12;
    sound.playHit(false);
    if (bar.hp <= 0) {
      this.explodeBarrel(bar);
    }
  }

  explodeBarrel(bar) {
    if (bar.exploded) return;
    bar.exploded = true;
    const s = this.state;
    const p = s.player;
    const blastRadius = 142;

    sound.playBossSlam();
    s.shake = Math.max(s.shake, 11);
    this.vfx.spawnShockwave(bar.x, bar.y, blastRadius, '#ff6a1a', 0.42, 8);
    this.vfx.spawnBurst(bar.x, bar.y, '#ff9638', 28, 280, 5.5, 0.55);
    this.vfx.spawnText(bar.x, bar.y - 26, 'BOOM!', '#fde047', 19, true);

    // Damage enemies in blast
    for (const e of s.enemies) {
      if (this.paused) return;
      if (!e.dead && dist(bar.x, bar.y, e.x, e.y) <= blastRadius + e.radius) {
        this.damageEnemy(e, 95, { source: 'barrel', color: '#ff6a1a', knockback: 300, stun: 0.85, forceCrit: true });
      }
    }
    // Slight friendly fire hazard if player stands right inside blast
    if (!this.paused && dist(bar.x, bar.y, p.x, p.y) <= blastRadius * 0.65 + p.radius) {
      this.damagePlayer(14);
    }
    // Chain-detonate neighboring barrels!
    for (const other of s.barrels) {
      if (!other.exploded && dist(bar.x, bar.y, other.x, other.y) <= blastRadius) {
        this.explodeBarrel(other);
      }
    }
  }

  spawnPlayerProjectile(proj) {
    this.state.projectiles.push({
      friendly: true,
      hitIds: new Set(),
      maxLife: proj.life,
      ...proj,
    });
  }

  spawnEnemyProjectile(proj) {
    this.state.projectiles.push({
      friendly: false,
      radius: 9,
      shape: 'orb',
      ...proj,
    });
  }

  damageEnemy(e, rawDamage, opts = {}) {
    if (e.dead) return;
    const s = this.state;
    const p = s.player;
    const m = s.mods;

    // Boss Immune Barrier OR Sauron Invisible One Ring phase: deflect hits!
    if (e.isBoss && e.invisible) {
      return;
    }
    if (e.isBoss && s.bossShared && s.bossShared.immune) {
      sound.playShieldBash();
      this.vfx.spawnText(e.x, e.y - e.radius - 14, 'IMMUNE!', '#7dd3fc', 15);
      this.vfx.spawnBurst(e.x, e.y - 18, '#7dd3fc', 5, 110, 3, 0.25);
      return;
    }

    // Rivendell Training Dummy: never dies, wobbles dramatically, shows real damage & crits!
    if (e.isDummy) {
      const totalCrit = p.character.stats.critChance + p.weapon.stats.critChance + m.critChance;
      const isCrit = opts.forceCrit || p.ringActive || Math.random() < totalCrit;
      let dmg = rawDamage;
      if (isCrit) dmg *= m.critMult;
      dmg = Math.max(1, Math.round(dmg));
      e.hitFlash = 0.14;
      e.wobble = 1.0;
      e.hitCount = (e.hitCount || 0) + 1;
      e.hp = e.maxHp;
      sound.playHit(isCrit);
      this.vfx.spawnBurst(e.x, e.y - 26, opts.color || '#fbbf24', isCrit ? 12 : 6, 150, 3.5, 0.35);
      this.vfx.spawnText(
        e.x + (Math.random() - 0.5) * 18,
        e.y - e.radius - 20,
        isCrit ? `${dmg}!` : `${dmg}`,
        isCrit ? '#fde047' : opts.color || '#ffffff',
        isCrit ? 22 : 17,
        isCrit
      );
      if (e.hitCount % 5 === 0) {
        const sc = getControlScheme(this.inputMode);
        const quips = [
          `${sc.charge} to Charge!`,
          `Try ${sc.specialShort} Special!`,
          `Press ${sc.cast} to Cast!`,
          'Mighty strike!',
          'Test another arm at the Armory!',
        ];
        this.vfx.spawnText(e.x, e.y - 78, quips[(e.hitCount / 5 - 1) % quips.length], '#a7f3d0', 13, false);
      }
      return;
    }

    // Wake up patrolling/unguarded enemy on hit!
    e.alerted = true;
    // Striking Corrupted Boromir or Hobbit-hunting minions draws their aggro onto you (saving Frodo & Sam!)
    if (opts.source !== 'ally') {
      if (e.isBoss && e.bossId === 'boromir') {
        e.tauntTimer = 3.5;
        e.targetAllyId = null;
      } else if (!e.isBoss && s.protectedAllies && s.protectedAllies.length > 0) {
        e.playerTauntTimer = 2.6;
      }
    }

    let dmg = rawDamage;
    if (e.isBoss || e.isMiniBoss) dmg *= m.bossDmgMult;

    const totalCrit = p.character.stats.critChance + p.weapon.stats.critChance + m.critChance;
    const isCrit = opts.forceCrit || p.ringActive || Math.random() < totalCrit;
    if (isCrit) dmg *= m.critMult;

    dmg = Math.max(1, Math.round(dmg));

    if (e.armor > 0) {
      const armorDmg = Math.round(dmg * (1 + m.armorShred + (opts.armorShredBonus || 0)));
      e.armor = Math.max(0, e.armor - armorDmg);
      this.vfx.spawnText(e.x, e.y - e.radius, `${armorDmg}`, '#facc15', isCrit ? 21 : 16, isCrit);
    } else {
      e.hp = Math.max(0, e.hp - dmg);
      // Sync top boss bar:
      // - For Nazgûl: EACH Nazgûl has its OWN independent HP! Only update bossShared.hp when hitting the REAL one!
      // - For Saruman / Sauron: single boss entity directly updates bossShared.hp
      if (e.isBoss && s.bossShared) {
        if (e.bossId === 'nazgul') {
          if (e.isRealNazgul) s.bossShared.hp = e.hp;
          this.syncNazgulBars(false);
        } else {
          s.bossShared.hp = e.hp;
        }
      }
      this.vfx.spawnText(
        e.x,
        e.y - e.radius,
        isCrit ? `${dmg}!` : `${dmg}`,
        isCrit ? '#fde047' : opts.color || '#ffffff',
        isCrit ? 22 : 17,
        isCrit
      );
    }

    e.hitFlash = 0.12;
    sound.playHit(isCrit);
    this.vfx.spawnBurst(e.x, e.y, opts.color || '#fbbf24', isCrit ? 12 : 6, 160, 3.5, 0.35);

    if (isCrit) {
      s.hitStop = Math.max(s.hitStop, 0.032);
      s.shake = Math.max(s.shake, 4.5);
    }

    if (opts.knockback && e.armor <= 0) {
      const kbFactor = (e.isBoss ? 0.12 : 1.0) * m.knockbackMult;
      const ang = angleBetween(p.x, p.y, e.x, e.y);
      e.vx += Math.cos(ang) * opts.knockback * kbFactor;
      e.vy += Math.sin(ang) * opts.knockback * kbFactor;
    }

    if (opts.stun && !e.isBoss && e.armor <= 0) {
      e.stunTimer = Math.max(e.stunTimer, opts.stun);
    }
    if (opts.chill || m.chillDuration > 0) {
      e.chillTimer = Math.max(e.chillTimer, opts.chill || m.chillDuration);
    }
    if (m.burnDps > 0 && opts.source === 'attack') {
      e.burnTimer = 3.0;
      e.burnDps = m.burnDps;
    }

    if (m.chainLightningDmg > 0 && opts.source === 'attack' && !opts.fromChain) {
      const nearby = s.enemies.find((other) => !other.dead && other.id !== e.id && dist(e.x, e.y, other.x, other.y) < 190);
      if (nearby) {
        this.vfx.spawnLightning(e.x, e.y, nearby.x, nearby.y, '#7cd8ff', 0.18);
        this.damageEnemy(nearby, m.chainLightningDmg, { source: 'boon', fromChain: true, color: '#7cd8ff' });
      }
    }

    if (e.isBoss && s.bossShared && e.hp > 0) {
      this.checkBossPhases();
    }

    // Mini-Boss half-HP battle-cry: summons 2 reinforcements & surges!
    if (e.isMiniBoss && !e.summonedHalfHp && e.hp > 0 && e.hp <= e.maxHp * 0.52) {
      e.summonedHalfHp = true;
      sound.playBossScreech();
      s.shake = Math.max(s.shake, 10);
      this.vfx.spawnShockwave(e.x, e.y, 150, e.accent || '#fbbf24', 0.45, 7);
      this.vfx.spawnText(e.x, e.y - 68, 'ENRAGED!', '#fde047', 18, true);
      for (let i = 0; i < 2; i++) {
        const sp = this.findSafeSpawn(e.x + (i === 0 ? -95 : 95), e.y + 55, 24);
        s.portals.push({
          x: sp.x,
          y: sp.y,
          timer: 0.75 + i * 0.12,
          duration: 0.75 + i * 0.12,
          color: e.accent || '#fbbf24',
          enemyType: e.summonType || 'orc',
          hpScale: 0.92 + s.actIndex * 0.1,
        });
      }
    }

    if (e.hp <= 0) {
      this.handleEnemyDeath(e);
    }
  }

  triggerBossImmunePhase(boss, duration, minions, bannerText, toastText, portalColor) {
    const s = this.state;
    const bs = s.bossShared;
    bs.immune = true;
    bs.immuneTimer = duration;
    bs.immuneElapsed = 0;
    bs.phaseLabel = bannerText;
    sound.playBossScreech();
    s.shake = Math.max(s.shake, 13);
    this.vfx.spawnShockwave(boss.x, boss.y, 175, portalColor, 0.5, 8);
    this.vfx.spawnText(boss.x, boss.y - 84, bannerText, '#fde047', 17, true);
    this.callbacks.onToast(toastText);

    minions.forEach((typeId, idx) => {
      const ang = (idx / minions.length) * Math.PI * 2 + Math.random() * 0.5;
      const pos = clampToArena(Math.cos(ang) * 235, Math.sin(ang) * 165, 60, s.bounds || ARENA);
      s.portals.push({
        x: pos.x,
        y: pos.y,
        timer: 0.75 + idx * 0.12,
        duration: 0.75 + idx * 0.12,
        color: portalColor,
        enemyType: typeId,
        hpScale: 0.92,
      });
    });
  }

  startSauronOneRing(boss) {
    const s = this.state;
    const bs = s.bossShared;
    boss.ringState = 'casting';
    boss.ringTimer = 1.25;
    boss.ringFootprintTimer = 0;
    boss.invisible = false;
    boss.vx = 0;
    boss.vy = 0;
    bs.sauronRingActive = true;
    s.sauronRingAnim = {
      stage: 'casting',
      timer: 1.25,
      maxTimer: 1.25,
      x: boss.x,
      y: boss.y,
    };
    sound.playOneRing(true);
    s.shake = Math.max(s.shake, 12);
    this.vfx.spawnShockwave(boss.x, boss.y, 210, '#fbbf24', 0.65, 8);
    this.vfx.spawnText(boss.x, boss.y - 96, 'ASH NAZG — THE ONE RING!', '#fde047', 19, true);
    this.callbacks.onToast('SAURON SLIPS ON THE ONE RING! Track his ash footprints and prepare to DASH!');
  }

  checkBossPhases() {
    const s = this.state;
    const bs = s.bossShared;
    if (!bs) return;

    // BOSS 1: CORRUPTED BOROMIR (Amon Hen — Protect Frodo & Sam!)
    if (bs.bossId === 'boromir') {
      const boss = s.enemies.find((e) => !e.dead && e.isBoss);
      if (!boss) return;
      const ratio = bs.hp / bs.maxHp;
      if (!bs.immuneStagesDone.has('boromir_uruks') && ratio <= 0.62) {
        bs.phase = 2;
        bs.immuneStagesDone.add('boromir_uruks');
        this.triggerBossImmunePhase(
          boss,
          7.5,
          ['uruk_hai', 'uruk_hai', 'uruk_crossbow'],
          'URUK-HAI AMBUSH!',
          'Boromir raises his Shield (IMMUNE) as Uruk-hai scouts ambush Frodo & Sam!',
          '#e0c068'
        );
      } else if (!bs.immuneStagesDone.has('boromir_frenzy') && ratio <= 0.32) {
        bs.phase = 3;
        bs.frenzy = true;
        bs.immuneStagesDone.add('boromir_frenzy');
        sound.playHorn();
        this.vfx.spawnText(boss.x, boss.y - 76, 'THE RING BELONGS TO GONDOR!', '#fde047', 17, true);
        this.callbacks.onToast('Boromir falls to Ring-madness! Keep him off Frodo & Sam!');
      }
      return;
    }

    // BOSS 2: NAZGÛL (1 -> 2 -> Immune Veil + Minions -> 3 Wraith Frenzy!)
    if (bs.bossId === 'nazgul') {
      const real = s.enemies.find((e) => !e.dead && e.isBoss && e.isRealNazgul);
      if (!real) return;
      const ratio = real.hp / real.maxHp;

      if (bs.phase === 1 && ratio <= 0.72) {
        bs.phase = 2;
        const decoy2 = this.createBossEntity('nazgul', -220, -100, {
          isRealNazgul: false,
          roleIndex: 1,
          startHp: Math.round(BOSS_DEFINITIONS.nazgul.maxHp * 0.55 * Math.max(0.6, ratio)),
        });
        s.enemies.push(decoy2);
        this.performNazgulShadowShift();
        s.nazgulShiftTimer = 10.0;
      }
      if (!bs.immuneStagesDone.has('nazgul_veil') && ratio <= 0.56) {
        bs.immuneStagesDone.add('nazgul_veil');
        this.triggerBossImmunePhase(
          real,
          7.5,
          ['barrow_wight', 'barrow_wight', 'warg'],
          'VEIL OF THE DEAD!',
          'The Nazgûl turns IMMUNE and summons Barrow-Wights — slay his minions!',
          '#42f5d1'
        );
      }
      if (bs.phase === 2 && ratio <= 0.42) {
        bs.phase = 3;
        bs.frenzy = true;
        bs.phaseLabel = 'WRAITH FRENZY';
        const decoy3 = this.createBossEntity('nazgul', 220, -100, {
          isRealNazgul: false,
          roleIndex: 2,
          startHp: Math.round(BOSS_DEFINITIONS.nazgul.maxHp * 0.55 * Math.max(0.45, ratio)),
        });
        s.enemies.push(decoy3);
        this.performNazgulShadowShift();
        this.callbacks.onToast('Wraith Frenzy! All 3 Nazgûl surge with dark speed!');
        s.nazgulShiftTimer = 8.5;
      }
      return;
    }

    const ratio = bs.hp / bs.maxHp;
    if (bs.bossId === 'saruman') {
      const boss = s.enemies.find((e) => !e.dead && e.isBoss);
      if (!boss) return;
      if (!bs.immuneStagesDone.has('saruman_bar1') && ratio <= 0.65) {
        bs.phase = 2;
        bs.immuneStagesDone.add('saruman_bar1');
        boss.x = 0;
        boss.y = -150;
        this.triggerBossImmunePhase(
          boss,
          9.0,
          ['uruk_hai', 'uruk_pikeman', 'fire_runner'],
          'ORTHANC BARRIER!',
          'Saruman raises an IMMUNE White Hand shield and sends Isengard troops!',
          '#ffae52'
        );
      } else if (!bs.immuneStagesDone.has('saruman_frenzy') && ratio <= 0.32) {
        bs.phase = 3;
        bs.frenzy = true;
        bs.immuneStagesDone.add('saruman_frenzy');
        this.triggerBossImmunePhase(
          boss,
          4.5,
          ['uruk_hai', 'dunland_pyromancer'],
          'TEMPEST OF ORTHANC!',
          'Saruman enters Storm Frenzy — his magic speeds up dramatically!',
          '#ff7024'
        );
      }
    } else if (bs.bossId === 'sauron') {
      const boss = s.enemies.find((e) => !e.dead && e.isBoss);
      if (!boss) return;

      // Sauron uses THE ONE RING at 78%, 52%, and 25% HP!
      if (!boss.ringState && !bs.immune) {
        if (!bs.ringStagesDone.has('ring_1') && ratio <= 0.78) {
          bs.ringStagesDone.add('ring_1');
          this.startSauronOneRing(boss);
          return;
        } else if (!bs.ringStagesDone.has('ring_2') && ratio <= 0.52) {
          bs.ringStagesDone.add('ring_2');
          this.startSauronOneRing(boss);
          return;
        } else if (!bs.ringStagesDone.has('ring_3') && ratio <= 0.25) {
          bs.ringStagesDone.add('ring_3');
          this.startSauronOneRing(boss);
          return;
        }
      }

      if (!bs.immuneStagesDone.has('sauron_bar1') && ratio <= 0.66) {
        bs.phase = 2;
        bs.immuneStagesDone.add('sauron_bar1');
        this.triggerBossImmunePhase(
          boss,
          9.5,
          ['black_uruk', 'morgul_stalker', 'haradrim_lancer'],
          'GUARD OF BARAD-DÛR!',
          'Sauron becomes IMMUNE inside Ring-fire and unleashes Mordor elites!',
          '#ff491c'
        );
      } else if (!bs.immuneStagesDone.has('sauron_frenzy') && ratio <= 0.35) {
        bs.phase = 3;
        bs.frenzy = true;
        bs.immuneStagesDone.add('sauron_frenzy');
        this.triggerBossImmunePhase(
          boss,
          5.0,
          ['morgul_stalker', 'haradrim_sorcerer'],
          'WRATH OF MORDOR!',
          'Sauron enters Dark Lord Frenzy — dodge his Ring vortex and flames!',
          '#ff951c'
        );
      }
    }
  }

  spawnSarumanOrcs(count = 2) {
    const s = this.state;
    const aliveMinions = s.enemies.filter((e) => !e.dead && !e.isBoss).length;
    if (aliveMinions >= 5) return;
    const toSpawn = Math.min(count, 5 - aliveMinions);
    for (let i = 0; i < toSpawn; i++) {
      const pos = clampToArena((Math.random() - 0.5) * 650, (Math.random() - 0.5) * 320, 60, s.bounds || ARENA);
      s.portals.push({
        x: pos.x,
        y: pos.y,
        timer: 1.0,
        duration: 1.0,
        color: '#ff8c38',
        enemyType: Math.random() < 0.45 ? 'uruk_hai' : 'orc',
      });
    }
  }

  handleEnemyDeath(e) {
    if (e.dead) return;
    const s = this.state;
    const p = s.player;

    // DECOY NAZGÛL DESTROYED — shatter into mist, fight continues until the REAL Nazgûl is slain!
    if (e.isBoss && e.bossId === 'nazgul' && !e.isRealNazgul) {
      e.dead = true;
      sound.playShadowShift();
      this.vfx.spawnBurst(e.x, e.y, '#42f5d1', 26, 220, 4.5, 0.55);
      this.vfx.spawnShockwave(e.x, e.y, 110, '#42f5d1', 0.4);
      this.vfx.spawnText(e.x, e.y - 44, 'PHANTOM SHATTERED!', '#42f5d1', 18, true);
      this.callbacks.onToast('It was a shadow illusion! Find and slay the real Nazgûl!');
      s.nazgulRespawnTimer = 8.5;
      this.syncNazgulBars(false);
      return;
    }

    if (e.isBoss) {
      // REAL BOSS DEFEATED — destroy all remaining wraiths/minions
      for (const other of s.enemies) {
        if (!other.dead) {
          other.dead = true;
          this.vfx.spawnBurst(other.x, other.y, other.accent || '#fbbf24', 28, 240, 5, 0.7);
        }
      }
      if (s.bossShared) {
        s.bossShared.hp = 0;
        s.bossShared.nazgulBars = [];
      }
      s.portals = [];
      s.projectiles = [];
      sound.playVictory();
      s.hitStop = 0.14;
      s.shake = 16;

      const bossDef = BOSS_DEFINITIONS[e.bossId];
      s.mithrilEarned += bossDef.mithrilReward;
      const unlocks = unlockBossRewards(this.save, e.bossId);
      s.newUnlocks.push(...unlocks);

      // Joyful Boss Achievement Celebration before opening Boss Boon or Grand Victory Summary!
      const victoryTitles = {
        boromir: { title: 'BOROMIR REDEEMED!', sub: 'Frodo & Sam are safe — Amon Hen is won!' },
        nazgul: { title: 'THE NINE BANISHED!', sub: 'Light pierces the shadows of Weathertop!' },
        saruman: { title: 'ISENGARD LIBERATED!', sub: 'The White Hand is shattered at Orthanc!' },
        sauron: { title: 'MIDDLE-EARTH IS FREE!', sub: 'Sauron has fallen and Barad-dûr crumbles!' },
      };
      const vt = victoryTitles[e.bossId] || { title: `${bossDef.name} VANQUISHED!`, sub: 'A glorious triumph!' };

      sound.playBossAchievement();
      s.hitStop = 0.1;
      s.shake = 14;
      this.vfx.spawnShockwave(p.x, p.y, 240, '#fde047', 0.7, 9);
      this.vfx.spawnBurst(p.x, p.y - 20, '#fde047', 34, 260, 5.5, 0.9);
      this.vfx.spawnBurst(e.x, e.y - 20, '#a7f3d0', 28, 240, 5, 0.85);

      if (e.bossId === 'sauron') {
        if (!s.mithrilBanked) {
          this.save.mithril += s.mithrilEarned;
          s.mithrilBanked = true;
        }
        this.save.stats.runsCleared += 1;
        s.roomCleared = true;
        s.rewardClaimed = true;
        this.startCelebration({
          type: 'boss_victory',
          duration: 3.3,
          eyebrow: '✦ GRAND ACHIEVEMENT UNLOCKED ✦',
          title: vt.title,
          subtitle: vt.sub,
          mithril: bossDef.mithrilReward,
          unlocks,
          pendingAction: { kind: 'run_victory' },
        });
        return;
      }

      s.roomCleared = true;
      s.rewardClaimed = true;
      if (s.mods.roomHeal > 0) p.hp = Math.min(p.maxHp, p.hp + s.mods.roomHeal);
      p.hp = Math.min(p.maxHp, p.hp + 30);
      this.createExitDoors();
      this.startCelebration({
        type: 'boss_victory',
        duration: 3.0,
        eyebrow: '✦ BOSS ACHIEVEMENT UNLOCKED ✦',
        title: vt.title,
        subtitle: vt.sub,
        mithril: bossDef.mithrilReward,
        unlocks,
        pendingAction: { kind: 'boon', giverId: this.randomGiverId(), opts: { isBossReward: true } },
      });
      return;
    }

    // Normal or Mini-Boss enemy death
    e.dead = true;
    s.kills += 1;
    this.save.stats.totalKills += 1;
    this.vfx.spawnBurst(e.x, e.y, e.accent || '#ef4444', e.isMiniBoss ? 30 : 14, e.isMiniBoss ? 240 : 180, e.isMiniBoss ? 5 : 4);

    if (e.isMiniBoss) {
      sound.playVictory();
      s.shake = Math.max(s.shake, 13);
      s.hitStop = Math.max(s.hitStop, 0.08);
      const mReward = e.mithrilReward || 20;
      s.mithrilEarned += mReward;
      p.hp = Math.min(p.maxHp, p.hp + 18);
      this.vfx.spawnShockwave(e.x, e.y, 170, '#fde047', 0.55, 8);
      this.vfx.spawnText(e.x, e.y - 54, `MINI-BOSS SLAIN! +${mReward} ◆`, '#fde047', 20, true);
      this.callbacks.onToast(`${e.name} defeated! +${mReward} Mithril & Noldor Forge Reward unlocked on room clear!`);
    }

    if (s.mods.killHeal > 0) {
      p.hp = Math.min(p.maxHp, p.hp + s.mods.killHeal);
    }

    s.pickups.push({
      x: e.x,
      y: e.y,
      type: 'gold',
      amount: e.goldDrop || 10,
      color: '#facc15',
      radius: 6,
    });
    if (Math.random() < 0.1) {
      s.pickups.push({
        x: e.x + 14,
        y: e.y - 6,
        type: 'mithril',
        amount: 1 + Math.floor(s.actIndex / 2),
        color: '#7dd3fc',
        radius: 7,
      });
    }

    const aliveEnemies = s.enemies.filter((en) => !en.dead);
    const aliveCount = aliveEnemies.length;
    // Alert last few enemies so none ever stall silently behind dungeon corridor walls!
    if (aliveCount > 0 && aliveCount <= 3) {
      for (const rem of aliveEnemies) rem.alerted = true;
    }

    if (s.isBossRoom && s.bossShared && s.bossShared.immune) {
      this.updateBossImmunity(0);
      return;
    }
    // Trigger escalating wave reinforcements (2 waves in Act I -> 3 waves in Isengard -> 3-4 waves in Mordor!)
    const waveTriggerAt = s.actIndex >= 3 ? 4 : s.actIndex >= 2 ? 3 : 2;
    const hasMoreWaves =
      !s.wave2Triggered &&
      ((s.pendingWaves && s.pendingWaves.length > 0) || (s.pendingWave2 && s.pendingWave2.length > 0));
    if (!s.isBossRoom && hasMoreWaves && aliveCount <= waveTriggerAt) {
      this.triggerWave2Reinforcements();
      return;
    }

    const portalsPending = s.portals.length > 0;
    if (aliveCount === 0 && !portalsPending && !s.roomCleared) {
      s.roomCleared = true;
      if (!s.isBonusRoom && !s.isBossRoom) {
        s.combatWinsInAct += 1;
      }
      if (s.mods.roomHeal > 0) {
        p.hp = Math.min(p.maxHp, p.hp + s.mods.roomHeal);
        this.vfx.spawnText(p.x, p.y - 34, `+${s.mods.roomHeal} HP`, '#86efac', 15);
      }
      this.createExitDoors();

      const hasBoon = !s.rewardClaimed && s.currentReward && s.currentReward.type === 'boon';
      if (hasBoon) {
        s.rewardClaimed = true;
      }
      const isMb = Boolean(s.isMiniBossRoom);
      sound.playRoomClear();
      this.vfx.spawnShockwave(p.x, p.y, 175, isMb ? '#fde047' : '#86efac', 0.55, 7);
      this.vfx.spawnBurst(p.x, p.y - 16, isMb ? '#fde047' : '#86efac', 24, 210, 4.5, 0.7);

      this.startCelebration({
        type: isMb ? 'miniboss_clear' : 'room_clear',
        duration: isMb ? 2.15 : 1.75,
        eyebrow: isMb ? '👑 ELITE ENCOUNTER CLEARED' : `${s.biome.shortName.toUpperCase()} • COMBAT ${Math.min(3, s.combatWinsInAct)} / 3`,
        title: isMb ? 'MINI-BOSS VANQUISHED!' : 'CHAMBER CLEARED!',
        subtitle: hasBoon
          ? isMb
            ? 'Noldor Forge & Heroic Skills incoming...'
            : 'Choose your next Blessing...'
          : 'The way forward is open!',
        mithril: 0,
        unlocks: [],
        pendingAction: hasBoon
          ? { kind: 'boon', giverId: s.currentReward.giverId, opts: { isMiniBossReward: isMb } }
          : null,
      });
    }
  }

  startCelebration(cfg) {
    const s = this.state;
    s.celebration = {
      ...cfg,
      timer: cfg.duration,
      maxTimer: cfg.duration,
      fireworkTimer: 0.15,
      done: false,
    };
    if (this.callbacks.onCelebration) {
      this.callbacks.onCelebration(s.celebration);
    }
  }

  finishCelebrationNow() {
    const s = this.state;
    if (!s || !s.celebration || s.celebration.done) return;
    const cel = s.celebration;
    cel.done = true;
    cel.timer = 0;
    const action = cel.pendingAction;
    cel.pendingAction = null;
    s.celebration = null;

    if (this.callbacks.onCelebrationEnd) {
      this.callbacks.onCelebrationEnd();
    }
    if (!action) return;

    if (action.kind === 'boon') {
      this.pauseForModal();
      this.callbacks.onOpenBoon(action.giverId, action.opts || {});
    } else if (action.kind === 'run_victory') {
      this.pauseForModal();
      this.callbacks.onRunEnd(true, this.state);
    }
  }

  updateCelebration(dt) {
    const s = this.state;
    if (!s.celebration || s.celebration.done) return;
    const cel = s.celebration;
    const p = s.player;
    cel.timer -= dt;

    // Periodic celebratory fireworks & starlight fountains!
    cel.fireworkTimer -= dt;
    if (cel.fireworkTimer <= 0) {
      if (cel.type === 'boss_victory') {
        cel.fireworkTimer = 0.28;
        const colors = ['#fde047', '#f59e0b', '#86efac', '#7dd3fc', '#fffbeb'];
        const col = colors[Math.floor(Math.random() * colors.length)];
        const ang = Math.random() * Math.PI * 2;
        const rad = 60 + Math.random() * 190;
        const fx = p.x + Math.cos(ang) * rad;
        const fy = p.y - 30 + Math.sin(ang) * rad * 0.65;
        this.vfx.spawnBurst(fx, fy, col, 18, 220, 4.5, 0.72);
        this.vfx.spawnShockwave(fx, fy, 78, col, 0.42, 4);
      } else {
        cel.fireworkTimer = 0.38;
        const col = cel.type === 'miniboss_clear' ? '#fde047' : '#86efac';
        this.vfx.spawnBurst(
          p.x + (Math.random() - 0.5) * 90,
          p.y - 18 + (Math.random() - 0.5) * 50,
          col,
          10,
          145,
          3.4,
          0.55
        );
      }
    }

    if (cel.timer <= 0) {
      this.finishCelebrationNow();
    }
  }

  damagePlayer(rawDamage, attacker = null) {
    const s = this.state;
    const p = s.player;
    if (p.invulnTimer > 0 || p.hp <= 0) return;
    this.triggerRumble(130, 0.45, 0.78);

    const weaponArmor = p.weapon.stats.bonusArmor || 0;
    const totalDr = Math.min(0.55, p.character.stats.armor + weaponArmor + s.mods.damageReduction);
    const incMult = s.mods.incomingDmgMult || 1.0;
    let dmg = Math.max(1, Math.round(rawDamage * (1 - totalDr) * incMult));

    if (s.mods.thornsDmg > 0 && attacker && !attacker.dead) {
      this.damageEnemy(attacker, s.mods.thornsDmg, { source: 'boon', color: '#91c754' });
    }

    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, dmg);
      p.shield -= absorbed;
      dmg -= absorbed;
      if (absorbed > 0) {
        this.vfx.spawnText(p.x, p.y - 34, `-${absorbed} Shield`, '#7dd3fc', 15);
      }
    }

    if (dmg > 0) {
      p.hp -= dmg;
      this.vfx.spawnText(p.x, p.y - 28, `-${dmg}`, '#f87171', 19, true);
      s.damageFlash = 1.0;
      s.shake = Math.max(s.shake, 9);
      sound.playPlayerHurt();
    }

    p.invulnTimer = 0.42;

    if (p.hp <= 0) {
      if (p.deathDefiances > 0) {
        p.deathDefiances -= 1;
        p.hp = Math.round(p.maxHp * 0.45);
        p.invulnTimer = 2.0;
        sound.playBoon();
        this.vfx.spawnShockwave(p.x, p.y, 200, '#fde047', 0.55, 8);
        this.vfx.spawnText(p.x, p.y - 48, 'DEATH DEFIED!', '#fde047', 22, true);
        this.callbacks.onToast('Flame Imperishable! You defied death!');
      } else {
        p.hp = 0;
        if (p.ringActive) this.deactivateOneRing();
        if (!s.mithrilBanked) {
          this.save.mithril += s.mithrilEarned;
          s.mithrilBanked = true;
        }
        this.pauseForModal();
        this.callbacks.onRunEnd(false, this.state);
      }
    }
  }

  // ---------------- MAIN UPDATE LOOP ----------------

  update(dt, renderer) {
    if (!this.state || this.paused) return;
    const s = this.state;
    s.elapsed += dt;

    if (s.hitStop > 0) {
      s.hitStop -= dt;
      return;
    }

    s.shake = Math.max(0, s.shake - dt * 28);
    s.damageFlash = Math.max(0, s.damageFlash - dt * 3.5);

    const worldMouse = renderer.screenToWorld(this.mouse.sx, this.mouse.sy);
    this.mouse.wx = worldMouse.x;
    this.mouse.wy = worldMouse.y;

    this.updatePlayer(dt);
    if (this.paused) return;
    this.updateProtectedAllies(dt);
    if (this.paused) return;
    this.updateTreasures();
    this.updateHazards(dt);
    if (this.paused) return;
    this.updateBossImmunity(dt);
    this.updateNazgulIllusions(dt);
    this.updatePortals(dt);
    this.updateEnemies(dt);
    if (this.paused) return;
    this.updateProjectiles(dt);
    if (this.paused) return;
    this.updatePickups(dt);
    this.updateCelebration(dt);
    if (this.paused) return;
    this.updateInteractHints();
    const bounds = this.state.bounds || ARENA;
    this.vfx.update(dt, bounds.rx * 2.2, bounds.ry * 2.2);
  }

  updateTreasures() {
    const s = this.state;
    const p = s.player;
    if (!s.treasures) return;
    for (const tr of s.treasures) {
      if (tr.collected) continue;
      if (dist(p.x, p.y, tr.x, tr.y) <= p.radius + tr.radius + 14) {
        tr.collected = true;
        sound.playBoon();
        if (tr.type === 'lembas_cache') {
          const heal = 32;
          p.hp = Math.min(p.maxHp, p.hp + heal);
          this.vfx.spawnBurst(tr.x, tr.y, '#86efac', 18, 160, 4);
          this.vfx.spawnText(tr.x, tr.y - 24, `+${heal} HP (Lembas!)`, '#86efac', 17, true);
        } else if (tr.type === 'mithril_chest') {
          s.mithrilEarned += 5;
          s.gold += 35;
          this.vfx.spawnBurst(tr.x, tr.y, '#7dd3fc', 20, 180, 4.5);
          this.vfx.spawnText(tr.x, tr.y - 24, '+5 Mithril & +35g!', '#7dd3fc', 17, true);
        } else if (tr.type === 'miruvor_shrine') {
          p.shield += 32;
          p.furyTimer = Math.max(p.furyTimer, 6.0);
          this.vfx.spawnBurst(tr.x, tr.y, '#fde047', 20, 180, 4.5);
          this.vfx.spawnText(tr.x, tr.y - 24, '+32 Shield & Fury!', '#fde047', 17, true);
        }
      }
    }
  }

  updateProtectedAllies(dt) {
    const s = this.state;
    if (!s.protectedAllies || s.protectedAllies.length === 0) return;
    const p = s.player;
    s.allyWarnCooldown = Math.max(0, (s.allyWarnCooldown || 0) - dt);

    for (const ally of s.protectedAllies) {
      if (ally.dead) continue;
      ally.invulnTimer = Math.max(0, ally.invulnTimer - dt);
      ally.hitFlash = Math.max(0, ally.hitFlash - dt);
      ally.attackCd = Math.max(0, (ally.attackCd || 0) - dt);
      ally.attackAnim = Math.max(0, (ally.attackAnim || 0) - dt);

      // Find nearest threatening enemy (and nearest close attacker for plucky low-power Hobbit counterattack!)
      let nearestThreat = null;
      let nearestD = 9999;
      let meleeTarget = null;
      let meleeD = 9999;
      for (const e of s.enemies) {
        if (e.dead) continue;
        const d = dist(ally.x, ally.y, e.x, e.y);
        if (d < nearestD) {
          nearestD = d;
          nearestThreat = e;
        }
        // Prefer defending against normal Orcs/Uruk-hai closing in (or Boromir if right on top of them)
        const effD = e.isBoss ? d + 18 : d;
        if (d <= 76 + e.radius && effD < meleeD) {
          meleeD = effD;
          meleeTarget = e;
        }
      }

      // Frodo (Sting) & Sam (Cast-Iron Pan) fight back with brave, low-power Hobbit strikes!
      if (meleeTarget && ally.attackCd <= 0) {
        ally.attackCd = ally.id === 'frodo' ? 1.15 : 1.3;
        ally.attackAnim = 0.26;
        ally.attackAngle = angleBetween(ally.x, ally.y, meleeTarget.x, meleeTarget.y);
        const lowDmg = ally.attackDamage || (ally.id === 'frodo' ? 7 : 6);
        const col = ally.id === 'frodo' ? '#7dd3fc' : '#fde047';
        if (ally.id === 'frodo') {
          sound.playSlash(false);
          this.vfx.spawnSlash(ally.x, ally.y, ally.attackAngle, 56, 1.3, '#7dd3fc', 0.16, 6);
        } else {
          sound.playTone({ freq: 440, endFreq: 310, type: 'triangle', duration: 0.12, gain: 0.08 });
          this.vfx.spawnSlash(ally.x, ally.y, ally.attackAngle, 52, 1.4, '#fde047', 0.16, 6);
        }
        this.damageEnemy(meleeTarget, lowDmg, { source: 'ally', color: col, knockback: ally.id === 'sam' ? 75 : 55 });
        if (Math.random() < 0.35) {
          const line = ally.id === 'frodo' ? 'Back, foul Orc!' : 'Leave Mr. Frodo alone!';
          this.vfx.spawnText(ally.x, ally.y - 52, line, col, 11.5, false);
        }
      }

      let tx = 0;
      let ty = 0;
      if (nearestThreat && nearestD < 320) {
        const fleeAng = angleBetween(nearestThreat.x, nearestThreat.y, ally.x, ally.y);
        tx += Math.cos(fleeAng) * ally.speed;
        ty += Math.sin(fleeAng) * ally.speed;
      } else {
        // Drift gently toward player if safe
        const dp = dist(ally.x, ally.y, p.x, p.y);
        if (dp > 175) {
          const toP = angleBetween(ally.x, ally.y, p.x, p.y);
          tx += Math.cos(toP) * ally.speed * 0.65;
          ty += Math.sin(toP) * ally.speed * 0.65;
        }
      }

      ally.vx += (tx - ally.vx) * Math.min(1, dt * 5);
      ally.vy += (ty - ally.vy) * Math.min(1, dt * 5);
      const clamped = clampToArena(ally.x + ally.vx * dt, ally.y + ally.vy * dt, ally.radius + 36, s.bounds || ARENA);
      ally.x = clamped.x;
      ally.y = clamped.y;

      for (const pil of s.pillars) {
        const dx = ally.x - pil.x;
        const dy = ally.y - pil.y;
        const d = Math.hypot(dx, dy);
        const minD = ally.radius + pil.radius;
        if (d < minD && d > 0.001) {
          ally.x = pil.x + (dx / d) * minD;
          ally.y = pil.y + (dy / d) * minD;
        }
      }
    }
  }

  damageAlly(ally, rawDamage) {
    if (!ally || ally.dead || ally.invulnTimer > 0) return;
    const s = this.state;
    const dmg = Math.max(1, Math.round(rawDamage));
    ally.hp = Math.max(0, ally.hp - dmg);
    ally.invulnTimer = 0.72;
    ally.hitFlash = 0.22;
    sound.playPlayerHurt();
    this.vfx.spawnText(ally.x, ally.y - 30, `-${dmg} (${ally.name}!)`, '#fb7185', 16, true);
    this.vfx.spawnBurst(ally.x, ally.y, '#ef4444', 10, 140, 3.5, 0.35);

    if ((s.allyWarnCooldown || 0) <= 0 && ally.hp > 0) {
      s.allyWarnCooldown = 3.8;
      this.callbacks.onToast(`⚠ ${ally.name} is under attack (${Math.ceil(ally.hp)}/${ally.maxHp} HP) — protect the Hobbits!`);
    }

    if (ally.hp <= 0) {
      ally.dead = true;
      s.defeatReason = `${ally.name} fell at Amon Hen — the Fellowship is broken!`;
      if (!s.mithrilBanked) {
        this.save.mithril += s.mithrilEarned;
        s.mithrilBanked = true;
      }
      this.pauseForModal();
      this.callbacks.onRunEnd(false, this.state);
    }
  }

  updateBossImmunity(dt) {
    const s = this.state;
    const bs = s.bossShared;
    if (!bs || !bs.immune) return;

    bs.immuneTimer -= dt;
    bs.immuneElapsed = (bs.immuneElapsed || 0) + dt;
    const aliveMinions = s.enemies.filter((e) => !e.dead && !e.isBoss).length;
    const portalsPending = s.portals.length > 0;

    // Immunity shatters immediately once all summoned minions are slain (after portals spawn), OR when timer expires!
    if ((aliveMinions === 0 && !portalsPending && bs.immuneElapsed >= 1.1) || bs.immuneTimer <= 0) {
      bs.immune = false;
      bs.immuneTimer = 0;
      sound.playBoon();
      const boss = s.enemies.find((e) => !e.dead && e.isBoss);
      if (boss) {
        this.vfx.spawnShockwave(boss.x, boss.y, 160, '#fde047', 0.4, 7);
        this.vfx.spawnText(boss.x, boss.y - 76, 'SHIELD BROKEN!', '#fde047', 18, true);
      }
      this.callbacks.onToast(`${bs.name}'s barrier shattered — strike now!`);
    }
  }

  updateHazards(dt) {
    const s = this.state;
    const p = s.player;
    if (s.barrels) {
      for (const bar of s.barrels) {
        if (bar.hitFlash > 0) bar.hitFlash = Math.max(0, bar.hitFlash - dt);
      }
    }
    if (!s.hazards || s.hazards.length === 0) return;
    // Dashing glides safely over lava/frost/spikes just like Hades!
    if (p.dashTimer > 0) return;

    let standingIn = null;
    for (const h of s.hazards) {
      const nx = (p.x - h.x) / (h.rx - 4);
      const ny = (p.y - h.y) / (h.ry - 4);
      if (nx * nx + ny * ny <= 1) {
        standingIn = h;
        break;
      }
    }

    if (standingIn) {
      s.hazardTickTimer -= dt;
      if (s.hazardTickTimer <= 0) {
        s.hazardTickTimer = 0.58;
        this.damagePlayer(Math.max(5, Math.round(standingIn.dps * 0.65)));
        const col = standingIn.type === 'lava_pool' ? '#ff6a1a' : '#38bdf8';
        this.vfx.spawnBurst(p.x, p.y, col, 8, 120, 3.5, 0.3);
      }
    } else {
      s.hazardTickTimer = Math.min(s.hazardTickTimer, 0.14);
    }
  }

  updateNazgulIllusions(dt) {
    const s = this.state;
    const bs = s.bossShared;
    if (!bs || bs.bossId !== 'nazgul' || bs.hp <= 0) return;

    const alive = s.enemies.filter((e) => !e.dead && e.isBoss && e.bossId === 'nazgul');
    for (const w of alive) {
      if (w.phaseAlpha < 1) w.phaseAlpha = Math.min(1, w.phaseAlpha + dt * 2.4);
    }

    // Periodic Shadow Shift confusion when >= 2 Nazgûl are present
    if (alive.length >= 2) {
      s.nazgulShiftTimer -= dt;
      if (s.nazgulShiftTimer <= 0) {
        s.nazgulShiftTimer = bs.phase >= 3 ? 10.5 : 12.5;
        this.performNazgulShadowShift();
      }
    }

    // If a decoy was shattered, reform it after a cooldown so the 3-wraith confusion returns!
    const desiredCount = bs.phase >= 3 ? 3 : bs.phase >= 2 ? 2 : 1;
    if (alive.length < desiredCount) {
      s.nazgulRespawnTimer -= dt;
      if (s.nazgulRespawnTimer <= 0) {
        const real = alive.find((w) => w.isRealNazgul);
        const ratio = real ? real.hp / real.maxHp : 0.5;
        const decoy = this.createBossEntity('nazgul', (Math.random() - 0.5) * 420, -110, {
          isRealNazgul: false,
          roleIndex: alive.length,
          startHp: Math.round(BOSS_DEFINITIONS.nazgul.maxHp * 0.55 * Math.max(0.45, ratio)),
        });
        s.enemies.push(decoy);
        this.performNazgulShadowShift();
        s.nazgulRespawnTimer = 8.5;
      }
    }
  }

  updatePlayer(dt) {
    const s = this.state;
    const p = s.player;
    const m = s.mods;

    p.attackCd = Math.max(0, p.attackCd - dt);
    p.attackAnim = Math.max(0, p.attackAnim - dt);
    p.specialCd = Math.max(0, p.specialCd - dt);
    p.castCd = Math.max(0, p.castCd - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.dashStrikeWindow = Math.max(0, p.dashStrikeWindow - dt);
    p.furyTimer = Math.max(0, p.furyTimer - dt);
    p.ringCooldown = Math.max(0, p.ringCooldown - dt);

    if (p.comboResetTimer > 0) {
      p.comboResetTimer -= dt;
      if (p.comboResetTimer <= 0) p.comboStep = 0;
    }

    if (p.ringActive) {
      p.ringTimer -= dt;
      p.ringDrainAccum += p.maxHp * 0.065 * dt;
      if (p.ringDrainAccum >= 1) {
        const drain = Math.floor(p.ringDrainAccum);
        p.ringDrainAccum -= drain;
        p.hp = Math.max(1, p.hp - drain);
        if (Math.random() < 0.35) {
          this.vfx.spawnText(p.x, p.y - 36, `-${drain}`, '#c084fc', 13);
        }
      }
      if (p.ringTimer <= 0 || p.hp <= 1) {
        this.deactivateOneRing();
        if (p.hp <= 1) {
          this.callbacks.onToast('The One Ring sapped your strength and slipped away!');
        }
      }
    }

    // Hold-to-Charge progression (works identically for Mouse LMB, Keyboard J, or Controller □/R2!)
    if (p.isCharging && (this.mouse.leftDown || this.keys.has('KeyJ') || this.gamepad.attackHeld)) {
      p.chargeTime += dt * m.chargeSpeedMult;
      if (p.chargeTime >= p.chargeRequired && !p.chargeReady) {
        p.chargeReady = true;
        if (!p.chargeReadyPinged) {
          p.chargeReadyPinged = true;
          sound.playTone({ freq: 660, endFreq: 1180, type: 'sine', duration: 0.14, gain: 0.09 });
          this.vfx.spawnBurst(p.x, p.y - 16, '#fde047', 10, 130, 3.2, 0.3);
          this.triggerRumble(55, 0.25, 0.2);
        }
      }
    } else if (p.isCharging) {
      this.releaseAttackHold();
    }

    if (this.inputMode === 'keyboard') {
      p.aimAngle = angleBetween(p.x, p.y, this.mouse.wx, this.mouse.wy);
    } else if (this.gamepad.aimActive) {
      p.aimAngle = Math.atan2(this.gamepad.aimY, this.gamepad.aimX);
      this.mouse.wx = p.x + Math.cos(p.aimAngle) * 230;
      this.mouse.wy = p.y + Math.sin(p.aimAngle) * 230;
    } else if (Math.hypot(this.gamepad.moveX, this.gamepad.moveY) > 0.2) {
      p.aimAngle = Math.atan2(this.gamepad.moveY, this.gamepad.moveX);
      this.mouse.wx = p.x + Math.cos(p.aimAngle) * 210;
      this.mouse.wy = p.y + Math.sin(p.aimAngle) * 210;
    } else {
      this.mouse.wx = p.x + Math.cos(p.aimAngle) * 210;
      this.mouse.wy = p.y + Math.sin(p.aimAngle) * 210;
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const dashSpd = p.character.stats.dashDistance / 0.16;
      p.vx = p.dashDirX * dashSpd;
      p.vy = p.dashDirY * dashSpd;
      if (Math.random() < 0.65) {
        this.vfx.spawnAfterimage(p.x, p.y, p.ringActive ? '#fde047' : p.weapon.glow, p.radius);
      }
    } else {
      let mx = 0;
      let my = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
      if (mx === 0 && my === 0 && (this.gamepad.moveX !== 0 || this.gamepad.moveY !== 0)) {
        mx = this.gamepad.moveX;
        my = this.gamepad.moveY;
      }

      const len = Math.hypot(mx, my);
      if (len > 0.01) {
        const mag = Math.min(1, len);
        const chargeSlow = p.isCharging && p.chargeTime > 0.18 ? 0.74 : 1.0;
        const spd = p.character.stats.moveSpeed * m.moveSpeedMult * (p.ringActive ? 1.42 : 1.0) * chargeSlow * mag;
        p.vx = (mx / len) * spd;
        p.vy = (my / len) * spd;
      } else {
        p.vx *= 0.7;
        p.vy *= 0.7;
      }
    }

    let nx = p.x + p.vx * dt;
    let ny = p.y + p.vy * dt;
    const clamped = clampToArena(nx, ny, p.radius + 6, s.bounds || ARENA);
    nx = clamped.x;
    ny = clamped.y;

    // Smooth corridor wall sliding collision
    if (s.walls && s.walls.length > 0) {
      const wRes = resolveWallCollision(nx, ny, p.radius, s.walls);
      nx = wRes.x;
      ny = wRes.y;
    }

    for (const pil of s.pillars) {
      const dx = nx - pil.x;
      const dy = ny - pil.y;
      const d = Math.hypot(dx, dy);
      const minD = p.radius + pil.radius;
      if (d < minD && d > 0.001) {
        nx = pil.x + (dx / d) * minD;
        ny = pil.y + (dy / d) * minD;
      }
    }

    p.x = nx;
    p.y = ny;

    // Reveal explored dungeon corridors & caverns for the Children of Morta Fog-of-War Minimap!
    if (s.exploredCells && !s.isHub) {
      const cx = Math.floor(p.x / 200);
      const cy = Math.floor(p.y / 200);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          s.exploredCells.add(`${cx + dx},${cy + dy}`);
        }
      }
    }
  }

  updatePortals(dt) {
    const s = this.state;
    for (let i = s.portals.length - 1; i >= 0; i--) {
      const pt = s.portals[i];
      pt.timer -= dt;
      if (pt.timer <= 0) {
        const minion = this.createEnemy(pt.enemyType, pt.x, pt.y, pt.hpScale || 1.0);
        minion.alerted = true;
        s.enemies.push(minion);
        this.vfx.spawnBurst(pt.x, pt.y, pt.color, 14, 150, 4);
        s.portals.splice(i, 1);
      }
    }
  }

  updateEnemies(dt) {
    const s = this.state;
    const p = s.player;

    for (const e of s.enemies) {
      if (this.paused) return;
      if (e.dead) continue;

      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.chillTimer = Math.max(0, e.chillTimer - dt);

      if (e.isDummy) {
        e.wobble = Math.max(0, (e.wobble || 0) - dt * 2.8);
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        continue;
      }

      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.hp = Math.max(0, e.hp - e.burnDps * dt);
        if (e.isBoss && s.bossShared) {
          if (e.bossId === 'nazgul') {
            if (e.isRealNazgul) s.bossShared.hp = e.hp;
            this.syncNazgulBars(false);
          } else {
            s.bossShared.hp = e.hp;
          }
        }
        if (e.hp <= 0) {
          this.handleEnemyDeath(e);
          if (this.paused) return;
          continue;
        }
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        e.vx *= 0.85;
        e.vy *= 0.85;
        this.moveEnemy(e, dt);
        continue;
      }

      const speedMult = e.chillTimer > 0 ? 0.68 : 1.0;

      if (p.ringActive) {
        e.state = 'chase';
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.angle = Math.random() * Math.PI * 2;
          e.stateTimer = 0.9 + Math.random() * 1.1;
        }
        e.vx += (Math.cos(e.angle) * e.speed * 0.45 * speedMult - e.vx) * Math.min(1, dt * 4);
        e.vy += (Math.sin(e.angle) * e.speed * 0.45 * speedMult - e.vy) * Math.min(1, dt * 4);
        this.moveEnemy(e, dt);
        continue;
      }

      if (e.isBoss) {
        this.updateBossAI(e, dt, speedMult);
      } else {
        this.updateNormalEnemyAI(e, dt, speedMult);
      }

      this.moveEnemy(e, dt);
    }
  }

  // Multi-mode unpredictable enemy AI: melee, lunges, predictive ranged, fans, homing wisps,
  // shockwaves, delayed ground AoEs, leaps, and flanking blinks!
  updateNormalEnemyAI(e, dt, speedMult) {
    const s = this.state;
    const p = s.player;
    // Enemies in outer exploration caverns guard their halls until you walk down the corridor into sight (490px) or strike them!
    if (!e.alerted) {
      const dp = dist(e.x, e.y, p.x, p.y);
      if (dp < 490) {
        e.alerted = true;
      } else {
        e.vx *= 0.85;
        e.vy *= 0.85;
        return;
      }
    }

    // In Boromir's Amon Hen boss fight, simple Orcs & Uruk-hai relentlessly chase & try to kill Frodo & Sam
    // unless the player hits/taunts them off the Hobbits!
    e.playerTauntTimer = Math.max(0, (e.playerTauntTimer || 0) - dt);
    let target = p;
    if (s.protectedAllies && s.protectedAllies.length > 0 && e.playerTauntTimer <= 0) {
      const aliveAllies = s.protectedAllies.filter((a) => !a.dead);
      if (aliveAllies.length > 0) {
        let bestAlly = aliveAllies[0];
        let bestD = dist(e.x, e.y, bestAlly.x, bestAlly.y);
        for (let i = 1; i < aliveAllies.length; i++) {
          const da = dist(e.x, e.y, aliveAllies[i].x, aliveAllies[i].y);
          if (da < bestD) {
            bestD = da;
            bestAlly = aliveAllies[i];
          }
        }
        target = bestAlly;
      }
    }

    const d = dist(e.x, e.y, target.x, target.y);
    const angToP = angleBetween(e.x, e.y, target.x, target.y);

    if (e.state === 'chase') {
      e.angle = angToP;
      e.stateTimer -= dt;
      e.strafeFlipTimer -= dt;
      if (e.strafeFlipTimer <= 0) {
        e.strafeDir *= -1;
        e.strafeFlipTimer = 1.2 + Math.random() * 1.8;
      }

      const isRangedPref = e.preferredDist > 0;
      if (isRangedPref) {
        let moveDir = 0;
        if (d > e.preferredDist + 40) moveDir = 1;
        else if (d < e.preferredDist - 60) moveDir = -0.85;
        const strafe = 0.55 * e.strafeDir;
        const vxT = (Math.cos(angToP) * moveDir - Math.sin(angToP) * strafe) * e.speed * speedMult;
        const vyT = (Math.sin(angToP) * moveDir + Math.cos(angToP) * strafe) * e.speed * speedMult;
        e.vx += (vxT - e.vx) * Math.min(1, dt * 6);
        e.vy += (vyT - e.vy) * Math.min(1, dt * 6);
      } else {
        // Melee & chargers weave slightly so they flank unpredictably!
        const flank = d > 95 ? 0.32 * e.strafeDir : 0;
        const vxT = (Math.cos(angToP) - Math.sin(angToP) * flank) * e.speed * speedMult;
        const vyT = (Math.sin(angToP) + Math.cos(angToP) * flank) * e.speed * speedMult;
        e.vx += (vxT - e.vx) * Math.min(1, dt * 6.5);
        e.vy += (vyT - e.vy) * Math.min(1, dt * 6.5);
      }

      if (e.stateTimer <= 0 && d <= e.attackRange) {
        // Pick an unpredictable attack from this enemy's kit (favor melee when very close, ranged/AoE at mid-far)
        const pool = e.attacks;
        let chosen = pool[Math.floor(Math.random() * pool.length)];
        if (d < 78 && pool.includes('cleave_aoe') && Math.random() < 0.65) chosen = 'cleave_aoe';
        if (d < 68 && pool.includes('melee') && Math.random() < 0.65) chosen = 'melee';

        e.currentAttack = chosen;
        e.state = 'windup';
        // Slight unpredictable windup jitter (0.88x to 1.12x)
        const jitter = 0.88 + Math.random() * 0.24;
        const windup = e.attackWindup * jitter;
        e.stateTimer = windup;

        // Predictive target leading aimed at actual target (Frodo/Sam OR Player!)
        const leadFactor =
          chosen === 'ranged_lead' || chosen === 'mordor_barrage'
            ? 0.25
            : chosen === 'ground_aoe' || chosen === 'lob_fire_aoe' || chosen === 'volcanic_cascade'
            ? 0.22
            : 0;
        const clampedLead = clampToArena(
          target.x + (target.vx || 0) * leadFactor,
          target.y + (target.vy || 0) * leadFactor,
          36,
          s.bounds || ARENA
        );
        e.windupTargetX = clampedLead.x;
        e.windupTargetY = clampedLead.y;
        const aimAng = angleBetween(e.x, e.y, e.windupTargetX, e.windupTargetY);

        if (chosen === 'ranged_lead' || chosen === 'ranged_fan' || chosen === 'mordor_barrage' || chosen === 'homing_wisp') {
          this.vfx.spawnTelegraph({
            type: 'line',
            x: e.x,
            y: e.y,
            x2: e.x + Math.cos(aimAng) * 360,
            y2: e.y + Math.sin(aimAng) * 360,
            width: chosen === 'mordor_barrage' ? 30 : chosen === 'ranged_fan' ? 22 : 12,
            duration: windup,
          });
        } else if (chosen === 'charge' || chosen === 'lunge' || chosen === 'line_thrust') {
          const len = chosen === 'lunge' ? 145 : chosen === 'line_thrust' ? 185 : 240;
          this.vfx.spawnTelegraph({
            type: 'line',
            x: e.x,
            y: e.y,
            x2: e.x + Math.cos(aimAng) * len,
            y2: e.y + Math.sin(aimAng) * len,
            width: chosen === 'line_thrust' ? 24 : e.radius * 1.4,
            duration: windup,
          });
        } else if (chosen === 'ground_aoe' || chosen === 'lob_fire_aoe' || chosen === 'leap_aoe' || chosen === 'volcanic_cascade') {
          this.vfx.spawnTelegraph({
            type: 'circle',
            x: e.windupTargetX,
            y: e.windupTargetY,
            radius: chosen === 'lob_fire_aoe' || chosen === 'volcanic_cascade' ? 92 : 82,
            duration: windup,
            color: chosen === 'ground_aoe' ? '#c084fc' : '#ff6a1a',
          });
        } else if (
          chosen === 'shockwave_ring' ||
          chosen === 'nova_burst' ||
          chosen === 'shadow_spiral' ||
          chosen === 'cleave_aoe' ||
          chosen === 'bomber'
        ) {
          this.vfx.spawnTelegraph({
            type: 'circle',
            x: e.x,
            y: e.y,
            radius: chosen === 'shockwave_ring' ? 140 : chosen === 'shadow_spiral' ? 115 : chosen === 'cleave_aoe' ? 92 : 102,
            duration: windup,
            color: chosen === 'shadow_spiral' ? '#c04cff' : undefined,
          });
        } else if (chosen === 'blink_slash') {
          // Teleport behind target right at start of windup!
          const behind = clampToArena(target.x - Math.cos(aimAng) * 68, target.y - Math.sin(aimAng) * 68, e.radius + 10, s.bounds || ARENA);
          this.vfx.spawnBurst(e.x, e.y, e.accent, 12, 140, 3.5, 0.3);
          e.x = behind.x;
          e.y = behind.y;
          this.vfx.spawnShockwave(e.x, e.y, 65, e.accent, 0.25);
          this.vfx.spawnTelegraph({
            type: 'circle',
            x: e.x,
            y: e.y,
            radius: 78,
            duration: windup,
            color: e.accent,
          });
        } else {
          this.vfx.spawnTelegraph({
            type: 'circle',
            x: target.x,
            y: target.y,
            radius: 58,
            duration: windup,
          });
        }
      }
    } else if (e.state === 'windup') {
      e.vx *= 0.8;
      e.vy *= 0.8;
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        const atk = e.currentAttack || 'melee';
        const ang = angleBetween(e.x, e.y, e.windupTargetX, e.windupTargetY);

        const hitAlliesInRadius = (cx, cy, rad, dmg) => {
          if (!s.protectedAllies) return;
          for (const ally of s.protectedAllies) {
            if (!ally.dead && dist(cx, cy, ally.x, ally.y) <= rad + ally.radius) {
              this.damageAlly(ally, Math.round(dmg * 0.82));
            }
          }
        };

        if (atk === 'ranged_lead') {
          this.spawnEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: ang,
            speed: e.projectileSpeed,
            damage: e.damage,
            color: '#f87171',
            shape: 'arrow',
            life: 1.6,
          });
        } else if (atk === 'ranged_fan' || atk === 'mordor_barrage') {
          // Progressive LOTR Bullet Hell fan density: 3 shots (Act I-II) -> 5 shots (Act III) -> 7 shots (Act IV Mordor!)
          const halfSpread = atk === 'mordor_barrage' ? (s.actIndex >= 3 ? 3 : 2) : s.actIndex >= 3 ? 3 : s.actIndex >= 2 ? 2 : 1;
          const stepAng = halfSpread >= 3 ? 0.16 : 0.2;
          const shape = e.typeId.includes('crossbow') || e.typeId.includes('archer') || e.typeId.includes('lancer') || atk === 'mordor_barrage' ? 'arrow' : 'orb';
          for (let i = -halfSpread; i <= halfSpread; i++) {
            this.spawnEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: ang + i * stepAng,
              speed: (e.projectileSpeed || 460) * (s.actIndex >= 3 ? 0.84 : 0.92),
              damage: e.damage,
              color: e.accent || '#ff6a1a',
              shape,
              life: 2.0,
            });
          }
        } else if (atk === 'shadow_spiral') {
          // Mordor LOTR Bullet Hell: Twin counter-rotated Black Speech rings rippling outward!
          sound.playMagic(false);
          const bolts = s.actIndex >= 3 ? 10 : 8;
          const baseRot = this.state.elapsed * 1.4;
          for (let i = 0; i < bolts; i++) {
            const a1 = baseRot + (i / bolts) * Math.PI * 2;
            this.spawnEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: a1,
              speed: 255,
              damage: Math.max(16, e.damage - 4),
              color: e.accent || '#c04cff',
              shape: 'orb',
              radius: 8,
              life: 2.35,
            });
            // Offset outer ring creates weaving bullet-hell corridors to dash through!
            this.spawnEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: a1 + Math.PI / bolts,
              speed: 345,
              damage: Math.max(16, e.damage - 4),
              color: '#ff491c',
              shape: 'orb',
              radius: 7,
              life: 1.95,
            });
          }
        } else if (atk === 'volcanic_cascade') {
          // Mordor / Orthanc Lava Cascade: fiery fissure eruption + 8 molten ember projectiles!
          sound.playBossSlam();
          const rad = 92;
          this.vfx.spawnShockwave(e.windupTargetX, e.windupTargetY, rad, '#ff551a', 0.42, 7);
          this.vfx.spawnBurst(e.windupTargetX, e.windupTargetY, '#ff6a1a', 20, 210, 4.5);
          if (dist(e.windupTargetX, e.windupTargetY, p.x, p.y) <= rad + p.radius) {
            this.damagePlayer(e.damage + 2, e);
          }
          hitAlliesInRadius(e.windupTargetX, e.windupTargetY, rad, e.damage);
          const embers = s.actIndex >= 3 ? 8 : 6;
          for (let i = 0; i < embers; i++) {
            this.spawnEnemyProjectile({
              x: e.windupTargetX,
              y: e.windupTargetY,
              angle: ang + (i / embers) * Math.PI * 2,
              speed: 265,
              damage: Math.max(16, e.damage - 6),
              color: '#ff7722',
              shape: 'orb',
              radius: 8,
              life: 1.85,
            });
          }
        } else if (atk === 'homing_wisp') {
          this.spawnEnemyProjectile({
            x: e.x,
            y: e.y,
            angle: ang,
            speed: e.projectileSpeed * 0.72,
            damage: e.damage,
            color: e.accent || '#5eead4',
            shape: 'orb',
            homing: true,
            radius: 10,
            life: 2.3,
          });
        } else if (atk === 'charge' || atk === 'lunge') {
          const spd = atk === 'lunge' ? 460 : 580;
          e.vx = Math.cos(ang) * spd;
          e.vy = Math.sin(ang) * spd;
          e.state = 'charge_dash';
          e.stateTimer = atk === 'lunge' ? 0.2 : 0.3;
          return;
        } else if (atk === 'line_thrust') {
          sound.playSlash(true);
          this.vfx.spawnSlash(e.x, e.y, ang, 125, 0.7, '#e2e8f0', 0.18, 12);
          for (let step = 30; step <= 180; step += 30) {
            const px = e.x + Math.cos(ang) * step;
            const py = e.y + Math.sin(ang) * step;
            if (dist(px, py, p.x, p.y) <= 24 + p.radius) {
              this.damagePlayer(e.damage, e);
              break;
            }
            hitAlliesInRadius(px, py, 24, e.damage);
          }
        } else if (atk === 'leap_aoe') {
          sound.playBossSlam();
          e.x = e.windupTargetX;
          e.y = e.windupTargetY;
          this.vfx.spawnShockwave(e.x, e.y, 90, e.accent || '#ef4444', 0.34, 6);
          this.vfx.spawnBurst(e.x, e.y, e.accent || '#ef4444', 16, 180, 4);
          if (dist(e.x, e.y, p.x, p.y) <= 90 + p.radius) {
            this.damagePlayer(e.damage + 3, e);
          }
          hitAlliesInRadius(e.x, e.y, 90, e.damage);
        } else if (atk === 'ground_aoe' || atk === 'lob_fire_aoe') {
          sound.playBossSlam();
          const rad = atk === 'lob_fire_aoe' ? 94 : 84;
          const col = atk === 'ground_aoe' ? e.accent || '#c084fc' : '#ff6a1a';
          this.vfx.spawnShockwave(e.windupTargetX, e.windupTargetY, rad, col, 0.38, 7);
          this.vfx.spawnBurst(e.windupTargetX, e.windupTargetY, col, 18, 200, 4.5);
          if (dist(e.windupTargetX, e.windupTargetY, p.x, p.y) <= rad + p.radius) {
            this.damagePlayer(e.damage + 2, e);
          }
          hitAlliesInRadius(e.windupTargetX, e.windupTargetY, rad, e.damage);
        } else if (atk === 'shockwave_ring') {
          sound.playBossSlam();
          this.vfx.spawnShockwave(e.x, e.y, 146, e.accent || '#fbbf24', 0.4, 7);
          this.state.shake = Math.max(this.state.shake, 7);
          if (dist(e.x, e.y, p.x, p.y) <= 146 + p.radius) {
            this.damagePlayer(e.damage + 3, e);
          }
          hitAlliesInRadius(e.x, e.y, 146, e.damage);
        } else if (atk === 'nova_burst') {
          sound.playMagic(false);
          const bolts = s.actIndex >= 3 ? 12 : s.actIndex >= 2 ? 10 : 6;
          for (let i = 0; i < bolts; i++) {
            this.spawnEnemyProjectile({
              x: e.x,
              y: e.y,
              angle: (i / bolts) * Math.PI * 2 + this.state.elapsed,
              speed: s.actIndex >= 3 ? 285 : 310,
              damage: e.damage - 2,
              color: e.accent || '#c04cff',
              shape: 'orb',
              life: 1.9,
            });
          }
        } else if (atk === 'cleave_aoe' || atk === 'blink_slash') {
          sound.playSlash(true);
          const rad = atk === 'cleave_aoe' ? 96 : 82;
          this.vfx.spawnSlash(e.x, e.y, ang, rad, Math.PI * 1.6, e.accent || '#f87171', 0.18, 10);
          if (dist(e.x, e.y, p.x, p.y) <= rad + p.radius) {
            this.damagePlayer(e.damage + 2, e);
          }
          hitAlliesInRadius(e.x, e.y, rad, e.damage);
        } else if (atk === 'bomber') {
          sound.playBossSlam();
          this.vfx.spawnShockwave(e.x, e.y, 108, '#ff7722', 0.35);
          this.vfx.spawnBurst(e.x, e.y, '#ff7722', 22, 240, 5);
          if (dist(e.x, e.y, p.x, p.y) <= 108 + p.radius) {
            this.damagePlayer(e.damage, e);
          }
          hitAlliesInRadius(e.x, e.y, 108, e.damage);
          if (this.paused || p.hp <= 0) return;
          this.handleEnemyDeath(e);
          return;
        } else {
          this.vfx.spawnSlash(e.x, e.y, ang, 66, 1.5, '#f87171', 0.16, 8);
          if (dist(e.x, e.y, p.x, p.y) <= 70 + p.radius) {
            this.damagePlayer(e.damage, e);
          }
          hitAlliesInRadius(e.x, e.y, 70, e.damage);
        }

        e.state = 'chase';
        e.stateTimer = e.attackCooldown * (0.8 + Math.random() * 0.4);
      }
    } else if (e.state === 'charge_dash') {
      e.stateTimer -= dt;
      if (dist(e.x, e.y, p.x, p.y) <= e.radius + p.radius + 9) {
        this.damagePlayer(e.damage, e);
      }
      if (s.protectedAllies) {
        for (const ally of s.protectedAllies) {
          if (!ally.dead && dist(e.x, e.y, ally.x, ally.y) <= e.radius + ally.radius + 9) {
            this.damageAlly(ally, Math.round(e.damage * 0.8));
          }
        }
      }
      if (e.stateTimer <= 0) {
        e.state = 'chase';
        e.stateTimer = e.attackCooldown * (0.8 + Math.random() * 0.4);
      }
    }
  }

  updateSauronOneRing(b, dt) {
    const s = this.state;
    const p = s.player;
    const bs = s.bossShared;

    b.ringTimer -= dt;

    if (b.ringState === 'casting') {
      b.vx *= 0.8;
      b.vy *= 0.8;
      if (s.sauronRingAnim) {
        s.sauronRingAnim.timer = Math.max(0, b.ringTimer);
        s.sauronRingAnim.x = b.x;
        s.sauronRingAnim.y = b.y;
      }
      if (b.ringTimer <= 0) {
        b.ringState = 'invisible';
        b.ringTimer = 2.1;
        b.invisible = true;
        b.phaseAlpha = 0.08;
        s.sauronRingAnim = { stage: 'invisible', timer: 2.1, maxTimer: 2.1, x: b.x, y: b.y };
        this.vfx.spawnBurst(b.x, b.y, '#fbbf24', 28, 220, 4.5, 0.55);
      }
      return true;
    }

    if (b.ringState === 'invisible') {
      // Stalk swiftly toward player leaving eerie golden ash footprint ripples!
      const ang = angleBetween(b.x, b.y, p.x, p.y);
      b.angle = ang;
      b.vx = Math.cos(ang) * b.speed * 1.48;
      b.vy = Math.sin(ang) * b.speed * 1.48;
      b.ringFootprintTimer -= dt;
      if (b.ringFootprintTimer <= 0) {
        b.ringFootprintTimer = 0.22;
        this.vfx.spawnShockwave(b.x, b.y, 44, '#fbbf24', 0.45, 3);
      }
      if (s.sauronRingAnim) {
        s.sauronRingAnim.timer = Math.max(0, b.ringTimer);
        s.sauronRingAnim.x = b.x;
        s.sauronRingAnim.y = b.y;
      }
      const dToP = dist(b.x, b.y, p.x, p.y);
      if (b.ringTimer <= 0 || dToP < 115) {
        // Decloak right beside player for titanic ambush strike!
        b.ringState = 'ambush_windup';
        b.ringTimer = 0.88;
        b.invisible = false;
        b.phaseAlpha = 1.0;
        b.vx = 0;
        b.vy = 0;
        s.sauronRingAnim = { stage: 'ambush', timer: 0.88, maxTimer: 0.88, x: b.x, y: b.y };
        sound.playBossScreech();
        this.vfx.spawnText(b.x, b.y - 96, 'I SEE YOU!', '#fde047', 22, true);
        this.vfx.spawnTelegraph({
          type: 'circle',
          x: b.x,
          y: b.y,
          radius: 225,
          duration: 0.88,
          color: '#fbbf24',
        });
      }
      return true;
    }

    if (b.ringState === 'ambush_windup') {
      b.vx *= 0.7;
      b.vy *= 0.7;
      if (s.sauronRingAnim) s.sauronRingAnim.timer = Math.max(0, b.ringTimer);
      if (b.ringTimer <= 0) {
        // DEVASTATING ONE RING AMBUSH SLAM + 12 RING-FIRE ORBS!
        sound.playBossSlam();
        sound.playOneRing(false);
        s.shake = Math.max(s.shake, 18);
        this.vfx.spawnShockwave(b.x, b.y, 230, '#fbbf24', 0.55, 11);
        this.vfx.spawnShockwave(b.x, b.y, 170, '#ff491c', 0.45, 8);
        this.vfx.spawnBurst(b.x, b.y, '#fbbf24', 36, 300, 5.5, 0.6);
        if (dist(b.x, b.y, p.x, p.y) <= 230 + p.radius) {
          this.damagePlayer(46, b);
        }
        for (let i = 0; i < 12; i++) {
          this.spawnEnemyProjectile({
            x: b.x,
            y: b.y,
            angle: (i / 12) * Math.PI * 2 + s.elapsed,
            speed: 350,
            damage: 24,
            color: '#fbbf24',
            radius: 11,
            life: 2.2,
          });
        }
        b.ringState = null;
        b.ringRepeatCooldown = 16.0;
        bs.sauronRingActive = false;
        s.sauronRingAnim = null;
        b.state = 'chase';
        b.stateTimer = 1.2;
      }
      return true;
    }

    return false;
  }

  updateBossAI(b, dt, speedMult) {
    const s = this.state;
    const p = s.player;
    const bs = s.bossShared;

    // Sauron One Ring active state machine
    if (b.bossId === 'sauron') {
      if (b.ringState && this.updateSauronOneRing(b, dt)) return;
      if (bs.frenzy && !bs.immune) {
        b.ringRepeatCooldown -= dt;
        if (b.ringRepeatCooldown <= 0) {
          b.ringRepeatCooldown = 16.0;
          this.startSauronOneRing(b);
          return;
        }
      }
    }

    // Corrupted Boromir target selection: hunts Frodo & Sam unless taunted by player hits!
    let target = p;
    if (b.bossId === 'boromir') {
      b.tauntTimer = Math.max(0, (b.tauntTimer || 0) - dt);
      b.summonCooldown = (b.summonCooldown ?? 9.5) - dt;
      if (b.summonCooldown <= 0) {
        b.summonCooldown = bs.phase >= 2 ? 9.0 : 11.5;
        const aliveMinions = s.enemies.filter((e) => !e.dead && !e.isBoss).length;
        if (aliveMinions < 5) {
          const toSpawn = Math.min(2, 5 - aliveMinions);
          for (let i = 0; i < toSpawn; i++) {
            const pos = clampToArena((Math.random() - 0.5) * 720, -240 + Math.random() * 140, 60, s.bounds || ARENA);
            s.portals.push({
              x: pos.x,
              y: pos.y,
              timer: 0.9,
              duration: 0.9,
              color: '#e0c068',
              enemyType: Math.random() < 0.4 ? 'uruk_hai' : 'orc',
              hpScale: 0.85,
            });
          }
          this.vfx.spawnText(b.x, b.y - 82, 'ORCS! SEIZE THE HALFLINGS!', '#fde047', 14.5, true);
        }
      }
      const aliveAllies = (s.protectedAllies || []).filter((a) => !a.dead);
      if (b.tauntTimer <= 0 && aliveAllies.length > 0) {
        let chosenAlly = aliveAllies.find((a) => a.id === b.targetAllyId);
        if (!chosenAlly) {
          chosenAlly = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
          b.targetAllyId = chosenAlly.id;
          this.vfx.spawnText(b.x, b.y - 68, `GIVE ME THE RING, ${chosenAlly.name.toUpperCase()}!`, '#fde047', 14, true);
        }
        target = chosenAlly;
      }
    }

    const d = dist(b.x, b.y, target.x, target.y);
    const angToP = angleBetween(b.x, b.y, target.x, target.y);

    if (b.bossId === 'saruman') {
      b.summonCooldown -= dt;
      if (b.summonCooldown <= 0) {
        b.summonCooldown = bs.phase >= 2 ? 7.2 : 9.5;
        this.spawnSarumanOrcs(bs.phase >= 2 ? 3 : 2);
        this.vfx.spawnText(b.x, b.y - 82, 'RISE, SERVANTS OF ISENGARD!', '#ffae52', 15, true);
      }
    }

    const frenzySpd = bs.frenzy ? 1.28 : 1.0;
    const frenzyCd = bs.frenzy ? 0.74 : 1.0;

    if (b.state === 'chase') {
      b.angle = angToP;
      b.stateTimer -= dt;
      const desired = b.bossId === 'saruman' ? 250 : b.bossId === 'nazgul' ? 120 + b.roleIndex * 40 : 140;
      const moveFactor = bs.immune ? 0.1 : d > desired + 30 ? 1 : d < desired - 50 ? -0.6 : 0.2;
      const strafe = b.bossId === 'nazgul' ? (b.roleIndex % 2 === 0 ? 0.55 : -0.55) : bs.frenzy ? 0.4 : 0;
      const vxT = (Math.cos(angToP) * moveFactor - Math.sin(angToP) * strafe) * b.speed * speedMult * frenzySpd;
      const vyT = (Math.sin(angToP) * moveFactor + Math.cos(angToP) * strafe) * b.speed * speedMult * frenzySpd;
      b.vx += (vxT - b.vx) * Math.min(1, dt * 5);
      b.vy += (vyT - b.vy) * Math.min(1, dt * 5);

      if (b.stateTimer <= 0) {
        b.state = 'windup';
        b.attackPattern = (b.attackPattern + 1) % 3;
        b.windupTargetX = target.x;
        b.windupTargetY = target.y;

        if (b.bossId === 'boromir') {
          b.currentPat = b.attackPattern;
          if (b.currentPat === 0) {
            // Shield Bull-Rush toward target (Frodo/Sam or Player!)
            b.stateTimer = 0.56 * frenzyCd;
            this.vfx.spawnTelegraph({
              type: 'line',
              x: b.x,
              y: b.y,
              x2: b.x + Math.cos(angToP) * 320,
              y2: b.y + Math.sin(angToP) * 320,
              width: 38,
              duration: 0.56 * frenzyCd,
              color: '#e0c068',
            });
          } else if (b.currentPat === 1) {
            // Gondorian Broadsword Whirlwind
            b.stateTimer = 0.54 * frenzyCd;
            this.vfx.spawnTelegraph({
              type: 'circle',
              x: b.x,
              y: b.y,
              radius: 132,
              duration: 0.54 * frenzyCd,
              color: '#fbbf24',
            });
          } else {
            // Horn of Gondor Shockwave Blast
            b.stateTimer = 0.65 * frenzyCd;
            this.vfx.spawnTelegraph({
              type: 'circle',
              x: b.x,
              y: b.y,
              radius: 175,
              duration: 0.65 * frenzyCd,
              color: '#f59e0b',
            });
          }
        } else if (b.bossId === 'nazgul') {
          const pat = bs.immune ? 1 : (b.attackPattern + b.roleIndex) % 3;
          b.currentPat = pat;
          if (pat === 0) {
            b.stateTimer = 0.52 * frenzyCd;
            this.vfx.spawnTelegraph({
              type: 'line',
              x: b.x,
              y: b.y,
              x2: b.x + Math.cos(angToP) * 340,
              y2: b.y + Math.sin(angToP) * 340,
              width: 34,
              duration: 0.52 * frenzyCd,
              color: '#42f5d1',
            });
          } else if (pat === 1) {
            b.stateTimer = 0.48 * frenzyCd;
            this.vfx.spawnTelegraph({
              type: 'line',
              x: b.x,
              y: b.y,
              x2: p.x,
              y2: p.y,
              width: 18,
              duration: 0.48 * frenzyCd,
              color: '#42f5d1',
            });
          } else {
            b.stateTimer = 0.58 * frenzyCd;
            this.vfx.spawnTelegraph({
              type: 'circle',
              x: b.x,
              y: b.y,
              radius: 150,
              duration: 0.58 * frenzyCd,
              color: '#42f5d1',
            });
          }
        } else if (b.bossId === 'saruman') {
          b.currentPat = bs.immune ? 1 : b.attackPattern;
          if (b.currentPat === 0) {
            b.stateTimer = 0.5 * frenzyCd;
            this.vfx.spawnTelegraph({ type: 'line', x: b.x, y: b.y, x2: p.x, y2: p.y, width: 22, duration: 0.5 * frenzyCd, color: '#ffae52' });
          } else if (b.currentPat === 1) {
            b.stateTimer = 0.65 * frenzyCd;
            this.vfx.spawnTelegraph({ type: 'circle', x: p.x, y: p.y, radius: 112, duration: 0.65 * frenzyCd, color: '#ff7024' });
          } else {
            b.stateTimer = 0.58 * frenzyCd;
            this.vfx.spawnTelegraph({ type: 'circle', x: b.x, y: b.y, radius: 135, duration: 0.58 * frenzyCd, color: '#ffae52' });
          }
        } else if (b.bossId === 'sauron') {
          b.currentPat = bs.immune ? 1 : b.attackPattern;
          if (b.currentPat === 0) {
            b.stateTimer = 0.62 * frenzyCd;
            this.vfx.spawnTelegraph({ type: 'circle', x: b.x, y: b.y, radius: 180, duration: 0.62 * frenzyCd, color: '#ff491c' });
          } else if (b.currentPat === 1) {
            b.stateTimer = 0.72 * frenzyCd;
            b.fissures = [{ x: p.x, y: p.y }];
            const extra = bs.phase >= 3 ? 5 : bs.phase >= 2 ? 4 : 2;
            for (let i = 0; i < extra; i++) {
              const fPos = clampToArena(p.x + (Math.random() - 0.5) * 400, p.y + (Math.random() - 0.5) * 280, 70, s.bounds || ARENA);
              b.fissures.push(fPos);
            }
            for (const f of b.fissures) {
              this.vfx.spawnTelegraph({ type: 'circle', x: f.x, y: f.y, radius: 85, duration: 0.72 * frenzyCd, color: '#ff3b14' });
            }
          } else {
            b.stateTimer = 0.6 * frenzyCd;
            this.vfx.spawnTelegraph({ type: 'circle', x: b.x, y: b.y, radius: 155, duration: 0.6 * frenzyCd, color: '#ff951c' });
          }
        }
      }
    } else if (b.state === 'windup') {
      b.vx *= 0.8;
      b.vy *= 0.8;
      b.stateTimer -= dt;
      if (b.bossId === 'sauron' && bs.phase >= 3 && b.currentPat === 2) {
        const pullAng = angleBetween(p.x, p.y, b.x, b.y);
        p.x += Math.cos(pullAng) * 95 * dt;
        p.y += Math.sin(pullAng) * 95 * dt;
      }

      if (b.stateTimer <= 0) {
        const ang = angleBetween(b.x, b.y, b.windupTargetX, b.windupTargetY);
        if (b.bossId === 'boromir') {
          if (b.currentPat === 0) {
            sound.playShieldBash();
            b.vx = Math.cos(ang) * 620;
            b.vy = Math.sin(ang) * 620;
            b.state = 'charge_dash';
            b.stateTimer = 0.36;
            return;
          } else if (b.currentPat === 1) {
            sound.playSlash(true);
            this.vfx.spawnSlash(b.x, b.y, ang, 132, Math.PI * 1.9, '#fbbf24', 0.24, 13);
            if (dist(b.x, b.y, p.x, p.y) <= 135 + p.radius) this.damagePlayer(b.damage, b);
            for (const ally of s.protectedAllies || []) {
              if (!ally.dead && dist(b.x, b.y, ally.x, ally.y) <= 135 + ally.radius) {
                this.damageAlly(ally, Math.round(b.damage * 0.9));
              }
            }
          } else {
            sound.playHorn();
            this.vfx.spawnShockwave(b.x, b.y, 180, '#f59e0b', 0.45, 8);
            if (dist(b.x, b.y, p.x, p.y) <= 180 + p.radius) this.damagePlayer(b.damage + 3, b);
            for (const ally of s.protectedAllies || []) {
              if (!ally.dead && dist(b.x, b.y, ally.x, ally.y) <= 180 + ally.radius) {
                this.damageAlly(ally, Math.round(b.damage * 0.85));
              }
            }
            for (let i = 0; i < 6; i++) {
              this.spawnEnemyProjectile({
                x: b.x,
                y: b.y,
                angle: (i / 6) * Math.PI * 2 + s.elapsed,
                speed: 310,
                damage: b.damage - 3,
                color: '#fbbf24',
                radius: 9,
                life: 1.6,
              });
            }
          }
          b.state = 'chase';
          b.stateTimer = (bs.frenzy ? 1.05 : 1.4) * frenzyCd;
        } else if (b.bossId === 'nazgul') {
          if (b.currentPat === 0) {
            b.vx = Math.cos(ang) * 650;
            b.vy = Math.sin(ang) * 650;
            b.state = 'charge_dash';
            b.stateTimer = 0.34;
            sound.playSlash(true);
            return;
          } else if (b.currentPat === 1) {
            const bolts = bs.nazgulCount >= 3 ? 3 : 5;
            for (let i = 0; i < bolts; i++) {
              const offset = (i - (bolts - 1) / 2) * 0.22;
              this.spawnEnemyProjectile({
                x: b.x,
                y: b.y,
                angle: ang + offset,
                speed: 370,
                damage: b.damage,
                color: '#42f5d1',
                radius: 10,
                life: 1.8,
              });
            }
            sound.playMagic(false);
          } else {
            sound.playBossScreech();
            this.vfx.spawnShockwave(b.x, b.y, 150, '#42f5d1', 0.4, 7);
            if (dist(b.x, b.y, p.x, p.y) <= 150 + p.radius) {
              this.damagePlayer(b.damage + 4, b);
            }
          }
          b.state = 'chase';
          b.stateTimer = bs.nazgulCount >= 3 ? 1.85 : 1.35;
        } else if (b.bossId === 'saruman') {
          if (b.currentPat === 0) {
            const count = bs.phase >= 2 ? 7 : 5;
            for (let i = 0; i < count; i++) {
              const offset = (i - (count - 1) / 2) * 0.2;
              this.spawnEnemyProjectile({
                x: b.x,
                y: b.y,
                angle: ang + offset,
                speed: 390,
                damage: b.damage,
                color: '#ffae52',
                radius: 10,
                life: 1.9,
              });
            }
            sound.playMagic(false);
          } else if (b.currentPat === 1) {
            sound.playBossSlam();
            this.vfx.spawnShockwave(b.windupTargetX, b.windupTargetY, 115, '#ff7024', 0.42, 7);
            this.vfx.spawnBurst(b.windupTargetX, b.windupTargetY, '#ff7024', 22, 220, 5);
            if (dist(b.windupTargetX, b.windupTargetY, p.x, p.y) <= 115 + p.radius) {
              this.damagePlayer(b.damage + 5, b);
            }
          } else {
            sound.playMagic(false);
            const count = bs.phase >= 2 ? 12 : 8;
            for (let i = 0; i < count; i++) {
              this.spawnEnemyProjectile({
                x: b.x,
                y: b.y,
                angle: (i / count) * Math.PI * 2 + s.elapsed,
                speed: 310,
                damage: b.damage - 2,
                color: '#ffd66b',
                radius: 10,
                life: 2.2,
              });
            }
            if (dist(b.x, b.y, p.x, p.y) <= 135 + p.radius) {
              this.damagePlayer(b.damage, b);
            }
          }
          b.state = 'chase';
          b.stateTimer = bs.phase >= 2 ? 1.25 : 1.55;
        } else if (b.bossId === 'sauron') {
          if (b.currentPat === 0) {
            sound.playBossSlam();
            s.shake = Math.max(s.shake, 13);
            this.vfx.spawnShockwave(b.x, b.y, 180, '#ff491c', 0.45, 9);
            this.vfx.spawnBurst(b.x, b.y, '#ff6a1a', 26, 260, 5);
            if (dist(b.x, b.y, p.x, p.y) <= 180 + p.radius) {
              this.damagePlayer(b.damage + 6, b);
            }
          } else if (b.currentPat === 1 && b.fissures) {
            sound.playBossSlam();
            s.shake = Math.max(s.shake, 11);
            for (const f of b.fissures) {
              this.vfx.spawnShockwave(f.x, f.y, 88, '#ff3b14', 0.4, 7);
              this.vfx.spawnBurst(f.x, f.y, '#ff6a1a', 14, 180, 4.5);
              if (dist(f.x, f.y, p.x, p.y) <= 88 + p.radius) {
                this.damagePlayer(b.damage, b);
              }
            }
          } else {
            sound.playBossScreech();
            const count = bs.phase >= 3 ? 14 : 10;
            for (let i = 0; i < count; i++) {
              this.spawnEnemyProjectile({
                x: b.x,
                y: b.y,
                angle: (i / count) * Math.PI * 2 + s.elapsed * 0.7,
                speed: 340,
                damage: b.damage - 3,
                color: '#ff5d2e',
                radius: 11,
                life: 2.3,
              });
            }
            this.vfx.spawnShockwave(b.x, b.y, 155, '#ff951c', 0.4, 7);
            if (dist(b.x, b.y, p.x, p.y) <= 155 + p.radius) {
              this.damagePlayer(b.damage, b);
            }
          }
          b.state = 'chase';
          b.stateTimer = bs.phase >= 3 ? 1.05 : bs.phase >= 2 ? 1.3 : 1.55;
        }
      }
    } else if (b.state === 'charge_dash') {
      b.stateTimer -= dt;
      this.vfx.spawnAfterimage(b.x, b.y, b.bossId === 'boromir' ? '#fbbf24' : '#42f5d1', b.radius);
      if (dist(b.x, b.y, p.x, p.y) <= b.radius + p.radius + 10) {
        this.damagePlayer(b.damage, b);
      }
      if (s.protectedAllies) {
        for (const ally of s.protectedAllies) {
          if (!ally.dead && dist(b.x, b.y, ally.x, ally.y) <= b.radius + ally.radius + 10) {
            this.damageAlly(ally, Math.round(b.damage * 0.95));
          }
        }
      }
      if (b.stateTimer <= 0) {
        b.state = 'chase';
        b.stateTimer = 1.45;
      }
    }
  }

  moveEnemy(e, dt) {
    const s = this.state;
    let nx = e.x + e.vx * dt;
    let ny = e.y + e.vy * dt;
    const clamped = clampToArena(nx, ny, e.radius + 6, s.bounds || ARENA);
    nx = clamped.x;
    ny = clamped.y;

    // Corridor wall collision + smooth corner steering so enemies navigate dungeon passages!
    if (s.walls && s.walls.length > 0) {
      const wRes = resolveWallCollision(nx, ny, e.radius, s.walls);
      nx = wRes.x;
      ny = wRes.y;
      if (wRes.hit && e.state === 'chase') {
        const pushX = nx - (e.x + e.vx * dt);
        const pushY = ny - (e.y + e.vy * dt);
        if (Math.abs(pushX) > Math.abs(pushY)) {
          ny += (s.player.y >= e.y ? 1 : -1) * e.speed * 0.65 * dt;
        } else {
          nx += (s.player.x >= e.x ? 1 : -1) * e.speed * 0.65 * dt;
        }
        const reRes = resolveWallCollision(nx, ny, e.radius, s.walls);
        nx = reRes.x;
        ny = reRes.y;
      }
    }

    for (const pil of s.pillars) {
      const dx = nx - pil.x;
      const dy = ny - pil.y;
      const d = Math.hypot(dx, dy);
      const minD = e.radius + pil.radius;
      if (d < minD && d > 0.001) {
        nx = pil.x + (dx / d) * minD;
        ny = pil.y + (dy / d) * minD;
      }
    }

    for (const other of s.enemies) {
      if (other === e || other.dead) continue;
      const dx = nx - other.x;
      const dy = ny - other.y;
      const d = Math.hypot(dx, dy);
      const minD = e.radius + other.radius;
      if (d < minD && d > 0.001) {
        nx += (dx / d) * (minD - d) * 0.35;
        ny += (dy / d) * (minD - d) * 0.35;
      }
    }

    e.x = nx;
    e.y = ny;
  }

  updateProjectiles(dt) {
    const s = this.state;
    const p = s.player;

    for (let i = s.projectiles.length - 1; i >= 0; i--) {
      if (this.paused || s.projectiles.length === 0) return;
      if (i >= s.projectiles.length) {
        i = s.projectiles.length - 1;
      }
      const pr = s.projectiles[i];
      if (!pr) continue;

      pr.life -= dt;
      if (pr.life <= 0) {
        if (pr.friendly && pr.explosiveRadius) {
          this.detonatePlayerProjectile(pr);
        }
        const idx = s.projectiles.indexOf(pr);
        if (idx !== -1) s.projectiles.splice(idx, 1);
        continue;
      }

      if (pr.boomerang && pr.life < pr.maxLife * 0.5) {
        pr.angle = angleBetween(pr.x, pr.y, p.x, p.y);
      }

      if (pr.homing) {
        if (pr.friendly) {
          let nearest = null;
          let bestD = 380;
          for (const e of s.enemies) {
            if (e.dead) continue;
            const d = dist(pr.x, pr.y, e.x, e.y);
            if (d < bestD) {
              bestD = d;
              nearest = e;
            }
          }
          if (nearest) {
            const targetAng = angleBetween(pr.x, pr.y, nearest.x, nearest.y);
            pr.angle += normalizeAngle(targetAng - pr.angle) * Math.min(1, dt * 6.5);
          }
        } else if (!p.ringActive) {
          // Gentle homing on enemy dread wisps (dashable!)
          const targetAng = angleBetween(pr.x, pr.y, p.x, p.y);
          pr.angle += normalizeAngle(targetAng - pr.angle) * Math.min(1, dt * 2.4);
        }
      }

      pr.x += Math.cos(pr.angle) * pr.speed * dt;
      pr.y += Math.sin(pr.angle) * pr.speed * dt;

      let hitWall = false;
      if (!pr.boomerang && s.walls && pointHitsWalls(pr.x, pr.y, pr.radius * 0.6, s.walls)) {
        hitWall = true;
        this.vfx.spawnBurst(pr.x, pr.y, pr.color, 5, 110, 3, 0.25);
      }
      if (!hitWall) {
        for (const pil of s.pillars) {
          if (dist(pr.x, pr.y, pil.x, pil.y) < pil.radius + pr.radius * 0.5) {
            if (!pr.boomerang) {
              hitWall = true;
              this.vfx.spawnBurst(pr.x, pr.y, pr.color, 5, 110, 3, 0.25);
              break;
            }
          }
        }
      }
      if (hitWall) {
        if (pr.friendly && pr.explosiveRadius) {
          this.detonatePlayerProjectile(pr);
        }
        const idx = s.projectiles.indexOf(pr);
        if (idx !== -1) s.projectiles.splice(idx, 1);
        continue;
      }

      if (pr.friendly) {
        // Check explosive barrel / crystal hits from player projectiles!
        if (s.barrels) {
          let hitBarrel = false;
          for (const bar of s.barrels) {
            if (bar.exploded) continue;
            if (dist(pr.x, pr.y, bar.x, bar.y) <= bar.radius + pr.radius) {
              this.damageBarrel(bar, pr.damage);
              hitBarrel = true;
              break;
            }
          }
          if (this.paused || s.projectiles.length === 0) return;
          if (hitBarrel) {
            const idx = s.projectiles.indexOf(pr);
            if (idx !== -1) s.projectiles.splice(idx, 1);
            continue;
          }
        }

        // Check breakable hidden props (cracked masonry / hidden supply crates!)
        if (s.hiddenProps) {
          let hitProp = false;
          for (const prop of s.hiddenProps) {
            if (prop.opened || !prop.breakable) continue;
            if (dist(pr.x, pr.y, prop.x, prop.y) <= prop.radius + pr.radius) {
              this.damageHiddenProp(prop, pr.damage);
              hitProp = true;
              break;
            }
          }
          if (hitProp) {
            const idx = s.projectiles.indexOf(pr);
            if (idx !== -1) s.projectiles.splice(idx, 1);
            continue;
          }
        }

        for (const e of s.enemies) {
          if (this.paused || s.projectiles.length === 0) return;
          if (e.dead || pr.hitIds.has(e.id)) continue;
          if (dist(pr.x, pr.y, e.x, e.y) <= e.radius + pr.radius) {
            pr.hitIds.add(e.id);
            this.damageEnemy(e, pr.damage, {
              source: 'attack',
              color: pr.color,
              knockback: pr.knockback || 90,
              chill: pr.applyChill ? 2.4 : 0,
            });
            if (this.paused || s.projectiles.length === 0) return;
            pr.pierce -= 1;
            if (pr.pierce <= 0) {
              if (pr.explosiveRadius) {
                this.detonatePlayerProjectile(pr);
                if (this.paused || s.projectiles.length === 0) return;
              }
              const idx = s.projectiles.indexOf(pr);
              if (idx !== -1) s.projectiles.splice(idx, 1);
              break;
            }
          }
        }
      } else {
        if (dist(pr.x, pr.y, p.x, p.y) <= p.radius + pr.radius) {
          this.damagePlayer(pr.damage);
          if (this.paused || s.projectiles.length === 0) return;
          const idx = s.projectiles.indexOf(pr);
          if (idx !== -1) s.projectiles.splice(idx, 1);
          continue;
        }
        // Enemy projectiles can also harm protected Frodo & Sam!
        if (s.protectedAllies) {
          for (const ally of s.protectedAllies) {
            if (!ally.dead && dist(pr.x, pr.y, ally.x, ally.y) <= ally.radius + pr.radius) {
              this.damageAlly(ally, Math.round(pr.damage * 0.8));
              if (this.paused || s.projectiles.length === 0) return;
              const idx = s.projectiles.indexOf(pr);
              if (idx !== -1) s.projectiles.splice(idx, 1);
              break;
            }
          }
        }
      }
    }
  }

  detonatePlayerProjectile(pr) {
    const s = this.state;
    const rad = pr.explosiveRadius || 110;
    sound.playBossSlam();
    s.shake = Math.max(s.shake, 9);
    this.vfx.spawnShockwave(pr.x, pr.y, rad, pr.color || '#ff7024', 0.38, 7);
    this.vfx.spawnBurst(pr.x, pr.y, pr.color || '#ff7024', 22, 240, 4.8, 0.45);
    for (const e of s.enemies) {
      if (this.paused) return;
      if (!e.dead && dist(pr.x, pr.y, e.x, e.y) <= rad + e.radius) {
        this.damageEnemy(e, pr.damage * 0.85, { source: 'special', color: pr.color, knockback: 230 });
      }
    }
  }

  updatePickups(dt) {
    const s = this.state;
    const p = s.player;
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const it = s.pickups[i];
      const d = dist(p.x, p.y, it.x, it.y);
      const pullDist = s.roomCleared ? 2200 : 155;
      const pullSpeed = s.roomCleared ? 640 : 360;
      if (d < pullDist) {
        const ang = angleBetween(it.x, it.y, p.x, p.y);
        it.x += Math.cos(ang) * pullSpeed * dt;
        it.y += Math.sin(ang) * pullSpeed * dt;
      }
      if (d < p.radius + 14) {
        if (it.type === 'gold') {
          s.gold += it.amount;
          this.vfx.spawnText(p.x, p.y - 24, `+${it.amount}g`, '#facc15', 14);
        } else if (it.type === 'mithril') {
          s.mithrilEarned += it.amount;
          this.vfx.spawnText(p.x, p.y - 24, `+${it.amount} Mithril`, '#7dd3fc', 15);
        }
        sound.playTone({ freq: it.type === 'mithril' ? 740 : 580, endFreq: 980, duration: 0.08, gain: 0.07 });
        s.pickups.splice(i, 1);
      }
    }
  }

  updateInteractHints() {
    const s = this.state;
    const p = s.player;
    if (s.isHub && s.hubStations) {
      const nearest = this.getNearHubStation();
      for (const st of s.hubStations) {
        st.near = Boolean(nearest && nearest.id === st.id);
      }
      return;
    }
    if (s.hiddenProps) {
      for (const prop of s.hiddenProps) {
        if (prop.opened) {
          prop.near = false;
          continue;
        }
        const pd = dist(p.x, p.y, prop.x, prop.y);
        if (pd < 210) prop.discovered = true;
        prop.near = pd < 82;
        if (prop.hitFlash > 0) prop.hitFlash = Math.max(0, prop.hitFlash - 0.016);
      }
    }
    if (s.hobbitNpc) {
      s.hobbitNpc.near = dist(p.x, p.y, s.hobbitNpc.x, s.hobbitNpc.y) < 88;
    }
    for (const d of s.doors) {
      d.hovered = s.roomCleared && dist(p.x, p.y, d.x, d.y + 15) < 78;
    }
  }
}
