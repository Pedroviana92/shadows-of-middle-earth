// Character-specific Mirror of Galadriel permanent upgrades (8 impactful skills per hero = 56 total!)
// Designed so every rank feels genuinely transformative across runs while scaling Mithril costs steadily.

export const CHARACTER_MIRROR_SKILLS = {
  aragorn: [
    {
      id: 'athelas_lore',
      name: 'Athelas Healing Lore',
      desc: '+18 Starting Max HP & +6 HP healed per cleared chamber per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 24,
      apply: (rank, ctx) => {
        ctx.bonusHp += rank * 18;
        ctx.mods.roomHeal += rank * 6;
      },
    },
    {
      id: 'rangers_stride',
      name: "Ranger's Stride",
      desc: '+7% Move Speed, -8% Dash Cooldown & +25% Dash-Strike bonus damage per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.mods.moveSpeedMult += rank * 0.07;
        ctx.mods.dashCdMult *= Math.pow(0.92, rank);
        ctx.mods.dashStrikeBonus += rank * 0.25;
      },
    },
    {
      id: 'line_of_elendil',
      name: 'Line of Elendil',
      desc: '+12% Attack & Special Damage and +8% Boss Damage per rank.',
      maxRank: 4,
      baseCost: 30,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.attackDmgMult += rank * 0.12;
        ctx.mods.specialDmgMult += rank * 0.12;
        ctx.mods.bossDmgMult += rank * 0.08;
      },
    },
    {
      id: 'anduril_charge',
      name: 'Flame of the West',
      desc: '+20% Charge Speed & +22% Charged Strike Damage per rank.',
      maxRank: 3,
      baseCost: 30,
      costStep: 32,
      apply: (rank, ctx) => {
        ctx.mods.chargeSpeedMult += rank * 0.2;
        ctx.mods.chargeDmgMult += rank * 0.22;
      },
    },
    {
      id: 'dunedain_ward',
      name: 'Dúnedain Battle-Ward',
      desc: '+14 Regenerating Chamber Shield & +4% Damage Reduction per rank.',
      maxRank: 3,
      baseCost: 28,
      costStep: 30,
      apply: (rank, ctx) => {
        ctx.mods.roomShield += rank * 14;
        ctx.mods.damageReduction = Math.min(0.45, ctx.mods.damageReduction + rank * 0.04);
      },
    },
    {
      id: 'striders_precision',
      name: "Strider's Precision",
      desc: '+5% Critical Chance, +18% Crit Damage & +8% Attack Speed per rank.',
      maxRank: 3,
      baseCost: 32,
      costStep: 34,
      apply: (rank, ctx) => {
        ctx.mods.critChance += rank * 0.05;
        ctx.mods.critMult += rank * 0.18;
        ctx.mods.attackSpeedMult += rank * 0.08;
      },
    },
    {
      id: 'heir_fortune',
      name: 'Blessing of Arwen',
      desc: '+35 Starting Silver Pennies & +35% Higher Boon Rarity per rank.',
      maxRank: 3,
      baseCost: 24,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.startGold += rank * 35;
        ctx.rarityBonus += rank * 0.35;
      },
    },
    {
      id: 'kings_resolve',
      name: "King's Resolve",
      desc: '+1 Death Defiance (revive with 40% HP) & +18 Max HP per rank.',
      maxRank: 2,
      baseCost: 75,
      costStep: 85,
      apply: (rank, ctx) => {
        ctx.deathDefiances += rank;
        ctx.bonusHp += rank * 18;
      },
    },
  ],
  legolas: [
    {
      id: 'elven_sight',
      name: 'Keen Elven Sight',
      desc: '+6% Critical Chance & +22% Critical Damage per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.mods.critChance += rank * 0.06;
        ctx.mods.critMult += rank * 0.22;
      },
    },
    {
      id: 'woodland_wind',
      name: 'Wind of the Woodland',
      desc: '+10% Attack Speed & +7% Move Speed per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.mods.attackSpeedMult += rank * 0.1;
        ctx.mods.moveSpeedMult += rank * 0.07;
      },
    },
    {
      id: 'galadhrim_grace',
      name: 'Grace of the Galadhrim',
      desc: '-10% Dash & Cast Cooldown and +14 Max HP per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 24,
      apply: (rank, ctx) => {
        ctx.mods.dashCdMult *= Math.pow(0.9, rank);
        ctx.mods.castCdMult *= Math.pow(0.9, rank);
        ctx.bonusHp += rank * 14;
      },
    },
    {
      id: 'mirkwood_draw',
      name: 'Swift Mirkwood Draw',
      desc: '+24% Charge Speed & +22% Charged Strike Damage per rank.',
      maxRank: 3,
      baseCost: 28,
      costStep: 30,
      apply: (rank, ctx) => {
        ctx.mods.chargeSpeedMult += rank * 0.24;
        ctx.mods.chargeDmgMult += rank * 0.22;
      },
    },
    {
      id: 'star_arrows',
      name: 'Arrows of the Stars',
      desc: '+12% Attack Damage & +18% Armor Shred per rank (and +1 Projectile at Rank 3!).',
      maxRank: 3,
      baseCost: 34,
      costStep: 38,
      apply: (rank, ctx) => {
        ctx.mods.attackDmgMult += rank * 0.12;
        ctx.mods.armorShred += rank * 0.18;
        if (rank >= 3) ctx.mods.bonusProjectiles += 1;
      },
    },
    {
      id: 'silvan_vanguard',
      name: 'Silvan Mist Cloak',
      desc: '+14 Regenerating Chamber Shield & +5 HP healed per chamber per rank.',
      maxRank: 3,
      baseCost: 26,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.roomShield += rank * 14;
        ctx.mods.roomHeal += rank * 5;
      },
    },
    {
      id: 'thranduil_treasury',
      name: "Thranduil's Favor",
      desc: '+35 Starting Silver Pennies & +35% Higher Boon Rarity per rank.',
      maxRank: 3,
      baseCost: 24,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.startGold += rank * 35;
        ctx.rarityBonus += rank * 0.35;
      },
    },
    {
      id: 'lethal_volley',
      name: 'Lethal Volley',
      desc: '+15% Special & Cast Damage and +1 Death Defiance per rank.',
      maxRank: 2,
      baseCost: 75,
      costStep: 85,
      apply: (rank, ctx) => {
        ctx.mods.specialDmgMult += rank * 0.15;
        ctx.mods.castDmgMult += rank * 0.15;
        ctx.deathDefiances += rank;
      },
    },
  ],
  gimli: [
    {
      id: 'stone_heart',
      name: 'Stone-Heart of Erebor',
      desc: '+24 Starting Max HP & +5% Damage Reduction per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 24,
      apply: (rank, ctx) => {
        ctx.bonusHp += rank * 24;
        ctx.mods.damageReduction = Math.min(0.48, ctx.mods.damageReduction + rank * 0.05);
      },
    },
    {
      id: 'mithril_mail',
      name: 'Dwarven Mithril Mail',
      desc: '+16 Regenerating Chamber Shield & +30 Starting Gold per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.mods.roomShield += rank * 16;
        ctx.startGold += rank * 30;
      },
    },
    {
      id: 'mountain_breaker',
      name: 'Mountain Breaker',
      desc: '+13% Attack & Special Damage and +26% Armor Shred per rank.',
      maxRank: 4,
      baseCost: 30,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.attackDmgMult += rank * 0.13;
        ctx.mods.specialDmgMult += rank * 0.13;
        ctx.mods.armorShred += rank * 0.26;
      },
    },
    {
      id: 'durins_anvil',
      name: "Durin's Anvil Strike",
      desc: '+22% Charge Speed, +24% Charged Strike Damage & +18% Knockback per rank.',
      maxRank: 3,
      baseCost: 30,
      costStep: 32,
      apply: (rank, ctx) => {
        ctx.mods.chargeSpeedMult += rank * 0.22;
        ctx.mods.chargeDmgMult += rank * 0.24;
        ctx.mods.knockbackMult += rank * 0.18;
      },
    },
    {
      id: 'khazad_rush',
      name: 'Dwarven Sprint',
      desc: '+8% Move Speed, -10% Dash Cooldown & +18 Seismic Dash Nova damage per rank.',
      maxRank: 3,
      baseCost: 28,
      costStep: 30,
      apply: (rank, ctx) => {
        ctx.mods.moveSpeedMult += rank * 0.08;
        ctx.mods.dashCdMult *= Math.pow(0.9, rank);
        ctx.mods.dashNovaDmg += rank * 18;
        ctx.mods.dashNovaColor = '#fb923c';
      },
    },
    {
      id: 'ale_and_valor',
      name: 'Feast of Glittering Caves',
      desc: '+3 HP healed per enemy slain & +7 HP healed per cleared chamber per rank.',
      maxRank: 3,
      baseCost: 28,
      costStep: 30,
      apply: (rank, ctx) => {
        ctx.mods.killHeal += rank * 3;
        ctx.mods.roomHeal += rank * 7;
      },
    },
    {
      id: 'gloin_hoard',
      name: "Glóin's Gold-Hoard",
      desc: '+40 Starting Silver Pennies & +35% Higher Boon Rarity per rank.',
      maxRank: 3,
      baseCost: 24,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.startGold += rank * 40;
        ctx.rarityBonus += rank * 0.35;
      },
    },
    {
      id: 'unbreakable_khazad',
      name: 'Unbreakable Khazâd',
      desc: '+1 Death Defiance & +24 Thorns retaliation damage per rank.',
      maxRank: 2,
      baseCost: 75,
      costStep: 85,
      apply: (rank, ctx) => {
        ctx.deathDefiances += rank;
        ctx.mods.thornsDmg += rank * 24;
      },
    },
  ],
  gandalf: [
    {
      id: 'keeper_of_narya',
      name: 'Keeper of Narya',
      desc: 'Attacks ignite foes for +10 Burn DPS & +11% Attack Damage per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.mods.burnDps += rank * 10;
        ctx.mods.attackDmgMult += rank * 0.11;
      },
    },
    {
      id: 'secret_fire',
      name: 'Secret Fire Mastery',
      desc: '+15% Special & Cast Damage per rank.',
      maxRank: 4,
      baseCost: 28,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.specialDmgMult += rank * 0.15;
        ctx.mods.castDmgMult += rank * 0.15;
      },
    },
    {
      id: 'istari_wisdom',
      name: 'Wisdom of the Istari',
      desc: '-11% Cast Cooldown & +40% Higher Boon Rarity chance per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 24,
      apply: (rank, ctx) => {
        ctx.mods.castCdMult *= Math.pow(0.89, rank);
        ctx.rarityBonus += rank * 0.4;
      },
    },
    {
      id: 'flame_of_udun_ward',
      name: 'Barrier of the Maiar',
      desc: '+16 Regenerating Chamber Shield & +16 Starting Max HP per rank.',
      maxRank: 3,
      baseCost: 26,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.roomShield += rank * 16;
        ctx.bonusHp += rank * 16;
      },
    },
    {
      id: 'lightning_of_anor',
      name: 'Lightning of Anor',
      desc: 'Strikes arc +16 Chain Lightning damage & +20% Charged Strike Damage per rank.',
      maxRank: 3,
      baseCost: 34,
      costStep: 36,
      apply: (rank, ctx) => {
        ctx.mods.chainLightningDmg += rank * 16;
        ctx.mods.chargeDmgMult += rank * 0.2;
      },
    },
    {
      id: 'shadowfax_haste',
      name: 'Haste of Shadowfax',
      desc: '+8% Move Speed & -10% Dash Cooldown per rank.',
      maxRank: 3,
      baseCost: 26,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.moveSpeedMult += rank * 0.08;
        ctx.mods.dashCdMult *= Math.pow(0.9, rank);
      },
    },
    {
      id: 'fireworks_pouch',
      name: 'Shire Coin & Wonder',
      desc: '+35 Starting Silver Pennies & +10% Boss Damage per rank.',
      maxRank: 3,
      baseCost: 26,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.startGold += rank * 35;
        ctx.mods.bossDmgMult += rank * 0.1;
      },
    },
    {
      id: 'return_of_white',
      name: 'Return of the White',
      desc: '+1 Death Defiance & +22 Starting Max HP per rank.',
      maxRank: 2,
      baseCost: 75,
      costStep: 85,
      apply: (rank, ctx) => {
        ctx.deathDefiances += rank;
        ctx.bonusHp += rank * 22;
      },
    },
  ],
  galadriel: [
    {
      id: 'mirrors_foresight',
      name: "Mirror's Foresight",
      desc: '+40 Starting Silver Pennies & +45% Higher Boon Rarity per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 24,
      apply: (rank, ctx) => {
        ctx.startGold += rank * 40;
        ctx.rarityBonus += rank * 0.45;
      },
    },
    {
      id: 'nenya_frostlight',
      name: "Nenya's Frostlight",
      desc: 'Attacks Chill foes (+0.9s) & deal +12% Attack/Cast Damage per rank.',
      maxRank: 4,
      baseCost: 28,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.chillDuration = Math.max(ctx.mods.chillDuration, rank * 0.9);
        ctx.mods.attackDmgMult += rank * 0.12;
        ctx.mods.castDmgMult += rank * 0.12;
      },
    },
    {
      id: 'star_radiance',
      name: 'Star-Glass Radiance',
      desc: 'Dashing unleashes a +24 Starlight Nova & reduces Dash Cooldown by 9% per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.mods.dashNovaDmg += rank * 24;
        ctx.mods.dashNovaColor = '#a6f0ff';
        ctx.mods.dashCdMult *= Math.pow(0.91, rank);
      },
    },
    {
      id: 'earendil_focus',
      name: "Eärendil's Focus",
      desc: '+22% Charge Speed & +24% Charged Strike Damage per rank.',
      maxRank: 3,
      baseCost: 30,
      costStep: 32,
      apply: (rank, ctx) => {
        ctx.mods.chargeSpeedMult += rank * 0.22;
        ctx.mods.chargeDmgMult += rank * 0.24;
      },
    },
    {
      id: 'lorien_aegis',
      name: 'Aegis of Lothlórien',
      desc: '+18 Regenerating Chamber Shield & +4% Damage Reduction per rank.',
      maxRank: 3,
      baseCost: 26,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.roomShield += rank * 18;
        ctx.mods.damageReduction = Math.min(0.45, ctx.mods.damageReduction + rank * 0.04);
      },
    },
    {
      id: 'valinor_spark',
      name: 'Spark of Valinor',
      desc: '+5% Critical Chance, +18% Crit Damage & +10% Special Damage per rank.',
      maxRank: 3,
      baseCost: 30,
      costStep: 32,
      apply: (rank, ctx) => {
        ctx.mods.critChance += rank * 0.05;
        ctx.mods.critMult += rank * 0.18;
        ctx.mods.specialDmgMult += rank * 0.1;
      },
    },
    {
      id: 'golden_wood_grace',
      name: 'Grace of the Golden Wood',
      desc: '+7% Move Speed & -10% Cast Cooldown per rank.',
      maxRank: 3,
      baseCost: 24,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.mods.moveSpeedMult += rank * 0.07;
        ctx.mods.castCdMult *= Math.pow(0.9, rank);
      },
    },
    {
      id: 'undying_light',
      name: 'Undying Light',
      desc: '+16 Max HP, +8 HP healed per chamber & +1 Death Defiance per rank.',
      maxRank: 2,
      baseCost: 75,
      costStep: 85,
      apply: (rank, ctx) => {
        ctx.bonusHp += rank * 16;
        ctx.mods.roomHeal += rank * 8;
        ctx.deathDefiances += rank;
      },
    },
  ],
  boromir: [
    {
      id: 'shield_osgiliath',
      name: 'Shield of Osgiliath',
      desc: '+22 Max HP & +5% Damage Reduction per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 24,
      apply: (rank, ctx) => {
        ctx.bonusHp += rank * 22;
        ctx.mods.damageReduction = Math.min(0.48, ctx.mods.damageReduction + rank * 0.05);
      },
    },
    {
      id: 'vanguard_bastion',
      name: 'Vanguard Bastion',
      desc: '+18 Chamber Shield & +22 Thorns retaliation per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.mods.roomShield += rank * 18;
        ctx.mods.thornsDmg += rank * 22;
      },
    },
    {
      id: 'white_tower_valor',
      name: 'Valor of the White Tower',
      desc: '+13% Attack & Special Damage and +18% Knockback per rank.',
      maxRank: 4,
      baseCost: 30,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.attackDmgMult += rank * 0.13;
        ctx.mods.specialDmgMult += rank * 0.13;
        ctx.mods.knockbackMult += rank * 0.18;
      },
    },
    {
      id: 'horn_of_gondor_charge',
      name: 'Horn of Gondor',
      desc: '+20% Charge Speed, +24% Charged Strike Damage & +20% Armor Shred per rank.',
      maxRank: 3,
      baseCost: 30,
      costStep: 32,
      apply: (rank, ctx) => {
        ctx.mods.chargeSpeedMult += rank * 0.2;
        ctx.mods.chargeDmgMult += rank * 0.24;
        ctx.mods.armorShred += rank * 0.2;
      },
    },
    {
      id: 'captain_charge',
      name: "Captain's Blitz",
      desc: '+7% Move Speed, -9% Dash Cooldown & +22% Dash-Strike Damage per rank.',
      maxRank: 3,
      baseCost: 26,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.moveSpeedMult += rank * 0.07;
        ctx.mods.dashCdMult *= Math.pow(0.91, rank);
        ctx.mods.dashStrikeBonus += rank * 0.22;
      },
    },
    {
      id: 'stewards_resolve',
      name: "Steward's Recovery",
      desc: '+3 HP healed per enemy slain & +7 HP healed per chamber per rank.',
      maxRank: 3,
      baseCost: 28,
      costStep: 30,
      apply: (rank, ctx) => {
        ctx.mods.killHeal += rank * 3;
        ctx.mods.roomHeal += rank * 7;
      },
    },
    {
      id: 'minas_tirith_supply',
      name: 'Gondor War-Chest',
      desc: '+35 Starting Silver Pennies & +35% Higher Boon Rarity per rank.',
      maxRank: 3,
      baseCost: 24,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.startGold += rank * 35;
        ctx.rarityBonus += rank * 0.35;
      },
    },
    {
      id: 'last_stand',
      name: 'Last Stand of Gondor',
      desc: '+1 Death Defiance & +14% Boss Damage per rank.',
      maxRank: 2,
      baseCost: 75,
      costStep: 85,
      apply: (rank, ctx) => {
        ctx.deathDefiances += rank;
        ctx.mods.bossDmgMult += rank * 0.14;
      },
    },
  ],
  isildur: [
    {
      id: 'heirs_ambition',
      name: "Heir's Ambition",
      desc: '+6.5% Critical Chance & +24% Critical Damage per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.mods.critChance += rank * 0.065;
        ctx.mods.critMult += rank * 0.24;
      },
    },
    {
      id: 'bane_of_shadow',
      name: 'Bane of the Shadow',
      desc: '+14% Boss Damage & +10% Attack Speed per rank.',
      maxRank: 4,
      baseCost: 28,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.mods.bossDmgMult += rank * 0.14;
        ctx.mods.attackSpeedMult += rank * 0.1;
      },
    },
    {
      id: 'dunharrow_pact',
      name: 'Dunharrow Pact',
      desc: '+4 HP healed per enemy slain & +7% Move Speed per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 24,
      apply: (rank, ctx) => {
        ctx.mods.killHeal += rank * 4;
        ctx.mods.moveSpeedMult += rank * 0.07;
      },
    },
    {
      id: 'narsil_sunder',
      name: 'Sunderer of Mordor',
      desc: '+22% Charge Speed, +24% Charged Strike Damage & +12% Attack Damage per rank.',
      maxRank: 3,
      baseCost: 30,
      costStep: 32,
      apply: (rank, ctx) => {
        ctx.mods.chargeSpeedMult += rank * 0.22;
        ctx.mods.chargeDmgMult += rank * 0.24;
        ctx.mods.attackDmgMult += rank * 0.12;
      },
    },
    {
      id: 'oathbreaker_dash',
      name: 'Phantom Stride',
      desc: '-10% Dash Cooldown & +22 Spectral Dash Nova damage per rank.',
      maxRank: 3,
      baseCost: 28,
      costStep: 30,
      apply: (rank, ctx) => {
        ctx.mods.dashCdMult *= Math.pow(0.9, rank);
        ctx.mods.dashNovaDmg += rank * 22;
        ctx.mods.dashNovaColor = '#62f2b0';
      },
    },
    {
      id: 'numenor_plate',
      name: 'Númenórean Plate',
      desc: '+18 Max HP & +14 Regenerating Chamber Shield per rank.',
      maxRank: 3,
      baseCost: 26,
      costStep: 28,
      apply: (rank, ctx) => {
        ctx.bonusHp += rank * 18;
        ctx.mods.roomShield += rank * 14;
      },
    },
    {
      id: 'white_tree_boon',
      name: 'Sapling of the White Tree',
      desc: '+35 Starting Silver Pennies & +40% Higher Boon Rarity per rank.',
      maxRank: 3,
      baseCost: 24,
      costStep: 26,
      apply: (rank, ctx) => {
        ctx.startGold += rank * 35;
        ctx.rarityBonus += rank * 0.4;
      },
    },
    {
      id: 'sovereign_defiance',
      name: "Sovereign's Defiance",
      desc: '+1 Death Defiance & +16% Special Damage per rank.',
      maxRank: 2,
      baseCost: 75,
      costStep: 85,
      apply: (rank, ctx) => {
        ctx.deathDefiances += rank;
        ctx.mods.specialDmgMult += rank * 0.16;
      },
    },
  ],
};

export function getHeroMirrorSkills(heroId) {
  return CHARACTER_MIRROR_SKILLS[heroId] || CHARACTER_MIRROR_SKILLS.aragorn;
}
