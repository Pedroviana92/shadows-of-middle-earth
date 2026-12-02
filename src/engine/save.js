const LEGACY_KEYS = [
  'shadows_of_middle_earth_save_v3',
  'shadows_of_middle_earth_save_v2',
  'shadows_of_middle_earth_save_v1',
];
const ACTIVE_SLOT_KEY = 'shadows_of_middle_earth_active_slot';
export const SAVE_SLOTS = [1, 2, 3];

export function getSlotKey(slotId) {
  const n = SAVE_SLOTS.includes(Number(slotId)) ? Number(slotId) : 1;
  return `shadows_of_middle_earth_slot_${n}`;
}

export function getActiveSlot() {
  try {
    const raw = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
    if (SAVE_SLOTS.includes(raw)) return raw;
  } catch {}
  return 1;
}

export function setActiveSlot(slotId) {
  const n = SAVE_SLOTS.includes(Number(slotId)) ? Number(slotId) : 1;
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(n));
  } catch {}
  return n;
}

export function createDefaultHeroMirrorRanks() {
  return {
    aragorn: {},
    legolas: {},
    gimli: {},
    gandalf: {},
    galadriel: {},
    boromir: {},
    isildur: {},
  };
}

export function createDefaultSave(slotId = 1) {
  return {
    slotId: SAVE_SLOTS.includes(Number(slotId)) ? Number(slotId) : 1,
    lastPlayed: Date.now(),
    selectedHeroId: 'aragorn',
    selectedWeaponId: 'sword',
    unlockedHeroes: ['aragorn', 'legolas', 'gimli'],
    unlockedWeapons: ['sword', 'wand', 'bow'],
    defeatedBosses: {
      boromir: false,
      nazgul: false,
      saruman: false,
      sauron: false,
    },
    oneRingUnlocked: false,
    equipOneRing: false,
    mithril: 0,
    // Per-character Mirror of Galadriel skill ranks: heroMirrorRanks[heroId][skillId] = rank
    heroMirrorRanks: createDefaultHeroMirrorRanks(),
    // Spoiler-free Bestiary & Boss Chronicle discovery tracking
    encountered: {
      bosses: [],
      enemies: [],
      miniBosses: [],
    },
    onboarding: {
      introSeen: false,
      pickedHero: false,
      pickedWeapon: false,
      completed: false,
      mirrorGuided: false,
    },
    stats: {
      runsAttempted: 0,
      runsCleared: 0,
      totalKills: 0,
      bestActReached: 1,
    },
  };
}

function normalizeSave(parsed, slotId = 1) {
  const def = createDefaultSave(slotId);
  const heroMirrorRanks = createDefaultHeroMirrorRanks();
  if (parsed.heroMirrorRanks && typeof parsed.heroMirrorRanks === 'object') {
    for (const hId of Object.keys(heroMirrorRanks)) {
      if (parsed.heroMirrorRanks[hId] && typeof parsed.heroMirrorRanks[hId] === 'object') {
        heroMirrorRanks[hId] = { ...parsed.heroMirrorRanks[hId] };
      }
    }
  }

  const existingRuns = (parsed.stats && parsed.stats.runsAttempted) || 0;
  const defaultOnboarding =
    existingRuns > 0
      ? { introSeen: false, pickedHero: true, pickedWeapon: true, completed: true, mirrorGuided: existingRuns > 1 }
      : { ...def.onboarding };

  const defeatedBosses = { ...def.defeatedBosses, ...(parsed.defeatedBosses || {}) };
  const prevEnc = (parsed.encountered && typeof parsed.encountered === 'object') ? parsed.encountered : {};
  const encBosses = new Set(Array.isArray(prevEnc.bosses) ? prevEnc.bosses : []);
  for (const [bId, beat] of Object.entries(defeatedBosses)) {
    if (beat) encBosses.add(bId);
  }
  const encountered = {
    bosses: Array.from(encBosses),
    enemies: Array.from(new Set(Array.isArray(prevEnc.enemies) ? prevEnc.enemies : [])),
    miniBosses: Array.from(new Set(Array.isArray(prevEnc.miniBosses) ? prevEnc.miniBosses : [])),
  };

  const merged = {
    ...def,
    ...parsed,
    slotId: SAVE_SLOTS.includes(Number(slotId)) ? Number(slotId) : 1,
    lastPlayed: parsed.lastPlayed || Date.now(),
    unlockedHeroes: Array.from(new Set([...def.unlockedHeroes, ...(parsed.unlockedHeroes || [])])),
    unlockedWeapons: Array.from(new Set([...def.unlockedWeapons, ...(parsed.unlockedWeapons || [])])),
    defeatedBosses,
    heroMirrorRanks,
    encountered,
    onboarding: { ...defaultOnboarding, ...(parsed.onboarding || {}) },
    stats: { ...def.stats, ...(parsed.stats || {}) },
  };

  // Ensure all boss-earned weapons/heroes are unlocked if bosses were beaten in an older save
  if (merged.defeatedBosses.boromir) {
    if (!merged.unlockedHeroes.includes('boromir')) merged.unlockedHeroes.push('boromir');
    ['twin_daggers', 'shield_sword'].forEach((w) => {
      if (!merged.unlockedWeapons.includes(w)) merged.unlockedWeapons.push(w);
    });
  }
  if (merged.defeatedBosses.nazgul) {
    ['twin_daggers', 'greatbow', 'axe', 'shield_sword'].forEach((w) => {
      if (!merged.unlockedWeapons.includes(w)) merged.unlockedWeapons.push(w);
    });
  }
  if (merged.defeatedBosses.saruman) {
    if (!merged.unlockedHeroes.includes('gandalf')) merged.unlockedHeroes.push('gandalf');
    ['scimitar', 'fire_shortbow', 'staff_sword', 'spear'].forEach((w) => {
      if (!merged.unlockedWeapons.includes(w)) merged.unlockedWeapons.push(w);
    });
  }
  if (merged.defeatedBosses.sauron) {
    ['gandalf', 'galadriel', 'boromir', 'isildur'].forEach((h) => {
      if (!merged.unlockedHeroes.includes(h)) merged.unlockedHeroes.push(h);
    });
    ['greatsword', 'starlight', 'hammer'].forEach((w) => {
      if (!merged.unlockedWeapons.includes(w)) merged.unlockedWeapons.push(w);
    });
  }

  return merged;
}

