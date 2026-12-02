// Character-specific Mirror of Galadriel permanent upgrades (4 unique skills per hero = 28 total!)
// Balanced for tense, skill-driven Hades-style runs!

export const CHARACTER_MIRROR_SKILLS = {
  aragorn: [
    {
      id: 'athelas_lore',
      name: 'Athelas Healing Lore',
      desc: '+9 Starting Max HP & +3 HP healed per cleared chamber per rank.',
      maxRank: 4,
      baseCost: 22,
      costStep: 18,
      apply: (rank, ctx) => {
        ctx.bonusHp += rank * 9;
        ctx.mods.roomHeal += rank * 3;
      },
    },
    {
      id: 'rangers_stride',
      name: "Ranger's Stride",
      desc: '+5% Move Speed & +12% Dash-Strike bonus damage per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 20,
      apply: (rank, ctx) => {
        ctx.mods.moveSpeedMult += rank * 0.05;
        ctx.mods.dashStrikeBonus += rank * 0.12;
      },
    },
    {
      id: 'line_of_elendil',
      name: 'Line of Elendil',
      desc: '+7% Attack & Special Damage and +4% Boss Damage per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 22,
      apply: (rank, ctx) => {
        ctx.mods.attackDmgMult += rank * 0.07;
        ctx.mods.specialDmgMult += rank * 0.07;
        ctx.mods.bossDmgMult += rank * 0.04;
      },
    },
    {
      id: 'kings_resolve',
      name: "King's Resolve",
      desc: '+1 Death Defiance (revive with 40% HP) & +10 Max HP.',
      maxRank: 1,
      baseCost: 60,
      costStep: 60,
      apply: (rank, ctx) => {
        ctx.deathDefiances += rank;
        ctx.bonusHp += rank * 10;
      },
    },
  ],
  legolas: [
    {
      id: 'elven_sight',
      name: 'Keen Elven Sight',
      desc: '+3.5% Critical Chance & +12% Critical Damage per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 20,
      apply: (rank, ctx) => {
        ctx.mods.critChance += rank * 0.035;
        ctx.mods.critMult += rank * 0.12;
      },
    },
    {
      id: 'woodland_wind',
      name: 'Wind of the Woodland',
      desc: '+6% Attack Speed & +4% Move Speed per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 20,
      apply: (rank, ctx) => {
        ctx.mods.attackSpeedMult += rank * 0.06;
        ctx.mods.moveSpeedMult += rank * 0.04;
      },
    },
    {
      id: 'galadhrim_grace',
      name: 'Grace of the Galadhrim',
      desc: '-6% Dash & Cast Cooldown and +7 Max HP per rank.',
      maxRank: 4,
      baseCost: 22,
      costStep: 18,
      apply: (rank, ctx) => {
        ctx.mods.dashCdMult *= Math.pow(0.94, rank);
        ctx.mods.castCdMult *= Math.pow(0.94, rank);
        ctx.bonusHp += rank * 7;
      },
    },
    {
      id: 'lethal_volley',
      name: 'Lethal Volley',
      desc: '+9% Special & Cast Damage per rank, +1 Death Defiance at Rank 2.',
      maxRank: 2,
      baseCost: 35,
      costStep: 45,
      apply: (rank, ctx) => {
        ctx.mods.specialDmgMult += rank * 0.09;
        ctx.mods.castDmgMult += rank * 0.09;
        if (rank >= 2) ctx.deathDefiances += 1;
      },
    },
  ],
  gimli: [
    {
      id: 'stone_heart',
      name: 'Stone-Heart of Erebor',
      desc: '+14 Starting Max HP & +3% Damage Reduction per rank.',
      maxRank: 4,
      baseCost: 22,
      costStep: 18,
      apply: (rank, ctx) => {
        ctx.bonusHp += rank * 14;
        ctx.mods.damageReduction = Math.min(0.45, ctx.mods.damageReduction + rank * 0.03);
      },
    },
    {
      id: 'mithril_mail',
      name: 'Dwarven Mithril Mail',
      desc: '+8 Regenerating Chamber Shield & +18 Starting Gold per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 20,
      apply: (rank, ctx) => {
        ctx.mods.roomShield += rank * 8;
        ctx.startGold += rank * 18;
      },
    },
    {
      id: 'mountain_breaker',
      name: 'Mountain Breaker',
      desc: '+8% Attack & Special Damage and +16% Armor Shred per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 22,
      apply: (rank, ctx) => {
        ctx.mods.attackDmgMult += rank * 0.08;
        ctx.mods.specialDmgMult += rank * 0.08;
        ctx.mods.armorShred += rank * 0.16;
      },
    },
    {
      id: 'unbreakable_khazad',
      name: 'Unbreakable Khazâd',
      desc: '+1 Death Defiance & +12 Thorns retaliation damage.',
      maxRank: 1,
      baseCost: 60,
      costStep: 60,
      apply: (rank, ctx) => {
        ctx.deathDefiances += rank;
        ctx.mods.thornsDmg += rank * 12;
      },
    },
  ],
  gandalf: [
    {
      id: 'keeper_of_narya',
      name: 'Keeper of Narya',
      desc: 'Attacks ignite foes for +5 Burn DPS & +6% Attack Damage per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 20,
      apply: (rank, ctx) => {
        ctx.mods.burnDps += rank * 5;
        ctx.mods.attackDmgMult += rank * 0.06;
      },
    },
    {
      id: 'secret_fire',
      name: 'Secret Fire Mastery',
      desc: '+10% Special & Cast Damage per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 22,
      apply: (rank, ctx) => {
        ctx.mods.specialDmgMult += rank * 0.1;
        ctx.mods.castDmgMult += rank * 0.1;
      },
    },
    {
      id: 'istari_wisdom',
      name: 'Wisdom of the Istari',
      desc: '-7% Cast Cooldown & higher Boon Rarity chance per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 20,
      apply: (rank, ctx) => {
        ctx.mods.castCdMult *= Math.pow(0.93, rank);
        ctx.rarityBonus += rank * 0.22;
      },
    },
    {
      id: 'return_of_white',
      name: 'Return of the White',
      desc: '+1 Death Defiance & +12 Starting Max HP.',
      maxRank: 1,
      baseCost: 60,
      costStep: 60,
      apply: (rank, ctx) => {
        ctx.deathDefiances += rank;
        ctx.bonusHp += rank * 12;
      },
    },
  ],
  galadriel: [
    {
      id: 'mirrors_foresight',
      name: "Mirror's Foresight",
      desc: '+22 Starting Silver Pennies & higher Boon Rarity per rank.',
      maxRank: 4,
      baseCost: 22,
      costStep: 18,
      apply: (rank, ctx) => {
        ctx.startGold += rank * 22;
        ctx.rarityBonus += rank * 0.25;
      },
    },
    {
      id: 'nenya_frostlight',
      name: "Nenya's Frostlight",
      desc: 'Attacks Chill foes (+0.6s) & deal +7% Attack/Cast Damage per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 22,
      apply: (rank, ctx) => {
        ctx.mods.chillDuration = Math.max(ctx.mods.chillDuration, rank * 0.6);
        ctx.mods.attackDmgMult += rank * 0.07;
        ctx.mods.castDmgMult += rank * 0.07;
      },
    },
    {
      id: 'star_radiance',
      name: 'Star-Glass Radiance',
      desc: 'Dashing unleashes a +14 Starlight Nova around you per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 20,
      apply: (rank, ctx) => {
        ctx.mods.dashNovaDmg += rank * 14;
        ctx.mods.dashNovaColor = '#a6f0ff';
      },
    },
    {
      id: 'undying_light',
      name: 'Undying Light',
      desc: '+9 Max HP & +4 HP healed per chamber, +1 Death Defiance at Rank 2.',
      maxRank: 2,
      baseCost: 35,
      costStep: 45,
      apply: (rank, ctx) => {
        ctx.bonusHp += rank * 9;
        ctx.mods.roomHeal += rank * 4;
        if (rank >= 2) ctx.deathDefiances += 1;
      },
    },
  ],
  boromir: [
    {
      id: 'shield_osgiliath',
      name: 'Shield of Osgiliath',
      desc: '+14 Max HP & +3% Damage Reduction per rank.',
      maxRank: 4,
      baseCost: 22,
      costStep: 18,
      apply: (rank, ctx) => {
        ctx.bonusHp += rank * 14;
        ctx.mods.damageReduction = Math.min(0.45, ctx.mods.damageReduction + rank * 0.03);
      },
    },
    {
      id: 'vanguard_bastion',
      name: 'Vanguard Bastion',
      desc: '+10 Chamber Shield & +12 Thorns retaliation per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 20,
      apply: (rank, ctx) => {
        ctx.mods.roomShield += rank * 10;
        ctx.mods.thornsDmg += rank * 12;
      },
    },
    {
      id: 'white_tower_valor',
      name: 'Valor of the White Tower',
      desc: '+8% Attack & Special Damage and +12% Knockback per rank.',
      maxRank: 4,
      baseCost: 26,
      costStep: 22,
      apply: (rank, ctx) => {
        ctx.mods.attackDmgMult += rank * 0.08;
        ctx.mods.specialDmgMult += rank * 0.08;
        ctx.mods.knockbackMult += rank * 0.12;
      },
    },
    {
      id: 'last_stand',
      name: 'Last Stand of Gondor',
      desc: '+1 Death Defiance & +9% Boss Damage.',
      maxRank: 1,
      baseCost: 60,
      costStep: 60,
      apply: (rank, ctx) => {
        ctx.deathDefiances += rank;
        ctx.mods.bossDmgMult += rank * 0.09;
      },
    },
  ],
  isildur: [
    {
      id: 'heirs_ambition',
      name: "Heir's Ambition",
      desc: '+4% Critical Chance & +14% Critical Damage per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 20,
      apply: (rank, ctx) => {
        ctx.mods.critChance += rank * 0.04;
        ctx.mods.critMult += rank * 0.14;
      },
    },
    {
      id: 'bane_of_shadow',
      name: 'Bane of the Shadow',
      desc: '+9% Boss Damage & +6% Attack Speed per rank.',
      maxRank: 4,
      baseCost: 24,
      costStep: 20,
      apply: (rank, ctx) => {
        ctx.mods.bossDmgMult += rank * 0.09;
        ctx.mods.attackSpeedMult += rank * 0.06;
      },
    },
    {
      id: 'dunharrow_pact',
      name: 'Dunharrow Pact',
      desc: '+2 HP healed per enemy slain & +5% Move Speed per rank.',
      maxRank: 4,
      baseCost: 22,
      costStep: 18,
      apply: (rank, ctx) => {
        ctx.mods.killHeal += rank * 2;
        ctx.mods.moveSpeedMult += rank * 0.05;
      },
    },
    {
      id: 'sovereign_defiance',
      name: "Sovereign's Defiance",
      desc: '+1 Death Defiance & +10% Special Damage.',
      maxRank: 1,
      baseCost: 60,
      costStep: 60,
      apply: (rank, ctx) => {
        ctx.deathDefiances += rank;
        ctx.mods.specialDmgMult += rank * 0.1;
      },
    },
  ],
};

export function getHeroMirrorSkills(heroId) {
  return CHARACTER_MIRROR_SKILLS[heroId] || CHARACTER_MIRROR_SKILLS.aragorn;
}
