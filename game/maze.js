// Lantern Maze: maze generation and pathfinding.
// A maze is a square grid of odd size; 1 is a wall, 0 is open floor. The generator carves
// passages with a recursive backtracker, then braids a few loops so dead ends stay rare and
// the maze always offers a second route around a locked door. Seeds keep every run honest.

/** Small deterministic generator: the same seed always builds the same maze. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** True when (x, y) is a wall, or outside the maze entirely. */
export function isWall(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.size || y >= maze.size) return true;
  return maze.walls[y * maze.size + x] === 1;
}

function keyOf(x, y) {
  return x + ',' + y;
}

/** Breadth-first distances from `from` over open cells; `passable` may veto a cell. */
export function bfsDistances(maze, from, passable) {
  const dist = new Map();
  const queue = [from];
  dist.set(keyOf(from.x, from.y), 0);
  while (queue.length > 0) {
    const cell = queue.shift();
    const d = dist.get(keyOf(cell.x, cell.y));
    for (const step of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cell.x + step[0];
      const ny = cell.y + step[1];
      if (isWall(maze, nx, ny)) continue;
      const k = keyOf(nx, ny);
      if (dist.has(k)) continue;
      if (passable && !passable({ x: nx, y: ny })) continue;
      dist.set(k, d + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

/**
 * Shortest path from `from` to `to` as a list of cells (start excluded, target included),
 * or null when no route exists. `passable` may veto a cell (traps, wisps, locked doors).
 */
export function bfsPath(maze, from, to, passable) {
  if (from.x === to.x && from.y === to.y) return [];
  const dist = bfsDistances(maze, from, passable);
  if (!dist.has(keyOf(to.x, to.y))) return null;
  const path = [];
  let cell = { x: to.x, y: to.y };
  let d = dist.get(keyOf(cell.x, cell.y));
  while (d > 0) {
    path.unshift(cell);
    for (const step of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cell.x + step[0];
      const ny = cell.y + step[1];
      if (dist.get(keyOf(nx, ny)) === d - 1) {
        cell = { x: nx, y: ny };
        d -= 1;
        break;
      }
    }
  }
  return path;
}

/** Carve a maze of `size` (odd) from `seed`; braidChance opens loops out of dead ends. */
export function generateMaze(size, seed, braidChance) {
  const rng = mulberry32(seed);
  const walls = new Uint8Array(size * size).fill(1);
  const stack = [{ x: 1, y: 1 }];
  walls[1 * size + 1] = 0;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length > 0) {
    const cell = stack[stack.length - 1];
    const options = [];
    for (const dir of dirs) {
      const nx = cell.x + dir[0];
      const ny = cell.y + dir[1];
      if (nx > 0 && ny > 0 && nx < size - 1 && ny < size - 1 && walls[ny * size + nx] === 1) {
        options.push(dir);
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(rng() * options.length)];
    walls[(cell.y + dir[1] / 2) * size + (cell.x + dir[0] / 2)] = 0;
    walls[(cell.y + dir[1]) * size + (cell.x + dir[0])] = 0;
    stack.push({ x: cell.x + dir[0], y: cell.y + dir[1] });
  }
  const maze = { size, walls, start: { x: 1, y: 1 }, exit: { x: 1, y: 1 } };
  // Braid: knock a wall out of some dead ends so the maze has loops.
  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      if (walls[y * size + x] !== 0) continue;
      let open = 0;
      for (const step of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (walls[(y + step[1]) * size + (x + step[0])] === 0) open += 1;
      }
      if (open !== 1) continue;
      if (rng() >= braidChance) continue;
      const wallsAround = [];
      for (const step of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const wx = x + step[0];
        const wy = y + step[1];
        if (wx > 0 && wy > 0 && wx < size - 1 && wy < size - 1 && walls[wy * size + wx] === 1) {
          wallsAround.push({ x: wx, y: wy });
        }
      }
      if (wallsAround.length === 0) continue;
      const pick = wallsAround[Math.floor(rng() * wallsAround.length)];
      walls[pick.y * size + pick.x] = 0;
    }
  }
  // The exit is the open cell farthest from the entrance, so the run is a real journey.
  const dist = bfsDistances(maze, maze.start, null);
  let best = maze.start;
  let bestD = -1;
  for (const [k, d] of dist) {
    if (d > bestD) {
      bestD = d;
      const parts = k.split(',');
      best = { x: Number(parts[0]), y: Number(parts[1]) };
    }
  }
  maze.exit = best;
  return maze;
}
