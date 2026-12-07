# What's the wifi? (prototype)

A browser prototype of a café minigame. A customer hands you their laptop with their failed attempt at the wifi password, and you fix it before the timer runs out.

![Four customers: a homophone, lookalike digits, swapped letters with a missed first try, and a missing letter typed on the keyboard](docs/showcase.gif)

**Play it:** [liaofranku.github.io/whats-the-wifi](https://liaofranku.github.io/whats-the-wifi/). To read or tinker with the code in your browser, open it [on StackBlitz](https://stackblitz.com/github/liaofranku/whats-the-wifi); the first load installs packages, so give it a few seconds. Both work best in Chrome or Edge on a desktop.

Each letter they typed is a tile inside a dotted password box:

- **Drag** a tile to move it. Tiles can go anywhere on the screen.
- **Roll the dial** beside a tile to change its letter. Drag the dial up or down, scroll over the tile, click the top or bottom half of the dial, or focus the tile with Tab and press ↑ / ↓. Each dial only holds plausible mix-ups for that letter: its other case, lookalikes (`0`/`o`, `3`/`e`, `l`/`i`), and neighbouring keys.
- **Remove** a tile by dragging it out of the box. Tiles outside the box turn translucent and are ignored.
- **Add** a tile by looking down at the keyboard: click anywhere below the laptop screen, where the blurred keyboard peeks out. Click keys to make tiles, then click the strip of screen above the keyboard to look back up. New tiles appear under the box and have no dial. Your real keyboard can't add tiles; only Enter works, to submit.
- **Enter** submits. Only tiles inside the box count, read left to right by their centre point. They snap into a neat row before the check.

The password stays the same all day and changes each day. The prototype has three days with six customers each. Each customer's time limit is 10 to 20 seconds, scaled by how many edits their attempt needs.

## Art styles

The game runs in the 3D style. The earlier styles are still reachable with `?style=` in the URL, for comparison.

- `3d` (default): a low-poly café scene in three.js, rendered at low resolution and scaled up without smoothing for a chunky pixel look. The screen and key letters render at full resolution so they stay readable. Looking down tilts the camera to the 3D keyboard.
- `cozy`: flat pastel illustration with thick brown outlines, a sunny café wall behind the laptop.
- `pixel`: 2D pixel art, a rainy night café with hard pixel outlines and a pixel font.
- `classic`: the first prototype's look.

## Run locally

Requires Node 20 or newer.

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:4317.

Other scripts: `npm run build` (typecheck and production build), `npm run lint`.

To publish the game to GitHub Pages, run `npm run deploy:pages`. It builds the game and pushes `dist` to the `gh-pages` branch, which GitHub serves at the link above.

To re-record `docs/showcase.gif`, start the dev server, then run `npm run record:gif`. It needs Chrome and ffmpeg (set `CHROME_PATH` if Chrome isn't at `/usr/local/bin/google-chrome`). The script plays four cherry-picked customers on a virtual clock, so the GIF is smooth even on a slow machine, and plays back at 1.25x.

## Where things live

- `src/game/puzzles.ts`: daily passwords and each customer's attempt and line.
- `src/game/dial.ts`: which letters each dial can roll through.
- `src/game/editDistance.ts`: edit distance, used for the time limit.
- `src/game/layout.ts`, `src/game/tiles.ts`: screen geometry, tile placement, and which tiles count.
- `src/game/useGame.ts`: all game state and actions, shared by every art style.
- `src/views/DomView.tsx`: the HTML laptop used by the cozy, pixel, and classic styles. `src/styles/` holds the cozy and pixel themes.
- `src/views/ThreeView.tsx`, `src/three/`: the 3D style. The screen is drawn into a canvas texture and clicks are mapped back onto it.
- `src/components/`: tiles, laptop screen, keyboard, HUD, cards, and background art.
- `docs/design-notes.md`: key concepts, open questions, and ideas parked for later.
