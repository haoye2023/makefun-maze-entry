// Lantern Maze: the player. Movement is cell to cell with a short tween (~120ms) so the
// lantern glides instead of jumping, but the game logic always works in whole cells.
// The easing is smoothstep, so each step lands softly.

export const MOVE_MS = 120;

/** A fresh player standing on (x, y), facing down the corridor. */
export function createPlayer(x, y) {
  return {
    x, y, // current cell
    fromX: x, fromY: y, // tween start cell
    toX: x, toY: y, // tween target cell
    t: 1, // tween progress 0..1; 1 means standing still
    face: { dx: 0, dy: 1 },
    moving: false,
  };
}

/** Begin gliding to the next cell (assumed open). */
export function startMove(player, nx, ny) {
  player.fromX = player.x;
  player.fromY = player.y;
  player.toX = nx;
  player.toY = ny;
  player.face = { dx: nx - player.x, dy: ny - player.y };
  player.t = 0;
  player.moving = true;
}

/**
 * Advance the tween by `dt` seconds. Returns true on the frame the glide lands, so the
 * game can process the new cell exactly once.
 */
export function updatePlayer(player, dt) {
  if (!player.moving) return false;
  player.t += dt / (MOVE_MS / 1000);
  if (player.t >= 1) {
    player.t = 1;
    player.x = player.toX;
    player.y = player.toY;
    player.moving = false;
    return true;
  }
  return false;
}

/** The player's drawn cell position, mid-glide between two cells. */
export function drawPosition(player) {
  const t = player.t < 1 ? player.t : 1;
  const ease = t * t * (3 - 2 * t);
  return {
    x: player.fromX + (player.toX - player.fromX) * ease,
    y: player.fromY + (player.toY - player.fromY) * ease,
  };
}

/** Drop the player back at the entrance, standing still. */
export function resetPlayer(player, x, y) {
  player.x = x;
  player.y = y;
  player.fromX = x;
  player.fromY = y;
  player.toX = x;
  player.toY = y;
  player.t = 1;
  player.moving = false;
  player.face = { dx: 0, dy: 1 };
}
