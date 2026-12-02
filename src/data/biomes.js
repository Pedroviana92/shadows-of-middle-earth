// 4 Middle-earth Biomes (Amon Hen, Weathertop, Isengard, Mordor) with large explorable arenas,
// distinct room layouts, environmental hazards, destructible barrels/crystals, and discoverable room items!

export const ROOM_LAYOUTS = {
  // ---------------- ACT I: MINES OF MORIA -> AMON HEN (SPRAWLING MULTI-CHAMBER CAVE DUNGEONS!) ----------------
  moria_narrow_halls: {
    id: 'moria_narrow_halls',
    label: 'Mines of Moria — Winding Deep Galleries',
    floorPattern: 'iron_plates',
    // Thick carved Dwarven cave walls linking 5 distinct open cavern chambers via narrow corridors!
    walls: [
      // South barrier carving narrow central Entry Shaft from (0, 860) into South-Central Hall
      { x: -530, y: 510, w: 720, h: 96, height: 92, style: 'dwarven' },
      { x: 530, y: 510, w: 720, h: 96, height: 92, style: 'dwarven' },
      // Mid-corridor walls separating Central Hall from Western & Eastern Open Caverns (with narrow doorways!)
      { x: -520, y: 120, w: 92, h: 420, height: 92, style: 'dwarven' },
      { x: 520, y: 120, w: 92, h: 420, height: 92, style: 'dwarven' },
      // Upper partition walls carving winding NW & NE galleries into the Northern Gatehouse Hall
      { x: -560, y: -330, w: 660, h: 96, height: 92, style: 'dwarven' },
      { x: 560, y: -330, w: 660, h: 96, height: 92, style: 'dwarven' },
      // Far outer cave buttresses creating deep secret side alcoves!
      { x: -1020, y: -20, w: 280, h: 86, height: 92, style: 'dwarven' },
      { x: 1020, y: -20, w: 280, h: 86, height: 92, style: 'dwarven' },
    ],
    enemyZones: [
      { cx: 0, cy: 170, r: 220 },        // Central Great Hall
      { cx: -1040, cy: 260, r: 190 },    // Southwest Cavern Chamber
      { cx: 1040, cy: 260, r: 190 },     // Southeast Cavern Chamber
      { cx: -960, cy: -570, r: 180 },    // Northwest Deep Crypt
      { cx: 960, cy: -570, r: 180 },     // Northeast Collapsed Gallery
      { cx: 0, cy: -680, r: 220 },       // Northern Dwarven Gatehouse
    ],
    pillars: [
      { x: -250, y: 190, radius: 32, height: 102, style: 'column' },
      { x: 250, y: 190, radius: 32, height: 102, style: 'column' },
      { x: -250, y: -90, radius: 32, height: 102, style: 'column' },
      { x: 250, y: -90, radius: 32, height: 102, style: 'column' },
      { x: -280, y: -660, radius: 32, height: 102, style: 'column' },
      { x: 280, y: -660, radius: 32, height: 102, style: 'column' },
    ],
    hazards: [
      { x: 0, y: 50, rx: 95, ry: 58, type: 'spike_grate', dps: 16 },
      { x: -840, y: -560, rx: 92, ry: 56, type: 'frost_mist', dps: 14 },
    ],
    barrels: [
      { x: -110, y: 340, type: 'oil_barrel' },
      { x: 110, y: 340, type: 'oil_barrel' },
      { x: -940, y: 230, type: 'oil_barrel' },
      { x: 940, y: 230, type: 'oil_barrel' },
      { x: 0, y: -540, type: 'powder_keg' },
    ],
    hiddenSpots: [
      { x: -1320, y: 360 },  // Deep SW Cave Pocket
      { x: 1320, y: 360 },   // Deep SE Cave Pocket
      { x: -1240, y: -490 }, // Deep NW Crypt Dead-end
      { x: 1240, y: -490 },  // Deep NE Gallery Dead-end
      { x: -730, y: 740 },   // Behind South-West Wall
      { x: 730, y: 740 },    // Behind South-East Wall
    ],
    braziers: [
      { x: -145, y: 690 },
      { x: 145, y: 690 },
      { x: -330, y: 50 },
      { x: 330, y: 50 },
      { x: -880, y: 260 },
      { x: 880, y: 260 },
      { x: -340, y: -690 },
      { x: 340, y: -690 },
    ],
    decor: [
      { x: -390, y: -790, type: 'banner', color: '#f59e0b' },
      { x: 390, y: -790, type: 'banner', color: '#f59e0b' },
      { x: -1120, y: -420, type: 'bones' },
      { x: 1120, y: 290, type: 'rubble' },
      { x: 0, y: 260, type: 'cracks' },
    ],
  },

  moria_mazarbul_crypt: {
    id: 'moria_mazarbul_crypt',
    label: 'Mines of Moria — Catacombs & Chamber of Mazarbul',
    floorPattern: 'barrow_runes',
    walls: [
      // Grand walled inner Chamber of Mazarbul (Balin's Tomb) with 4 narrow arched gateways!
      { x: -370, y: -410, w: 380, h: 86, height: 94, style: 'dwarven' },
      { x: 370, y: -410, w: 380, h: 86, height: 94, style: 'dwarven' },
      { x: -370, y: 410, w: 380, h: 86, height: 94, style: 'dwarven' },
      { x: 370, y: 410, w: 380, h: 86, height: 94, style: 'dwarven' },
      { x: -535, y: -215, w: 86, h: 220, height: 94, style: 'dwarven' },
      { x: 535, y: -215, w: 86, h: 220, height: 94, style: 'dwarven' },
      { x: -535, y: 215, w: 86, h: 220, height: 94, style: 'dwarven' },
      { x: 535, y: 215, w: 86, h: 220, height: 94, style: 'dwarven' },
      // Outer catacomb tunnel baffles creating winding western & eastern crypt corridors!
      { x: -1020, y: -240, w: 360, h: 82, height: 88, style: 'dwarven' },
      { x: 1020, y: 240, w: 360, h: 82, height: 88, style: 'dwarven' },
    ],
    enemyZones: [
      { cx: 0, cy: 0, r: 260 },          // Balin's Tomb (Central Chamber of Mazarbul!)
      { cx: -1040, cy: 180, r: 200 },    // West Catacomb Hall
      { cx: 1040, cy: -180, r: 200 },    // East Catacomb Hall
      { cx: -860, cy: -620, r: 180 },    // NW Crypt Reliquary
      { cx: 860, cy: -620, r: 180 },     // NE Crypt Reliquary
      { cx: 0, cy: -740, r: 210 },       // North Sanctum
    ],
    pillars: [
      { x: 0, y: -20, radius: 44, height: 46, style: 'sarcophagus' }, // Balin's Tomb!
      { x: -280, y: -180, radius: 30, height: 96, style: 'column' },
      { x: 280, y: -180, radius: 30, height: 96, style: 'column' },
      { x: -280, y: 180, radius: 30, height: 96, style: 'column' },
      { x: 280, y: 180, radius: 30, height: 96, style: 'column' },
    ],
    hazards: [
      { x: -980, y: -30, rx: 110, ry: 68, type: 'frost_mist', dps: 15 },
      { x: 980, y: 30, rx: 110, ry: 68, type: 'frost_mist', dps: 15 },
    ],
    barrels: [
      { x: -165, y: 0, type: 'oil_barrel' },
      { x: 165, y: 0, type: 'oil_barrel' },
      { x: 0, y: 630, type: 'oil_barrel' },
      { x: -940, y: 320, type: 'oil_barrel' },
      { x: 940, y: -320, type: 'oil_barrel' },
    ],
    hiddenSpots: [
      { x: -1300, y: -440 }, // Far NW Catacomb Alcove
      { x: 1300, y: 440 },   // Far SE Catacomb Alcove
      { x: -1320, y: 310 },  // Far SW Tomb Niche
      { x: 1320, y: -310 },  // Far NE Tomb Niche
      { x: 0, y: -220 },     // Behind Balin's Sarcophagus
    ],
    braziers: [
      { x: -195, y: -255 },
      { x: 195, y: -255 },
      { x: -195, y: 255 },
      { x: 195, y: 255 },
      { x: -940, y: 190 },
      { x: 940, y: -190 },
      { x: -240, y: -760 },
      { x: 240, y: -760 },
    ],
    decor: [
      { x: -840, y: -480, type: 'bones' },
      { x: 840, y: 480, type: 'bones' },
      { x: 0, y: -20, type: 'rune_circle', color: '#f4d06f' },
    ],
  },

  moria_khazad_bridge: {
    id: 'moria_khazad_bridge',
    label: 'Mines of Moria — Chasm Tunnels & Bridge of Khazad-dûm',
    floorPattern: 'cobble_road',
    walls: [
      // Huge fiery abyssal chasms flanking the long narrow Bridge of Khazad-dûm!
      { x: -490, y: 0, w: 620, h: 720, height: 70, style: 'chasm' },
      { x: 490, y: 0, w: 620, h: 720, height: 70, style: 'chasm' },
      // Rocky cavern walls guarding the outer cliffside cave tunnels
      { x: -1020, y: -460, w: 300, h: 86, height: 90, style: 'dwarven' },
      { x: 1020, y: 460, w: 300, h: 86, height: 90, style: 'dwarven' },
    ],
    enemyZones: [
      { cx: 0, cy: 580, r: 210 },        // Southern Bridgehead
      { cx: 0, cy: 0, r: 120 },          // Center of the Narrow Bridge!
      { cx: -1140, cy: 0, r: 190 },      // Western Cliffside Cave Tunnel
      { cx: 1140, cy: 0, r: 190 },       // Eastern Cliffside Cave Tunnel
      { cx: 0, cy: -660, r: 240 },       // Northern Abyssal Citadel
    ],
    pillars: [
      { x: -145, y: -420, radius: 30, height: 96, style: 'statue' },
      { x: 145, y: -420, radius: 30, height: 96, style: 'statue' },
      { x: -145, y: 420, radius: 30, height: 96, style: 'statue' },
      { x: 145, y: 420, radius: 30, height: 96, style: 'statue' },
    ],
    hazards: [
      { x: 0, y: -180, rx: 86, ry: 50, type: 'lava_pool', dps: 16 },
    ],
    barrels: [
      { x: 0, y: 170, type: 'powder_keg' },
      { x: 0, y: -560, type: 'powder_keg' },
      { x: -1120, y: -140, type: 'oil_barrel' },
      { x: 1120, y: 140, type: 'oil_barrel' },
    ],
    hiddenSpots: [
      { x: -1340, y: -220 }, // West Cliff Cave Secret Vault
      { x: -1340, y: 240 },  // West Cliff Cave South Niche
      { x: 1340, y: -240 },  // East Cliff Cave North Niche
      { x: 1340, y: 220 },   // East Cliff Cave Secret Vault
    ],
    braziers: [
      { x: -175, y: -540 },
      { x: 175, y: -540 },
      { x: -175, y: 540 },
      { x: 175, y: 540 },
      { x: -1120, y: 0 },
      { x: 1120, y: 0 },
    ],
    decor: [
      { x: -320, y: -790, type: 'banner', color: '#e0c068' },
      { x: 320, y: -790, type: 'banner', color: '#e0c068' },
      { x: -1080, y: 90, type: 'rubble' },
      { x: 1080, y: -90, type: 'rubble' },
    ],
  },

  amon_hen_glades: {
    id: 'amon_hen_glades',
    label: 'Woodland Ruins of Amon Hen',
    floorPattern: 'cobble_road',
    walls: [
      { x: -520, y: -160, w: 480, h: 86, height: 84, style: 'ruin' },
      { x: 520, y: 210, w: 480, h: 86, height: 84, style: 'ruin' },
    ],
    enemyZones: [
      { cx: 0, cy: 0, r: 240 },
      { cx: -920, cy: 220, r: 200 },
      { cx: 920, cy: -220, r: 200 },
      { cx: 0, cy: -660, r: 220 },
    ],
    pillars: [
      { x: 0, y: -40, radius: 40, height: 92, style: 'statue' },
      { x: -960, y: -320, radius: 32, height: 84, style: 'megalith' },
      { x: 960, y: 320, radius: 32, height: 84, style: 'megalith' },
    ],
    hazards: [],
    barrels: [
      { x: -240, y: -260, type: 'oil_barrel' },
      { x: 240, y: 260, type: 'oil_barrel' },
    ],
    hiddenSpots: [
      { x: -1240, y: -360 },
      { x: 1240, y: 360 },
      { x: -1240, y: 360 },
      { x: 1240, y: -360 },
    ],
    braziers: [
      { x: -640, y: -540 },
      { x: 640, y: -540 },
      { x: -640, y: 540 },
      { x: 640, y: 540 },
    ],
    decor: [
      { x: -420, y: -760, type: 'banner', color: '#4ade80' },
      { x: 420, y: -760, type: 'banner', color: '#4ade80' },
    ],
  },

  // ---------------- ACT II: WEATHERTOP (RUINED CORRIDORS & BARROW CATACOMBS!) ----------------
  ruined_watchtower: {
    id: 'ruined_watchtower',
    label: 'Amon Sûl — Ruined Watchtower Corridors',
    floorPattern: 'arnor_star',
    walls: [
      { x: -530, y: -320, w: 560, h: 88, height: 88, style: 'ruin' },
      { x: 530, y: -320, w: 560, h: 88, height: 88, style: 'ruin' },
      { x: -780, y: 180, w: 88, h: 460, height: 88, style: 'ruin' },
      { x: 780, y: 180, w: 88, h: 460, height: 88, style: 'ruin' },
      { x: 0, y: 420, w: 540, h: 86, height: 88, style: 'ruin' },
    ],
    enemyZones: [
      { cx: 0, cy: 40, r: 280 },         // Central Watchtower Courtyard
      { cx: -1140, cy: 180, r: 190 },    // West Battlement Corridor
      { cx: 1140, cy: 180, r: 190 },     // East Battlement Corridor
      { cx: -740, cy: -620, r: 190 },    // NW Ruined Cloister
      { cx: 740, cy: -620, r: 190 },     // NE Ruined Cloister
      { cx: 0, cy: -720, r: 210 },       // North Tower Gate
    ],
    pillars: [
      { x: 0, y: -40, radius: 42, height: 86, style: 'statue' },
      { x: -380, y: 180, radius: 32, height: 56, style: 'ruin_wall' },
      { x: 380, y: 180, radius: 32, height: 56, style: 'ruin_wall' },
    ],
    hazards: [],
    barrels: [
      { x: -240, y: -120, type: 'oil_barrel' },
      { x: 240, y: -120, type: 'oil_barrel' },
      { x: -1080, y: -10, type: 'oil_barrel' },
      { x: 1080, y: -10, type: 'oil_barrel' },
    ],
    hiddenSpots: [
      { x: -1320, y: 360 },
      { x: 1320, y: 360 },
      { x: -1160, y: -540 },
      { x: 1160, y: -540 },
    ],
    braziers: [
      { x: -560, y: -640 },
      { x: 560, y: -640 },
      { x: -560, y: 640 },
      { x: 560, y: 640 },
      { x: -1080, y: 180 },
      { x: 1080, y: 180 },
    ],
    decor: [
      { x: -440, y: -790, type: 'banner', color: '#3b82f6' },
      { x: 440, y: -790, type: 'banner', color: '#3b82f6' },
      { x: -210, y: 110, type: 'cracks' },
      { x: 220, y: -120, type: 'cracks' },
    ],
  },

  barrow_mounds: {
    id: 'barrow_mounds',
    label: 'Barrow-Downs — Deep Mist Catacombs',
    floorPattern: 'barrow_runes',
    walls: [
      { x: -640, y: -140, w: 88, h: 520, height: 90, style: 'ruin' },
      { x: 640, y: -140, w: 88, h: 520, height: 90, style: 'ruin' },
      { x: -260, y: 340, w: 460, h: 86, height: 90, style: 'ruin' },
      { x: 260, y: -480, w: 460, h: 86, height: 90, style: 'ruin' },
      { x: -1060, y: 340, w: 320, h: 86, height: 90, style: 'ruin' },
      { x: 1060, y: -340, w: 320, h: 86, height: 90, style: 'ruin' },
    ],
    enemyZones: [
      { cx: 0, cy: -50, r: 260 },
      { cx: -1080, cy: -120, r: 210 },
      { cx: 1080, cy: 140, r: 210 },
      { cx: -760, cy: -660, r: 190 },
      { cx: 760, cy: 620, r: 190 },
      { cx: 0, cy: -760, r: 210 },
    ],
    pillars: [
      { x: -280, y: -260, radius: 30, height: 88, style: 'megalith' },
      { x: 280, y: 240, radius: 32, height: 42, style: 'sarcophagus' },
      { x: 0, y: 640, radius: 30, height: 88, style: 'megalith' },
    ],
    hazards: [
      { x: -260, y: -40, rx: 120, ry: 72, type: 'frost_mist', dps: 16 },
      { x: 260, y: -40, rx: 120, ry: 72, type: 'frost_mist', dps: 16 },
    ],
    barrels: [
      { x: 0, y: -180, type: 'oil_barrel' },
      { x: -960, y: 120, type: 'oil_barrel' },
      { x: 960, y: -120, type: 'oil_barrel' },
    ],
    hiddenSpots: [
      { x: -1300, y: -440 },
      { x: 1300, y: 440 },
      { x: -1260, y: 540 },
      { x: 1260, y: -540 },
    ],
    braziers: [
      { x: -940, y: -320 },
      { x: 940, y: 320 },
      { x: -340, y: -740 },
      { x: 340, y: -740 },
      { x: 0, y: 140 },
    ],
    decor: [
      { x: -480, y: 185, type: 'bones' },
      { x: 480, y: 185, type: 'bones' },
      { x: 0, y: -40, type: 'rune_circle', color: '#5eead4' },
    ],
  },

  bree_crossroads: {
    id: 'bree_crossroads',
    label: 'Bree-Lands — Ambush Ravine & Side Glades',
    floorPattern: 'cobble_road',
    walls: [
      { x: -560, y: -300, w: 620, h: 86, height: 84, style: 'ruin' },
      { x: 560, y: 260, w: 620, h: 86, height: 84, style: 'ruin' },
      { x: 360, y: -360, w: 86, h: 380, height: 84, style: 'ruin' },
      { x: -360, y: 320, w: 86, h: 380, height: 84, style: 'ruin' },
    ],
    enemyZones: [
      { cx: 0, cy: 0, r: 240 },
      { cx: -960, cy: 140, r: 220 },
      { cx: 960, cy: -140, r: 220 },
      { cx: -860, cy: -640, r: 190 },
      { cx: 860, cy: 640, r: 190 },
      { cx: 0, cy: -740, r: 210 },
    ],
    pillars: [
      { x: -980, y: 20, radius: 32, height: 82, style: 'column' },
      { x: 980, y: -20, radius: 32, height: 82, style: 'column' },
      { x: 0, y: -260, radius: 34, height: 56, style: 'barricade' },
    ],
    hazards: [
      { x: 0, y: 20, rx: 105, ry: 62, type: 'spike_grate', dps: 18 },
    ],
    barrels: [
      { x: -240, y: -110, type: 'oil_barrel' },
      { x: 240, y: 110, type: 'oil_barrel' },
      { x: -860, y: 360, type: 'oil_barrel' },
      { x: 860, y: -360, type: 'oil_barrel' },
    ],
    hiddenSpots: [
      { x: -1320, y: -240 },
      { x: 1320, y: -240 },
      { x: -1240, y: 460 },
      { x: 1240, y: 460 },
    ],
    braziers: [
      { x: -780, y: -540 },
      { x: 780, y: -540 },
      { x: -780, y: 540 },
      { x: 780, y: 540 },
    ],
    decor: [
      { x: -220, y: -580, type: 'rubble' },
      { x: 220, y: 520, type: 'rubble' },
      { x: -760, y: 40, type: 'banner', color: '#4ade80' },
      { x: 760, y: 40, type: 'banner', color: '#4ade80' },
    ],
  },

  // ---------------- ACT III: ISENGARD (DEEP FOUNDRY TUNNELS & GARRISON LABYRINTHS!) ----------------
  orthanc_foundry: {
    id: 'orthanc_foundry',
    label: 'Orthanc — Deep Smelting Tunnels',
    floorPattern: 'forge_grates',
    walls: [
      { x: -560, y: 240, w: 660, h: 88, height: 96, style: 'obsidian' },
      { x: 560, y: -240, w: 660, h: 88, height: 96, style: 'obsidian' },
      { x: -320, y: -290, w: 88, h: 380, height: 96, style: 'obsidian' },
      { x: 320, y: 290, w: 88, h: 380, height: 96, style: 'obsidian' },
    ],
    enemyZones: [
      { cx: 0, cy: 0, r: 220 },
      { cx: -980, cy: -160, r: 220 },
      { cx: 980, cy: 160, r: 220 },
      { cx: -860, cy: 620, r: 190 },
      { cx: 860, cy: -620, r: 190 },
      { cx: 0, cy: -740, r: 220 },
    ],
    pillars: [
      { x: -940, y: -420, radius: 32, height: 98, style: 'obsidian_spire' },
      { x: 940, y: 420, radius: 32, height: 98, style: 'obsidian_spire' },
    ],
    hazards: [
      { x: -820, y: -60, rx: 135, ry: 84, type: 'lava_pool', dps: 22 },
      { x: 820, y: 60, rx: 135, ry: 84, type: 'lava_pool', dps: 22 },
    ],
    barrels: [
      { x: 0, y: -240, type: 'powder_keg' },
      { x: 0, y: 280, type: 'powder_keg' },
      { x: -640, y: -420, type: 'powder_keg' },
      { x: 640, y: 420, type: 'powder_keg' },
    ],
    hiddenSpots: [
      { x: -1320, y: -320 },
      { x: 1320, y: 320 },
      { x: -1220, y: 520 },
      { x: 1220, y: -520 },
    ],
    braziers: [
      { x: -860, y: -520 },
      { x: 860, y: -520 },
      { x: -860, y: 520 },
      { x: 860, y: 520 },
    ],
    decor: [
      { x: -460, y: -790, type: 'banner', color: '#e2e8f0' },
      { x: 460, y: -790, type: 'banner', color: '#e2e8f0' },
      { x: 0, y: 0, type: 'cracks' },
    ],
  },

  siege_courtyard: {
    id: 'siege_courtyard',
    label: 'Isengard — Uruk-hai Garrison Maze',
    floorPattern: 'iron_plates',
    walls: [
      { x: -620, y: -310, w: 580, h: 86, height: 92, style: 'obsidian' },
      { x: 620, y: -310, w: 580, h: 86, height: 92, style: 'obsidian' },
      { x: 0, y: 260, w: 720, h: 86, height: 92, style: 'obsidian' },
      { x: -660, y: 260, w: 86, h: 360, height: 92, style: 'obsidian' },
      { x: 660, y: 260, w: 86, h: 360, height: 92, style: 'obsidian' },
    ],
    enemyZones: [
      { cx: 0, cy: -50, r: 260 },
      { cx: -1080, cy: 240, r: 210 },
      { cx: 1080, cy: 240, r: 210 },
      { cx: -820, cy: -620, r: 190 },
      { cx: 820, cy: -620, r: 190 },
      { cx: 0, cy: -740, r: 210 },
    ],
    pillars: [
      { x: -960, y: -40, radius: 32, height: 92, style: 'obsidian_spire' },
      { x: 960, y: -40, radius: 32, height: 92, style: 'obsidian_spire' },
      { x: 0, y: -540, radius: 34, height: 96, style: 'obsidian_spire' },
    ],
    hazards: [
      { x: 0, y: -40, rx: 120, ry: 72, type: 'spike_grate', dps: 20 },
    ],
    barrels: [
      { x: -340, y: -460, type: 'powder_keg' },
      { x: 340, y: -460, type: 'powder_keg' },
      { x: -460, y: 420, type: 'powder_keg' },
      { x: 460, y: 420, type: 'powder_keg' },
    ],
    hiddenSpots: [
      { x: -1340, y: -120 },
      { x: 1340, y: -120 },
      { x: -1240, y: 480 },
      { x: 1240, y: 480 },
    ],
    braziers: [
      { x: -860, y: -520 },
      { x: 860, y: -520 },
      { x: -860, y: 520 },
      { x: 860, y: 520 },
    ],
    decor: [
      { x: -560, y: -760, type: 'banner', color: '#f8fafc' },
      { x: 560, y: -760, type: 'banner', color: '#f8fafc' },
      { x: -185, y: -160, type: 'rubble' },
      { x: 185, y: -160, type: 'rubble' },
    ],
  },

  dam_sluiceway: {
    id: 'dam_sluiceway',
    label: 'Isengard — Deep Sluice Corridors',
    floorPattern: 'forge_grates',
    walls: [
      { x: -420, y: 0, w: 92, h: 680, height: 94, style: 'obsidian' },
      { x: 420, y: 0, w: 92, h: 680, height: 94, style: 'obsidian' },
      { x: -1020, y: -220, w: 380, h: 84, height: 92, style: 'obsidian' },
      { x: 1020, y: 220, w: 380, h: 84, height: 92, style: 'obsidian' },
    ],
    enemyZones: [
      { cx: 0, cy: 120, r: 220 },
      { cx: 0, cy: -420, r: 220 },
      { cx: -960, cy: 180, r: 210 },
      { cx: 960, cy: -180, r: 210 },
      { cx: 0, cy: -760, r: 210 },
    ],
    pillars: [
      { x: 0, y: -260, radius: 36, height: 98, style: 'obsidian_spire' },
      { x: -880, y: -440, radius: 32, height: 88, style: 'obsidian_spire' },
      { x: 880, y: 440, radius: 32, height: 88, style: 'obsidian_spire' },
    ],
    hazards: [
      { x: -780, y: 120, rx: 120, ry: 74, type: 'lava_pool', dps: 22 },
      { x: 780, y: -120, rx: 120, ry: 74, type: 'lava_pool', dps: 22 },
    ],
    barrels: [
      { x: 0, y: -40, type: 'powder_keg' },
      { x: 0, y: 380, type: 'powder_keg' },
      { x: -840, y: -380, type: 'powder_keg' },
      { x: 840, y: 380, type: 'powder_keg' },
    ],
    hiddenSpots: [
      { x: -1320, y: -360 },
      { x: 1320, y: 360 },
      { x: -1280, y: 420 },
      { x: 1280, y: -420 },
    ],
    braziers: [
      { x: -940, y: 0 },
      { x: 940, y: 0 },
      { x: -240, y: -740 },
      { x: 240, y: -740 },
    ],
    decor: [
      { x: -380, y: -790, type: 'banner', color: '#e2e8f0' },
      { x: 380, y: -790, type: 'banner', color: '#e2e8f0' },
    ],
  },

  // ---------------- ACT IV: MORDOR (OBSIDIAN LABYRINTHS & CITADEL CORRIDORS!) ----------------
  gorgoroth_caldera: {
    id: 'gorgoroth_caldera',
    label: 'Gorgoroth — Obsidian Fortress Ramparts',
    floorPattern: 'mordor_eye',
    walls: [
      { x: -620, y: -300, w: 580, h: 88, height: 96, style: 'obsidian' },
      { x: 620, y: 260, w: 580, h: 88, height: 96, style: 'obsidian' },
      { x: 620, y: -300, w: 88, h: 380, height: 96, style: 'obsidian' },
      { x: -620, y: 260, w: 88, h: 380, height: 96, style: 'obsidian' },
    ],
    enemyZones: [
      { cx: 0, cy: 0, r: 260 },
      { cx: -1060, cy: 180, r: 220 },
      { cx: 1060, cy: -180, r: 220 },
      { cx: -860, cy: -640, r: 200 },
      { cx: 860, cy: 620, r: 200 },
      { cx: 0, cy: -760, r: 220 },
    ],
    pillars: [
      { x: -960, y: -440, radius: 34, height: 98, style: 'obsidian_spire' },
      { x: 960, y: 440, radius: 34, height: 96, style: 'obsidian_spire' },
    ],
    hazards: [
      { x: 0, y: -40, rx: 135, ry: 82, type: 'lava_pool', dps: 25 },
    ],
    barrels: [
      { x: -340, y: -460, type: 'magma_crystal' },
      { x: 340, y: 460, type: 'magma_crystal' },
      { x: -960, y: -60, type: 'magma_crystal' },
      { x: 960, y: 60, type: 'magma_crystal' },
    ],
    hiddenSpots: [
      { x: -1320, y: -320 },
      { x: 1320, y: -320 },
      { x: -1280, y: 440 },
      { x: 1280, y: 440 },
    ],
    braziers: [
      { x: -860, y: -520 },
      { x: 860, y: -520 },
      { x: -860, y: 520 },
      { x: 860, y: 520 },
    ],
    decor: [
      { x: -380, y: 140, type: 'bones' },
      { x: 380, y: 140, type: 'bones' },
      { x: -560, y: -760, type: 'banner', color: '#ef4444' },
      { x: 560, y: -760, type: 'banner', color: '#ef4444' },
    ],
  },

  barad_dur_causeway: {
    id: 'barad_dur_causeway',
    label: 'Barad-dûr — Long Volcanic Causeway & Caverns',
    floorPattern: 'volcanic_causeway',
    walls: [
      { x: -510, y: 0, w: 600, h: 720, height: 76, style: 'chasm' },
      { x: 510, y: 0, w: 600, h: 720, height: 76, style: 'chasm' },
      { x: -1020, y: 440, w: 300, h: 86, height: 94, style: 'obsidian' },
      { x: 1020, y: -440, w: 300, h: 86, height: 94, style: 'obsidian' },
    ],
    enemyZones: [
      { cx: 0, cy: 560, r: 220 },
      { cx: 0, cy: 0, r: 120 },
      { cx: -1160, cy: 0, r: 190 },
      { cx: 1160, cy: 0, r: 190 },
      { cx: 0, cy: -680, r: 240 },
    ],
    pillars: [
      { x: -155, y: -440, radius: 30, height: 98, style: 'obsidian_spire' },
      { x: 155, y: -440, radius: 30, height: 98, style: 'obsidian_spire' },
      { x: -155, y: 440, radius: 30, height: 98, style: 'obsidian_spire' },
      { x: 155, y: 440, radius: 30, height: 98, style: 'obsidian_spire' },
    ],
    hazards: [
      { x: 0, y: -180, rx: 88, ry: 54, type: 'lava_pool', dps: 26 },
    ],
    barrels: [
      { x: 0, y: 90, type: 'magma_crystal' },
      { x: 0, y: 380, type: 'magma_crystal' },
      { x: -1120, y: -80, type: 'magma_crystal' },
      { x: 1120, y: 80, type: 'magma_crystal' },
    ],
    hiddenSpots: [
      { x: -1340, y: -260 },
      { x: 1340, y: -260 },
      { x: -1340, y: 260 },
      { x: 1340, y: 260 },
    ],
    braziers: [
      { x: -460, y: -620 },
      { x: 460, y: -620 },
      { x: -460, y: 620 },
      { x: 460, y: 620 },
      { x: -1120, y: 0 },
      { x: 1120, y: 0 },
    ],
    decor: [
      { x: 0, y: -80, type: 'rune_circle', color: '#ff491c' },
    ],
  },

  morgul_bastion: {
    id: 'morgul_bastion',
    label: 'Minas Morgul — Citadel Corridors',
    floorPattern: 'barrow_runes',
    walls: [
      { x: -560, y: -410, w: 460, h: 86, height: 94, style: 'obsidian' },
      { x: 560, y: -410, w: 460, h: 86, height: 94, style: 'obsidian' },
      { x: -560, y: 390, w: 460, h: 86, height: 94, style: 'obsidian' },
      { x: 560, y: 390, w: 460, h: 86, height: 94, style: 'obsidian' },
      { x: -745, y: -10, w: 86, h: 380, height: 94, style: 'obsidian' },
      { x: 745, y: -10, w: 86, h: 380, height: 94, style: 'obsidian' },
    ],
    enemyZones: [
      { cx: 0, cy: 0, r: 280 },
      { cx: -1160, cy: 0, r: 210 },
      { cx: 1160, cy: 0, r: 210 },
      { cx: -860, cy: -660, r: 190 },
      { cx: 860, cy: -660, r: 190 },
      { cx: 0, cy: -760, r: 220 },
    ],
    pillars: [
      { x: 0, y: -60, radius: 42, height: 92, style: 'statue' },
    ],
    hazards: [
      { x: -320, y: -20, rx: 118, ry: 72, type: 'morgul_curse', dps: 24 },
      { x: 320, y: -20, rx: 118, ry: 72, type: 'morgul_curse', dps: 24 },
    ],
    barrels: [
      { x: -960, y: -20, type: 'magma_crystal' },
      { x: 960, y: -20, type: 'magma_crystal' },
      { x: 0, y: -490, type: 'magma_crystal' },
    ],
    hiddenSpots: [
      { x: -1320, y: -340 },
      { x: 1320, y: -340 },
      { x: -1320, y: 360 },
      { x: 1320, y: 360 },
    ],
    braziers: [
      { x: -860, y: -560 },
      { x: 860, y: -560 },
      { x: -860, y: 560 },
      { x: 860, y: 560 },
    ],
    decor: [
      { x: -460, y: -790, type: 'banner', color: '#2dd4bf' },
      { x: 460, y: -790, type: 'banner', color: '#2dd4bf' },
      { x: -180, y: 240, type: 'bones' },
      { x: 180, y: 240, type: 'bones' },
    ],
  },

  // ---------------- 4 GRAND BOSS ARENAS ----------------
  boss_amon_hen: {
    id: 'boss_amon_hen',
    label: 'Amon Hen — Breaking of the Fellowship',
    floorPattern: 'arnor_star',
    pillars: [
      { x: -410, y: -180, radius: 32, height: 84, style: 'column' },
      { x: 410, y: -180, radius: 32, height: 84, style: 'column' },
      { x: -410, y: 185, radius: 32, height: 84, style: 'column' },
      { x: 410, y: 185, radius: 32, height: 84, style: 'column' },
    ],
    hazards: [],
    barrels: [
      { x: -580, y: 0, type: 'oil_barrel' },
      { x: 580, y: 0, type: 'oil_barrel' },
    ],
    treasures: [
      { x: -710, y: -120, type: 'lembas_cache' },
      { x: 710, y: 120, type: 'lembas_cache' },
    ],
    braziers: [
      { x: -590, y: -255 },
      { x: 590, y: -255 },
      { x: -590, y: 230 },
      { x: 590, y: 230 },
    ],
    decor: [
      { x: -280, y: -350, type: 'banner', color: '#e0c068' },
      { x: 280, y: -350, type: 'banner', color: '#e0c068' },
    ],
  },
  boss_weathertop: {
    id: 'boss_weathertop',
    label: 'Summit of Amon Sûl',
    floorPattern: 'arnor_star',
    pillars: [
      { x: -425, y: -185, radius: 30, height: 80, style: 'column' },
      { x: 425, y: -185, radius: 30, height: 80, style: 'column' },
      { x: -425, y: 190, radius: 30, height: 80, style: 'column' },
      { x: 425, y: 190, radius: 30, height: 80, style: 'column' },
    ],
    hazards: [],
    barrels: [
      { x: -590, y: 0, type: 'oil_barrel' },
      { x: 590, y: 0, type: 'oil_barrel' },
    ],
    treasures: [
      { x: -720, y: 140, type: 'lembas_cache' },
    ],
    braziers: [
      { x: -610, y: -255 },
      { x: 610, y: -255 },
      { x: -610, y: 230 },
      { x: 610, y: 230 },
      { x: -230, y: -385 },
      { x: 230, y: -385 },
    ],
    decor: [
      { x: 0, y: 0, type: 'rune_circle', color: '#5eead4' },
    ],
  },
  boss_isengard: {
    id: 'boss_isengard',
    label: 'Pinnacle of Orthanc',
    floorPattern: 'forge_grates',
    pillars: [
      { x: -425, y: -175, radius: 30, height: 92, style: 'obsidian_spire' },
      { x: 425, y: -175, radius: 30, height: 92, style: 'obsidian_spire' },
      { x: -425, y: 190, radius: 30, height: 92, style: 'obsidian_spire' },
      { x: 425, y: 190, radius: 30, height: 92, style: 'obsidian_spire' },
    ],
    hazards: [
      { x: -625, y: 10, rx: 98, ry: 72, type: 'lava_pool', dps: 18 },
      { x: 625, y: 10, rx: 98, ry: 72, type: 'lava_pool', dps: 18 },
    ],
    barrels: [
      { x: -285, y: 10, type: 'powder_keg' },
      { x: 285, y: 10, type: 'powder_keg' },
    ],
    treasures: [
      { x: 0, y: 340, type: 'lembas_cache' },
    ],
    braziers: [
      { x: -595, y: -265 },
      { x: 595, y: -265 },
      { x: -595, y: 245 },
      { x: 595, y: 245 },
    ],
    decor: [
      { x: -370, y: -355, type: 'banner', color: '#f8fafc' },
      { x: 370, y: -355, type: 'banner', color: '#f8fafc' },
    ],
  },
  boss_mordor: {
    id: 'boss_mordor',
    label: 'Plateau of Barad-dûr',
    floorPattern: 'mordor_eye',
    pillars: [
      { x: -445, y: -185, radius: 32, height: 96, style: 'obsidian_spire' },
      { x: 445, y: -185, radius: 32, height: 96, style: 'obsidian_spire' },
      { x: -445, y: 195, radius: 32, height: 96, style: 'obsidian_spire' },
      { x: 445, y: 195, radius: 32, height: 96, style: 'obsidian_spire' },
    ],
    hazards: [
      { x: -645, y: 0, rx: 108, ry: 88, type: 'lava_pool', dps: 24 },
      { x: 645, y: 0, rx: 108, ry: 88, type: 'lava_pool', dps: 24 },
    ],
    barrels: [
      { x: -300, y: 10, type: 'magma_crystal' },
      { x: 300, y: 10, type: 'magma_crystal' },
    ],
    treasures: [
      { x: -720, y: -195, type: 'lembas_cache' },
      { x: 720, y: 195, type: 'lembas_cache' },
    ],
    braziers: [
      { x: -600, y: -275 },
      { x: 600, y: -275 },
      { x: -600, y: 265 },
      { x: 600, y: 265 },
    ],
    decor: [
      { x: -380, y: -365, type: 'banner', color: '#ef4444' },
      { x: 380, y: -365, type: 'banner', color: '#ef4444' },
    ],
  },
};

