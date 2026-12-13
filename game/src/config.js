// Salt & Signal — unit classes, terrain and the three campaign maps.
// Original setting: lighthouse keepers hold a flooded causeway against storm wraiths.
export const COLS = 12, ROWS = 9, TILE = 72;
export const TERRAIN = {
  '.': { name: 'Causeway', cost: 1, cover: 0, color: '#8a7a5c', top: '#a08c66' },
  '~': { name: 'Floodwater', cost: 2, cover: 0, wet: true, color: '#1d5f73', top: '#2a7d94' },
  'r': { name: 'Reef cover', cost: 1, cover: 25, color: '#6e6a58', top: '#8f8a70' },
  '^': { name: 'High rock', cost: 2, cover: 10, high: true, color: '#5d5a6e', top: '#7d7994' },
  '#': { name: 'Broken wall', cost: 99, cover: 0, block: true, color: '#4a4458', top: '#655e78' },
  '*': { name: 'Brine bramble', cost: 1, cover: 0, hazard: 4, color: '#3f6b4f', top: '#55855f' },
  'B': { name: 'Signal beacon', cost: 1, cover: 15, beacon: true, color: '#7a5c2e', top: '#a37c3a' },
};
export const CLASSES = {
  warden:    { name: 'Warden',     hp: 30, move: 4, range: [1,1], dmg: 9,  hit: 90, color: '#e8b64c', dark: '#8a5f14',
               weapon: 'Breakwater maul', ability: 'Shove', abilityText: 'Push a foe 2 tiles. Water & bramble punish the landing.' },
  lanternist:{ name: 'Lanternist', hp: 20, move: 4, range: [2,3], dmg: 6,  hit: 85, color: '#ffd97a', dark: '#a67c1e',
               weapon: 'Signal flare', ability: 'Mark', abilityText: 'Mark a foe: +25 hit vs it, and allies deal +4 damage to it.' },
  harpooner: { name: 'Harpooner',  hp: 22, move: 5, range: [2,4], dmg: 8,  hit: 80, color: '#5fd4c4', dark: '#1e7a6e',
               weapon: 'Tide harpoon', ability: 'Reel In', abilityText: 'Drag a foe 2 tiles toward you, out of cover.' },
  tidecaller:{ name: 'Tidecaller', hp: 21, move: 4, range: [1,2], dmg: 5,  hit: 85, color: '#7ab8ff', dark: '#2e5fa3',
               weapon: 'Brine lash', ability: 'Mend & Ward', abilityText: 'Heal an ally 10 and give them a 6-point ward shield.' },
  sparkwright:{ name: 'Sparkwright', hp: 19, move: 4, range: [2,3], dmg: 7, hit: 82, color: '#ff9d5c', dark: '#a34d14',
               weapon: 'Storm coil', ability: 'Chain Spark', abilityText: 'Lightning arcs to foes near the target. Wet foes take +5.' },
  husk:      { name: 'Drowned Husk', hp: 18, move: 3, range: [1,1], dmg: 7,  hit: 75, color: '#9aa78e', dark: '#4c5744', weapon: 'Rust hook' },
  skitter:   { name: 'Skitter',      hp: 13, move: 6, range: [1,1], dmg: 6,  hit: 85, color: '#c4e08a', dark: '#5f7a2e', weapon: 'Glass claws' },
  archer:    { name: 'Brine Archer', hp: 15, move: 4, range: [2,4], dmg: 7,  hit: 78, color: '#b48ae0', dark: '#5c3a8a', weapon: 'Salt bow' },
  maw:       { name: 'Causeway Maw', hp: 34, move: 3, range: [1,1], dmg: 11, hit: 72, color: '#e07a7a', dark: '#8a2e2e', weapon: 'Crushing jaw' },
  herald:    { name: 'Storm Herald', hp: 42, move: 4, range: [1,3], dmg: 10, hit: 82, color: '#f2f2ff', dark: '#4a4a8a', weapon: 'Tempest spear' },
};
export const MAPS = [
  { name: 'Map 1 · The Drowned Causeway', objective: 'Defeat every wraith', brief: 'Floodwater slows movement and leaves units Wet. Reef gives cover; high rock extends range.',
    rows: ['....~~......','..r.~~..r...','....~~..##..','.^..~~......','....~~.*..^.','..r.~~......','....~~..r...','....~~...#..','....~~......'],
    heroes: [['warden',1,4],['lanternist',2,2],['harpooner',1,6],['tidecaller',0,4],['sparkwright',2,7]],
    foes: [['husk',8,3],['husk',9,5],['skitter',10,1],['archer',10,7],['skitter',8,7],['husk',10,4]] },
  { name: 'Map 2 · Beacon of Low Water', objective: 'Hold the beacon 3 rounds — or defeat every wraith', brief: 'End a round with a keeper on the beacon to charge the signal. Bramble bites anything shoved into it.',
    rows: ['..~~....~~..','.r~~..r.~~^.','..~~.##.~~..','.....*......','..r..B...r..','.....*..##..','.^..~~......','..r.~~..r...','....~~....^.'],
    heroes: [['warden',1,4],['lanternist',2,2],['harpooner',1,6],['tidecaller',0,4],['sparkwright',2,7]],
    foes: [['skitter',9,1],['archer',10,3],['husk',9,5],['maw',10,4],['skitter',8,7],['archer',11,7],['husk',8,2]] },
  { name: 'Map 3 · The Herald at High Tide', objective: 'Defeat the Storm Herald', brief: 'The Herald strikes from three tiles away. Mark it, ward the Warden, and chain sparks through wet foes.',
    rows: ['~~...##...~~','~~.r....r.~~','....^^^^....','..r......r..','.*...BB...*.','..r......r..','....~~~~....','.r..~~~~..r.','....~~~~....'],
    heroes: [['warden',5,7],['lanternist',4,8],['harpooner',7,7],['tidecaller',6,8],['sparkwright',3,7]],
    foes: [['herald',5,2],['maw',7,3],['archer',2,2],['archer',9,2],['skitter',4,4],['skitter',7,4],['husk',5,3]] },
];
export function makeUnit(cls, side, x, y, id) {
  const c = CLASSES[cls];
  return { id, cls, side, x, y, hp: c.hp, maxHp: c.hp, shield: 0, marked: 0, acted: false, moved: false, alive: true, flash: 0, dx: 0, dy: 0 };
}
