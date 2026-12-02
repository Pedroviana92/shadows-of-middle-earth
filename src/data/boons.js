// Reworked Balanced Skill Progression System:
// - Tracked Skill Families & Ranks (Lv. 1 -> Lv. 2 -> Lv. 3) with clear Upgrade indicators
// - Mutually Exclusive Skill Groups (Elemental Infusions, Combat Stances, Dash Aspects, Weapon Movesets)
// - Weapon Moveset Transformations ("Noldor Forge") that fundamentally change how weapons attack mid-run!
// - Balanced stat curves & soft caps so Mordor remains a true tactical challenge.

export const EXCLUSIVE_GROUPS = {
  element_infusion: {
    id: 'element_infusion',
    label: 'Elemental Infusion',
    note: 'Only 1 Elemental Infusion (Flame, Frost, or Storm) may be active at once.',
  },
  combat_stance: {
    id: 'combat_stance',
    label: 'Combat Stance',
    note: 'Only 1 Combat Stance (Berserker, Bulwark, or Shadow-Walker) may be active at once.',
  },
  dash_aspect: {
    id: 'dash_aspect',
    label: 'Dash Aspect',
    note: 'Only 1 Dash Aspect (Blazing Comet or Rushing Ford) may be active at once.',
  },
  weapon_moveset: {
    id: 'weapon_moveset',
    label: 'Weapon Moveset',
    note: 'Only 1 Noldor Weapon Moveset modification may be equipped at once.',
  },
};

export const SKILL_FAMILIES = {
  attack_speed: 'Attack Tempo',
  attack_power: 'Strike Power',
  crit_precision: 'Critical Mastery',
  charge_mastery: 'Charged Strike',
  special_power: 'Special Mastery',
  cast_power: 'Cast & Sorcery',
  defense_ward: 'Defense & Ward',
  vitality: 'Vitality & Sustenance',
  element_infusion: 'Elemental Infusion',
  combat_stance: 'Combat Stance',
  dash_aspect: 'Dash Aspect',
  weapon_moveset: 'Weapon Moveset',
};

// ---------------- NOLDOR FORGE WEAPON MOVESETS (CHANGE HOW WEAPONS PLAY!) ----------------
export const WEAPON_MOVESETS = {
  swords: [
    {
      id: 'moveset_sword_waves',
      movesetKey: 'sword_waves',
      name: 'Andúril Crescent Waves',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Every melee sword swing launches a piercing energy crescent wave forward (60% Attack DMG).',
      apply: (m) => {
        m.weaponMoveset = 'sword_waves';
      },
    },
    {
      id: 'moveset_sword_whirlwind',
      movesetKey: 'sword_whirlwind',
      name: '360° Blade Tempest',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Transforms primary swings into full 360° whirlwind slashes with +18% reach around you.',
      apply: (m) => {
        m.weaponMoveset = 'sword_whirlwind';
      },
    },
    {
      id: 'moveset_sword_lunge',
      movesetKey: 'sword_lunge',
      name: 'Executioner’s Lunge',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Every 3rd combo hit & Charged Strike dashes forward through foes with +35% Armor Shred & Crit.',
      apply: (m) => {
        m.weaponMoveset = 'sword_lunge';
        m.armorShred += 0.35;
      },
    },
  ],
  bows: [
    {
      id: 'moveset_bow_fan',
      movesetKey: 'bow_fan',
      name: 'Galadhrim Split-Volley',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Primary bow shots fire a wide 3-arrow spread volley (68% damage per arrow).',
      apply: (m) => {
        m.weaponMoveset = 'bow_fan';
      },
    },
    {
      id: 'moveset_bow_rail',
      movesetKey: 'bow_rail',
      name: 'Piercing Star-Rail',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Arrows travel 35% faster, pierce +3 enemies, and explode in a blast on final impact.',
      apply: (m) => {
        m.weaponMoveset = 'bow_rail';
      },
    },
    {
      id: 'moveset_bow_twin',
      movesetKey: 'bow_twin',
      name: 'Twin-String Rapid Fire',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Fires twin parallel arrows per pull with +16% Attack Speed (62% damage per arrow).',
      apply: (m) => {
        m.weaponMoveset = 'bow_twin';
        m.attackSpeedMult += 0.16;
      },
    },
  ],
  magic: [
    {
      id: 'moveset_magic_tribolt',
      movesetKey: 'magic_tribolt',
      name: 'Arcane Prism Tri-Bolt',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Primary wand/staff casts unleash a 3-bolt homing arcane spread (65% damage each).',
      apply: (m) => {
        m.weaponMoveset = 'magic_tribolt';
      },
    },
    {
      id: 'moveset_magic_nova',
      movesetKey: 'magic_nova',
      name: 'Starfire Detonation',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Every primary spell bolt explodes on impact in an AoE arcane shockwave.',
      apply: (m) => {
        m.weaponMoveset = 'magic_nova';
      },
    },
    {
      id: 'moveset_magic_barrage',
      movesetKey: 'magic_barrage',
      name: 'Istari Conduit Barrage',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Charged Attacks unleash a 5-orb radial arcane volley and charge 20% faster.',
      apply: (m) => {
        m.weaponMoveset = 'magic_barrage';
        m.chargeSpeedMult += 0.2;
      },
    },
  ],
  heavy: [
    {
      id: 'moveset_heavy_tremor',
      movesetKey: 'heavy_tremor',
      name: 'Khazâd Seismic Tremor',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Every heavy melee blow triggers an earth-shattering shockwave burst around the impact.',
      apply: (m) => {
        m.weaponMoveset = 'heavy_tremor';
      },
    },
    {
      id: 'moveset_heavy_boomerang',
      movesetKey: 'heavy_boomerang',
      name: 'Returning War-Throw',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Every 2nd heavy attack hurls a spinning piercing boomerang weapon that returns to you.',
      apply: (m) => {
        m.weaponMoveset = 'heavy_boomerang';
      },
    },
    {
      id: 'moveset_heavy_vortex',
      movesetKey: 'heavy_vortex',
      name: 'Titan Pull-Cleave',
      slot: 'Weapon Moveset',
      family: 'weapon_moveset',
      exclusiveGroup: 'weapon_moveset',
      maxRank: 1,
      desc: 'Heavy strikes gain +32% reach and yank enemies inward into the crushing blow.',
      apply: (m) => {
        m.weaponMoveset = 'heavy_vortex';
      },
    },
  ],
};

