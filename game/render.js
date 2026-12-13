// Lantern Maze: the maze itself on screen. One canvas, 1280x720, all art drawn in code:
// stone walls, a warm lantern glow around the player, a pulsing exit, and a darkness
// that lifts as the lantern passes. No images, no external fonts. The HUD, minimap and
// panels live in hud.js; this file only draws the dungeon and its creatures.

import { isWall } from './maze.js';
import { drawPosition } from './player.js';
import { VIEW_W, VIEW_H, MAZE_X, MAZE_Y, MAZE_W, MAZE_H, SIDE_X, SIDE_W, fmtTime } from './canvas.js';
import { drawHud, drawMinimap, drawConfetti, drawPanel } from './hud.js';

/** Pixel geometry for a maze of `size`: cell size, origin, minimap geometry. */
export function computeLayout(size) {
  const cell = Math.max(14, Math.floor(Math.min(MAZE_W / size, MAZE_H / size)));
  const ox = MAZE_X + Math.floor((MAZE_W - cell * size) / 2);
  const oy = MAZE_Y + Math.floor((MAZE_H - cell * size) / 2);
  const mapCell = Math.max(3, Math.floor(216 / size));
  const mapX = SIDE_X + Math.floor((SIDE_W - mapCell * size) / 2);
  return { cell, ox, oy, mapCell, mapX, mapY: 132 };
}

/** The maze cell under canvas pixel (px, py), or null outside the maze. */
export function cellFromPixel(layout, px, py) {
  const x = Math.floor((px - layout.ox) / layout.cell);
  const y = Math.floor((py - layout.oy) / layout.cell);
  if (x < 0 || y < 0) return null;
  return { x, y };
}

function shade(x, y) {
  return ((x * 31 + y * 17) % 5) * 3;
}

function drawMaze(ctx, g, layout) {
  const { maze, explored } = g;
  const { cell, ox, oy } = layout;
  for (let y = 0; y < maze.size; y += 1) {
    for (let x = 0; x < maze.size; x += 1) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      const seen = explored[y * maze.size + x] === 1;
      if (isWall(maze, x, y)) {
        const v = shade(x, y);
        ctx.fillStyle = seen ? 'rgb(' + (44 + v) + ',' + (50 + v) + ',' + (64 + v) + ')' : '#12141a';
        ctx.fillRect(px, py, cell, cell);
        if (seen) {
          ctx.fillStyle = 'rgba(255,255,255,0.10)';
          ctx.fillRect(px, py, cell, 2);
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(px, py + cell - 2, cell, 2);
        }
      } else {
        const v = (x + y) % 2 === 0 ? 24 : 27;
        ctx.fillStyle = seen ? 'rgb(' + v + ',' + (v + 3) + ',' + (v + 9) + ')' : '#0e1015';
        ctx.fillRect(px, py, cell, cell);
      }
    }
  }
}

function drawExit(ctx, g, layout, now) {
  const { cell, ox, oy } = layout;
  const cx = ox + (g.maze.exit.x + 0.5) * cell;
  const cy = oy + (g.maze.exit.y + 0.5) * cell;
  const pulse = 0.75 + 0.25 * Math.sin(now / 300);
  const r = cell * 0.42 * pulse;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 1.4);
  glow.addColorStop(0, 'rgba(141,255,158,0.55)');
  glow.addColorStop(1, 'rgba(141,255,158,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cell * 1.4, cy - cell * 1.4, cell * 2.8, cell * 2.8);
  ctx.fillStyle = '#8dff9e';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd24a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0b0d12';
  ctx.font = 'bold ' + Math.max(11, Math.floor(cell * 0.5)) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', cx, cy + 0.5);
}

