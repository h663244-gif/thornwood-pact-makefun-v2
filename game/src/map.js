// The branching grove map: 7 levels of rooms ending in the boss.
// Each node lists the next-level nodes it connects to, so the road ahead is visible.
export function buildGroveMap() {
  const nodes = [
    { id: 0, level: 0, type: 'start', label: 'Grove Gate', x: 0, y: 1, next: [1, 2] },
    { id: 1, level: 1, type: 'combat', label: 'Wolf Den', x: 1, y: 0, next: [3, 4] },
    { id: 2, level: 1, type: 'combat', label: 'Wisp Hollow', x: 1, y: 2, next: [3, 4] },
    { id: 3, level: 2, type: 'combat', label: 'Briar Path', x: 2, y: 0, next: [5, 6] },
    { id: 4, level: 2, type: 'shrine', label: 'Old Shrine', x: 2, y: 2, next: [5, 6] },
    { id: 5, level: 3, type: 'elite', label: 'Hollow Oak', x: 3, y: 0, next: [7, 8] },
    { id: 6, level: 3, type: 'rest', label: 'Moonlit Pool', x: 3, y: 2, next: [7, 8] },
    { id: 7, level: 4, type: 'combat', label: 'Root Maze', x: 4, y: 0, next: [9, 10] },
    { id: 8, level: 4, type: 'combat', label: 'Fungal Glade', x: 4, y: 2, next: [9, 10] },
    { id: 9, level: 5, type: 'shrine', label: 'Sun Shrine', x: 5, y: 0, next: [11, 12] },
    { id: 10, level: 5, type: 'rest', label: 'Herbalist Hut', x: 5, y: 2, next: [11, 12] },
    { id: 11, level: 6, type: 'elite', label: 'Oak Sentinel', x: 6, y: 0, next: [13] },
    { id: 12, level: 6, type: 'combat', label: 'Thorn Thicket', x: 6, y: 2, next: [13] },
    { id: 13, level: 7, type: 'boss', label: 'Rot Mother', x: 7, y: 1, next: [] },
  ];
  return { nodes, byId: new Map(nodes.map((n) => [n.id, n])) };
}

export const ROOM_ICONS = { start: '✿', combat: '⚔', elite: '▲', rest: '☾', shrine: '◆', boss: '☠' };
export const ROOM_NAMES = { start: 'Grove Gate', combat: 'Combat', elite: 'Elite', rest: 'Rest', shrine: 'Shrine', boss: 'BOSS' };

/** Charms (relics) offered at shrines. */
export const CHARMS = [
  { id: 'sunstone', name: 'Sunstone', text: '+1 Sunlight on Summer turns.' },
  { id: 'briarCrown', name: 'Briar Crown', text: 'Start each combat with +4 Thorn.' },
  { id: 'mossCharm', name: 'Moss Charm', text: 'Heal 4 after winning a combat.' },
  { id: 'acornPouch', name: 'Acorn Pouch', text: '+10 Max HP, heal 10 now.' },
  { id: 'fireflyJar', name: 'Firefly Jar', text: 'Start each combat: all enemies take 3.' },
  { id: 'oakAmulet', name: 'Oak Amulet', text: 'Start each turn with +2 Block.' },
];