// ---------------- CHARACTER-SPECIFIC SKILLS (BALANCED & UPGRADEABLE LV.1 -> LV.3) ----------------
export const HERO_BOONS = {
  aragorn: [
    {
      id: 'hero_aragorn_anduril',
      name: 'Heir of Isildur',
      slot: 'Aragorn Skill',
      family: 'attack_power',
      maxRank: 3,
      desc: 'Attack Damage +12% and Boss Damage +12% per rank.',
      apply: (m, scale, rank) => {
        const mult = rank * scale;
        m.attackDmgMult += 0.12 * mult;
        m.bossDmgMult += 0.12 * mult;
      },
    },
    {
      id: 'hero_aragorn_strider',
      name: 'Strider’s Ambush',
      slot: 'Aragorn Skill',
      family: 'attack_speed',
      maxRank: 3,
      desc: 'Dashing empowers next Attack by +38% and speeds Dash recharge per rank.',
      apply: (m, scale, rank) => {
        m.dashStrikeBonus += 0.38 * rank * scale;
        m.dashCdMult *= Math.pow(0.92, rank);
      },
    },
    {
      id: 'hero_aragorn_king',
      name: 'Hands of the King',
      slot: 'Aragorn Skill',
      family: 'vitality',
      maxRank: 3,
      desc: 'Heal +8 HP per cleared chamber and gain +14 Max HP per rank.',
      apply: (m, scale, rank) => {
        m.roomHeal += Math.round(8 * rank * scale);
        m.bonusMaxHp += Math.round(14 * rank * scale);
      },
    },
    {
      id: 'hero_aragorn_charge',
      name: 'Elendil’s Cleave',
      slot: 'Aragorn Skill',
      family: 'charge_mastery',
      maxRank: 3,
      desc: 'Charged Attacks charge +18% faster and deal +28% bonus damage per rank.',
      apply: (m, scale, rank) => {
        m.chargeSpeedMult += 0.18 * rank * scale;
        m.chargeDmgMult += 0.28 * rank * scale;
      },
    },
  ],
  legolas: [
    {
      id: 'hero_legolas_eye',
      name: 'Elf-Eyes of Mirkwood',
      slot: 'Legolas Skill',
      family: 'crit_precision',
      maxRank: 3,
      desc: '+8% Critical Chance and +22% Critical Damage per rank.',
      apply: (m, scale, rank) => {
        m.critChance += 0.08 * rank * scale;
        m.critMult += 0.22 * rank * scale;
      },
    },
    {
      id: 'hero_legolas_fleet',
      name: 'Fleet-Footed Prince',
      slot: 'Legolas Skill',
      family: 'attack_speed',
      maxRank: 3,
      desc: '+11% Attack Speed and +8% Move Speed per rank.',
      apply: (m, scale, rank) => {
        m.attackSpeedMult += 0.11 * rank * scale;
        m.moveSpeedMult += 0.08 * rank * scale;
      },
    },
    {
      id: 'hero_legolas_split',
      name: 'Woodland Volley',
      slot: 'Legolas Skill',
      family: 'special_power',
      maxRank: 3,
      desc: '+18% Special Damage and +1 extra projectile on Special/Cast volleys (Lv. 1+).',
      apply: (m, scale, rank) => {
        m.specialDmgMult += 0.18 * rank * scale;
        m.bonusProjectiles += Math.min(2, rank);
      },
    },
    {
      id: 'hero_legolas_charge',
      name: 'Star-Shaft Focus',
      slot: 'Legolas Skill',
      family: 'charge_mastery',
      maxRank: 3,
      desc: 'Charged Attacks charge +20% faster and deal +30% bonus damage per rank.',
      apply: (m, scale, rank) => {
        m.chargeSpeedMult += 0.2 * rank * scale;
        m.chargeDmgMult += 0.3 * rank * scale;
      },
    },
  ],
  gimli: [
    {
      id: 'hero_gimli_fury',
      name: 'Khazâd Battle-Fury',
      slot: 'Gimli Skill',
      family: 'attack_power',
      maxRank: 3,
      desc: '+14% Attack Damage and +30% Armor Shred per rank.',
      apply: (m, scale, rank) => {
        m.attackDmgMult += 0.14 * rank * scale;
        m.armorShred += 0.3 * rank * scale;
      },
    },
    {
      id: 'hero_gimli_iron',
      name: 'Ironfoot Resilience',
      slot: 'Gimli Skill',
      family: 'defense_ward',
      maxRank: 3,
      desc: '+18 Max HP, +6% Damage Reduction, and +12 Chamber Shield per rank.',
      apply: (m, scale, rank) => {
        m.bonusMaxHp += Math.round(18 * rank * scale);
        m.damageReduction += 0.06 * rank * scale;
        m.roomShield += Math.round(12 * rank * scale);
      },
    },
    {
      id: 'hero_gimli_tally',
      name: '“That Still Only Counts as One!”',
      slot: 'Gimli Skill',
      family: 'attack_power',
      maxRank: 3,
      desc: '+20% Damage against Bosses & Mini-Bosses and +3 HP per enemy slain per rank.',
      apply: (m, scale, rank) => {
        m.bossDmgMult += 0.2 * rank * scale;
        m.killHeal += Math.round(3 * rank * scale);
      },
    },
    {
      id: 'hero_gimli_charge',
      name: 'Earth-Splitter Charge',
      slot: 'Gimli Skill',
      family: 'charge_mastery',
      maxRank: 3,
      desc: 'Charged Attacks deal +34% damage with +25% Knockback per rank.',
      apply: (m, scale, rank) => {
        m.chargeDmgMult += 0.34 * rank * scale;
        m.knockbackMult += 0.25 * rank * scale;
      },
    },
  ],
  gandalf: [
    {
      id: 'hero_gandalf_anor',
      name: 'Servant of the Secret Fire',
      slot: 'Gandalf Skill',
      family: 'special_power',
      maxRank: 3,
      desc: '+22% Special Damage and +14% Cast Damage per rank.',
      apply: (m, scale, rank) => {
        m.specialDmgMult += 0.22 * rank * scale;
        m.castDmgMult += 0.14 * rank * scale;
      },
    },
    {
      id: 'hero_gandalf_storm',
      name: 'Tempest of Mithrandir',
      slot: 'Gandalf Skill',
      family: 'cast_power',
      maxRank: 3,
      desc: 'Cast recharges 14% faster and deals +22% bonus damage per rank.',
      apply: (m, scale, rank) => {
        m.castCdMult *= Math.pow(0.86, rank);
        m.castDmgMult += 0.22 * rank * scale;
      },
    },
    {
      id: 'hero_gandalf_narya',
      name: 'Narya’s Courage',
      slot: 'Gandalf Skill',
      family: 'vitality',
      maxRank: 2,
      desc: '+18 Max HP & +12% Boss Damage per rank (+1 Death Defiance at Lv. 2!).',
      apply: (m, scale, rank) => {
        m.bonusMaxHp += Math.round(18 * rank * scale);
        m.bossDmgMult += 0.12 * rank * scale;
        if (rank >= 2) m.bonusDefiances += 1;
      },
    },
  ],
  galadriel: [
    {
      id: 'hero_galadriel_nenya',
      name: 'Ring of Adamant',
      slot: 'Galadriel Skill',
      family: 'cast_power',
      maxRank: 3,
      desc: '+13% Attack & Cast Damage and +10% Boss Damage per rank.',
      apply: (m, scale, rank) => {
        m.attackDmgMult += 0.13 * rank * scale;
        m.castDmgMult += 0.13 * rank * scale;
        m.bossDmgMult += 0.1 * rank * scale;
      },
    },
    {
      id: 'hero_galadriel_star',
      name: 'Light of Eärendil',
      slot: 'Galadriel Skill',
      family: 'charge_mastery',
      maxRank: 3,
      desc: 'Charged Attacks deal +32% damage and charge +18% faster per rank.',
      apply: (m, scale, rank) => {
        m.chargeDmgMult += 0.32 * rank * scale;
        m.chargeSpeedMult += 0.18 * rank * scale;
      },
    },
    {
      id: 'hero_galadriel_lorien',
      name: 'Grace of Lothlórien',
      slot: 'Galadriel Skill',
      family: 'attack_speed',
      maxRank: 3,
      desc: '+11% Attack Speed and +14 Chamber Shield per rank.',
      apply: (m, scale, rank) => {
        m.attackSpeedMult += 0.11 * rank * scale;
        m.roomShield += Math.round(14 * rank * scale);
      },
    },
  ],
  boromir: [
    {
      id: 'hero_boromir_horn',
      name: 'Echo of the White Tower',
      slot: 'Boromir Skill',
      family: 'cast_power',
      maxRank: 3,
      desc: 'Cast recharges 15% faster and deals +24% bonus damage per rank.',
      apply: (m, scale, rank) => {
        m.castCdMult *= Math.pow(0.85, rank);
        m.castDmgMult += 0.24 * rank * scale;
      },
    },
    {
      id: 'hero_boromir_vanguard',
      name: 'Captain’s Bulwark',
      slot: 'Boromir Skill',
      family: 'defense_ward',
      maxRank: 3,
      desc: '+16 Chamber Shield, +6% Damage Reduction, and +18 Thorns per rank.',
      apply: (m, scale, rank) => {
        m.roomShield += Math.round(16 * rank * scale);
        m.damageReduction += 0.06 * rank * scale;
        m.thornsDmg += Math.round(18 * rank * scale);
      },
    },
    {
      id: 'hero_boromir_charge',
      name: 'Gondor’s Last Charge',
      slot: 'Boromir Skill',
      family: 'special_power',
      maxRank: 3,
      desc: '+22% Special & Charged Attack Damage per rank.',
      apply: (m, scale, rank) => {
        m.specialDmgMult += 0.22 * rank * scale;
        m.chargeDmgMult += 0.22 * rank * scale;
      },
    },
  ],
  isildur: [
    {
      id: 'hero_isildur_sever',
      name: 'Ring-Cutter’s Edge',
      slot: 'Isildur Skill',
      family: 'crit_precision',
      maxRank: 3,
      desc: '+9% Critical Chance and +18% Boss Damage per rank.',
      apply: (m, scale, rank) => {
        m.critChance += 0.09 * rank * scale;
        m.bossDmgMult += 0.18 * rank * scale;
      },
    },
    {
      id: 'hero_isildur_oath',
      name: 'Oathbreakers’ Wrath',
      slot: 'Isildur Skill',
      family: 'vitality',
      maxRank: 3,
      desc: 'Slaying enemies restores +3 HP and boosts Attack Damage +11% per rank.',
      apply: (m, scale, rank) => {
        m.killHeal += Math.round(3 * rank * scale);
        m.attackDmgMult += 0.11 * rank * scale;
      },
    },
    {
      id: 'hero_isildur_sovereign',
      name: 'Sovereign Tempo',
      slot: 'Isildur Skill',
      family: 'attack_speed',
      maxRank: 3,
      desc: '+11% Attack Speed and +18% Charge Speed per rank.',
      apply: (m, scale, rank) => {
        m.attackSpeedMult += 0.11 * rank * scale;
        m.chargeSpeedMult += 0.18 * rank * scale;
      },
    },
  ],
};

