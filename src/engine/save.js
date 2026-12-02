const SAVE_KEY = 'shadows_of_middle_earth_save_v3';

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

export function createDefaultSave() {
  return {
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
    onboarding: {
      introSeen: false,
      pickedHero: false,
      pickedWeapon: false,
      completed: false,
    },
    stats: {
      runsAttempted: 0,
      runsCleared: 0,
      totalKills: 0,
      bestActReached: 1,
    },
  };
}

export function loadSave() {
  try {
    const raw =
      localStorage.getItem(SAVE_KEY) ||
      localStorage.getItem('shadows_of_middle_earth_save_v2') ||
      localStorage.getItem('shadows_of_middle_earth_save_v1');
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw);
    const def = createDefaultSave();

    const heroMirrorRanks = createDefaultHeroMirrorRanks();
    if (parsed.heroMirrorRanks && typeof parsed.heroMirrorRanks === 'object') {
      for (const hId of Object.keys(heroMirrorRanks)) {
        if (parsed.heroMirrorRanks[hId] && typeof parsed.heroMirrorRanks[hId] === 'object') {
          heroMirrorRanks[hId] = { ...parsed.heroMirrorRanks[hId] };
        }
      }
    }

    const existingRuns = (parsed.stats && parsed.stats.runsAttempted) || 0;
    const defaultOnboarding = existingRuns > 0
      ? { introSeen: false, pickedHero: true, pickedWeapon: true, completed: true }
      : { ...def.onboarding };

    const merged = {
      ...def,
      ...parsed,
      unlockedHeroes: Array.from(new Set([...def.unlockedHeroes, ...(parsed.unlockedHeroes || [])])),
      unlockedWeapons: Array.from(new Set([...def.unlockedWeapons, ...(parsed.unlockedWeapons || [])])),
      defeatedBosses: { ...def.defeatedBosses, ...(parsed.defeatedBosses || {}) },
      heroMirrorRanks,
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
      ['scimitar', 'fire_shortbow', 'staff_sword', 'spear'].forEach((w) => {
        if (!merged.unlockedWeapons.includes(w)) merged.unlockedWeapons.push(w);
      });
    }
    if (merged.defeatedBosses.sauron) {
      ['greatsword', 'starlight', 'hammer'].forEach((w) => {
        if (!merged.unlockedWeapons.includes(w)) merged.unlockedWeapons.push(w);
      });
    }

    return merged;
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {}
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
