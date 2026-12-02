export const HOBBIT_ENCOUNTERS = [
  {
    id: 'frodo',
    name: 'Frodo Baggins',
    title: 'Ring-bearer of the Shire',
    color: '#88d4ff',
    quote: '“The road goes ever on, friend. Take what aid I can share before the dark grows deeper.”',
    offers: [
      {
        id: 'phial_galadriel',
        name: 'Phial of Galadriel',
        desc: 'Restore 45 HP and empower your Cast with +40% damage for the rest of the run.',
        tag: 'STARLIGHT RELIC',
        apply: (player, mods) => {
          player.hp = Math.min(player.maxHp, player.hp + 45);
          mods.castDmgMult += 0.4;
        },
      },
      {
        id: 'sting_warning',
        name: 'Sting’s Blue Gleam',
        desc: 'Gain +15% Critical Chance and +20% Attack Speed against servants of the Enemy.',
        tag: 'ELVEN BLADE',
        apply: (player, mods) => {
          mods.critChance += 0.15;
          mods.attackSpeedMult += 0.2;
        },
      },
      {
        id: 'elven_cloak',
        name: 'Cloak of Lórien',
        desc: 'Gain +12% Damage Reduction and +25 Shield immediately.',
        tag: 'PROTECTION',
        apply: (player, mods) => {
          mods.damageReduction = Math.min(0.6, mods.damageReduction + 0.12);
          player.shield += 25;
        },
      },
    ],
  },
  {
    id: 'sam',
    name: 'Samwise Gamgee',
    title: 'Steadfast Companion',
    color: '#93db70',
    quote: '“There’s some good in this world, and it’s worth fighting for! Here—eat up before the next fight.”',
    offers: [
      {
        id: 'lembas_feast',
        name: 'Lembas Bread & Coney Stew',
        desc: 'Restore 75% of your Max HP and permanently gain +25 Max HP.',
        tag: 'RESTORATION',
        apply: (player) => {
          player.maxHp += 25;
          player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.75));
        },
      },
      {
        id: 'sam_loyalty',
        name: 'Sam’s Unyielding Heart',
        desc: 'Gain +1 Death Defiance (revive from a fatal blow) and restore 30 HP.',
        tag: 'SECOND WIND',
        apply: (player) => {
          player.deathDefiances += 1;
          player.hp = Math.min(player.maxHp, player.hp + 30);
        },
      },
      {
        id: 'shire_salt',
        name: 'Box of Shire Earth & Salt',
        desc: 'Gain +20% Attack & Special Damage and +35 Silver Pennies.',
        tag: 'BLESSING',
        apply: (player, mods, run) => {
          mods.attackDmgMult += 0.2;
          mods.specialDmgMult += 0.2;
          run.gold += 35;
        },
      },
    ],
  },
  {
    id: 'bilbo',
    name: 'Bilbo Baggins',
    title: 'Burglar of Erebor',
    color: '#f2c15a',
    quote: '“I’m quite ready for another adventure—or at least to lend you a few treasures from Bag End!”',
    offers: [
      {
        id: 'mithril_shirt',
        name: 'Mithril Mail Coat',
        desc: 'Gain +45 regenerating Chamber Shield and +10% Armor.',
        tag: 'DWARVEN TREASURE',
        apply: (player, mods) => {
          mods.roomShield += 30;
          player.shield += 45;
          mods.damageReduction = Math.min(0.6, mods.damageReduction + 0.1);
        },
      },
      {
        id: 'erebor_purse',
        name: 'Smaug’s Hoard Pouch',
        desc: 'Gain 90 Silver Pennies and 20 Mithril Shards for the Mirror of Galadriel.',
        tag: 'TREASURE',
        apply: (player, mods, run) => {
          run.gold += 90;
          run.mithrilEarned += 20;
        },
      },
      {
        id: 'old_toby',
        name: 'Finest Old Toby Pipe-Weed',
        desc: 'Restore 40 HP and gain +18% Movement Speed & Dash cooldown reduction.',
        tag: 'SWIFTNESS',
        apply: (player, mods) => {
          player.hp = Math.min(player.maxHp, player.hp + 40);
          mods.moveSpeedMult += 0.18;
          mods.dashCdMult *= 0.82;
        },
      },
    ],
  },
];

export const SHIRE_SHOP = {
  id: 'merry_pippin',
  name: 'Merry & Pippin',
  title: 'The Second Breakfast Supply Cart',
  color: '#f7a959',
  quote: '“We found these supplies in Saruman’s storehouse—well, mostly! Care to trade some Silver Pennies?”',
  items: [
    {
      id: 'shop_lembas',
      name: 'Lembas Waybread',
      cost: 40,
      desc: 'Immediately restore 50 HP.',
      apply: (player) => {
        player.hp = Math.min(player.maxHp, player.hp + 50);
      },
    },
    {
      id: 'shop_miruvor',
      name: 'Draught of Miruvor',
      cost: 65,
      desc: 'Gain +20 Max HP and +15% Attack & Special Damage.',
      apply: (player, mods) => {
        player.maxHp += 20;
        player.hp += 20;
        mods.attackDmgMult += 0.15;
        mods.specialDmgMult += 0.15;
      },
    },
    {
      id: 'shop_barrow_whetstone',
      name: 'Westernesse Whetstone',
      cost: 75,
      desc: 'Gain +14% Critical Strike Chance and +25% Boss Damage.',
      apply: (player, mods) => {
        mods.critChance += 0.14;
        mods.bossDmgMult += 0.25;
      },
    },
    {
      id: 'shop_pipeweed',
      name: 'Longbottom Leaf',
      cost: 55,
      desc: 'Gain +15% Attack Speed, +12% Move Speed, and +25 Shield.',
      apply: (player, mods) => {
        mods.attackSpeedMult += 0.15;
        mods.moveSpeedMult += 0.12;
        player.shield += 25;
      },
    },
    {
      id: 'shop_mithril',
      name: 'Mithril Satchel',
      cost: 60,
      desc: 'Gain +25 Mithril Shards to permanently empower yourself at Rivendell.',
      apply: (player, mods, run) => {
        run.mithrilEarned += 25;
      },
    },
  ],
};