// ---------------- WEAPON-FAMILY MASTERY SKILLS (TRACKED BY FAMILY!) ----------------
export const WEAPON_GROUP_BOONS = {
  swords: [
    {
      id: 'weap_sword_edge',
      name: 'Honed Westernesse Edge',
      slot: 'Sword Mastery',
      family: 'crit_precision',
      maxRank: 3,
      desc: '+13% Attack Damage and +7% Critical Chance per rank.',
      apply: (m, scale, rank) => {
        m.attackDmgMult += 0.13 * rank * scale;
        m.critChance += 0.07 * rank * scale;
      },
    },
    {
      id: 'weap_sword_flurry',
      name: 'Blademaster Tempo',
      slot: 'Sword Mastery',
      family: 'attack_speed',
      maxRank: 3,
      desc: '+12% Attack Speed and +28% Dash-Strike damage per rank.',
      apply: (m, scale, rank) => {
        m.attackSpeedMult += 0.12 * rank * scale;
        m.dashStrikeBonus += 0.28 * rank * scale;
      },
    },
    {
      id: 'weap_sword_spin',
      name: 'Whirling Blade Charge',
      slot: 'Sword Mastery',
      family: 'charge_mastery',
      maxRank: 3,
      desc: 'Charged Slashes charge +20% faster and deal +32% damage per rank.',
      apply: (m, scale, rank) => {
        m.chargeSpeedMult += 0.2 * rank * scale;
        m.chargeDmgMult += 0.32 * rank * scale;
      },
    },
    {
      id: 'weap_sword_wave',
      name: 'Singing Steel Special',
      slot: 'Sword Mastery',
      family: 'special_power',
      maxRank: 3,
      desc: 'Special deals +22% damage and +24% Armor Shred per rank.',
      apply: (m, scale, rank) => {
        m.specialDmgMult += 0.22 * rank * scale;
        m.armorShred += 0.24 * rank * scale;
      },
    },
  ],
  bows: [
    {
      id: 'weap_bow_barrage',
      name: 'Quick-Draw Fletching',
      slot: 'Bow Mastery',
      family: 'attack_speed',
      maxRank: 3,
      desc: '+13% Attack Speed and +10% Move Speed per rank.',
      apply: (m, scale, rank) => {
        m.attackSpeedMult += 0.13 * rank * scale;
        m.moveSpeedMult += 0.1 * rank * scale;
      },
    },
    {
      id: 'weap_bow_powershot',
      name: 'Galadhrim Powershot',
      slot: 'Bow Mastery',
      family: 'charge_mastery',
      maxRank: 3,
      desc: 'Charged Shots charge +22% faster and deal +34% damage per rank.',
      apply: (m, scale, rank) => {
        m.chargeSpeedMult += 0.22 * rank * scale;
        m.chargeDmgMult += 0.34 * rank * scale;
      },
    },
    {
      id: 'weap_bow_pierce',
      name: 'Heartseeker Shafts',
      slot: 'Bow Mastery',
      family: 'crit_precision',
      maxRank: 3,
      desc: '+8% Crit Chance, +22% Crit Damage, and +12% Boss Damage per rank.',
      apply: (m, scale, rank) => {
        m.critChance += 0.08 * rank * scale;
        m.critMult += 0.22 * rank * scale;
        m.bossDmgMult += 0.12 * rank * scale;
      },
    },
    {
      id: 'weap_bow_volley',
      name: 'Rain of Mirkwood',
      slot: 'Bow Mastery',
      family: 'special_power',
      maxRank: 3,
      desc: 'Bow Special deals +24% damage and Cast recharges 12% faster per rank.',
      apply: (m, scale, rank) => {
        m.specialDmgMult += 0.24 * rank * scale;
        m.castCdMult *= Math.pow(0.88, rank);
      },
    },
  ],
  magic: [
    {
      id: 'weap_magic_overload',
      name: 'Arcane Overcharge',
      slot: 'Magic Mastery',
      family: 'charge_mastery',
      maxRank: 3,
      desc: 'Charged Comets charge +22% faster and deal +34% damage per rank.',
      apply: (m, scale, rank) => {
        m.chargeSpeedMult += 0.22 * rank * scale;
        m.chargeDmgMult += 0.34 * rank * scale;
      },
    },
    {
      id: 'weap_magic_split',
      name: 'Spellweave Tempo',
      slot: 'Magic Mastery',
      family: 'attack_speed',
      maxRank: 3,
      desc: '+13% Cast/Attack Speed and +14% Cast Damage per rank.',
      apply: (m, scale, rank) => {
        m.attackSpeedMult += 0.13 * rank * scale;
        m.castDmgMult += 0.14 * rank * scale;
      },
    },
    {
      id: 'weap_magic_storm',
      name: 'Crackling Conduits',
      slot: 'Magic Mastery',
      family: 'cast_power',
      maxRank: 3,
      desc: 'Cast recharges 15% faster and deals +22% damage per rank.',
      apply: (m, scale, rank) => {
        m.castCdMult *= Math.pow(0.85, rank);
        m.castDmgMult += 0.22 * rank * scale;
      },
    },
    {
      id: 'weap_magic_ember',
      name: 'Secret Fire Surge',
      slot: 'Magic Mastery',
      family: 'special_power',
      maxRank: 3,
      desc: 'Special deals +24% damage and shreds +25% Armor per rank.',
      apply: (m, scale, rank) => {
        m.specialDmgMult += 0.24 * rank * scale;
        m.armorShred += 0.25 * rank * scale;
      },
    },
  ],
  heavy: [
    {
      id: 'weap_heavy_shatter',
      name: 'Siegebreaker Impact',
      slot: 'Heavy Mastery',
      family: 'attack_power',
      maxRank: 3,
      desc: '+14% Attack Damage and +32% Armor Shred per rank.',
      apply: (m, scale, rank) => {
        m.attackDmgMult += 0.14 * rank * scale;
        m.armorShred += 0.32 * rank * scale;
      },
    },
    {
      id: 'weap_heavy_quake',
      name: 'Titanic Charged Slam',
      slot: 'Heavy Mastery',
      family: 'charge_mastery',
      maxRank: 3,
      desc: 'Charged Heavy Strikes charge +20% faster and deal +36% damage per rank.',
      apply: (m, scale, rank) => {
        m.chargeSpeedMult += 0.2 * rank * scale;
        m.chargeDmgMult += 0.36 * rank * scale;
      },
    },
    {
      id: 'weap_heavy_juggernaut',
      name: 'Juggernaut Tempo',
      slot: 'Heavy Mastery',
      family: 'attack_speed',
      maxRank: 3,
      desc: '+12% Attack Speed and +12 Chamber Shield per rank.',
      apply: (m, scale, rank) => {
        m.attackSpeedMult += 0.12 * rank * scale;
        m.roomShield += Math.round(12 * rank * scale);
      },
    },
    {
      id: 'weap_heavy_special',
      name: 'Thunderous Special',
      slot: 'Heavy Mastery',
      family: 'special_power',
      maxRank: 3,
      desc: 'Heavy Special deals +25% damage with +25% Knockback per rank.',
      apply: (m, scale, rank) => {
        m.specialDmgMult += 0.25 * rank * scale;
        m.knockbackMult += 0.25 * rank * scale;
      },
    },
  ],
};

