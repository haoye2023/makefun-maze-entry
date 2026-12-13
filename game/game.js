// Lantern Maze: the game itself. A state machine (title, play, level-clear, all-clear)
// over a maze full of doors, traps, wisps and light-orbs. The rules: orbs are worth 100,
// keys open locked doors, spikes cost 5 seconds and 50 points, a wisp's touch sends you
// back to the entrance (you keep the points you earned), and finishing a level fast pays.
// A locked door never blocks the maze for good: the maze is braided, so a way around exists.

import { isWall } from './maze.js';
import { levelCount } from './levels.js';
import { startMove, updatePlayer, resetPlayer } from './player.js';
import { computeLayout, cellFromPixel } from './render.js';
import { startLevel, markExplored, doorAt, wispAt, findRoute } from './setup.js';

const WISP_STEP = 0.45;
const CONFETTI_COLORS = ['#ffd24a', '#8dff9e', '#6ee7ff', '#ff9ecf', '#fff3cf'];

function setMessage(g, text) {
  g.message = text;
  g.messageT = 2.5;
}

/** A fresh game: level 1 built behind the title screen. */
export function createGame(sound, seed) {
  const g = {
    sound,
    baseSeed: seed === undefined ? (Date.now() % 2147483647) | 0 : seed,
    screen: 'title',
    paused: false,
    levelIndex: 0,
    level: null,
    maze: null,
    explored: null,
    player: null,
    orbs: [],
    keys: [],
    doors: [],
    traps: [],
    wisps: [],
    score: 0,
    steps: 0,
    elapsed: 0,
    levelTime: 0,
    charges: 0,
    keyCount: 0,
    confetti: [],
    message: '',
    messageT: 0,
    shakeT: 0,
    lastStats: null,
    instant: false,
    pendingPath: null,
    orbsGot: 0,
    keysUsed: 0,
  };
  startLevel(g, 0);
  g.screen = 'title';
  return g;
}

function onEnterCell(g) {
  const p = g.player;
  markExplored(g, p.x, p.y);
  for (const orb of g.orbs) {
    if (!orb.taken && orb.x === p.x && orb.y === p.y) {
      orb.taken = true; g.score += 100; g.orbsGot += 1;
      g.sound.orb();
      setMessage(g, 'Light orb! +100');
    }
  }
  for (const key of g.keys) {
    if (!key.taken && key.x === p.x && key.y === p.y) {
      key.taken = true; g.keyCount += 1; g.score += 50;
      g.sound.key();
      setMessage(g, 'Key found! +50');
    }
  }
  for (const trap of g.traps) {
    if (trap.armed && trap.x === p.x && trap.y === p.y) {
      trap.armed = false;
      g.elapsed += 5;
      g.levelTime += 5;
      g.score = Math.max(0, g.score - 50);
      g.shakeT = 0.4;
      g.sound.trap();
      setMessage(g, 'Spike trap! +5s, -50');
    }
  }
  if (p.x === g.maze.exit.x && p.y === g.maze.exit.y) {
    levelComplete(g);
    return;
  }
  if (wispAt(g, p.x, p.y)) wispHit(g);
}

/** One step toward (dx, dy): true when the player moves, false on a wall or locked door. */
export function attemptStep(g, dx, dy) {
  const p = g.player;
  const nx = p.x + dx;
  const ny = p.y + dy;
  p.face = { dx, dy };
  if (isWall(g.maze, nx, ny)) {
    g.shakeT = 0.22;
    g.sound.bump();
    return false;
  }
  const door = doorAt(g, nx, ny);
  if (door && door.locked) {
    if (g.keyCount > 0) {
      g.keyCount -= 1; g.keysUsed += 1; door.locked = false; g.score += 25;
      g.sound.door();
      setMessage(g, 'Door unlocked! +25');
    } else {
      g.shakeT = 0.22;
      g.sound.bump();
      setMessage(g, 'Locked — find a key');
      return false;
    }
  }
  g.steps += 1;
  if (g.instant) {
    p.x = nx;
    p.y = ny;
    p.fromX = nx;
    p.fromY = ny;
    p.toX = nx;
    p.toY = ny;
    p.t = 1;
    p.moving = false;
    onEnterCell(g);
  } else {
    startMove(p, nx, ny);
    g.sound.step();
  }
  return true;
}

/** The player asked to move: clears any click-to-move path and steps once. */
export function requestMove(g, dx, dy) {
  if (g.screen !== 'play' || g.paused || g.player.moving) return;
  g.pendingPath = null;
  attemptStep(g, dx, dy);
}

function spawnConfetti(g) {
  for (let i = 0; i < 90; i += 1) {
    g.confetti.push({
      x: 320 + Math.random() * 640,
      y: 120 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 160,
      vy: 40 + Math.random() * 120,
      size: 5 + Math.random() * 6,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      life: 2.5,
    });
  }
}

