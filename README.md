# What's the wifi? (prototype)

A browser prototype of a café minigame. A customer hands you their laptop with their failed attempt at the wifi password, and you fix it before the timer runs out.

Each letter they typed is a tile inside a dotted password box:

- **Drag** a tile to move it. Tiles can go anywhere on the screen.
- **Roll the brass dial** beside a tile to change its letter. Drag the dial up or down, scroll over the tile, click the top or bottom half of the dial, or focus the tile with Tab and press ↑ / ↓. Each dial only holds plausible mix-ups for that letter: its other case, lookalikes (`0`/`o`, `3`/`e`, `l`/`i`), and neighbouring keys.
- **Remove** a tile by dragging it out of the box. Tiles outside the box turn translucent and are ignored.
- **Add** a tile by looking down at the keyboard: click anywhere below the laptop screen, where the blurred keyboard peeks out. Click keys to make tiles, then click the strip of screen above the keyboard to look back up. New tiles appear under the box and have no dial. Your real keyboard can't add tiles; only Enter works, to submit.
- **Enter** submits. Only tiles inside the box count, read left to right by their centre point. They snap into a neat row before the check.

The password stays the same all day and changes each day. The prototype has three days with six customers each. Each customer's time limit is 10 to 20 seconds, scaled by how many edits their attempt needs.

## Run locally

Requires Node 20 or newer.

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:4317.

Other scripts: `npm run build` (typecheck and production build), `npm run lint`.

## Where things live

- `src/game/puzzles.ts`: daily passwords and each customer's attempt and line.
- `src/game/dial.ts`: which letters each dial can roll through.
- `src/game/editDistance.ts`: edit distance, used for the time limit.
- `src/game/layout.ts`, `src/game/tiles.ts`: screen geometry, tile placement, and which tiles count.
- `src/components/`: the tile, laptop screen, keyboard, and countdown.
- `docs/design-notes.md`: key concepts, open questions, and ideas parked for later.