// ---------------- VALAR & WISE BOONS (INCLUDING MUTUALLY EXCLUSIVE INFUSIONS, STANCES & DASHES!) ----------------
export const BOON_GIVERS = {
  varda: {
    id: 'varda',
    name: 'Varda, Queen of the Stars',
    epithet: 'Elbereth Gilthoniel',
    color: '#7cd8ff',
    accent: '#d4f3ff',
    quote: '“A Elbereth Gilthoniel! Let starlight scatter the servants of shadow.”',
    boons: [
      {
        id: 'infusion_storm',
        name: 'Storm of Manwë (Lightning Infusion)',
        slot: 'Elemental Infusion',
        family: 'element_infusion',
        exclusiveGroup: 'element_infusion',
        maxRank: 3,
        desc: 'Attacks chain +14 Starlight Lightning to nearby foes & +10% Attack DMG per rank.',
        apply: (m, scale, rank) => {
          m.chainLightningDmg += Math.round(14 * rank * scale);
          m.attackDmgMult += 0.1 * rank * scale;
        },
      },
      {
        id: 'dash_comet',
        name: 'Blazing Comet Dash',
        slot: 'Dash Aspect',
        family: 'dash_aspect',
        exclusiveGroup: 'dash_aspect',
        maxRank: 3,
        desc: 'Dashing triggers a fiery Starlight Nova (+24 DMG per rank) that disrupts enemies.',
        apply: (m, scale, rank) => {
          m.dashNovaDmg += Math.round(24 * rank * scale);
          m.dashNovaColor = '#ff8a3d';
        },
      },
      {
        id: 'varda_cast',
        name: 'Constellation Surge',
        slot: 'Valar Boon',
        family: 'cast_power',
        maxRank: 3,
        desc: 'Cast deals +22% bonus damage and recharges 12% faster per rank.',
        apply: (m, scale, rank) => {
          m.castDmgMult += 0.22 * rank * scale;
          m.castCdMult *= Math.pow(0.88, rank);
        },
      },
    ],
  },
  aule: {
    id: 'aule',
    name: 'Aulë, Smith of the Valar',
    epithet: 'Maker of Mountains',
    color: '#ff8a3d',
    accent: '#ffd399',
    quote: '“Tempered in the deep fires of Arda, no Orc-iron shall withstand your blow.”',
    boons: [
      {
        id: 'infusion_flame',
        name: 'Flame of Anor (Fire Infusion)',
        slot: 'Elemental Infusion',
        family: 'element_infusion',
        exclusiveGroup: 'element_infusion',
        maxRank: 3,
        desc: 'Attacks ignite foes for +12 Burn DPS (3s) and +11% Attack DMG per rank.',
        apply: (m, scale, rank) => {
          m.burnDps += Math.round(12 * rank * scale);
          m.attackDmgMult += 0.11 * rank * scale;
        },
      },
      {
        id: 'stance_berserker',
        name: 'Berserker’s Oath (Combat Stance)',
        slot: 'Combat Stance',
        family: 'combat_stance',
        exclusiveGroup: 'combat_stance',
        maxRank: 3,
        desc: '+20% Attack & Special DMG & +8% Crit per rank — BUT you take +15% more damage!',
        apply: (m, scale, rank) => {
          m.attackDmgMult += 0.2 * rank * scale;
          m.specialDmgMult += 0.2 * rank * scale;
          m.critChance += 0.08 * rank * scale;
          m.incomingDmgMult += 0.15;
        },
      },
      {
        id: 'aule_crit',
        name: 'Dwarven Temper',
        slot: 'Valar Boon',
        family: 'crit_precision',
        maxRank: 3,
        desc: '+7% Critical Chance and +20% Critical Strike Damage per rank.',
        apply: (m, scale, rank) => {
          m.critChance += 0.07 * rank * scale;
          m.critMult += 0.2 * rank * scale;
        },
      },
    ],
  },
  elrond: {
    id: 'elrond',
    name: 'Elrond Half-elven',
    epithet: 'Lord of Rivendell',
    color: '#ffd66b',
    accent: '#fff3c4',
    quote: '“Even the smallest light endures when wisdom guides the hand.”',
    boons: [
      {
        id: 'stance_bulwark',
        name: 'Citadel Bulwark (Combat Stance)',
        slot: 'Combat Stance',
        family: 'combat_stance',
        exclusiveGroup: 'combat_stance',
        maxRank: 3,
        desc: '+10% Damage Reduction, +15 Chamber Shield & +16 Thorns per rank.',
        apply: (m, scale, rank) => {
          m.damageReduction += 0.1 * rank * scale;
          m.roomShield += Math.round(15 * rank * scale);
          m.thornsDmg += Math.round(16 * rank * scale);
        },
      },
      {
        id: 'elrond_heal',
        name: 'Grace of Imladris',
        slot: 'Valar Boon',
        family: 'vitality',
        maxRank: 3,
        desc: 'Heal +8 HP per cleared chamber and gain +14 Max HP per rank.',
        apply: (m, scale, rank) => {
          m.roomHeal += Math.round(8 * rank * scale);
          m.bonusMaxHp += Math.round(14 * rank * scale);
        },
      },
      {
        id: 'elrond_ward',
        name: 'Vilya’s Ward',
        slot: 'Valar Boon',
        family: 'defense_ward',
        maxRank: 3,
        desc: '+7% Damage Reduction and +14 Chamber Shield per rank.',
        apply: (m, scale, rank) => {
          m.damageReduction += 0.07 * rank * scale;
          m.roomShield += Math.round(14 * rank * scale);
        },
      },
    ],
  },
  orome: {
    id: 'orome',
    name: 'Oromë, The Great Hunter',
    epithet: 'Rider of Nahar',
    color: '#6bf096',
    accent: '#cfffe0',
    quote: '“Outpace the Shadow! Let the horn of the Hunt drive your foes before you.”',
    boons: [
      {
        id: 'stance_shadow',
        name: 'Shadow-Walker Stance (Combat Stance)',
        slot: 'Combat Stance',
        family: 'combat_stance',
        exclusiveGroup: 'combat_stance',
        maxRank: 3,
        desc: '+10% Move Speed, +36% Dash-Strike DMG & -12% Dash Cooldown per rank.',
        apply: (m, scale, rank) => {
          m.moveSpeedMult += 0.1 * rank * scale;
          m.dashStrikeBonus += 0.36 * rank * scale;
          m.dashCdMult *= Math.pow(0.88, rank);
        },
      },
      {
        id: 'orome_speed',
        name: 'Stride of Nahar',
        slot: 'Valar Boon',
        family: 'attack_speed',
        maxRank: 3,
        desc: '+11% Attack Speed and +8% Move Speed per rank.',
        apply: (m, scale, rank) => {
          m.attackSpeedMult += 0.11 * rank * scale;
          m.moveSpeedMult += 0.08 * rank * scale;
        },
      },
      {
        id: 'orome_lifesteal',
        name: 'Spirit of the Wild',
        slot: 'Valar Boon',
        family: 'vitality',
        maxRank: 3,
        desc: 'Slaying enemies restores +2.5 HP and grants +9% Attack Damage per rank.',
        apply: (m, scale, rank) => {
          m.killHeal += Math.max(2, Math.round(2.5 * rank * scale));
          m.attackDmgMult += 0.09 * rank * scale;
        },
      },
    ],
  },
  ulmo: {
    id: 'ulmo',
    name: 'Ulmo, Lord of Waters',
    epithet: 'Voice of the Anduin',
    color: '#4ea8ff',
    accent: '#bae0ff',
    quote: '“The rivers of Middle-earth remember their strength—sweep the darkness away.”',
    boons: [
      {
        id: 'infusion_frost',
        name: 'Frost of Caradhras (Ice Infusion)',
        slot: 'Elemental Infusion',
        family: 'element_infusion',
        exclusiveGroup: 'element_infusion',
        maxRank: 3,
        desc: 'Attacks deeply Chill foes (slow 30% for 2.2s+) and deal +12% Attack DMG per rank.',
        apply: (m, scale, rank) => {
          m.chillDuration = Math.max(m.chillDuration, 1.8 + 0.65 * rank * scale);
          m.attackDmgMult += 0.12 * rank * scale;
        },
      },
      {
        id: 'dash_bruinen',
        name: 'Rushing Bruinen Dash',
        slot: 'Dash Aspect',
        family: 'dash_aspect',
        exclusiveGroup: 'dash_aspect',
        maxRank: 3,
        desc: 'Dashing blasts a freezing wave (+20 DMG per rank) that chills & pushes foes.',
        apply: (m, scale, rank) => {
          m.dashNovaDmg += Math.round(20 * rank * scale);
          m.dashNovaColor = '#4ea8ff';
          m.chillDuration = Math.max(m.chillDuration, 1.8);
        },
      },
      {
        id: 'ulmo_wave',
        name: 'Tidal Rupture',
        slot: 'Valar Boon',
        family: 'special_power',
        maxRank: 3,
        desc: 'Special deals +20% damage with +30% Knockback per rank.',
        apply: (m, scale, rank) => {
          m.specialDmgMult += 0.2 * rank * scale;
          m.knockbackMult += 0.3 * rank * scale;
        },
      },
    ],
  },
  treebeard: {
    id: 'treebeard',
    name: 'Treebeard of Fangorn',
    epithet: 'Eldest of the Ents',
    color: '#91c754',
    accent: '#daf5b0',
    quote: '“Hroom, hm! Do not be hasty, little friend—root yourself like stone and oak.”',
    boons: [
      {
        id: 'ent_vitality',
        name: 'Ent-Draught',
        slot: 'Valar Boon',
        family: 'vitality',
        maxRank: 3,
        desc: '+22 Max Health & restores +18 HP when upgraded.',
        apply: (m, scale, rank) => {
          m.bonusMaxHp += Math.round(22 * rank * scale);
        },
      },
      {
        id: 'ent_thorns',
        name: 'Bark of Fangorn',
        slot: 'Valar Boon',
        family: 'defense_ward',
        maxRank: 3,
        desc: '+20 Thorns retaliation damage and +6% Damage Reduction per rank.',
        apply: (m, scale, rank) => {
          m.thornsDmg += Math.round(20 * rank * scale);
          m.damageReduction += 0.06 * rank * scale;
        },
      },
      {
        id: 'ent_slam',
        name: 'March of the Ents',
        slot: 'Valar Boon',
        family: 'attack_power',
        maxRank: 3,
        desc: '+18% Boss & Mini-Boss Damage and +10% Attack Damage per rank.',
        apply: (m, scale, rank) => {
          m.bossDmgMult += 0.18 * rank * scale;
          m.attackDmgMult += 0.1 * rank * scale;
        },
      },
    ],
  },
};