export function migrateLegacySaveIfNeeded() {
  try {
    const anySlotExists = SAVE_SLOTS.some((s) => Boolean(localStorage.getItem(getSlotKey(s))));
    if (anySlotExists) return false;
    for (const key of LEGACY_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        const migrated = normalizeSave(parsed, 1);
        localStorage.setItem(getSlotKey(1), JSON.stringify(migrated));
        setActiveSlot(1);
        return true;
      }
    }
  } catch {}
  return false;
}

export function listSaveSlots() {
  migrateLegacySaveIfNeeded();
  return SAVE_SLOTS.map((slotId) => {
    try {
      const raw = localStorage.getItem(getSlotKey(slotId));
      if (!raw) {
        return { slotId, empty: true, save: null, summary: null };
      }
      const data = normalizeSave(JSON.parse(raw), slotId);
      const bossesDefeated = Object.values(data.defeatedBosses || {}).filter(Boolean).length;
      return {
        slotId,
        empty: false,
        save: data,
        summary: {
          heroId: data.selectedHeroId,
          weaponId: data.selectedWeaponId,
          mithril: data.mithril || 0,
          heroesCount: data.unlockedHeroes.length,
          weaponsCount: data.unlockedWeapons.length,
          bossesDefeated,
          runsAttempted: (data.stats && data.stats.runsAttempted) || 0,
          runsCleared: (data.stats && data.stats.runsCleared) || 0,
          lastPlayed: data.lastPlayed || 0,
          oneRingUnlocked: Boolean(data.oneRingUnlocked),
        },
      };
    } catch {
      return { slotId, empty: true, save: null, summary: null };
    }
  });
}

export function loadSlot(slotId) {
  migrateLegacySaveIfNeeded();
  const n = setActiveSlot(slotId);
  try {
    const raw = localStorage.getItem(getSlotKey(n));
    if (!raw) {
      return createDefaultSave(n);
    }
    return normalizeSave(JSON.parse(raw), n);
  } catch {
    return createDefaultSave(n);
  }
}

export function createNewSlot(slotId) {
  const n = setActiveSlot(slotId);
  const fresh = createDefaultSave(n);
  persistSave(fresh);
  return fresh;
}

export function deleteSlot(slotId) {
  const n = SAVE_SLOTS.includes(Number(slotId)) ? Number(slotId) : 1;
  try {
    localStorage.removeItem(getSlotKey(n));
    // Also clear legacy keys if deleting slot 1 so it doesn't immediately re-migrate!
    if (n === 1) {
      for (const key of LEGACY_KEYS) localStorage.removeItem(key);
    }
  } catch {}
}

export function loadSave() {
  migrateLegacySaveIfNeeded();
  return loadSlot(getActiveSlot());
}

