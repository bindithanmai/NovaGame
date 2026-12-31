# Nova's Catch Adventure

Nova the fox-red Labrador runs, jumps and dashes to catch things across fifteen levels.

## Controls

| Action | Keyboard | Touch |
|--------|----------|-------|
| Run | Left / Right or A / D | ◀ ▶ |
| Jump (twice for a double jump) | Space, Up or W | Jump |
| Dash | Shift or X | Dash |
| Pause | Esc or P | Pause |

Catch the target number before time runs out. Catches in a row raise the score
multiplier, mid-air catches score 1.5x, and a full Zoomies meter gives five
seconds of speed, magnetism and double points. Hazards cost three seconds.

## Code

Plain ES modules and canvas: no build step, framework or CDN.

| File | Role |
|------|------|
| `src/levels.js` | Level rules (`LEVELS`), scenery and weather |
| `src/game.js` | Physics, item behaviour (`ITEMS`), rendering |
| `src/sprites.js` | Item sprites and Nova's animations |
| `src/pixel.js` | Pixel-art drawing primitives |
| `src/audio.js` | Synthesised sound and music |
| `src/main.js` | Menus, HUD, input, frame loop |
| `src/state/Leaderboard.js` | Scores API client, falls back to localStorage |

The world is 225 px tall and Nova is about 48 px long; size new sprites against her.

## Run

    python3 -m http.server 8080      # game only, scores stay in the browser
    docker compose up -d --build     # with the shared leaderboard

Jump to a level with `?level=4`. Pushing to `main` also deploys to GitHub Pages.