export const RARITIES = [
  { id: 'common', label: 'Common', scale: 1.0, color: '#cbd5e1', weight: 58 },
  { id: 'rare', label: 'Rare', scale: 1.22, color: '#60a5fa', weight: 28 },
  { id: 'epic', label: 'Epic', scale: 1.45, color: '#c084fc', weight: 11 },
  { id: 'heroic', label: 'Heroic', scale: 1.68, color: '#fbbf24', weight: 3 },
];

export function rollRarity(rarityBonus = 0, minTierIndex = 0) {
  const weights = RARITIES.map((r, idx) => {
    if (idx < minTierIndex) return 0;
    return idx === 0 ? Math.max(20, r.weight - rarityBonus * 22) : r.weight + rarityBonus * (idx * 7);
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < RARITIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return RARITIES[i];
  }
  return RARITIES[Math.max(0, minTierIndex)];
}

export function createDefaultModifiers() {
  return {
    attackDmgMult: 1.0,
    specialDmgMult: 1.0,
    castDmgMult: 1.0,
    bossDmgMult: 1.0,
    chargeDmgMult: 1.0,
    chargeSpeedMult: 1.0,
    bonusProjectiles: 0,
    attackSpeedMult: 1.0,
    moveSpeedMult: 1.0,
    dashCdMult: 1.0,
    castCdMult: 1.0,
    critChance: 0.0,
    critMult: 1.68,
    damageReduction: 0.0,
    incomingDmgMult: 1.0,
    knockbackMult: 1.0,
    armorShred: 0.0,
    chainLightningDmg: 0,
    burnDps: 0,
    chillDuration: 0,
    dashNovaDmg: 0,
    dashNovaColor: '#7cd8ff',
    dashStrikeBonus: 0,
    roomHeal: 0,
    roomShield: 0,
    killHeal: 0,
    thornsDmg: 0,
    bonusMaxHp: 0,
    bonusDefiances: 0,
    weaponMoveset: null,
  };
}

// Recompute full run modifiers cleanly from baseMods (Mirror/Hobbits/Shop) + ownedSkills!
// Ensures replacing an exclusive skill cleanly strips the old effect and enforces balanced caps.
export function recomputeRunModifiers(state) {
  const base = state.baseMods || createDefaultModifiers();
  const m = { ...base };
  const owned = state.ownedSkills || {};

  for (const entry of Object.values(owned)) {
    if (entry && entry.def && typeof entry.def.apply === 'function') {
      entry.def.apply(m, entry.scale || 1.0, entry.rank || 1);
    }
  }

  // Balanced soft caps so late-game builds stay exciting & tactical rather than trivially broken
  m.attackSpeedMult = Math.min(1.78, m.attackSpeedMult);
  m.moveSpeedMult = Math.min(1.55, m.moveSpeedMult);
  m.critChance = Math.min(0.52, m.critChance);
  m.critMult = Math.min(2.8, m.critMult);
  m.damageReduction = Math.min(0.48, m.damageReduction);
  m.dashCdMult = Math.max(0.56, m.dashCdMult);
  m.castCdMult = Math.max(0.52, m.castCdMult);
  m.bonusProjectiles = Math.min(2, m.bonusProjectiles);

  // Sync Max HP delta cleanly
  if (state.player) {
    const baseMaxHp = state.baseMaxHp || state.player.maxHp;
    const prevMaxHp = state.player.maxHp;
    const nextMaxHp = baseMaxHp + (m.bonusMaxHp || 0);
    if (nextMaxHp !== prevMaxHp) {
      const diff = nextMaxHp - prevMaxHp;
      state.player.maxHp = nextMaxHp;
      if (diff > 0) state.player.hp = Math.min(nextMaxHp, state.player.hp + diff);
      else state.player.hp = Math.min(nextMaxHp, state.player.hp);
    }
    const prevBonusDef = state.appliedBonusDefiances || 0;
    if ((m.bonusDefiances || 0) > prevBonusDef) {
      state.player.deathDefiances += m.bonusDefiances - prevBonusDef;
      state.appliedBonusDefiances = m.bonusDefiances;
    }
  }

  state.mods = m;
  return m;
}

// Acquire, upgrade, or replace an exclusive skill cleanly!
export function applyBoonChoice(state, choice) {
  if (!state.ownedSkills) state.ownedSkills = {};
  if (!state.boonsCollected) state.boonsCollected = [];

  let replacedName = null;

  // Handle Mutual Exclusivity replacement cleanly
  if (choice.exclusiveGroup) {
    for (const [existingId, entry] of Object.entries(state.ownedSkills)) {
      if (existingId !== choice.id && entry.def.exclusiveGroup === choice.exclusiveGroup) {
        replacedName = entry.def.name;
        delete state.ownedSkills[existingId];
        state.boonsCollected = state.boonsCollected.filter((b) => b.id !== existingId);
      }
    }
  }

  const existing = state.ownedSkills[choice.id];
  if (existing) {
    existing.rank = Math.min(choice.maxRank || 3, existing.rank + 1);
    existing.scale = Math.max(existing.scale, choice.rarity.scale);
    existing.rarity = choice.rarity;
    const pill = state.boonsCollected.find((b) => b.id === choice.id);
    if (pill) {
      pill.name = `${choice.name} (Lv.${existing.rank})`;
      pill.color = choice.rarity.color;
    }
  } else {
    state.ownedSkills[choice.id] = {
      id: choice.id,
      def: choice,
      rank: 1,
      scale: choice.rarity.scale,
      rarity: choice.rarity,
    };
    state.boonsCollected.push({
      id: choice.id,
      name: choice.maxRank === 1 ? `⚒ ${choice.name}` : `${choice.name} (Lv.1)`,
      color: choice.rarity.color,
    });
  }

  // Instant modest heal bonus if picking Vitality boon
  if (choice.id === 'ent_vitality' || choice.id === 'elrond_heal' || choice.id === 'hero_aragorn_king') {
    if (state.player) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 16);
    }
  }

  recomputeRunModifiers(state);
  return { replacedName, newRank: state.ownedSkills[choice.id].rank };
}

