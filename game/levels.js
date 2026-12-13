// Lantern Maze: the eight levels. Each level grows the maze and adds more of everything
// that can go wrong: more locked doors to open, more spike traps to dodge, more wisps on
// patrol. `par` is the target time in seconds for a full level bonus; beat it for the max.

export const LEVELS = [
  { name: 'First Light', size: 15, keys: 1, doors: 1, traps: 2, wisps: 0, orbs: 6, charges: 2, par: 45 },
  { name: 'Ember Hall', size: 17, keys: 1, doors: 2, traps: 3, wisps: 1, orbs: 8, charges: 2, par: 60 },
  { name: 'Winding Dark', size: 19, keys: 2, doors: 2, traps: 4, wisps: 1, orbs: 10, charges: 3, par: 75 },
  { name: 'Locked Gallery', size: 21, keys: 2, doors: 3, traps: 5, wisps: 1, orbs: 12, charges: 3, par: 90 },
  { name: 'Thorn Vault', size: 23, keys: 2, doors: 3, traps: 6, wisps: 2, orbs: 14, charges: 3, par: 110 },
  { name: 'Wisp Warren', size: 25, keys: 3, doors: 4, traps: 7, wisps: 2, orbs: 16, charges: 4, par: 130 },
  { name: 'Deep Lantern', size: 27, keys: 3, doors: 4, traps: 8, wisps: 3, orbs: 18, charges: 4, par: 150 },
  { name: 'The Last Door', size: 31, keys: 3, doors: 5, traps: 10, wisps: 3, orbs: 20, charges: 5, par: 180 },
];

/** The definition for level `index` (0-based), or null past the last level. */
export function levelFor(index) {
  if (index < 0 || index >= LEVELS.length) return null;
  return LEVELS[index];
}

/** How many levels the game has. */
export function levelCount() {
  return LEVELS.length;
}
