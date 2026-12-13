// Lantern Maze: the shared canvas geometry and tiny drawing helpers. The game draws on
// one fixed 1280x720 canvas; the HUD sits on top, the maze on the left, the map sidebar
// on the right. Both the maze renderer and the HUD/panel code read these same numbers,
// so the two halves of the screen can never drift apart.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const HUD_H = 64;
export const MAZE_X = 16;
export const MAZE_Y = 80;
export const MAZE_W = 1000;
export const MAZE_H = 624;
export const SIDE_X = 1032;
export const SIDE_W = 232;

/** A rounded rectangle path, ready to fill or stroke. */
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Seconds as mm:ss for the HUD and the level-clear panel. */
export function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
