// Lantern Maze: keyboard and mouse input. The canvas is 1280x720 inside; mouse clicks
// arrive as canvas pixels and the game turns them into a cell. Keys are handled here so
// the game logic never touches the DOM. Held keys do not repeat a move.

const MOVE_KEYS = {
  ArrowUp: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
  KeyW: { dx: 0, dy: -1 },
  KeyS: { dx: 0, dy: 1 },
  KeyA: { dx: -1, dy: 0 },
  KeyD: { dx: 1, dy: 0 },
};

/**
 * Wire the canvas and keyboard. `handlers` gets: move(dx, dy), click(px, py),
 * confirm(), breakWall(), restart(), pause(), mute(). Returns a detach function.
 */
export function createInput(canvas, handlers) {
  function onKeyDown(event) {
    if (event.repeat) {
      if (MOVE_KEYS[event.code]) event.preventDefault();
      return;
    }
    const move = MOVE_KEYS[event.code];
    if (move) {
      event.preventDefault();
      handlers.move(move.dx, move.dy);
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      handlers.confirm();
      return;
    }
    if (event.code === 'KeyB') {
      handlers.breakWall();
      return;
    }
    if (event.code === 'KeyR') {
      handlers.restart();
      return;
    }
    if (event.code === 'KeyP' || event.code === 'Escape') {
      handlers.pause();
      return;
    }
    if (event.code === 'KeyM') {
      handlers.mute();
    }
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    handlers.click(px, py);
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('contextmenu', onContextMenu);
  return function detach() {
    window.removeEventListener('keydown', onKeyDown);
    canvas.removeEventListener('mousedown', onMouseDown);
    canvas.removeEventListener('contextmenu', onContextMenu);
  };
}