function getAllSkillsInExclusiveGroup(groupId, weaponGroup) {
  const results = [];
  if (groupId === 'weapon_moveset') {
    return (WEAPON_MOVESETS[weaponGroup] || WEAPON_MOVESETS.swords).map((s) => s.name);
  }
  for (const giver of Object.values(BOON_GIVERS)) {
    for (const b of giver.boons) {
      if (b.exclusiveGroup === groupId) results.push(b.name);
    }
  }
  return results;
}

function decorateChoice(boon, rarity, giver, ownedSkills, weaponGroup) {
  const existing = ownedSkills[boon.id];
  const currentRank = existing ? existing.rank : 0;
  const isUpgrade = currentRank > 0 && currentRank < (boon.maxRank || 3);

  // Check if player already owns a DIFFERENT skill in the same exclusiveGroup
  let conflictWith = null;
  if (boon.exclusiveGroup && !existing) {
    for (const entry of Object.values(ownedSkills)) {
      if (entry.def.exclusiveGroup === boon.exclusiveGroup && entry.id !== boon.id) {
        conflictWith = entry.def.name;
        break;
      }
    }
  }

  // Check if player owns another skill in the same family (e.g. Attack Speed / Strike Power)
  let sameFamilyOwned = null;
  if (!isUpgrade && !conflictWith && boon.family) {
    for (const entry of Object.values(ownedSkills)) {
      if (entry.def.family === boon.family && entry.id !== boon.id) {
        sameFamilyOwned = `${entry.def.name} (Lv.${entry.rank})`;
        break;
      }
    }
  }

  // List incompatible peers so the player can decide upfront before locking an exclusive group
  let incompatibleList = [];
  if (boon.exclusiveGroup) {
    incompatibleList = getAllSkillsInExclusiveGroup(boon.exclusiveGroup, weaponGroup).filter((n) => n !== boon.name);
  }

  return {
    ...boon,
    giverId: giver.id,
    giverName: giver.name,
    giverColor: giver.color,
    rarity,
    currentRank,
    nextRank: Math.min(boon.maxRank || 3, currentRank + 1),
    isUpgrade,
    conflictWith,
    sameFamilyOwned,
    exclusiveMeta: boon.exclusiveGroup ? EXCLUSIVE_GROUPS[boon.exclusiveGroup] : null,
    incompatibleList,
    familyLabel: SKILL_FAMILIES[boon.family] || boon.slot,
  };
}

