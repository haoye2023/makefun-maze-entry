// Lantern Maze: the HUD bar, the minimap sidebar and the overlay panels. The minimap
// only ever shows explored cells, so the map genuinely fills in as the player explores;
// the exit appears on it once the player has been near it. Messages fade after a while.

import { isWall } from './maze.js';
import { VIEW_W, VIEW_H, HUD_H, SIDE_X, SIDE_W, roundRect, fmtTime } from './canvas.js';

/** The top bar: level, time, score, steps, keys and wall-break charges. */
export function drawHud(ctx, g) {
  ctx.fillStyle = '#10131a';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = '#2a2f3a';
  ctx.fillRect(0, HUD_H - 2, VIEW_W, 2);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('LANTERN MAZE', 16, HUD_H / 2);
  ctx.fillStyle = '#e8eaf0';
  ctx.font = 'bold 17px system-ui, sans-serif';
  const level = g.level ? g.level.name : '';
  ctx.fillText('LEVEL ' + (g.levelIndex + 1) + '/8  ' + level, 250, HUD_H / 2);
  ctx.fillStyle = '#8dff9e';
  ctx.fillText('TIME ' + fmtTime(g.elapsed), 560, HUD_H / 2);
  ctx.fillStyle = '#6ee7ff';
  ctx.fillText('SCORE ' + g.score, 700, HUD_H / 2);
  ctx.fillStyle = '#e8eaf0';
  ctx.fillText('STEPS ' + g.steps, 860, HUD_H / 2);
  ctx.fillStyle = '#ffd24a';
  ctx.fillText('KEYS ' + g.keyCount + '   BREAK ' + g.charges, 1000, HUD_H / 2);
}

/** The sidebar: explored-cells minimap, controls, and the latest message. */
export function drawMinimap(ctx, g, layout) {
  const { maze, explored } = g;
  const { mapCell, mapX, mapY } = layout;
  ctx.fillStyle = '#10131a';
  roundRect(ctx, SIDE_X, 80, SIDE_W, 300, 10);
  ctx.fill();
  ctx.fillStyle = '#e8eaf0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MAP', SIDE_X + 14, 100);
  for (let y = 0; y < maze.size; y += 1) {
    for (let x = 0; x < maze.size; x += 1) {
      if (explored[y * maze.size + x] !== 1) continue;
      ctx.fillStyle = isWall(maze, x, y) ? '#2a2f3a' : '#55607a';
      ctx.fillRect(mapX + x * mapCell, mapY + y * mapCell, mapCell - 0.5, mapCell - 0.5);
    }
  }
  const exitSeen = explored[maze.exit.y * maze.size + maze.exit.x] === 1;
  if (exitSeen) {
    ctx.fillStyle = '#8dff9e';
    ctx.fillRect(mapX + maze.exit.x * mapCell - 1, mapY + maze.exit.y * mapCell - 1, mapCell + 2, mapCell + 2);
  }
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(mapX + (g.player.x + 0.5) * mapCell, mapY + (g.player.y + 0.5) * mapCell, Math.max(3, mapCell * 0.7), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9aa3b5';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD / arrows: move', SIDE_X + 14, 398);
  ctx.fillText('Click a cell: walk there', SIDE_X + 14, 420);
  ctx.fillText('B: break a wall (' + g.charges + ' left)', SIDE_X + 14, 442);
  ctx.fillText('R: restart level   M: mute', SIDE_X + 14, 464);
  ctx.fillStyle = '#ffd24a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('Goal: reach the green EXIT.', SIDE_X + 14, 496);
  ctx.fillStyle = '#9aa3b5';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Orbs +100, keys open doors,', SIDE_X + 14, 520);
  ctx.fillText('spikes cost 5s and 50 pts,', SIDE_X + 14, 542);
  ctx.fillText('wisps send you back to start.', SIDE_X + 14, 564);
  if (g.messageT > 0) {
    ctx.fillStyle = '#ffb454';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(g.message, SIDE_X + 14, 600);
  }
}

/** The falling coloured squares of a level-clear celebration. */
export function drawConfetti(ctx, g) {
  for (const p of g.confetti) {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }
}

/** A centred panel: a title, a few lines, and a footer hint. */
export function drawPanel(ctx, title, lines, foot) {
  ctx.fillStyle = 'rgba(5,6,10,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560;
  const h = 120 + lines.length * 34 + 56;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#141824';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(title, VIEW_W / 2, y + 52);
  ctx.fillStyle = '#e8eaf0';
  ctx.font = '19px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 108 + i * 34));
  ctx.fillStyle = '#9aa3b5';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(foot, VIEW_W / 2, y + h - 30);
}