function levelComplete(g) {
  const bonus = Math.max(200, 1200 - 12 * Math.floor(g.levelTime));
  g.score += bonus;
  g.lastStats = { time: g.levelTime, steps: g.steps, orbs: g.orbsGot, keysUsed: g.keysUsed, bonus };
  g.screen = 'level';
  g.pendingPath = null;
  spawnConfetti(g);
  g.sound.win();
}

function wispHit(g) {
  resetPlayer(g.player, g.maze.start.x, g.maze.start.y);
  g.score = Math.max(0, g.score - 100);
  g.shakeT = 0.5;
  g.pendingPath = null;
  g.sound.wisp();
  setMessage(g, 'A wisp caught you! Back to the start. -100');
}

function updateWisps(g, dt) {
  for (const wisp of g.wisps) {
    wisp.timer += dt;
    if (wisp.timer < WISP_STEP) continue;
    wisp.timer = 0;
    const nx = wisp.axis === 'x' ? wisp.x + wisp.dir : wisp.x;
    const ny = wisp.axis === 'y' ? wisp.y + wisp.dir : wisp.y;
    const door = doorAt(g, nx, ny);
    if (isWall(g.maze, nx, ny) || (door && door.locked)) {
      wisp.dir *= -1;
      continue;
    }
    wisp.x = nx;
    wisp.y = ny;
    if (wisp.x === g.player.x && wisp.y === g.player.y) wispHit(g);
  }
}

/** Advance the game by `dt` seconds: timers, tweens, wisps, click-to-move. */
export function update(g, dt) {
  if (g.messageT > 0) g.messageT -= dt;
  if (g.shakeT > 0) g.shakeT = Math.max(0, g.shakeT - dt);
  if (g.confetti.length > 0) {
    for (const p of g.confetti) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt;
    }
    g.confetti = g.confetti.filter((p) => p.life > 0 && p.y < 740);
  }
  if (g.screen !== 'play' || g.paused) return;
  g.elapsed += dt;
  g.levelTime += dt;
  if (g.player.moving) {
    if (updatePlayer(g.player, dt)) onEnterCell(g);
  } else if (g.pendingPath && g.pendingPath.length > 0) {
    const next = g.pendingPath[0];
    const moved = attemptStep(g, next.x - g.player.x, next.y - g.player.y);
    if (moved) g.pendingPath.shift();
    else g.pendingPath = null;
  }
  updateWisps(g, dt);
}

/** Break the wall the player faces, spending one charge. */
export function breakWall(g) {
  if (g.screen !== 'play' || g.paused) return;
  const p = g.player;
  const nx = p.x + p.face.dx;
  const ny = p.y + p.face.dy;
  if (nx <= 0 || ny <= 0 || nx >= g.maze.size - 1 || ny >= g.maze.size - 1) {
    setMessage(g, 'The outer wall holds firm');
    g.sound.bump();
    return;
  }
  if (!isWall(g.maze, nx, ny)) {
    setMessage(g, 'No wall ahead to break');
    return;
  }
  if (g.charges <= 0) {
    setMessage(g, 'No wall-break charges left');
    g.sound.bump();
    return;
  }
  g.maze.walls[ny * g.maze.size + nx] = 0;
  g.charges -= 1;
  markExplored(g, nx, ny);
  g.shakeT = 0.3;
  g.sound.breakWall();
  setMessage(g, 'Wall broken! ' + g.charges + ' charge' + (g.charges === 1 ? '' : 's') + ' left');
}

/** Click handling: advance panels, or walk to the clicked cell by the shortest safe route. */
export function clickCell(g, px, py) {
  if (g.screen !== 'play') {
    confirm(g);
    return;
  }
  if (g.paused) return;
  const layout = computeLayout(g.maze.size);
  const cell = cellFromPixel(layout, px, py);
  if (!cell || cell.x < 0 || cell.y < 0 || cell.x >= g.maze.size || cell.y >= g.maze.size) return;
  if (cell.x === g.player.x && cell.y === g.player.y) return;
  const path = findRoute(g, { x: g.player.x, y: g.player.y }, cell);
  if (path && path.length > 0) {
    g.pendingPath = path;
    g.sound.click();
  }
}

/** Enter or click to advance: title to play, level-clear to the next maze, done to replay. */
export function confirm(g) {
  if (g.screen === 'title') {
    g.score = 0;
    g.steps = 0;
    g.elapsed = 0;
    startLevel(g, 0);
    g.sound.click();
  } else if (g.screen === 'level') {
    if (g.levelIndex + 1 < levelCount()) startLevel(g, g.levelIndex + 1);
    else g.screen = 'done';
    g.sound.click();
  } else if (g.screen === 'done') {
    g.score = 0;
    g.steps = 0;
    g.elapsed = 0;
    startLevel(g, 0);
    g.sound.click();
  }
}

/** Restart the current level, keeping the score earned so far. */
export function restartLevel(g) {
  if (g.screen !== 'play') return;
  startLevel(g, g.levelIndex);
  setMessage(g, 'Level restarted');
}

/** Pause and resume. */
export function togglePause(g) {
  if (g.screen === 'play') g.paused = !g.paused;
}