export const BIOMES = [
  {
    id: 'amon_hen',
    actNumber: 1,
    name: 'Mines of Moria → Amon Hen',
    shortName: 'Moria & Amon Hen',
    chambers: 4,
    bossId: 'boromir',
    layouts: ['moria_narrow_halls', 'moria_mazarbul_crypt', 'moria_khazad_bridge'],
    bossLayout: 'boss_amon_hen',
    palette: {
      bg: '#09110d',
      floorA: '#223027',
      floorB: '#1b2620',
      floorStroke: '#2e4236',
      wallTop: '#33473b',
      wallSide: '#141f19',
      trim: '#698a6f',
      ambientLight: 'rgba(130, 210, 150, 0.08)',
      brazierColor: '#ffaa44',
      particleColor: '#a7f3d0',
      chasmGlow: 'rgba(42, 102, 74, 0.24)',
    },
    waves: [
      {
        wave1: ['orc', 'orc', 'goblin_archer', 'goblin_archer', 'corrupted_man', 'warg'],
        wave2: ['orc', 'corrupted_man', 'goblin_archer', 'warg'],
      },
      {
        wave1: ['corrupted_man', 'orc', 'goblin_archer', 'warg', 'uruk_hai', 'orc', 'moria_drummer'],
        wave2: ['corrupted_man', 'uruk_hai', 'warg', 'goblin_archer', 'orc'],
      },
      {
        wave1: ['uruk_hai', 'uruk_crossbow', 'corrupted_man', 'warg', 'goblin_archer', 'moria_drummer', 'orc'],
        wave2: ['uruk_hai', 'corrupted_man', 'warg', 'goblin_archer', 'orc', 'moria_drummer'],
      },
    ],
  },
  {
    id: 'weathertop',
    actNumber: 2,
    name: 'Amon Sûl — Weathertop',
    shortName: 'Weathertop',
    chambers: 4,
    bossId: 'nazgul',
    layouts: ['ruined_watchtower', 'barrow_mounds', 'bree_crossroads'],
    bossLayout: 'boss_weathertop',
    palette: {
      bg: '#0c1018',
      floorA: '#232b38',
      floorB: '#1d2430',
      floorStroke: '#2f3a4c',
      wallTop: '#333e52',
      wallSide: '#181e29',
      trim: '#526582',
      ambientLight: 'rgba(110, 165, 220, 0.08)',
      brazierColor: '#ff9638',
      particleColor: '#8eb8d9',
      chasmGlow: 'rgba(54, 92, 130, 0.25)',
    },
    waves: [
      {
        wave1: ['orc', 'barrow_wight', 'goblin_archer', 'goblin_archer', 'warg', 'corrupted_man', 'moria_drummer'],
        wave2: ['barrow_wight', 'corrupted_man', 'goblin_archer', 'warg', 'orc', 'barrow_wight'],
      },
      {
        wave1: ['corrupted_man', 'warg', 'goblin_archer', 'barrow_wight', 'barrow_wight', 'orc', 'moria_drummer', 'goblin_archer'],
        wave2: ['corrupted_man', 'barrow_wight', 'warg', 'goblin_archer', 'moria_drummer', 'barrow_wight'],
        wave3: ['barrow_wight', 'warg', 'warg', 'goblin_archer', 'moria_drummer'],
      },
      {
        wave1: ['moria_drummer', 'barrow_wight', 'barrow_wight', 'corrupted_man', 'warg', 'goblin_archer', 'uruk_hai', 'goblin_archer'],
        wave2: ['barrow_wight', 'moria_drummer', 'warg', 'warg', 'goblin_archer', 'corrupted_man', 'barrow_wight'],
        wave3: ['uruk_hai', 'barrow_wight', 'barrow_wight', 'moria_drummer', 'goblin_archer', 'warg'],
      },
    ],
  },
  {
    id: 'isengard',
    actNumber: 3,
    name: 'The Ring of Isengard',
    shortName: 'Isengard',
    chambers: 4,
    bossId: 'saruman',
    layouts: ['orthanc_foundry', 'siege_courtyard', 'dam_sluiceway'],
    bossLayout: 'boss_isengard',
    palette: {
      bg: '#0d0c10',
      floorA: '#242329',
      floorB: '#1c1b21',
      floorStroke: '#36333d',
      wallTop: '#3a3842',
      wallSide: '#17161c',
      trim: '#7d7585',
      ambientLight: 'rgba(255, 132, 48, 0.09)',
      brazierColor: '#ff7024',
      particleColor: '#ffa159',
      chasmGlow: 'rgba(255, 102, 26, 0.22)',
    },
    waves: [
      {
        wave1: ['uruk_hai', 'uruk_pikeman', 'uruk_crossbow', 'dunland_pyromancer', 'crebain_swarm', 'crebain_swarm', 'fire_runner', 'uruk_crossbow'],
        wave2: ['dunland_pyromancer', 'uruk_hai', 'uruk_crossbow', 'fire_runner', 'uruk_pikeman', 'crebain_swarm'],
        wave3: ['uruk_hai', 'dunland_pyromancer', 'uruk_crossbow', 'uruk_crossbow', 'fire_runner', 'uruk_pikeman'],
      },
      {
        wave1: ['uruk_hai', 'uruk_hai', 'dunland_pyromancer', 'uruk_crossbow', 'uruk_crossbow', 'uruk_pikeman', 'fire_runner', 'crebain_swarm', 'dunland_pyromancer'],
        wave2: ['dunland_pyromancer', 'uruk_pikeman', 'uruk_crossbow', 'crebain_swarm', 'fire_runner', 'uruk_hai', 'dunland_pyromancer'],
        wave3: ['uruk_hai', 'uruk_pikeman', 'dunland_pyromancer', 'uruk_crossbow', 'uruk_crossbow', 'fire_runner', 'crebain_swarm'],
      },
      {
        wave1: ['uruk_hai', 'dunland_pyromancer', 'dunland_pyromancer', 'uruk_pikeman', 'uruk_crossbow', 'uruk_crossbow', 'fire_runner', 'crebain_swarm', 'uruk_hai'],
        wave2: ['uruk_hai', 'dunland_pyromancer', 'uruk_pikeman', 'uruk_crossbow', 'uruk_crossbow', 'fire_runner', 'crebain_swarm'],
        wave3: ['dunland_pyromancer', 'dunland_pyromancer', 'uruk_hai', 'uruk_hai', 'uruk_crossbow', 'fire_runner', 'uruk_pikeman'],
      },
    ],
  },
  {
    id: 'mordor',
    actNumber: 4,
    name: 'Mordor — Plateau of Gorgoroth',
    shortName: 'Mordor',
    chambers: 4,
    bossId: 'sauron',
    layouts: ['gorgoroth_caldera', 'barad_dur_causeway', 'morgul_bastion'],
    bossLayout: 'boss_mordor',
    palette: {
      bg: '#120708',
      floorA: '#26181a',
      floorB: '#1d1113',
      floorStroke: '#3d2224',
      wallTop: '#3d2124',
      wallSide: '#1a0c0e',
      trim: '#8f3024',
      ambientLight: 'rgba(255, 68, 28, 0.12)',
      brazierColor: '#ff3b14',
      particleColor: '#ff5d2e',
      chasmGlow: 'rgba(255, 60, 18, 0.35)',
    },
    waves: [
      {
        wave1: ['black_uruk', 'haradrim_lancer', 'haradrim_sorcerer', 'haradrim_sorcerer', 'morgul_stalker', 'fire_runner', 'uruk_crossbow', 'black_uruk', 'dunland_pyromancer'],
        wave2: ['olog_hai', 'morgul_stalker', 'haradrim_sorcerer', 'haradrim_sorcerer', 'haradrim_lancer', 'fire_runner', 'black_uruk'],
        wave3: ['haradrim_sorcerer', 'morgul_stalker', 'morgul_stalker', 'haradrim_lancer', 'haradrim_lancer', 'dunland_pyromancer', 'black_uruk'],
      },
      {
        wave1: ['olog_hai', 'black_uruk', 'haradrim_sorcerer', 'haradrim_sorcerer', 'haradrim_lancer', 'morgul_stalker', 'dunland_pyromancer', 'fire_runner', 'black_uruk', 'morgul_stalker'],
        wave2: ['olog_hai', 'haradrim_sorcerer', 'haradrim_sorcerer', 'morgul_stalker', 'morgul_stalker', 'haradrim_lancer', 'black_uruk', 'dunland_pyromancer'],
        wave3: ['haradrim_sorcerer', 'haradrim_sorcerer', 'dunland_pyromancer', 'morgul_stalker', 'haradrim_lancer', 'fire_runner', 'black_uruk', 'olog_hai'],
      },
      {
        wave1: ['olog_hai', 'black_uruk', 'black_uruk', 'haradrim_sorcerer', 'haradrim_sorcerer', 'morgul_stalker', 'morgul_stalker', 'haradrim_lancer', 'dunland_pyromancer', 'fire_runner'],
        wave2: ['olog_hai', 'morgul_stalker', 'haradrim_lancer', 'haradrim_sorcerer', 'haradrim_sorcerer', 'black_uruk', 'dunland_pyromancer', 'fire_runner'],
        wave3: ['haradrim_sorcerer', 'haradrim_sorcerer', 'morgul_stalker', 'morgul_stalker', 'haradrim_lancer', 'haradrim_lancer', 'dunland_pyromancer', 'black_uruk'],
        wave4: ['olog_hai', 'olog_hai', 'haradrim_sorcerer', 'haradrim_sorcerer', 'morgul_stalker', 'dunland_pyromancer', 'black_uruk', 'haradrim_lancer'],
      },
    ],
  },
];

export const RIVENDELL_BIOME = {
  id: 'rivendell',
  actNumber: 0,
  name: 'Rivendell — The Last Homely House',
  shortName: 'Rivendell',
  chambers: 1,
  bossId: null,
  layouts: [],
  bossLayout: null,
  palette: {
    bg: '#0c1824',
    floorA: '#2b3947',
    floorB: '#23303d',
    floorStroke: '#3c5064',
    wallTop: '#415364',
    wallSide: '#182430',
    trim: '#d4af37',
    ambientLight: 'rgba(244, 208, 111, 0.12)',
    brazierColor: '#fbbf24',
    particleColor: '#f4d06f',
    chasmGlow: 'rgba(45, 212, 191, 0.24)',
  },
  waves: [],
};
