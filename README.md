# Lantern Maze

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/haoye2023/makefun-maze-entry/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/haoye2023/makefun-maze-entry/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Lantern Maze** is an original 2D canvas maze game: eight dark mazes, one small lantern.
Guide the light through the corridors, find keys to open locked doors, collect
light-orbs, dodge spike traps and patrolling wisps, and reach the glowing exit —
faster runs score higher.

- 8 hand-tuned levels: mazes grow from 15x15 to 31x31, with more doors, traps and wisps
- Fog of war: the maze and its minimap fill in as you explore; the lantern lights only what is near
- Tools that change the route: keys open locked doors, limited wall-break charges cut new paths
- Wrong turns cost: spikes add 5 seconds and take 50 points; a wisp's touch sends you back to the start
- Timed and scored runs: HUD shows level, time, score and steps; finishing fast pays a bonus
- Keyboard (WASD / arrows, B to break a wall, R to restart) and mouse (click a cell to walk there)
- All art drawn in code, all sound synthesized with WebAudio, no network requests, fully offline

Play it: serve `game/` with any static server and open `index.html`.
Screenshot scenes: `?shot=start|play|mid|end&seed=N` — the same code, steered by an autopilot.

## Files

- `game/index.html` — the page and canvas
- `game/main.js` — bootstrap and frame loop
- `game/game.js` — state machine, scoring, doors, traps, wisps
- `game/setup.js` — building one level, and the shared route finder
- `game/maze.js` — maze generation (recursive backtracker, braided loops) and pathfinding
- `game/levels.js` — the eight level definitions
- `game/render.js` — canvas drawing: walls, glow, fog, exit
- `game/hud.js` — HUD bar, minimap, level-clear panels
- `game/canvas.js` — shared canvas geometry and tiny drawing helpers
- `game/player.js` — movement tween between cells
- `game/input.js` — keyboard and mouse
- `game/audio.js` — synthesized WebAudio sounds
- `game/shots.js` — deterministic screenshot scenes