function pickFromPool(pool, excludeIds, preferOwnedIds = new Set()) {
  const valid = (pool || []).filter(Boolean);
  const eligible = valid.filter((b) => !excludeIds.has(b.id));
  if (eligible.length === 0) return valid[0] || null;

  // Give a 42% nudge toward upgrading an already-owned skill so progression feels cohesive & visible!
  const upgradable = eligible.filter((b) => preferOwnedIds.has(b.id));
  if (upgradable.length > 0 && Math.random() < 0.42) {
    return upgradable[Math.floor(Math.random() * upgradable.length)];
  }
  return eligible[Math.floor(Math.random() * eligible.length)];
}

const FALLBACK_BLESSINGS = [
  {
    id: 'fallback_valar_might',
    name: 'Light of Valinor',
    slot: 'Valar Blessing',
    family: 'attack_power',
    maxRank: 9,
    desc: 'Gain +9% Attack, Special & Boss Damage and restore +18 HP.',
    apply: (m, scale, rank) => {
      m.attackDmgMult += 0.09 * rank * scale;
      m.specialDmgMult += 0.09 * rank * scale;
      m.bossDmgMult += 0.09 * rank * scale;
    },
  },
  {
    id: 'fallback_valar_grace',
    name: 'Grace of the Eldar',
    slot: 'Valar Blessing',
    family: 'vitality',
    maxRank: 9,
    desc: 'Gain +18 Max HP, +14 Chamber Shield, and restore +20 HP.',
    apply: (m, scale, rank) => {
      m.bonusMaxHp += Math.round(18 * rank * scale);
      m.roomShield += Math.round(14 * rank * scale);
    },
  },
  {
    id: 'fallback_valar_swift',
    name: 'Wind of the West',
    slot: 'Valar Blessing',
    family: 'attack_speed',
    maxRank: 9,
    desc: 'Gain +8% Attack Speed, +6% Move Speed, and +6% Crit Chance.',
    apply: (m, scale, rank) => {
      m.attackSpeedMult += 0.08 * rank * scale;
      m.moveSpeedMult += 0.06 * rank * scale;
      m.critChance += 0.06 * rank * scale;
    },
  },
];

