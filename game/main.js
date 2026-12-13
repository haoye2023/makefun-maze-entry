// Lantern Maze: bootstrap. Opens the canvas, wires input and sound, runs the loop.
// With ?shot=start|play|mid|end&seed=N it stages a deterministic screenshot scene
// instead of a fresh title screen; with no query it is a normal game. The frame loop
// caps delta time so a slow frame never jumps the clock.

import { createGame, update, requestMove, clickCell, confirm, breakWall, restartLevel, togglePause } from './game.js';
import { createSound } from './audio.js';
import { createInput } from './input.js';
import { drawGame } from './render.js';
import { VIEW_W, VIEW_H } from './canvas.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 7) || 7;

const sound = createSound();
let game;
if (shotName) {
  game = stageShot(shotName, shotSeed);
} else {
  game = createGame(sound);
}

createInput(canvas, {
  move(dx, dy) {
    sound.unlock();
    requestMove(game, dx, dy);
  },
  click(px, py) {
    sound.unlock();
    clickCell(game, px, py);
  },
  confirm() {
    sound.unlock();
    confirm(game);
  },
  breakWall() {
    sound.unlock();
    breakWall(game);
  },
  restart() {
    sound.unlock();
    restartLevel(game);
  },
  pause() {
    togglePause(game);
  },
  mute() {
    sound.setMuted(!sound.isMuted());
  },
});

let last = performance.now();
let lastScreen = '';
let drawn = false;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  update(game, dt);
  drawGame(ctx, game, now);
  if (game.screen !== lastScreen) {
    lastScreen = game.screen;
    if (status) {
      status.textContent = game.screen === 'title'
        ? 'Lantern Maze title screen. Press Enter to begin.'
        : 'Level ' + (game.levelIndex + 1) + ', score ' + game.score + ', time ' + Math.floor(game.elapsed) + ' seconds.';
    }
  }
  if (!drawn) {
    drawn = true;
    window.__ready = true;
    window.__game = game;
  }
  requestAnimationFrame(frame);
}

canvas.width = VIEW_W;
canvas.height = VIEW_H;
requestAnimationFrame(frame);
