// Lantern Maze: building one level. A level is a seeded maze with its doors on the
// route, its keys before them, and its orbs, traps and wisps scattered on open floor.
// This file also holds the route finder the click-to-move and the screenshot autopilot
// share: it tries the kindest route first and only walks through a trap or a wisp when
// the walls leave no other way. Nothing here touches the screen.

import { generateMaze, isWall, bfsPath } from './maze.js';
import { levelFor } from './levels.js';
import { createPlayer } from './player.js';

function randomFloor(rng, maze, avoid) {
  for (let tries = 0; tries < 400; tries += 1) {
    const x = 1 + Math.floor(rng() * (maze.size - 2));
    const y = 1 + Math.floor(rng() * (maze.size - 2));
    if (isWall(maze, x, y)) continue;
    if (avoid.has(x + ',' + y)) continue;
    return { x, y };
  }
  return null;
}

/** The locked door on (x, y), or null. */
export function doorAt(g, x, y) {
  for (const door of g.doors) if (door.x === x && door.y === y) return door;
  return null;
}

/** The wisp on (x, y), or null. */
export function wispAt(g, x, y) {
  for (const wisp of g.wisps) if (wisp.x === x && wisp.y === y) return wisp;
  return null;
}

/** Mark a cell and its neighbours as explored for the fog of war and the minimap. */
export function markExplored(g, x, y) {
  const size = g.maze.size;
  for (let dy = -2; dy <= 2; dy += 1) {
    for (let dx = -2; dx <= 2; dx += 1) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < size && ny < size) g.explored[ny * size + nx] = 1;
    }
  }
}

/**
 * Shortest safe route from `from` to `to`, trying the kindest route first: one that
 * avoids traps, wisps and locked doors, then one that only avoids wisps and locked
 * doors, then one that only avoids locked doors. A trap or a wisp can always be walked
 * through at a price, so a route exists whenever the walls allow one.
 */
export function findRoute(g, from, to) {
  const locked = (c) => {
    const d = doorAt(g, c.x, c.y);
    return d !== null && d.locked && g.keyCount === 0;
  };
  const trap = (c) => {
    for (const t of g.traps) if (t.armed && t.x === c.x && t.y === c.y) return true;
    return false;
  };
  const wisp = (c) => wispAt(g, c.x, c.y) !== null;
  const variants = [
    (c) => !locked(c) && !trap(c) && !wisp(c),
    (c) => !locked(c) && !wisp(c),
    (c) => !locked(c),
  ];
  for (const passable of variants) {
    const path = bfsPath(g.maze, from, to, passable);
    if (path) return path;
  }
  return null;
}

/** Build level `index` into `g`: maze, doors on the route, keys before them, hazards. */
export function startLevel(g, index) {
  const def = levelFor(index);
  const seed = g.baseSeed + index * 7919;
  let rngState = seed >>> 0;
  const rng = () => {
    rngState |= 0;
    rngState = (rngState + 0x6d2b79f5) | 0;
    let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const maze = generateMaze(def.size, seed, 0.35);
  g.levelIndex = index;
  g.level = def;
  g.maze = maze;
  g.explored = new Uint8Array(def.size * def.size);
  g.player = createPlayer(maze.start.x, maze.start.y);
  g.orbs = [];
  g.keys = [];
  g.doors = [];
  g.traps = [];
  g.wisps = [];
  g.charges = def.charges;
  g.keyCount = 0;
  g.levelTime = 0;
  g.orbsGot = 0;
  g.keysUsed = 0;
  g.pendingPath = null;
  g.confetti = [];
  g.lastStats = null;
  const avoid = new Set([maze.start.x + ',' + maze.start.y, maze.exit.x + ',' + maze.exit.y]);
  const path = bfsPath(maze, maze.start, maze.exit, null) || [];
  // Doors sit on the route, keys before them, so a key always opens the way forward.
  for (let i = 0; i < def.doors; i += 1) {
    const at = Math.floor(path.length * (0.45 + 0.2 * i));
    const cell = path[Math.min(at, path.length - 1)];
    if (!cell) break;
    g.doors.push({ x: cell.x, y: cell.y, locked: true });
    avoid.add(cell.x + ',' + cell.y);
  }
  for (let i = 0; i < def.keys; i += 1) {
    const at = Math.floor(path.length * (0.18 + 0.14 * i));
    const cell = path[Math.min(at, path.length - 1)] || randomFloor(rng, maze, avoid);
    if (!cell) break;
    g.keys.push({ x: cell.x, y: cell.y, taken: false });
    avoid.add(cell.x + ',' + cell.y);
  }
  for (let i = 0; i < def.orbs; i += 1) {
    const cell = randomFloor(rng, maze, avoid);
    if (!cell) break;
    g.orbs.push({ x: cell.x, y: cell.y, taken: false });
    avoid.add(cell.x + ',' + cell.y);
  }
  for (let i = 0; i < def.traps; i += 1) {
    const cell = randomFloor(rng, maze, avoid);
    if (!cell) break;
    g.traps.push({ x: cell.x, y: cell.y, armed: true });
    avoid.add(cell.x + ',' + cell.y);
  }
  for (let i = 0; i < def.wisps; i += 1) {
    const cell = randomFloor(rng, maze, avoid);
    if (!cell) break;
    const horizontal = !isWall(maze, cell.x - 1, cell.y) && !isWall(maze, cell.x + 1, cell.y);
    g.wisps.push({ x: cell.x, y: cell.y, axis: horizontal ? 'x' : 'y', dir: 1, timer: 0, phase: rng() * 6.28 });
    avoid.add(cell.x + ',' + cell.y);
  }
  markExplored(g, maze.start.x, maze.start.y);
  g.screen = 'play';
}