export function persistSave(save) {
  if (!save) return;
  try {
    const slotId = SAVE_SLOTS.includes(Number(save.slotId)) ? Number(save.slotId) : getActiveSlot();
    save.slotId = slotId;
    save.lastPlayed = Date.now();
    localStorage.setItem(getSlotKey(slotId), JSON.stringify(save));
    setActiveSlot(slotId);
  } catch {}
}

export function recordEncounter(save, category, id) {
  if (!save || !id) return false;
  if (!save.encountered || typeof save.encountered !== 'object') {
    save.encountered = { bosses: [], enemies: [], miniBosses: [] };
  }
  if (!Array.isArray(save.encountered[category])) {
    save.encountered[category] = [];
  }
  if (!save.encountered[category].includes(id)) {
    save.encountered[category].push(id);
    return true;
  }
  return false;
}

export function getHeroSkillRank(save, heroId, skillId) {
  return (save.heroMirrorRanks && save.heroMirrorRanks[heroId] && save.heroMirrorRanks[heroId][skillId]) || 0;
}

export function setHeroSkillRank(save, heroId, skillId, rank) {
  if (!save.heroMirrorRanks) save.heroMirrorRanks = createDefaultHeroMirrorRanks();
  if (!save.heroMirrorRanks[heroId]) save.heroMirrorRanks[heroId] = {};
  save.heroMirrorRanks[heroId][skillId] = rank;
}

export function unlockBossRewards(save, bossId) {
  const newUnlocks = [];

  const grantWeapon = (id, label) => {
    if (!save.unlockedWeapons.includes(id)) {
      save.unlockedWeapons.push(id);
      newUnlocks.push(`Weapon Unlocked: ${label}!`);
    }
  };

  if (bossId === 'boromir') {
    save.defeatedBosses.boromir = true;
    if (!save.unlockedHeroes.includes('boromir')) {
      save.unlockedHeroes.push('boromir');
      newUnlocks.push('Hero Unlocked: Boromir, Captain of the White Tower!');
    }
    grantWeapon('shield_sword', 'Gondorian Blade & Shield');
    grantWeapon('twin_daggers', 'Twin Elven White Knives');
  }

  if (bossId === 'nazgul') {
    save.defeatedBosses.nazgul = true;
    grantWeapon('greatbow', 'Greatbow of Lothlórien');
    grantWeapon('axe', 'Khazâd Bearded Battle-Axe');
  }

  if (bossId === 'saruman') {
    save.defeatedBosses.saruman = true;
    if (!save.unlockedHeroes.includes('gandalf')) {
      save.unlockedHeroes.push('gandalf');
      newUnlocks.push('Hero Unlocked: Gandalf, Wielder of the Secret Fire!');
    }
    grantWeapon('scimitar', 'Gúthwinë, Rohirrim Sabre');
    grantWeapon('fire_shortbow', 'Black Arrow Recurve of Dale');
    grantWeapon('staff_sword', 'Glamdring & Staff of Anor');
    grantWeapon('spear', 'Aeglos, Elven War-Spear');
  }

  if (bossId === 'sauron') {
    save.defeatedBosses.sauron = true;
    ['gandalf', 'galadriel', 'boromir', 'isildur'].forEach((id) => {
      if (!save.unlockedHeroes.includes(id)) {
        save.unlockedHeroes.push(id);
        const nice = id.charAt(0).toUpperCase() + id.slice(1);
        newUnlocks.push(`Hero Unlocked: ${nice}!`);
      }
    });
    grantWeapon('twin_daggers', 'Twin Elven White Knives');
    grantWeapon('greatbow', 'Greatbow of Lothlórien');
    grantWeapon('axe', 'Khazâd Bearded Battle-Axe');
    grantWeapon('shield_sword', 'Gondorian Blade & Shield');
    grantWeapon('scimitar', 'Gúthwinë, Rohirrim Sabre');
    grantWeapon('fire_shortbow', 'Black Arrow Recurve of Dale');
    grantWeapon('staff_sword', 'Glamdring & Staff of Anor');
    grantWeapon('spear', 'Aeglos, Elven War-Spear');
    grantWeapon('greatsword', 'Narsil, Blade of the Sun');
    grantWeapon('starlight', 'Nenya & Star-Glass of Lórien');
    grantWeapon('hammer', 'Durin’s Forge War-Hammer');

    if (!save.oneRingUnlocked) {
      save.oneRingUnlocked = true;
      save.equipOneRing = true;
      newUnlocks.push('Relic Unlocked: The One Ring (Press R during runs for Invisibility & Power!)');
    }
  }

  persistSave(save);
  return newUnlocks;
}