// Tailored 3-choice reward picker with Upgrades, Exclusivity Warnings & Noldor Weapon Movesets!
export function generateBoonChoices(giverId, rarityBonus = 0, player = null, ownedSkills = {}, options = {}) {
  const giverIds = Object.keys(BOON_GIVERS);
  const chosenGiver = BOON_GIVERS[giverId] || BOON_GIVERS[giverIds[Math.floor(Math.random() * giverIds.length)]];

  const heroId = player && player.character ? player.character.id : 'aragorn';
  const weaponGroup = player && player.weapon && player.weapon.group ? player.weapon.group : 'swords';

  const heroPool = (HERO_BOONS[heroId] || HERO_BOONS.aragorn).filter((b) => {
    const own = ownedSkills[b.id];
    return !own || own.rank < (b.maxRank || 3);
  });
  const weaponPool = (WEAPON_GROUP_BOONS[weaponGroup] || WEAPON_GROUP_BOONS.swords).filter((b) => {
    const own = ownedSkills[b.id];
    return !own || own.rank < (b.maxRank || 3);
  });
  const movesetPool = (WEAPON_MOVESETS[weaponGroup] || WEAPON_MOVESETS.swords).filter((b) => !ownedSkills[b.id]);
  const valarPool = chosenGiver.boons.filter((b) => {
    const own = ownedSkills[b.id];
    return !own || own.rank < (b.maxRank || 3);
  });

  const preferOwned = new Set(Object.keys(ownedSkills));
  const usedIds = new Set();
  const minRarityIdx = options.isMiniBossReward || options.isBossReward ? 1 : 0; // Mini-Bosses & Bosses guarantee Rare+ rewards!
  const effectiveRarityBonus = rarityBonus + (options.isMiniBossReward || options.isBossReward ? 0.55 : 0);

  const rawChoices = [];
  const pushPick = (pool, badgeColor, fallbackPool) => {
    let pick = pickFromPool(pool, usedIds, preferOwned);
    if (!pick || usedIds.has(pick.id)) {
      pick = pickFromPool(fallbackPool || FALLBACK_BLESSINGS, usedIds, preferOwned);
    }
    if (!pick || usedIds.has(pick.id)) {
      pick = pickFromPool(FALLBACK_BLESSINGS, usedIds);
    }
    if (pick) {
      usedIds.add(pick.id);
      rawChoices.push({ ...pick, badgeColor });
    }
  };

  if ((options.isMiniBossReward || options.isBossReward) && movesetPool.length > 0) {
    // Mini-Boss / Boss Reward: Guaranteed Noldor Forge Weapon Moveset + Heroic Skill!
    pushPick(movesetPool, '#f59e0b', weaponPool);
    if (options.isMiniBossReward && movesetPool.length > 1) {
      pushPick(movesetPool, '#f59e0b', weaponPool);
    } else {
      pushPick(valarPool.length ? valarPool : FALLBACK_BLESSINGS, chosenGiver.color, FALLBACK_BLESSINGS);
    }
    pushPick(heroPool.length ? heroPool : weaponPool, '#fde047', FALLBACK_BLESSINGS);
  } else {
    pushPick(heroPool.length ? heroPool : FALLBACK_BLESSINGS, '#fde047', FALLBACK_BLESSINGS);
    const offerMoveset = movesetPool.length > 0 && Math.random() < 0.38;
    if (offerMoveset) {
      pushPick(movesetPool, '#f59e0b', weaponPool);
    } else {
      pushPick(weaponPool.length ? weaponPool : FALLBACK_BLESSINGS, '#86efac', FALLBACK_BLESSINGS);
    }
    pushPick(valarPool.length ? valarPool : FALLBACK_BLESSINGS, chosenGiver.color, FALLBACK_BLESSINGS);
  }

  return {
    giver: chosenGiver,
    isMiniBossReward: Boolean(options.isMiniBossReward),
    isBossReward: Boolean(options.isBossReward),
    choices: rawChoices.map((boon) => {
      const rarity =
        boon.exclusiveGroup === 'weapon_moveset'
          ? RARITIES[options.isMiniBossReward || options.isBossReward ? 3 : 2]
          : rollRarity(effectiveRarityBonus, minRarityIdx);
      return decorateChoice(boon, rarity, chosenGiver, ownedSkills, weaponGroup);
    }),
  };
}