function drawEntities(ctx, g, layout, now) {
  const { cell, ox, oy } = layout;
  const at = (x, y) => ({ cx: ox + (x + 0.5) * cell, cy: oy + (y + 0.5) * cell });
  for (const door of g.doors) {
    if (!door.locked) continue;
    const { cx, cy } = at(door.x, door.y);
    ctx.fillStyle = '#8a6a3b';
    ctx.fillRect(cx - cell * 0.32, cy - cell * 0.42, cell * 0.64, cell * 0.84);
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - cell * 0.05, cy, cell * 0.1, cell * 0.16);
  }
  for (const trap of g.traps) {
    if (!trap.armed) continue;
    const { cx, cy } = at(trap.x, trap.y);
    ctx.fillStyle = '#e5484d';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * cell * 0.22 - cell * 0.09, cy + cell * 0.2);
      ctx.lineTo(cx + i * cell * 0.22, cy - cell * 0.22);
      ctx.lineTo(cx + i * cell * 0.22 + cell * 0.09, cy + cell * 0.2);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (const orb of g.orbs) {
    if (orb.taken) continue;
    const { cx, cy } = at(orb.x, orb.y);
    const tw = 0.7 + 0.3 * Math.sin(now / 240 + orb.x + orb.y);
    ctx.fillStyle = 'rgba(110,231,255,' + tw.toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const key of g.keys) {
    if (key.taken) continue;
    const { cx, cy } = at(key.x, key.y);
    ctx.strokeStyle = '#ffd24a';
    ctx.lineWidth = Math.max(2, cell * 0.08);
    ctx.beginPath();
    ctx.arc(cx - cell * 0.1, cy, cell * 0.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + cell * 0.04, cy);
    ctx.lineTo(cx + cell * 0.3, cy);
    ctx.moveTo(cx + cell * 0.22, cy);
    ctx.lineTo(cx + cell * 0.22, cy + cell * 0.12);
    ctx.stroke();
  }
  for (const wisp of g.wisps) {
    const { cx, cy } = at(wisp.x, wisp.y);
    const bob = Math.sin(now / 260 + wisp.phase) * cell * 0.08;
    const glow = ctx.createRadialGradient(cx, cy + bob, 1, cx, cy + bob, cell * 0.9);
    glow.addColorStop(0, 'rgba(191,227,255,0.5)');
    glow.addColorStop(1, 'rgba(191,227,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - cell, cy + bob - cell, cell * 2, cell * 2);
    ctx.fillStyle = 'rgba(220,238,255,0.95)';
    ctx.beginPath();
    ctx.arc(cx, cy + bob, cell * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b0d12';
    ctx.beginPath();
    ctx.arc(cx - cell * 0.09, cy + bob - cell * 0.04, cell * 0.05, 0, Math.PI * 2);
    ctx.arc(cx + cell * 0.09, cy + bob - cell * 0.04, cell * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, g, layout, now) {
  const { cell, ox, oy } = layout;
  const pos = drawPosition(g.player);
  const cx = ox + (pos.x + 0.5) * cell;
  const cy = oy + (pos.y + 0.5) * cell;
  const glow = ctx.createRadialGradient(cx, cy, cell * 0.2, cx, cy, cell * 2.6);
  glow.addColorStop(0, 'rgba(255,210,122,0.5)');
  glow.addColorStop(0.5, 'rgba(255,190,90,0.16)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - cell * 2.6, cy - cell * 2.6, cell * 5.2, cell * 5.2);
  const flicker = 0.9 + 0.1 * Math.sin(now / 130);
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.3 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.arc(cx, cy - cell * 0.05, cell * 0.14, 0, Math.PI * 2);
  ctx.fill();
}

function drawDarkness(ctx, g, layout) {
  const { cell, ox, oy } = layout;
  const pos = drawPosition(g.player);
  const cx = ox + (pos.x + 0.5) * cell;
  const cy = oy + (pos.y + 0.5) * cell;
  ctx.save();
  ctx.beginPath();
  ctx.rect(MAZE_X, MAZE_Y, MAZE_W, MAZE_H);
  ctx.clip();
  const radius = cell * 7.5;
  const dark = ctx.createRadialGradient(cx, cy, cell * 1.8, cx, cy, radius);
  dark.addColorStop(0, 'rgba(5,6,10,0)');
  dark.addColorStop(0.55, 'rgba(5,6,10,0.30)');
  dark.addColorStop(1, 'rgba(5,6,10,0.60)');
  ctx.fillStyle = dark;
  ctx.fillRect(MAZE_X, MAZE_Y, MAZE_W, MAZE_H);
  ctx.restore();
}

/** Draw the whole game: maze, glow, HUD, minimap and any panel for the current screen. */
export function drawGame(ctx, g, now) {
  ctx.save();
  if (g.shakeT > 0) {
    const mag = g.shakeT * 7;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  ctx.fillStyle = '#0b0d12';
  ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  const layout = computeLayout(g.maze.size);
  drawMaze(ctx, g, layout);
  drawEntities(ctx, g, layout, now);
  drawPlayer(ctx, g, layout, now);
  if (g.screen === 'play' || g.screen === 'level' || g.screen === 'done') drawDarkness(ctx, g, layout);
  // The exit glows through the dark: a light to walk toward, visible across the maze.
  drawExit(ctx, g, layout, now);
  drawHud(ctx, g);
  drawMinimap(ctx, g, layout);
  drawConfetti(ctx, g);
  if (g.screen === 'title') {
    ctx.fillStyle = 'rgba(5,6,10,0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('LANTERN MAZE', VIEW_W / 2, 240);
    ctx.fillStyle = '#e8eaf0';
    ctx.font = '21px system-ui, sans-serif';
    ctx.fillText('Eight dark mazes. One small lantern. Find the glowing exit.', VIEW_W / 2, 310);
    ctx.fillStyle = '#8dff9e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Click or press Enter to begin', VIEW_W / 2, 380);
    ctx.fillStyle = '#9aa3b5';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('WASD / arrows to move  ·  click a cell to walk there  ·  B breaks a wall', VIEW_W / 2, 440);
    ctx.fillText('Keys open locked doors  ·  spikes cost time  ·  wisps send you back', VIEW_W / 2, 468);
  }
  if (g.screen === 'level' && g.lastStats) {
    const s = g.lastStats;
    drawPanel(ctx, 'LEVEL CLEAR!', [
      'Time  ' + fmtTime(s.time) + '   Steps  ' + s.steps,
      'Orbs  ' + s.orbs + '   Keys used  ' + s.keysUsed,
      'Time bonus  +' + s.bonus,
      'Score  ' + g.score,
    ], g.levelIndex + 1 < 8 ? 'Press Enter for the next maze' : 'Press Enter for the final tally');
  }
  if (g.screen === 'done') {
    drawPanel(ctx, 'ALL MAZES LIT!', [
      'Total time  ' + fmtTime(g.elapsed),
      'Total steps  ' + g.steps,
      'Final score  ' + g.score,
    ], 'Press Enter to play again');
  }
  if (g.paused && g.screen === 'play') {
    drawPanel(ctx, 'PAUSED', ['Take a breath. The dark waits.'], 'Press P to keep going');
  }
  ctx.restore();
}
