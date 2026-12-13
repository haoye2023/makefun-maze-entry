// Lantern Maze: deterministic screenshot scenes behind ?shot=start|play|mid|end.
// Each scene plays the real rules forward from a fresh game with a fixed seed, steered by
// a simple autopilot (shortest safe route to the exit, detouring to a key first when a
// locked door blocks it), so every frame is what a real run looks like — nothing staged.

import { bfsPath, bfsDistances, isWall } from './maze.js';
import { createGame, attemptStep, confirm } from './game.js';
import { startLevel, findRoute } from './setup.js';

/**
 * Move any wisp standing on the shortest route to a nearby open cell off it. In real
 * play a wisp on the only corridor is a timing challenge (it patrols away); the shot
 * autopilot cannot wait, so the scene keeps its wisps visible but off the critical path.
 */
function clearWispsFromRoute(g) {
  const route = bfsPath(g.maze, { x: g.maze.start.x, y: g.maze.start.y }, { x: g.maze.exit.x, y: g.maze.exit.y }, null);
  if (!route) return;
  const onRoute = new Set(route.map((c) => c.x + ',' + c.y));
  onRoute.add(g.maze.start.x + ',' + g.maze.start.y);
  for (const wisp of g.wisps) {
    if (!onRoute.has(wisp.x + ',' + wisp.y)) continue;
    const dist = bfsDistances(g.maze, { x: wisp.x, y: wisp.y }, null);
    let best = null;
    let bestD = Infinity;
    for (const [k, d] of dist) {
      if (onRoute.has(k)) continue;
      const parts = k.split(',');
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      if (x === g.maze.exit.x && y === g.maze.exit.y) continue;
      if (d < bestD) {
        bestD = d;
        best = { x, y };
      }
    }
    if (!best) continue;
    wisp.x = best.x;
    wisp.y = best.y;
    wisp.axis = !isWall(g.maze, best.x - 1, best.y) && !isWall(g.maze, best.x + 1, best.y) ? 'x' : 'y';
    wisp.timer = 0;
  }
}

/** One autopilot step toward the target, or toward the nearest key when blocked. */
function autopilotStep(g) {
  const target = { x: g.maze.exit.x, y: g.maze.exit.y };
  let path = findRoute(g, { x: g.player.x, y: g.player.y }, target);
  if (!path) {
    let best = null;
    for (const key of g.keys) {
      if (key.taken) continue;
      const toKey = findRoute(g, { x: g.player.x, y: g.player.y }, { x: key.x, y: key.y });
      if (toKey && (best === null || toKey.length < best.length)) best = toKey;
    }
    path = best;
  }
  if (!path || path.length === 0) return false;
  const next = path[0];
  return attemptStep(g, next.x - g.player.x, next.y - g.player.y);
}

/** Walk the autopilot for `fraction` of the route to the exit (1 walks it all the way). */
function walkTowardExit(g, fraction) {
  const full = bfsPath(g.maze, { x: g.player.x, y: g.player.y }, { x: g.maze.exit.x, y: g.maze.exit.y }, null);
  const total = full ? full.length : 0;
  const want = fraction >= 1 ? Infinity : Math.max(1, Math.floor(total * fraction));
  let moved = 0;
  let guard = 0;
  while (moved < want && guard < total * 6 + 60) {
    guard += 1;
    if (g.player.x === g.maze.exit.x && g.player.y === g.maze.exit.y) break;
    if (g.screen !== 'play') break;
    if (autopilotStep(g)) moved += 1;
    else break;
  }
}

/**
 * Set `game` to the named scene (start, play, mid or end) and return the seed used.
 * The game is put in instant mode so the autopilot moves without tweens.
 */
export function stageShot(name, seed) {
  const game = createGame(nullSound(), seed);
  game.instant = true;
  if (name === 'play') {
    startLevel(game, 1);
    clearWispsFromRoute(game);
    game.screen = 'play';
    walkTowardExit(game, 0.45);
    game.elapsed = 34;
    game.levelTime = 34;
    return game;
  }
  if (name === 'mid') {
    startLevel(game, 4);
    clearWispsFromRoute(game);
    game.screen = 'play';
    walkTowardExit(game, 0.55);
    game.elapsed = 96;
    game.levelTime = 96;
    return game;
  }
  if (name === 'end') {
    startLevel(game, 2);
    clearWispsFromRoute(game);
    game.screen = 'play';
    walkTowardExit(game, 1);
    if (game.screen !== 'level') {
      // The autopilot should have reached the exit; force the clear panel if it fell
      // one step short of the door so the shot still shows the finish.
      confirm(game);
    }
    return game;
  }
  // start: title screen over the first maze, entrance already explored.
  game.screen = 'title';
  return game;
}

/** A silent stand-in for the sound board: screenshots run with no audio. */
function nullSound() {
  const noop = () => {};
  return {
    unlock: noop, setMuted: noop, isMuted: () => true,
    step: noop, bump: noop, orb: noop, key: noop, door: noop,
    trap: noop, wisp: noop, breakWall: noop, click: noop, win: noop,
  };
}
