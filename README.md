# Nova's Catch Adventure

Nova the fox-red Labrador and her friends run, jump and dash to catch things across thirty-nine levels.

| Dog | Breed | Strength |
|-----|-------|----------|
| Nova | Labrador | Zoomies last 6.5 s instead of 5 |
| Mira | Aussiedoodle | Triple jump, mid-air catches score 2x; runs a little slower |
| Shadow | German shepherd | Fastest, and a long dash that destroys hazards; jumps a little lower |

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
| `src/scenes.js` | Scenery for levels 24 onward |
| `src/game.js` | Physics, item behaviour (`ITEMS`), rendering |
| `src/sprites.js` | Item sprites and Nova's animations |
| `src/dogs.js` | The three dogs: abilities, and coats built from Nova's frames |
| `src/pixel.js` | Pixel-art drawing primitives |
| `src/audio.js` | Synthesised sound and music |
| `src/main.js` | Menus, HUD, input, frame loop |
| `src/state/Leaderboard.js` | Scores API client, falls back to localStorage |

The world is 225 px tall and Nova is about 48 px long; size new sprites against her.

## Run

    python3 -m http.server 8080      # game only, scores stay in the browser
    docker compose up -d --build     # with the shared leaderboard

Jump to a level with `?level=4`. Pushing to `main` also deploys to GitHub Pages.
